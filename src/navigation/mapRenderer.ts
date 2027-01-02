import {getNeighborhoodAlleys} from '../world/neighborhoodAlleys';
import {streetWidth} from '../world/streetHierarchy';
import {parkOutline,parkPaths} from '../world/parkPlan';
import { drawActualRoof } from './roofMap';
import { BAYVIEW_ISLAND_CENTER, BAYVIEW_ISLAND_RADIUS, BEACH_START_Z, BLOCK_COORDS, HIGHWAY_Z, OFFSHORE_ISLETS, ROAD_COORDS, SIDEWALK_OUTER, WATER_START_Z, sampleSmoothCoastline, getRacewayLoopPoints, RACEWAY_PENINSULA_BOUNDS, WEST_AIRPORT_BOUNDS, WEST_AIRPORT_BRIDGES, } from '../config/cityLayout';
import { BUILDING_DESTINATIONS } from '../config/destinations';

import { CIVIC_LOTS } from '../config/civicLots';
import { CITY_FACILITIES } from '../config/cityPlacesData';
import { getCityBlueprint } from '../world/cityData';
import { riverCentreline } from '../freecity/riverProfile';
import { RECLAIM_LAND, ISLANDS, LAKES, NEW_DISTRICTS, NEW_LAND, NEW_ROADS, RAIL_LINES, WATERCOURSES, type LandUse } from '../freecity/worldSpec';
import { WORLD_EXTENT } from '../freecity/worldSpec';

const WINDOW_CENTER_X = (WORLD_EXTENT.minX + WORLD_EXTENT.maxX) / 2;
const WINDOW_CENTER_Z = (WORLD_EXTENT.minZ + WORLD_EXTENT.maxZ) / 2;
const WINDOW_SPAN = Math.max(WORLD_EXTENT.maxX - WORLD_EXTENT.minX, WORLD_EXTENT.maxZ - WORLD_EXTENT.minZ);
export const MAP_WORLD_MIN_X = WINDOW_CENTER_X - WINDOW_SPAN / 2;
export const MAP_WORLD_MAX_X = WINDOW_CENTER_X + WINDOW_SPAN / 2;
export const MAP_WORLD_MIN_Z = WINDOW_CENTER_Z - WINDOW_SPAN / 2;
export const MAP_WORLD_MAX_Z = WINDOW_CENTER_Z + WINDOW_SPAN / 2;
export const MAP_WORLD_SPAN = MAP_WORLD_MAX_X - MAP_WORLD_MIN_X;
export const MAP_CANVAS_SIZE = 2048;
export const clampToMapX = (wx: number) => Math.min(MAP_WORLD_MAX_X, Math.max(MAP_WORLD_MIN_X, wx));
export const clampToMapZ = (wz: number) => Math.min(MAP_WORLD_MAX_Z, Math.max(MAP_WORLD_MIN_Z, wz));

export function worldToMapPx(wx: number, wz: number): [
    number,
    number
] {
    const x = ((wx - MAP_WORLD_MIN_X) / MAP_WORLD_SPAN) * MAP_CANVAS_SIZE;
    const y = ((wz - MAP_WORLD_MIN_Z) / MAP_WORLD_SPAN) * MAP_CANVAS_SIZE;
    return [x, y];
}
export function mapPxToWorld(px: number, py: number): [
    number,
    number
] {
    const wx = MAP_WORLD_MIN_X + (px / MAP_CANVAS_SIZE) * MAP_WORLD_SPAN;
    const wz = MAP_WORLD_MIN_Z + (py / MAP_CANVAS_SIZE) * MAP_WORLD_SPAN;
    return [wx, wz];
}
export const BUILDING_HEIGHT_MIN_M = 6;
export const BUILDING_HEIGHT_MAX_M = 184;
export const TALL_BUILDING_M = 120;
export function buildingHeightT(heightM: number): number {
    const t = (heightM - BUILDING_HEIGHT_MIN_M) / (BUILDING_HEIGHT_MAX_M - BUILDING_HEIGHT_MIN_M);
    return Math.max(0, Math.min(1, t));
}
export const MAP_PX_PER_METER = MAP_CANVAS_SIZE / MAP_WORLD_SPAN;
export function pickScaleBar(cssPxPerMeter: number, targetPx = 110): {
    meters: number;
    widthPx: number;
} {
    const steps = [50, 100, 200, 250, 500, 1000, 2000];
    let best = { meters: steps[0], widthPx: steps[0] * cssPxPerMeter };
    let bestDiff = Infinity;
    for (const meters of steps) {
        const widthPx = meters * cssPxPerMeter;
        if (widthPx < 40 || widthPx > 220)
            continue;
        const diff = Math.abs(widthPx - targetPx);
        if (diff < bestDiff) {
            bestDiff = diff;
            best = { meters, widthPx };
        }
    }
    return best;
}
export function clampPanToMap(pan: readonly [
    number,
    number
], view: {
    width: number;
    height: number;
}, mapSize: number): [
    number,
    number
] {
    const maxX = Math.max(0, (mapSize - view.width) / 2);
    const maxY = Math.max(0, (mapSize - view.height) / 2);
    return [
        Math.max(-maxX, Math.min(maxX, pan[0])) || 0,
        Math.max(-maxY, Math.min(maxY, pan[1])) || 0,
    ];
}
let cachedMapCanvas: HTMLCanvasElement | null = null;
function traceScaledPolygon(ctx: CanvasRenderingContext2D, poly: readonly [
    number,
    number
][], scaleFactor = 1) {
    ctx.beginPath();
    poly.forEach(([wx, wz], idx) => {
        const [mx, my] = worldToMapPx(wx * scaleFactor, wz * scaleFactor);
        if (idx === 0)
            ctx.moveTo(mx, my);
        else
            ctx.lineTo(mx, my);
    });
    ctx.closePath();
}
const EXPANSION_ROAD_COLOR: Record<string, string> = {
    expressway: '#2b3442',
    arterial: '#252d3a',
    secondary: '#1d2430',
    service: '#1a202a',
    pedestrian: '#2f3a48',
};

