import { useMemo } from 'react';
import * as THREE from 'three';
import type { CivicKind, CivicLot } from '../config/civicLots';
import { PoliceStationExterior } from './PoliceStationExterior';
import { FireStationExterior } from './FireStationExterior';
import { LakesideParkLandscape, PatioTableSet } from './ExteriorDetails';
import { FacadeWindowBands, IlluminatedDoorway } from './facilityDoorways';
import { EvChargingKioskModel, FittedBuildingGltfModel, ModernBusShelterModel, getFittedBuildingMetrics, type BuildingGlbKey } from './CityGltfModels';
const matCache = new Map<string, THREE.MeshStandardMaterial>();
function mat(color: string, roughness = 0.8, metalness = 0, emissive?: string, opacity?: number, emissiveIntensity = 0.4): THREE.MeshStandardMaterial {
    const key = `${color}|${roughness}|${metalness}|${emissive ?? ''}|${opacity ?? 1}|${emissiveIntensity}`;
    let m = matCache.get(key);
    if (!m) {
        m = new THREE.MeshStandardMaterial({
            color,
            roughness,
            metalness,
            emissive: emissive ?? '#000000',
            emissiveIntensity: emissive ? emissiveIntensity : 0,
            transparent: opacity !== undefined && opacity < 1,
            opacity: opacity ?? 1,
        });
        matCache.set(key, m);
    }
    return m;
}
const GLASS = mat('#223447', 0.12, 0.38, '#9ec5e8', 0.88, 0.18);
const TRIM = mat('#3b4250', 0.5, 0.2);
const ASPHALT = mat('#2a2e35', 0.95);
const PAINT = mat('#e8e6df', 0.9);
const SLATE_MAT = mat('#1e293b', 0.55, 0.25);
const CONCRETE = mat('#b7b3a8', 0.9);
interface Box {
    x: number;
    y: number;
    z: number;
    w: number;
    h: number;
    d: number;
    m: THREE.Material;
    rx?: number;
}
interface Cyl {
    x: number;
    y: number;
    z: number;
    r: number;
    h: number;
    m: THREE.Material;
    seg?: number;
}
function Boxes({ items }: {
    items: Box[];
}) {
    return (<>
      {items.map((b, i) => (<mesh key={i} position={[b.x, b.y, b.z]} rotation={[b.rx ?? 0, 0, 0]} castShadow receiveShadow material={b.m}>
          <boxGeometry args={[b.w, b.h, b.d]}/>
        </mesh>))}
    </>);
}
function Cylinders({ items }: {
    items: Cyl[];
}) {
    return (<>
      {items.map((c, i) => (<mesh key={i} position={[c.x, c.y, c.z]} castShadow material={c.m}>
          <cylinderGeometry args={[c.r, c.r, c.h, c.seg ?? 16]}/>
        </mesh>))}
    </>);
}
function Sign({ x, y, z, w, h, text, bg, fg }: {
    x: number;
    y: number;
    z: number;
    w: number;
    h: number;
    text: string;
    bg: string;
    fg: string;
}) {
    const tex = useMemo(() => {
        const c = document.createElement('canvas');
        c.width = 1024;
        c.height = Math.round(1024 * (h / w));
        const ctx = c.getContext('2d');
        if (ctx) {
            ctx.fillStyle = bg;
            ctx.fillRect(0, 0, c.width, c.height);
            ctx.fillStyle = fg;
            ctx.font = `700 ${Math.round(c.height * 0.5)}px "Oswald", "Arial Narrow", sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(text, c.width / 2, c.height / 2 + 4);
        }
        const t = new THREE.CanvasTexture(c);
        t.colorSpace = THREE.SRGBColorSpace;
        return t;
    }, [text, bg, fg, w, h]);
    return (<mesh position={[x, y, z]} rotation={[0, Math.PI, 0]}>
      <planeGeometry args={[w, h]}/>
      <meshStandardMaterial map={tex} emissive={fg} emissiveMap={tex} emissiveIntensity={0.45}/>
    </mesh>);
}
function Apron({ lot }: {
    lot: CivicLot;
}) {
    const frontZ = lot.blockZ - lot.depth / 2;
    return (<group>
      <mesh position={[lot.blockX, 0.02, frontZ - 14]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={ASPHALT}>
        <planeGeometry args={[lot.width + 14, 26]}/>
      </mesh>
      {Array.from({ length: 9 }, (_, i) => (<mesh key={i} position={[lot.blockX - lot.width / 2 + 4 + i * 5.6, 0.03, frontZ - 14]} rotation={[-Math.PI / 2, 0, 0]} material={PAINT}>
          <planeGeometry args={[0.14, 20]}/>
        </mesh>))}
    </group>);
}
function Body({ lot, h, color, roof = 'flat' }: {
    lot: CivicLot;
    h: number;
    color: string;
    roof?: 'flat' | 'parapet';
}) {
    const m = mat(color, 0.82);
    return (<group>
      <mesh position={[lot.blockX, h / 2, lot.blockZ]} castShadow receiveShadow material={m}>
        <boxGeometry args={[lot.width, h, lot.depth]}/>
      </mesh>
      {roof === 'parapet' && (<mesh position={[lot.blockX, h + 0.3, lot.blockZ]} castShadow material={TRIM}>
          <boxGeometry args={[lot.width + 0.6, 0.6, lot.depth + 0.6]}/>
        </mesh>)}
    </group>);
}
function Storefront({ lot, y = 2.4, h = 3.6 }: {
    lot: CivicLot;
    y?: number;
    h?: number;
}) {
    const frontZ = lot.blockZ - lot.depth / 2;
    return (<mesh position={[lot.blockX, y, frontZ - 0.05]} rotation={[0, Math.PI, 0]} material={GLASS}>
      <planeGeometry args={[lot.width - 6, h]}/>
    </mesh>);
}
function FittedCivicShell({ lot, modelKey, h, signText, signBg, signFg, signW, signH, }: {
    lot: CivicLot;
    modelKey: BuildingGlbKey;
    h: number;
    signText: string;
    signBg: string;
    signFg: string;
    signW: number;
    signH: number;
}) {
    const fitW = lot.width - 0.5;
    const fitD = lot.depth - 0.5;
    const metrics = getFittedBuildingMetrics(modelKey, fitW, h, fitD);
    return (<>
      <FittedBuildingGltfModel modelKey={modelKey} targetW={fitW} targetH={h} targetD={fitD} position={[lot.blockX, 0.02, lot.blockZ]} rotationY={Math.PI}/>
      <Sign x={lot.blockX} y={metrics.signY} z={lot.blockZ - metrics.signZ - 0.05} w={Math.min(signW, fitW - 4)} h={signH} text={signText} bg={signBg} fg={signFg}/>
    </>);
}

function ShellFor({ lot }: {
    lot: CivicLot;
}) {
    const x = lot.blockX;
    const z = lot.blockZ;
    const frontZ = z - lot.depth / 2;
    const kind: CivicKind = lot.kind;
    switch (kind) {
        case 'hospital': {
            const hospMetrics = getFittedBuildingMetrics('medical-hospital', lot.width - 0.5, 15, lot.depth - 0.5);
            return (<group>
          <Apron lot={lot}/>
          <FittedCivicShell lot={lot} modelKey="medical-hospital" h={15} signText="HOSPITAL" signBg="#ffffff" signFg="#c62828" signW={16} signH={2.2}/>
          <Sign x={x + 15} y={5.1} z={z - hospMetrics.signZ - 0.05} w={5.4} h={1.2} text="EMERGENCY" bg="#c62828" fg="#ffffff"/>
        </group>);
        }
        case 'police-station':
            return (<group>
          <Apron lot={lot}/>
          <PoliceStationExterior lot={lot}/>
        </group>);
        case 'fire-station':
            return (<group>
          <Apron lot={lot}/>
          <FireStationExterior lot={lot}/>
        </group>);
        case 'restaurant':
            return (<group>
          <Apron lot={lot}/>
          <FittedCivicShell lot={lot} modelKey="dining-bistro" h={9.5} signText="HARBOR KITCHEN" signBg="#1c1917" signFg="#fbbf24" signW={16} signH={1.9}/>
          <Boxes items={[{ x, y: 0.06, z: frontZ - 4.2, w: lot.width - 4, h: 0.12, d: 8.2, m: mat('#8b6b4a', 0.78) }]}/>
          {[-14, -7.5, 7.5, 14].map((tx) => (<PatioTableSet key={tx} x={x + tx} y={0.12} z={frontZ - 5.2} umbrellaColor="#9a3412"/>))}
        </group>);
        case 'cafe':
            return (<group>
          <Apron lot={lot}/>
          <FittedCivicShell lot={lot} modelKey="dining-bistro" h={8.5} signText="CORNER COFFEE" signBg="#052e16" signFg="#fde68a" signW={15} signH={1.8}/>
          {[-12, -6, 6, 12].map((tx) => (<PatioTableSet key={tx} x={x + tx} y={0.04} z={frontZ - 4.8} umbrellaColor="#14532d"/>))}
        </group>);
        case 'shopping-mall':
            return (<group>
          <Apron lot={lot}/>
          <FittedCivicShell lot={lot} modelKey="grand-mall" h={16} signText="RIVERSIDE MALL" signBg="#0d1b2a" signFg="#f6c343" signW={20} signH={2.4}/>
        </group>);
        case 'school':
            return (<group>
          <Apron lot={lot}/>
          <FittedCivicShell lot={lot} modelKey="civic-classical" h={13} signText="MAPLE SCHOOL" signBg="#1e293b" signFg="#fde047" signW={14} signH={1.8}/>
          <Cylinders items={[{ x: x + 22, y: 7, z: frontZ - 3, r: 0.1, h: 14, m: PAINT }]}/>
        </group>);
        case 'apartments':
            return (<group>
          <Apron lot={lot}/>
          <FittedCivicShell lot={lot} modelKey="hotel-midrise" h={18} signText="SKYVIEW RESIDENCES" signBg="#0f172a" signFg="#f59e0b" signW={16} signH={1.8}/>
        </group>);
        case 'hotel':
            return (<group>
          <Apron lot={lot}/>
          <FittedCivicShell lot={lot} modelKey="hotel-midrise" h={22} signText="BAYVIEW GRAND HOTEL" signBg="#1d2a36" signFg="#f6c343" signW={18} signH={2.0}/>
        </group>);
        case 'office':
            return (<group>
          <Apron lot={lot}/>
          <FittedCivicShell lot={lot} modelKey="skyline-tower" h={28} signText="MERIDIAN OFFICE TOWER" signBg="#0d1b2a" signFg="#eef2f8" signW={18} signH={2.0}/>
        </group>);
        case 'bank':
            return (<group>
          <Apron lot={lot}/>
          <FittedCivicShell lot={lot} modelKey="civic-classical" h={12} signText="FIRST CIVIC BANK" signBg="#14202c" signFg="#e9d28a" signW={16} signH={2.0}/>
          <Boxes items={[{ x: x - 16, y: 1.35, z: frontZ - 0.55, w: 2.4, h: 2.7, d: 1.1, m: SLATE_MAT }]}/>
          <Sign x={x - 16} y={2.4} z={frontZ - 1.15} w={1.8} h={0.65} text="24H ATM" bg="#064e3b" fg="#4ade80"/>
        </group>);
        case 'petrol-station': {
            const canopyZ = frontZ - 9;
            return (<group>
          <Apron lot={lot}/>
          <Boxes items={[
                    { x, y: 5.4, z: canopyZ, w: 30, h: 0.6, d: 12, m: mat('#e7e9ec', 0.5) },
                    { x: x - 11, y: 2.7, z: canopyZ - 0.2, w: 0.5, h: 5.4, d: 0.5, m: TRIM },
                    { x: x + 11, y: 2.7, z: canopyZ - 0.2, w: 0.5, h: 5.4, d: 0.5, m: TRIM },
                    { x: x, y: 1.1, z: canopyZ, w: 3, h: 1.6, d: 1, m: mat('#c62828') },
                    { x: x + 22, y: 4, z: frontZ + 4, w: 1.2, h: 8, d: 1.2, m: TRIM },
                ]}/>
          <EvChargingKioskModel position={[x - 6, 0.02, canopyZ]} rotation={[0, Math.PI, 0]} scale={0.84}/>
          <EvChargingKioskModel position={[x + 6, 0.02, canopyZ]} rotation={[0, Math.PI, 0]} scale={0.84}/>
          <Sign x={x + 22} y={7.6} z={frontZ + 3.4} w={6} h={2.6} text="FUEL · $3.49" bg="#c62828" fg="#ffffff"/>
          <FittedCivicShell lot={lot} modelKey="boutique-retail" h={6.5} signText="QUICK FUEL MINI-MART" signBg="#0f172a" signFg="#facc15" signW={14} signH={1.2}/>
        </group>);
        }
        case 'park':
            return (<LakesideParkLandscape x={x} z={z} w={lot.width} d={lot.depth}/>);
        case 'bus-stop':
            return (<group>
          <Apron lot={lot}/>
          <Boxes items={[
                    { x, y: 0.12, z: frontZ - 2.6, w: 14.5, h: 0.18, d: 5.2, m: CONCRETE },
                    { x, y: 0.22, z: frontZ - 5.0, w: 14.5, h: 0.04, d: 0.45, m: mat('#facc15', 0.65) },
                ]}/>
          <ModernBusShelterModel position={[x, 0.21, frontZ - 2.2]} rotation={[0, Math.PI, 0]} scale={1.35}/>
          <Sign x={x} y={4.2} z={frontZ - 3.92} w={9.6} h={0.85} text="CENTRAL BUS STOP · EXPRESS & LOCAL" bg="#1e293b" fg="#fde047"/>
        </group>);
        case 'railway-station':
            return (<group>
          <Apron lot={lot}/>
          <FittedCivicShell lot={lot} modelKey="transit-station" h={12.5} signText={lot.id === 'fac-metro-interchange' ? 'FREECITY TRAIN INTERCHANGE' : 'UNION RAIL STATION'} signBg="#0f172a" signFg="#22d3ee" signW={18} signH={2.0}/>
        </group>);
        case 'nightclub': {
            const neonMagenta = mat('#ff2d95', 0.22, 0.25, '#ff2d95', undefined, 2.4);
            const neonCyan = mat('#38bdf8', 0.22, 0.25, '#38bdf8', undefined, 2.0);
            const neonViolet = mat('#8b5cf6', 0.22, 0.25, '#8b5cf6', undefined, 1.8);
            const goldTrim = mat('#e8c88a', 0.28, 0.82, '#f5c86b', undefined, 0.55);
            const bulb = mat('#fff3c4', 0.2, 0.1, '#ffd166', undefined, 3.2);
            const redCarpet = mat('#6b0f1f', 0.92, 0.02);
            const rope = mat('#4a0b1d', 0.85, 0.02);
            const clubWall = mat('#28233c', 0.45, 0.26);
            const roofDeck = mat('#342e4d', 0.52, 0.24);
            const darkMetal = mat('#1d2230', 0.4, 0.5);
            const southWallZ = z + lot.depth / 2;
            const marqueeBulbs = Array.from({ length: 13 }, (_, i) => -14.4 + i * 2.4);
            const ropePosts = [frontZ - 4.2, frontZ - 8.0, frontZ - 11.8];
            return (<group>
          <Apron lot={lot}/>
          <Body lot={lot} h={11.5} color="#262138" roof="parapet"/>
          <Storefront lot={lot} y={2.8} h={4.4}/>
          <FacadeWindowBands width={lot.width} height={11.5} x={x} z={southWallZ + 0.06} startY={5.6} floorSpacing={3.6} maxFloors={2} accent="#ff2d95"/>
          <FacadeWindowBands width={lot.depth} height={11.5} x={x + lot.width * 0.5 + 0.06} z={z} startY={5.6} floorSpacing={3.6} maxFloors={2} accent="#38bdf8" rotationY={Math.PI * 0.5}/>
          <FacadeWindowBands width={lot.depth} height={11.5} x={x - lot.width * 0.5 - 0.06} z={z} startY={5.6} floorSpacing={3.6} maxFloors={2} accent="#8b5cf6" rotationY={-Math.PI * 0.5}/>

          
          <Boxes items={[
                    { x, y: 5.05, z: frontZ - 3.4, w: 27, h: 0.55, d: 6.4, m: clubWall },
                    { x, y: 4.74, z: frontZ - 6.55, w: 27.2, h: 0.16, d: 0.28, m: goldTrim },
                    { x, y: 5.36, z: frontZ - 6.55, w: 27.2, h: 0.12, d: 0.24, m: neonMagenta },
                    { x: x - 13.4, y: 4.4, z: frontZ - 3.4, w: 0.22, h: 1.9, d: 0.22, m: goldTrim },
                    { x: x + 13.4, y: 4.4, z: frontZ - 3.4, w: 0.22, h: 1.9, d: 0.22, m: goldTrim },
                    { x, y: 0.05, z: frontZ - 6.6, w: 6.4, h: 0.06, d: 12.6, m: redCarpet },
                    { x: x - 3.4, y: 0.07, z: frontZ - 6.6, w: 0.14, h: 0.07, d: 12.6, m: goldTrim },
                    { x: x + 3.4, y: 0.07, z: frontZ - 6.6, w: 0.14, h: 0.07, d: 12.6, m: goldTrim },
                    { x: x - 7.0, y: 2.55, z: frontZ - 0.45, w: 0.4, h: 5.1, d: 0.4, m: goldTrim },
                    { x: x + 7.0, y: 2.55, z: frontZ - 0.45, w: 0.4, h: 5.1, d: 0.4, m: goldTrim },
                    { x, y: 5.15, z: frontZ - 0.45, w: 14.4, h: 0.34, d: 0.4, m: goldTrim },
                    { x, y: 2.45, z: frontZ - 0.42, w: 13.4, h: 4.6, d: 0.12, m: GLASS },
                    { x: x - 22, y: 6.1, z: frontZ - 0.18, w: 0.42, h: 10.6, d: 0.3, m: neonCyan },
                    { x: x - 16, y: 6.1, z: frontZ - 0.18, w: 0.42, h: 10.6, d: 0.3, m: neonViolet },
                    { x: x + 16, y: 6.1, z: frontZ - 0.18, w: 0.42, h: 10.6, d: 0.3, m: neonMagenta },
                    { x: x + 22, y: 6.1, z: frontZ - 0.18, w: 0.42, h: 10.6, d: 0.3, m: neonCyan },
                    { x: x - 22, y: 6.1, z: southWallZ + 0.14, w: 0.42, h: 10.6, d: 0.3, m: neonMagenta },
                    { x: x - 12, y: 6.1, z: southWallZ + 0.14, w: 0.42, h: 10.6, d: 0.3, m: neonCyan },
                    { x: x + 12, y: 6.1, z: southWallZ + 0.14, w: 0.42, h: 10.6, d: 0.3, m: neonCyan },
                    { x: x + 22, y: 6.1, z: southWallZ + 0.14, w: 0.42, h: 10.6, d: 0.3, m: neonMagenta },
                    { x, y: 11.62, z: frontZ - 0.22, w: lot.width + 0.6, h: 0.32, d: 0.34, m: neonMagenta },
                    { x, y: 11.62, z: southWallZ + 0.22, w: lot.width + 0.6, h: 0.32, d: 0.34, m: neonMagenta },
                    { x: x - lot.width / 2 - 0.2, y: 11.1, z, w: 0.32, h: 0.32, d: lot.depth - 1, m: neonCyan },
                    { x: x + lot.width / 2 + 0.2, y: 11.1, z, w: 0.32, h: 0.32, d: lot.depth - 1, m: neonCyan },
                    ...ropePosts.slice(0, -1).map((pz) => ({
                        x: x - 3.6,
                        y: 0.98,
                        z: pz - 1.9,
                        w: 0.07,
                        h: 0.07,
                        d: 3.7,
                        m: rope,
                    })),
                    ...ropePosts.slice(0, -1).map((pz) => ({
                        x: x + 3.6,
                        y: 0.98,
                        z: pz - 1.9,
                        w: 0.07,
                        h: 0.07,
                        d: 3.7,
                        m: rope,
                    })),
                    ...marqueeBulbs.map((bx) => ({
                        x: x + bx,
                        y: 4.62,
                        z: frontZ - 6.72,
                        w: 0.17,
                        h: 0.17,
                        d: 0.17,
                        m: bulb,
                    })),
                    { x, y: 13.75, z: z + 2, w: 38, h: 4.2, d: 22, m: roofDeck },
                    { x, y: 15.95, z: z + 2, w: 38.6, h: 0.28, d: 22.6, m: neonCyan },
                    { x, y: 12.9, z: z - 8.8, w: 38, h: 1.5, d: 0.25, m: GLASS },
                    { x, y: 12.9, z: z + 13.06, w: 34, h: 2.2, d: 0.25, m: neonViolet },
                    { x: x - 16, y: 13.7, z: z - 9.2, w: 0.7, h: 4.4, d: 0.7, m: goldTrim },
                    { x: x + 16, y: 13.7, z: z - 9.2, w: 0.7, h: 4.4, d: 0.7, m: goldTrim },
                    ...[-15, -9, -3, 3, 9, 15].map((px) => ({
                        x: x + px,
                        y: 16.2,
                        z: z + 2,
                        w: 0.34,
                        h: 0.14,
                        d: 22.2,
                        m: goldTrim,
                    })),
                    { x: x - 9.6, y: 0.85, z: frontZ - 1.4, w: 1.1, h: 1.7, d: 0.9, m: darkMetal },
                    { x: x + 9.6, y: 0.85, z: frontZ - 1.4, w: 1.1, h: 1.7, d: 0.9, m: darkMetal },
                ]}/>

          <Cylinders items={[
                    ...ropePosts.flatMap((pz) => [
                        { x: x - 3.6, y: 0.55, z: pz, r: 0.075, h: 1.1, m: goldTrim, seg: 10 },
                        { x: x + 3.6, y: 0.55, z: pz, r: 0.075, h: 1.1, m: goldTrim, seg: 10 },
                    ]),
                    { x: x - 12.6, y: 12.25, z: z - 9.6, r: 0.85, h: 0.9, m: darkMetal, seg: 14 },
                    { x: x + 12.6, y: 12.25, z: z - 9.6, r: 0.85, h: 0.9, m: darkMetal, seg: 14 },
                ]}/>

          <IlluminatedDoorway width={4.8} height={3.5} x={x} z={frontZ - 0.45} accent="#ff2d95" withCanopy={false} rotationY={Math.PI}/>
          <Sign x={x} y={9.35} z={frontZ - 0.3} w={36} h={3.4} text="MIDNIGHT LOUNGE" bg="#08050e" fg="#f5c86b"/>
          <Sign x={x} y={6.55} z={frontZ - 0.32} w={24} h={1.25} text="WHERE EVERY NIGHT BECOMES A STORY" bg="#0a0612" fg="#e879f9"/>
          <Sign x={x} y={3.9} z={frontZ - 6.66} w={11} h={0.95} text="VIP ENTRANCE" bg="#0a0612" fg="#38bdf8"/>
          <Sign x={x + 19} y={2.5} z={frontZ - 0.26} w={7} h={1.2} text="OPEN TILL 4 AM" bg="#0a0612" fg="#f5c86b"/>
        </group>);
        }
        case 'parking-garage': {
            const levels = 5;
            return (<group>
          <Apron lot={lot}/>
          <mesh position={[x, 0.15, z]} material={ASPHALT} receiveShadow>
            <boxGeometry args={[lot.width - 4, 0.3, lot.depth - 4]}/>
          </mesh>
          {Array.from({ length: levels }, (_, i) => {
                    const ly = (i + 1) * 3.2;
                    return (<group key={i}>
                <Boxes items={[
                            { x, y: ly - 0.18, z, w: lot.width - 5, h: 0.38, d: lot.depth - 5, m: CONCRETE },
                            { x, y: ly + 0.45, z: z - (lot.depth - 5.4) / 2, w: lot.width - 5, h: 1.0, d: 0.45, m: mat('#c8c4b8', 0.85) },
                            { x, y: ly + 0.45, z: z + (lot.depth - 5.4) / 2, w: lot.width - 5, h: 1.0, d: 0.45, m: mat('#c8c4b8', 0.85) },
                        ]}/>
              </group>);
                })}
          <Boxes items={[
                    { x: x - lot.width / 2 + 2.8, y: 8.4, z, w: 0.9, h: 16.8, d: lot.depth - 5, m: TRIM },
                    { x: x + lot.width / 2 - 2.8, y: 8.4, z, w: 0.9, h: 16.8, d: lot.depth - 5, m: TRIM },
                    { x: x - lot.width / 2 + 2.8, y: 8.5, z: z - lot.depth / 2 + 2.8, w: 1.4, h: 17, d: 1.4, m: TRIM },
                    { x: x + lot.width / 2 - 2.8, y: 8.5, z: z - lot.depth / 2 + 2.8, w: 1.4, h: 17, d: 1.4, m: TRIM },
                    { x: x - lot.width / 2 + 2.8, y: 8.5, z: z + lot.depth / 2 - 2.8, w: 1.4, h: 17, d: 1.4, m: TRIM },
                    { x: x + lot.width / 2 - 2.8, y: 8.5, z: z + lot.depth / 2 - 2.8, w: 1.4, h: 17, d: 1.4, m: TRIM },
                    { x: x - lot.width * 0.26, y: 9.2, z: frontZ + 5.6, w: 6.2, h: 18.4, d: 6.2, m: CONCRETE },
                    { x: x + 6.5, y: 1.6, z: z - 2, w: 4.8, h: 0.35, d: 12, rx: 0.26, m: CONCRETE },
                    { x: x + 6.5, y: 4.8, z: z - 2, w: 4.8, h: 0.35, d: 12, rx: 0.26, m: CONCRETE },
                    { x: x + 6.5, y: 8.0, z: z - 2, w: 4.8, h: 0.35, d: 12, rx: 0.26, m: CONCRETE },
                    { x: x + 4.5, y: 2.5, z: frontZ - 2.6, w: 7.4, h: 0.28, d: 0.28, m: mat('#eab308', 0.45) },
                    { x: x + 4.5, y: 1.1, z: frontZ - 4.2, w: 4.2, h: 0.14, d: 0.14, m: mat('#dc2626', 0.45) },
                    { x: x + 1.8, y: 1.35, z: frontZ - 4.2, w: 1.4, h: 2.7, d: 1.4, m: SLATE_MAT },
                ]}/>
          <IlluminatedDoorway width={3.6} height={3.2} x={x - lot.width * 0.26} z={frontZ + 2.44} accent="#38bdf8" rotationY={Math.PI}/>
          <Sign x={x} y={16.5} z={frontZ + 2.22} w={26} h={2.4} text="MARKET STREET PARKING" bg="#1d4ed8" fg="#ffffff"/>
          <Sign x={x + 4.5} y={2.5} z={frontZ - 2.76} w={6.2} h={0.6} text="MAX CLEARANCE 2.1M" bg="#111827" fg="#facc15"/>
        </group>);
        }
        case 'industrial':
            return (<group>
          <Apron lot={lot}/>
          <FittedCivicShell lot={lot} modelKey="industrial-warehouse" h={13} signText="NORTHSIDE WORKS" signBg="#18181b" signFg="#fb923c" signW={16} signH={1.8}/>
        </group>);
        default:
            return null;
    }
}
export function CivicKindShell({ lot }: {
    lot: CivicLot;
}) {
    return <ShellFor lot={lot}/>;
}