const DISTRICT_TINT: Record<LandUse, string> = {
    transit: '#4f6080',
    'rail-depot': '#4a4f63',
    commercial: '#5e5470',
    'residential-high': '#6b6a4c',
    'residential-mid': '#67704a',
    'residential-low': '#5f7a4c',
    industrial: '#4f5560',
    logistics: '#525963',
    institutional: '#4d6a5e',
    park: '#2f6b45',
    energy: '#6b6240',
    tourism: '#5a6e6e',
    open: '#3e5a3e',
    'airport-support': '#4f5560',
};

function drawDistrictTints(ctx: CanvasRenderingContext2D) {
    ctx.save();
    ctx.globalAlpha = 0.6;
    for (const d of NEW_DISTRICTS) {
        const { cx, cz, w, d: depth, rot } = d.box;
        const c = Math.cos(rot);
        const s = Math.sin(rot);
        const corners: [number, number][] = [[-w / 2, -depth / 2], [w / 2, -depth / 2], [w / 2, depth / 2], [-w / 2, depth / 2]].map(
            ([dx, dz]) => [cx + dx * c - dz * s, cz + dx * s + dz * c] as [number, number],
        );
        ctx.fillStyle = DISTRICT_TINT[d.landUse];
        traceScaledPolygon(ctx, corners, 1);
        ctx.fill();
    }
    ctx.restore();
}

export const EXPANSION_LABEL_MIN_PX = 40;

function drawLabelAt(ctx: CanvasRenderingContext2D, text: string, wx: number, wz: number, size: number, colour: string) {
    const [x, y] = worldToMapPx(wx, wz);
    ctx.font = `600 ${size}px "Plus Jakarta Sans", "Segoe UI", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = size * 0.35;
    ctx.strokeStyle = 'rgba(10, 18, 26, 0.7)';
    ctx.strokeText(text, x, y);
    ctx.fillStyle = colour;
    ctx.fillText(text, x, y);
}

const inOldCore = (x: number, z: number) => x > -560 && x < 560 && z > -560 && z < 560;

function drawExpansionLabels(ctx: CanvasRenderingContext2D, scale: number) {
    const size = Math.round(MAP_CANVAS_SIZE * 0.011);
    for (const d of NEW_DISTRICTS) {
        if (d.box.w * scale < EXPANSION_LABEL_MIN_PX) continue;
        drawLabelAt(ctx, d.name, d.box.cx, d.box.cz, size, 'rgba(241, 245, 249, 0.92)');
    }
    for (const line of RAIL_LINES) {
        for (const st of line.stations) {
            if (inOldCore(st.x, st.z)) continue;
            drawLabelAt(ctx, st.name, st.x, st.z - 28, Math.round(size * 0.8), line.kind === 'rail' ? '#e2e8f0' : '#7dd3fc');
        }
    }
}

function drawNorthArrow(ctx: CanvasRenderingContext2D) {
    const cx = MAP_CANVAS_SIZE - 70;
    const cy = 92;
    ctx.fillStyle = 'rgba(10, 18, 26, 0.55)';
    ctx.beginPath();
    ctx.arc(cx, cy, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 30);
    ctx.lineTo(cx + 14, cy + 14);
    ctx.lineTo(cx, cy + 6);
    ctx.lineTo(cx - 14, cy + 14);
    ctx.closePath();
    ctx.fill();
    ctx.font = '700 22px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText('N', cx, cy - 36);
}

function drawExpansionWorld(ctx: CanvasRenderingContext2D, scale: number) {
    const landPoly: [number, number][] = NEW_LAND.map(([x, z]) => [x, z]);
    ctx.fillStyle = '#3a5139';
    traceScaledPolygon(ctx, landPoly, 1);
    ctx.fill();
    const reclaimPoly: [number, number][] = RECLAIM_LAND.map(([x, z]) => [x, z]);
    ctx.fillStyle = '#4a5a44';
    traceScaledPolygon(ctx, reclaimPoly, 1);
    ctx.fill();
    ctx.strokeStyle = '#d6c08e';
    ctx.lineWidth = 7 * scale;
    traceScaledPolygon(ctx, reclaimPoly, 1);
    ctx.stroke();
    ctx.strokeStyle = '#c9b383';
    ctx.lineWidth = 9 * scale;
    traceScaledPolygon(ctx, landPoly, 1);
    ctx.stroke();
    drawDistrictTints(ctx);

    for (const lake of LAKES) {
        ctx.fillStyle = '#1b7086';
        traceScaledPolygon(ctx, lake.outline.map(([x, z]) => [x, z]), 1);
        ctx.fill();
    }
    for (const isle of ISLANDS) {
        const [ix, iy] = worldToMapPx(isle.x, isle.z);
        ctx.fillStyle = '#d4bf8d';
        ctx.beginPath();
        ctx.arc(ix, iy, isle.r * scale, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const meanderRiver = riverCentreline('river-lakeside-outflow');
    for (const river of [{ id: 'river-lakeside-outflow', width: meanderRiver.reduce((a, q) => a + q.width, 0) / meanderRiver.length, pts: meanderRiver.map((q) => [q.x, q.z] as const) }, ...WATERCOURSES.filter((w) => w.id !== 'river-lakeside-outflow')]) {
        ctx.strokeStyle = '#1b7086';
        ctx.lineWidth = river.width * scale;
        ctx.beginPath();
        river.pts.forEach(([x, z], i) => {
            const [mx, my] = worldToMapPx(x, z);
            if (i === 0) ctx.moveTo(mx, my);
            else ctx.lineTo(mx, my);
        });
        ctx.stroke();
    }
    for (const road of NEW_ROADS) {
        ctx.strokeStyle = EXPANSION_ROAD_COLOR[road.cls] ?? '#1d2430';
        ctx.lineWidth = road.width * scale;
        ctx.beginPath();
        road.pts.forEach(([x, z], i) => {
            const [mx, my] = worldToMapPx(x, z);
            if (i === 0) ctx.moveTo(mx, my);
            else ctx.lineTo(mx, my);
        });
        ctx.stroke();
    }
    for (const line of RAIL_LINES) {
        const colour = line.kind === 'rail' ? '#e2e8f0' : '#38bdf8';
        for (const seg of line.segments) {
            ctx.strokeStyle = colour;
            ctx.lineWidth = 3.2;
            ctx.setLineDash(seg.grade === 'tunnel' ? [8, 6] : []);
            ctx.beginPath();
            seg.pts.forEach(([x, z], i) => {
                const [mx, my] = worldToMapPx(x, z);
                if (i === 0) ctx.moveTo(mx, my);
                else ctx.lineTo(mx, my);
            });
            ctx.stroke();
        }
        ctx.setLineDash([]);
        for (const st of line.stations) {
            const [sx, sy] = worldToMapPx(st.x, st.z);
            ctx.fillStyle = colour;
            ctx.beginPath();
            ctx.arc(sx, sy, 7, 0, Math.PI * 2);
            ctx.fill();
        }
    }
    ctx.lineCap = 'butt';
    ctx.lineJoin = 'miter';
}

export function getSatelliteCityMap(): HTMLCanvasElement {
    if (cachedMapCanvas)
        return cachedMapCanvas;
    const canvas = document.createElement('canvas');
    canvas.width = MAP_CANVAS_SIZE;
    canvas.height = MAP_CANVAS_SIZE;
    const ctx = canvas.getContext('2d');
    if (!ctx)
        return canvas;
    const scale = MAP_CANVAS_SIZE / MAP_WORLD_SPAN;
    const coastPoly = sampleSmoothCoastline();
    const oceanGrad = ctx.createRadialGradient(MAP_CANVAS_SIZE * 0.5, MAP_CANVAS_SIZE * 0.44, MAP_CANVAS_SIZE * 0.14, MAP_CANVAS_SIZE * 0.5, MAP_CANVAS_SIZE * 0.55, MAP_CANVAS_SIZE * 0.8);
    oceanGrad.addColorStop(0, '#17879b');
    oceanGrad.addColorStop(0.55, '#0b526d');
    oceanGrad.addColorStop(1, '#062c44');
    ctx.fillStyle = oceanGrad;
    ctx.fillRect(0, 0, MAP_CANVAS_SIZE, MAP_CANVAS_SIZE);
    ctx.strokeStyle = 'rgba(165, 243, 252, 0.1)';
    ctx.lineWidth = 2;
    for (let rad = 540; rad <= 960; rad += 65) {
        const [cx, cy] = worldToMapPx(0, 20);
        ctx.beginPath();
        ctx.ellipse(cx, cy, rad * scale, rad * 0.9 * scale, 0, 0, Math.PI * 2);
        ctx.stroke();
    }
    drawExpansionWorld(ctx, scale);
    ctx.save();
    ctx.shadowColor = 'rgba(34, 211, 238, 0.34)';
    ctx.shadowBlur = 34;
    ctx.fillStyle = '#178397';
    traceScaledPolygon(ctx, coastPoly, 1.055);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#d4bf8d';
    traceScaledPolygon(ctx, coastPoly, 1.028);
    ctx.fill();
    const [, beachY] = worldToMapPx(0, BEACH_START_Z);
    const [beachX0] = worldToMapPx(-560, 0);
    const [beachX1] = worldToMapPx(560, 0);
    ctx.fillStyle = '#dcc898';
    ctx.beginPath();
    ctx.moveTo(beachX0, beachY - 6);
    for (let wx = -560; wx <= 560; wx += 22) {
        const coveZ = WATER_START_Z + Math.sin(wx * 0.011) * 7.5 + Math.cos(wx * 0.029) * 3.5;
        const [sx, sy] = worldToMapPx(wx, coveZ + 4);
        ctx.lineTo(sx, sy);
    }
    ctx.lineTo(beachX1, beachY - 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#36503a';
    traceScaledPolygon(ctx, coastPoly, 0.985);
    ctx.fill();
    ctx.strokeStyle = '#252e3a';
    ctx.lineWidth = 10 * scale;
    traceScaledPolygon(ctx, coastPoly, 0.955);
    ctx.stroke();
    const [cityX0, cityY0] = worldToMapPx(-548, -548);
    const [cityX1, cityY1] = worldToMapPx(548, 434);
    ctx.fillStyle = '#515850';
    ctx.beginPath();
    ctx.roundRect(cityX0, cityY0, cityX1 - cityX0, cityY1 - cityY0, 12);
    ctx.fill();
    const [subX0, subY0] = worldToMapPx(-545, -545);
    const [subX1, subY1] = worldToMapPx(-175, -175);
    ctx.fillStyle = '#2f4934';
    ctx.fillRect(subX0, subY0, subX1 - subX0, subY1 - subY0);
    const [uniX0, uniY0] = worldToMapPx(175, 175);
    const [uniX1, uniY1] = worldToMapPx(545, 430);
    ctx.fillStyle = '#314c36';
    ctx.fillRect(uniX0, uniY0, uniX1 - uniX0, uniY1 - uniY0);
    const [neonCx, neonCy] = worldToMapPx(0, 240);
    const neonGlow = ctx.createRadialGradient(neonCx, neonCy, 20, neonCx, neonCy, 240 * scale);
    neonGlow.addColorStop(0, 'rgba(192, 132, 252, 0.34)');
    neonGlow.addColorStop(0.55, 'rgba(255, 123, 84, 0.16)');
    neonGlow.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = neonGlow;
    ctx.beginPath();
    ctx.arc(neonCx, neonCy, 245 * scale, 0, Math.PI * 2);
    ctx.fill();
    const [portX0, portY0] = worldToMapPx(540, -560);
    const [portX1, portY1] = worldToMapPx(634, -280);
    ctx.fillStyle = '#4e5866';
    ctx.fillRect(portX0, portY0, portX1 - portX0, portY1 - portY0);
    for (const pz of [-510, -420, -330]) {
        const [px0, py0] = worldToMapPx(622, pz - 7);
        ctx.fillStyle = '#647082';
        ctx.fillRect(px0, py0, 62 * scale, 14 * scale);
    }
    ctx.strokeStyle = 'rgba(224, 247, 250, 0.42)';
    ctx.lineWidth = 2.4;
    traceScaledPolygon(ctx, coastPoly, 1.032);
    ctx.stroke();
    const [, bwY] = worldToMapPx(0, 526);
    ctx.fillStyle = '#7e6045';
    ctx.fillRect(beachX0 + 30, bwY - 4, beachX1 - beachX0 - 60, 8);
    const [marCx, marCy] = worldToMapPx(180, 556);
    ctx.fillStyle = '#0e5b73';
    ctx.beginPath();
    ctx.arc(marCx, marCy, 140 * scale, 0.1, Math.PI - 0.1);
    ctx.fill();
    ctx.strokeStyle = '#6c7788';
    ctx.lineWidth = 10 * scale;
    ctx.beginPath();
    ctx.arc(marCx, marCy, 144 * scale, 0.14, Math.PI * 0.43);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(marCx, marCy, 144 * scale, Math.PI * 0.57, Math.PI - 0.14);
    ctx.stroke();
    for (const px of [100, 180, 260]) {
        const [mx, my0] = worldToMapPx(px, 545);
        const [, my1] = worldToMapPx(px, 675);
        ctx.fillStyle = '#8b6a4b';
        ctx.fillRect(mx - 3, my0, 6, my1 - my0);
    }
    const [fwX, fwY] = worldToMapPx(14, 552);
    ctx.fillStyle = '#715e4b';
    ctx.fillRect(fwX - 12 * scale, fwY - 8 * scale, 24 * scale, 16 * scale);
    ctx.strokeStyle = '#ffc23a';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(fwX, fwY, 13 * scale, 0, Math.PI * 2);
    ctx.stroke();
    const [islX, islY] = worldToMapPx(BAYVIEW_ISLAND_CENTER[0], BAYVIEW_ISLAND_CENTER[1]);
    ctx.save();
    ctx.shadowColor = 'rgba(34, 211, 238, 0.36)';
    ctx.shadowBlur = 22;
    ctx.fillStyle = '#198699';
    ctx.beginPath();
    ctx.arc(islX, islY, (BAYVIEW_ISLAND_RADIUS + 10) * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#d4bf8d';
    ctx.beginPath();
    ctx.arc(islX, islY, BAYVIEW_ISLAND_RADIUS * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#366442';
    ctx.beginPath();
    ctx.arc(islX, islY, (BAYVIEW_ISLAND_RADIUS - 18) * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#b4ab9c';
    ctx.beginPath();
    ctx.arc(islX, islY - 6 * scale, 28 * scale, 0, Math.PI * 2);
    ctx.fill();
    for (const islet of OFFSHORE_ISLETS) {
        const [ix, iy] = worldToMapPx(islet.x, islet.z);
        ctx.fillStyle = '#188194';
        ctx.beginPath();
        ctx.arc(ix, iy, (islet.r + 6) * scale, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#d4bf8d';
        ctx.beginPath();
        ctx.arc(ix, iy, islet.r * scale, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#386c43';
        ctx.beginPath();
        ctx.arc(ix, iy, islet.r * 0.66 * scale, 0, Math.PI * 2);
        ctx.fill();
    }
    const blueprint = getCityBlueprint();
    for (const bx of BLOCK_COORDS) {
        for (const bz of BLOCK_COORDS) {
            const [x0, y0] = worldToMapPx(bx - SIDEWALK_OUTER, bz - SIDEWALK_OUTER);
            ctx.fillStyle = '#4b5554';
            ctx.fillRect(x0, y0, SIDEWALK_OUTER * 2 * scale, SIDEWALK_OUTER * 2 * scale);
        }
    }
    for (const p of blueprint.parkBlocks) {
        ctx.beginPath();
        parkOutline(p.x,p.z).forEach(([x,z],i)=>{const [mx,my]=worldToMapPx(p.x+x,p.z+z);i===0?ctx.moveTo(mx,my):ctx.lineTo(mx,my);});
        ctx.closePath();ctx.fillStyle='#4d704c';ctx.fill();
        ctx.save();ctx.strokeStyle='#b6ad96';ctx.lineWidth=3.1*scale;ctx.lineJoin='round';ctx.lineCap='round';
        for(const route of parkPaths(p.x,p.z)){ctx.beginPath();route.forEach(([x,z],i)=>{const [mx,my]=worldToMapPx(p.x+x,p.z+z);i===0?ctx.moveTo(mx,my):ctx.lineTo(mx,my);});ctx.stroke();}
        ctx.restore();
    }
    ctx.fillStyle = '#696e67';
    for (const rx of ROAD_COORDS) {
        const [x0, y0] = worldToMapPx(rx - streetWidth('north-south',rx) / 2, -560);
        const [, y1] = worldToMapPx(rx, 440);
        ctx.fillRect(x0, y0, streetWidth('north-south',rx) * scale, y1 - y0);
    }
    for (const rz of ROAD_COORDS) {
        if (rz > 440)
            continue;
        const [x0, y0] = worldToMapPx(-560, rz - streetWidth('east-west',rz) / 2);
        const [x1] = worldToMapPx(560, rz);
        ctx.fillRect(x0, y0, x1 - x0, streetWidth('east-west',rz) * scale);
    }
    ctx.strokeStyle = 'rgba(232, 226, 205, 0.35)';
    ctx.lineWidth = 1.2;
    ctx.setLineDash([6, 6]);
    for (const rx of ROAD_COORDS) {
        const [mx, my0] = worldToMapPx(rx, -540);
        const [, my1] = worldToMapPx(rx, 430);
        ctx.beginPath();
        ctx.moveTo(mx, my0);
        ctx.lineTo(mx, my1);
        ctx.stroke();
    }
    for (const rz of ROAD_COORDS) {
        if (rz > 430)
            continue;
        const [mx0, my] = worldToMapPx(-540, rz);
        const [mx1] = worldToMapPx(540, rz);
        ctx.beginPath();
        ctx.moveTo(mx0, my);
        ctx.lineTo(mx1, my);
        ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.save();ctx.lineWidth=2.7*scale;ctx.lineJoin='round';ctx.lineCap='round';ctx.strokeStyle='#a59c88';
    for(const alley of getNeighborhoodAlleys()){ctx.beginPath();alley.points.forEach(([x,z],i)=>{const [px,py]=worldToMapPx(x,z);i===0?ctx.moveTo(px,py):ctx.lineTo(px,py);});ctx.stroke();}
    ctx.restore();
    const [rotX, rotY] = worldToMapPx(0, HIGHWAY_Z);
    ctx.fillStyle = '#404855';
    ctx.beginPath();
    ctx.arc(rotX, rotY, 44 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4d704c';
    ctx.beginPath();
    ctx.arc(rotX, rotY, 27 * scale, 0, Math.PI * 2);
    ctx.fill();
    const [brX0, brY0] = worldToMapPx(-310, 430);
    const [, brY1] = worldToMapPx(-300, 756);
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.fillRect(brX0 + 5, brY0 + 3, 20 * scale, brY1 - brY0);
    ctx.fillStyle = '#5c6676';
    ctx.fillRect(brX0, brY0, 20 * scale, brY1 - brY0);
    const [tcX0, tcY0] = worldToMapPx(-308, 900);
    const [, tcY1] = worldToMapPx(-300, clampToMapZ(1460));
    ctx.fillStyle = 'rgba(0,0,0,0.38)';
    ctx.fillRect(tcX0 + 5, tcY0 + 3, 16 * scale, tcY1 - tcY0);
    ctx.fillStyle = '#586272';
    ctx.fillRect(tcX0, tcY0, 16 * scale, tcY1 - tcY0);
    const [hwX0, hwY] = worldToMapPx(-560, HIGHWAY_Z - 9);
    const [hwX1] = worldToMapPx(clampToMapX(910), HIGHWAY_Z);
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(hwX0, hwY + 5, hwX1 - hwX0, 18 * scale);
    ctx.fillStyle = '#475160';
    ctx.fillRect(hwX0, hwY, hwX1 - hwX0, 17 * scale);
    ctx.strokeStyle = 'rgba(241, 245, 249, 0.7)';
    ctx.lineWidth = 1.2;
    for (const edge of [1.2, 15.8]) {
        ctx.beginPath();
        ctx.moveTo(hwX0, hwY + edge * scale);
        ctx.lineTo(hwX1, hwY + edge * scale);
        ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255, 224, 130, 0.7)';
    ctx.lineWidth = 1.4;
    ctx.setLineDash([10 * scale, 8 * scale]);
    ctx.beginPath();
    ctx.moveTo(hwX0, hwY + 8.5 * scale);
    ctx.lineTo(hwX1, hwY + 8.5 * scale);
    ctx.stroke();
    ctx.setLineDash([]);
    const [rwX0, rwY0] = worldToMapPx(RACEWAY_PENINSULA_BOUNDS.minX, RACEWAY_PENINSULA_BOUNDS.minZ);
    const [rwX1, rwY1] = worldToMapPx(RACEWAY_PENINSULA_BOUNDS.maxX, RACEWAY_PENINSULA_BOUNDS.maxZ);
    ctx.fillStyle = '#d4bf8d';
    ctx.beginPath();
    ctx.roundRect(rwX0 - 4, rwY0 - 4, rwX1 - rwX0 + 8, rwY1 - rwY0 + 8, 12);
    ctx.fill();
    ctx.fillStyle = '#4d704c';
    ctx.beginPath();
    ctx.roundRect(rwX0, rwY0, rwX1 - rwX0, rwY1 - rwY0, 10);
    ctx.fill();
    const [waX0, waY0] = worldToMapPx(WEST_AIRPORT_BOUNDS.minX, WEST_AIRPORT_BOUNDS.minZ);
    const [waX1, waY1] = worldToMapPx(WEST_AIRPORT_BOUNDS.maxX, WEST_AIRPORT_BOUNDS.maxZ);
    ctx.fillStyle = '#d4bf8d';
    ctx.beginPath();
    ctx.roundRect(waX0 - 6, waY0 - 6, waX1 - waX0 + 12, waY1 - waY0 + 12, 16);
    ctx.fill();
    ctx.fillStyle = '#2e404e';
    ctx.beginPath();
    ctx.roundRect(waX0, waY0, waX1 - waX0, waY1 - waY0, 12);
    ctx.fill();
    for (const rwx of [-1060, -930]) {
        const [rx0, ry0] = worldToMapPx(rwx - 18, -450);
        const [, ry1] = worldToMapPx(rwx, 330);
        ctx.fillStyle = '#141923';
        ctx.fillRect(rx0, ry0, 36 * scale, ry1 - ry0);
        ctx.strokeStyle = 'rgba(248, 250, 252, 0.72)';
        ctx.lineWidth = 1.4;
        ctx.setLineDash([7 * scale, 6 * scale]);
        ctx.beginPath();
        ctx.moveTo(rx0 + 18 * scale, ry0 + 10 * scale);
        ctx.lineTo(rx0 + 18 * scale, ry1 - 10 * scale);
        ctx.stroke();
        ctx.setLineDash([]);
    }
    const [termX0, termY0] = worldToMapPx(-746, -195);
    const [termX1, termY1] = worldToMapPx(-676, 75);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(termX0, termY0, termX1 - termX0, termY1 - termY0);
    for (const bz of WEST_AIRPORT_BRIDGES) {
        const [bx0, by0] = worldToMapPx(-584, bz - 9);
        const [bx1] = worldToMapPx(-540, bz);
        ctx.fillStyle = '#475160';
        ctx.fillRect(bx0, by0, bx1 - bx0, 18 * scale);
    }
    const [rbX0, rbY0] = worldToMapPx(540, -9);
    const [rbX1] = worldToMapPx(620, 9);
    ctx.fillStyle = '#475160';
    ctx.fillRect(rbX0, rbY0, rbX1 - rbX0, 18 * scale);
    const trackPts = getRacewayLoopPoints(10);
    if (trackPts.length > 2) {
        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        trackPts.forEach(([tx, tz], idx) => {
            const [px, py] = worldToMapPx(tx, tz);
            if (idx === 0)
                ctx.moveTo(px, py);
            else
                ctx.lineTo(px, py);
        });
        ctx.closePath();
        ctx.strokeStyle = '#dc2626';
        ctx.lineWidth = 24 * scale;
        ctx.stroke();
        ctx.strokeStyle = '#1e2430';
        ctx.lineWidth = 20 * scale;
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
        ctx.lineWidth = 1.2;
        ctx.setLineDash([4, 4]);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
    }
    for (const prop of blueprint.props) {
        const [px, py] = worldToMapPx(prop.x, prop.z);
        if (prop.kind === 'park-pond') {
            ctx.fillStyle = '#8b8376';
            ctx.beginPath();
            ctx.ellipse(px, py, 27 * scale, 19 * scale, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#15829f';
            ctx.beginPath();
            ctx.ellipse(px, py, 24 * scale, 16.5 * scale, 0, 0, Math.PI * 2);
            ctx.fill();
        }
        else if (prop.kind === 'stadium-field') {
            ctx.fillStyle = '#9e4b35';
            ctx.beginPath();
            ctx.ellipse(px, py, 32 * scale, 38 * scale, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#337d46';
            ctx.beginPath();
            ctx.ellipse(px, py, 22 * scale, 28 * scale, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = 'rgba(248, 250, 252, 0.8)';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(px - 17 * scale, py);
            ctx.lineTo(px + 17 * scale, py);
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(px, py, 6 * scale, 0, Math.PI * 2);
            ctx.stroke();
        }
        else if (prop.kind === 'cargo-ship') {
            ctx.save();
            ctx.translate(px, py);
            ctx.rotate(-prop.rotY);
            ctx.fillStyle = 'rgba(0,0,0,0.4)';
            ctx.fillRect(-7 * scale + 3, -28 * scale + 3, 14 * scale, 56 * scale);
            ctx.fillStyle = prop.color ?? '#1e3a8a';
            ctx.fillRect(-7 * scale, -28 * scale, 14 * scale, 56 * scale);
            ctx.fillStyle = '#e2e8f0';
            ctx.fillRect(-5 * scale, 15 * scale, 10 * scale, 9 * scale);
            ctx.fillStyle = '#c2410c';
            ctx.fillRect(-4 * scale, -18 * scale, 8 * scale, 26 * scale);
            ctx.restore();
        }
    }
    for (const b of blueprint.buildings) {
        if (drawActualRoof(ctx,b.id,worldToMapPx,scale)) continue;
        const [bx, by] = worldToMapPx(b.x, b.z);
        const bw = b.w * scale;
        const bd = b.d * scale;
        const shadowOff = Math.min(18, b.h * 0.09);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.44)';
        ctx.fillRect(bx - bw / 2 + shadowOff, by - bd / 2 + shadowOff * 0.85, bw, bd);
        ctx.fillStyle = b.h >= TALL_BUILDING_M ? '#657b91' : '#43576b';
        ctx.fillRect(bx - bw / 2, by - bd / 2, bw, bd);
        if (b.hasSetback) {
            ctx.fillStyle = '#75899a';
            ctx.fillRect(bx - bw * 0.34, by - bd * 0.34, bw * 0.68, bd * 0.68);
        }
        else if (b.hasRooftopUnit) {
            ctx.fillStyle = 'rgba(255,255,255,0.16)';
            ctx.fillRect(bx - bw * 0.2, by - bd * 0.18, bw * 0.3, bd * 0.25);
        }
        if (b.h < 20) {
            ctx.fillStyle = 'rgba(15, 23, 42, 0.18)';
            ctx.fillRect(bx - bw / 2, by - bd / 2, bw, bd);
        }
        else if (b.h >= TALL_BUILDING_M) {
            ctx.strokeStyle = `rgba(226, 232, 240, ${0.35 + buildingHeightT(b.h) * 0.4})`;
            ctx.lineWidth = 1.1;
            ctx.strokeRect(bx - bw / 2, by - bd / 2, bw, bd);
        }
    }
    for (const lot of CIVIC_LOTS) {
        if (lot.kind !== 'park' && drawActualRoof(ctx,lot.id,worldToMapPx,scale)) continue;
        const [lx, ly] = worldToMapPx(lot.blockX, lot.blockZ);
        const lw = lot.width * scale;
        const ld = lot.depth * scale;
        ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
        ctx.fillRect(lx - lw / 2 + 2, ly - ld / 2 + 2, lw, ld);
        ctx.fillStyle = lot.kind === 'park' ? '#366b43' : '#576d80';
        ctx.fillRect(lx - lw / 2, ly - ld / 2, lw, ld);
    }
    for (const fac of CITY_FACILITIES) {
        if (fac.isBuildingShell)
            continue;
        const [fx, fy] = worldToMapPx(fac.x, fac.z);
        const fw = fac.w * scale;
        const fd = fac.d * scale;

        if (fac.subType === 'park' ||
            fac.subType === 'garden' ||
            fac.subType === 'playground' ||
            fac.subType === 'cemetery') {
            ctx.fillStyle = fac.subType === 'cemetery' ? '#36533a' : '#366b43';
            ctx.fillRect(fx - fw / 2, fy - fd / 2, fw, fd);
            continue;
        }
        if (fac.subType === 'residential-street' || fac.subType === 'viewpoint') {
            ctx.fillStyle = fac.subType === 'viewpoint' ? '#78350f' : '#2e5c3e';
            ctx.fillRect(fx - fw / 2, fy - fd / 2, fw, fd);
            continue;
        }
        if (fac.subType === 'amusement-park') {
            ctx.fillStyle = '#3b0764';
            ctx.fillRect(fx - fw / 2, fy - fd / 2, fw, fd);
            ctx.strokeStyle = '#facc15';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.arc(fx, fy, Math.min(fw, fd) * 0.34, 0, Math.PI * 2);
            ctx.stroke();
            continue;
        }
        if (fac.subType === 'water-treatment' || fac.subType === 'swimming-pool') {
            ctx.fillStyle = '#64748b';
            ctx.fillRect(fx - fw / 2, fy - fd / 2, fw, fd);
            ctx.fillStyle = '#1491b2';
            ctx.fillRect(fx - fw * 0.36, fy - fd * 0.28, fw * 0.72, fd * 0.56);
            continue;
        }
        if (fac.subType === 'airport') {
            ctx.fillStyle = '#1f2937';
            ctx.fillRect(fx - fw / 2, fy - fd / 2, fw, fd);
            ctx.strokeStyle = '#e2e8f0';
            ctx.lineWidth = 1.4;
            ctx.setLineDash([4, 4]);
            ctx.beginPath();
            ctx.moveTo(fx - fw * 0.44, fy);
            ctx.lineTo(fx + fw * 0.44, fy);
            ctx.stroke();
            ctx.setLineDash([]);
            continue;
        }
        if(drawActualRoof(ctx,fac.id,worldToMapPx,scale)) continue;
        ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
        ctx.fillRect(fx - fw / 2 + 2, fy - fd / 2 + 2, fw, fd);
        ctx.fillStyle = '#4e6375';
        ctx.fillRect(fx - fw / 2, fy - fd / 2, fw, fd);
        ctx.strokeStyle = '#607887';
        ctx.lineWidth = 1;
        ctx.strokeRect(fx - fw / 2, fy - fd / 2, fw, fd);
    }
    for (const lm of BUILDING_DESTINATIONS) {
        if (drawActualRoof(ctx,lm.id,worldToMapPx,scale)) continue;
        const [lx, ly] = worldToMapPx(lm.position[0], lm.position[2]);
        const lw = lm.size[0] * scale;
        const ld = lm.size[2] * scale;
        const sh = Math.min(24, lm.size[1] * 0.1);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
        ctx.fillRect(lx - lw / 2 + sh, ly - ld / 2 + sh * 0.85, lw, ld);
        ctx.fillStyle = '#3b4e66';
        ctx.fillRect(lx - lw / 2, ly - ld / 2, lw, ld);
        ctx.strokeStyle = '#89a5b8';
        ctx.lineWidth = 2;
        ctx.strokeRect(lx - lw / 2, ly - ld / 2, lw, ld);
        if (lm.id === 'personal-hq') {
            ctx.strokeStyle = '#ffc23a';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(lx, ly, lw * 0.24, 0, Math.PI * 2);
            ctx.stroke();
            ctx.fillStyle = '#f8fafc';
            ctx.font = 'bold 16px sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('H', lx, ly);
        }
        else if (lm.exteriorStyle === 'innovation-campus') {
            ctx.fillStyle = '#e2e8f0';
            ctx.beginPath();
            ctx.arc(lx, ly, lw * 0.28, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#64748b';
            ctx.lineWidth = 1.5;
            ctx.stroke();
        }
    }
    {
        const [hx, hy] = worldToMapPx(240, 474);
        const hr = Math.max(7, 9 * scale);
        ctx.fillStyle = '#141e2e';
        ctx.beginPath();
        ctx.arc(hx, hy, hr, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#22d3ee';
        ctx.lineWidth = 1.8;
        ctx.stroke();
        ctx.fillStyle = '#ffc23a';
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('H', hx, hy);
        const [tx, ty] = worldToMapPx(-120, 474);
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(tx, ty, hr, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 1.8;
        ctx.stroke();
        ctx.fillStyle = '#f8fafc';
        ctx.fillText('T', tx, ty);
    }
    for (const prop of blueprint.props) {
        const [px, py] = worldToMapPx(prop.x, prop.z);
        if (prop.kind === 'palm' || prop.kind === 'oak') {
            ctx.fillStyle = prop.kind === 'palm' ? 'rgba(61, 137, 102, 0.68)' : 'rgba(49, 113, 82, 0.72)';
            ctx.beginPath();
            ctx.arc(px, py, prop.kind === 'palm' ? 2.6 : 3.2, 0, Math.PI * 2);
            ctx.fill();
        }
        else if (prop.kind === 'container') {
            ctx.fillStyle = prop.color ?? '#c2410c';
            ctx.fillRect(px - 6, py - 2, 12, 4);
        }
        else if (prop.kind === 'boat') {
            ctx.fillStyle = '#f8fafc';
            ctx.fillRect(px - 3, py - 7, 6, 14);
        }
    }
    drawExpansionLabels(ctx, scale);
    drawNorthArrow(ctx);
    cachedMapCanvas = canvas;
    return canvas;
}




