import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { BLOCK_COORDS, getDistrictAt, ROAD_COORDS, ROAD_WIDTH, SIDEWALK_HEIGHT, SIDEWALK_OUTER, } from '../config/cityLayout';
import { useGameStore } from '../store/useGameStore';
import { clampDelta } from '../utils/frameDelta';
import { getTrafficSignalPhase } from './trafficSignals';
import { computePedestrianHazardOffset, isIntersectionOccupied } from './trafficRules';
import { liveActiveVehicle, mergedEmergencySirens, livePedestrians, livePlayer, liveTrafficPoses, MAX_LIVE_PEDESTRIANS, PED_KNOCK_TIME, } from '../vehicles/liveMotion';
import { isTalking, speakToPlayer, updateConversations } from '../social/conversationDirector';
import { updateResident } from '../social/resident';
import { computeNpcApproachPlayer, markNpcApproached, satisfyNpcHunger, updateNpcNeedsAndSchedules, } from '../social/npcState';
import { RoutineWalkers, ROUTINE_MAX_TRIP_M, accessibleCityPlaces } from './routineWalkers';
import { buildRoutines } from '../social/npcRoutines';
import { stationsFor } from './workRoster';
import { ALL_CITY_PLACES } from '../config/cityPlaces';
import { computeCrowdWeatherFactor } from '../config/citySchedule';
type PedMode = 'sidewalk' | 'block' | 'crosswalk' | 'boardwalk' | 'park';
interface PedAgent {
    id: number;
    mode: PedMode;
    bx: number;
    bz: number;
    edge: 0 | 1 | 2 | 3;
    t: number;
    roadAxis: 'x' | 'z';
    roadCoord: number;
    roadPos: number;
    roadSide: 1 | -1;
    crossAxis: 'x' | 'z';
    crossCenter: [
        number,
        number
    ];
    crossSide: 1 | -1;
    crossPos: number;
    parkCenter: [
        number,
        number
    ];
    parkRadius: number;
    parkAngle: number;
    dir: 1 | -1;
    speed: number;
    pauseTimer: number;
    shirtColor: string;
    pantsColor: string;
    skinColor: string;
    hairColor: string;
    heightScale: number;
    x: number;
    z: number;
    yaw: number;
    phase: number;
    relocateTimer: number;
}
const SHIRTS = [
    '#e2e8f0', '#ef4444', '#2563eb', '#f59e0b', '#10b981', '#8b5cf6', '#ec4899', '#334155',
    '#06b6d4', '#f97316', '#a3e635', '#fb7185', '#38bdf8', '#a78bfa', '#fbbf24', '#64748b',
];
const PANTS = ['#1e293b', '#334155', '#475569', '#57534e', '#292524', '#1c1917'];
const SKINS = ['#d6a587', '#c68b6e', '#a67153', '#e8c4a8', '#8d5a3c', '#f0d5b8'];
const HAIRS = ['#1c1917', '#3b2416', '#5c3a21', '#92400e', '#ca8a04', '#94a3b8', '#111827'];
const MAX_PEDS = 210;
function isRoutineIndex(i: number): boolean {
    return (i >= 33 && i < 66) || (i >= 100 && i < MAX_PEDS);
}
const LEG_L = new THREE.Vector3(-0.08, 0.41, 0);
const LEG_R = new THREE.Vector3(0.08, 0.41, 0);
const ARM_L = new THREE.Vector3(-0.23, 1.12, 0);
const ARM_R = new THREE.Vector3(0.23, 1.12, 0);
const TORSO = new THREE.Vector3(0, 1.12, 0);
const HEAD = new THREE.Vector3(0, 1.495, 0);
const HAIR = new THREE.Vector3(0, 1.6, -0.01);
const EYE_L_REL = new THREE.Vector3(-0.045, 0.035, 0.1);
const EYE_R_REL = new THREE.Vector3(0.045, 0.035, 0.1);
const MOUTH_REL = new THREE.Vector3(0, -0.045, 0.1);
const BAG_REL = new THREE.Vector3(0.24, 0.68, 0.08);
const UP = new THREE.Vector3(0, 1, 0);
const X_AXIS = new THREE.Vector3(1, 0, 0);
const ONE = new THREE.Vector3(1, 1, 1);
const EW_ROADS = ROAD_COORDS.filter((r) => r <= 420);
const GRID_BLOCKS: [
    number,
    number
][] = [];
for (const bx of BLOCK_COORDS) {
    for (const bz of BLOCK_COORDS) {
        if (bz <= 400)
            GRID_BLOCKS.push([bx, bz]);
    }
}
const PARK_CENTERS: {
    center: [
        number,
        number
    ];
    minR: number;
    maxR: number;
}[] = [
    { center: [-120, 120], minR: 13, maxR: 25 },
    { center: [240, 360], minR: 13, maxR: 25 },
    { center: [-360, 120], minR: 30, maxR: 37 },
    { center: [-360, -360], minR: 30, maxR: 37 },
];
const SIDEWALK_CURB_LANE = ROAD_WIDTH * 0.5 + 1.9;
const BLOCK_PERIMETER_OFFSET = SIDEWALK_OUTER - 2.2;
const CROSSWALK_OFFSET = 9.4;
const CROSSWALK_HALF_SPAN = ROAD_WIDTH * 0.5 + 1.4;
function createRng(s: number) {
    let seed = s >>> 0;
    return () => {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        return seed / 4294967296;
    };
}
function nearestFrom(arr: readonly number[], v: number): number {
    let best = arr[0];
    let bestD = Math.abs(arr[0] - v);
    for (let i = 1; i < arr.length; i++) {
        const d = Math.abs(arr[i] - v);
        if (d < bestD) {
            bestD = d;
            best = arr[i];
        }
    }
    return best;
}
export function PedestrianSystem() {
    const activeInteriorId = useGameStore((s) => s.activeInteriorId);
    const quality = useGameStore((s) => s.quality);
    const shadowsEnabled = useGameStore((s) => s.shadowsEnabled);
    const introPlaying = useGameStore((s) => s.introPlaying);
    const prevSlotsRef = useRef<Int16Array>(new Int16Array(MAX_PEDS).fill(-1));
    const prevCountRef = useRef<number>(-1);
    const legLRef = useRef<THREE.InstancedMesh>(null);
    const legRRef = useRef<THREE.InstancedMesh>(null);
    const armLRef = useRef<THREE.InstancedMesh>(null);
    const armRRef = useRef<THREE.InstancedMesh>(null);
    const torsoRef = useRef<THREE.InstancedMesh>(null);
    const headRef = useRef<THREE.InstancedMesh>(null);
    const hairRef = useRef<THREE.InstancedMesh>(null);
    const eyeLRef = useRef<THREE.InstancedMesh>(null);
    const eyeRRef = useRef<THREE.InstancedMesh>(null);
    const mouthRef = useRef<THREE.InstancedMesh>(null);
    const bagRef = useRef<THREE.InstancedMesh>(null);
    const pedCount = Math.min(MAX_LIVE_PEDESTRIANS, quality === 'LOW' ? 90 : quality === 'MEDIUM' ? 145 : MAX_PEDS);
    const peds = useMemo<PedAgent[]>(() => {
        const rnd = createRng(9944);
        const out: PedAgent[] = [];
        for (let i = 0; i < MAX_PEDS; i++) {
            const inDowntownCluster = i < 36;
            const inMidtownSuburbs = i >= 36 && i < 66;
            const onBoardwalk = i >= 66 && i < 84;
            const inPark = i >= 84 && i < 100;
            let mode: PedMode = 'sidewalk';
            if (onBoardwalk)
                mode = 'boardwalk';
            else if (inPark)
                mode = 'park';
            else if (i > 0) {
                const roll = rnd();
                if (roll < 0.48)
                    mode = 'sidewalk';
                else if (roll < 0.78)
                    mode = 'block';
                else
                    mode = 'crosswalk';
            }
            let bx = 0;
            let bz = 0;
            if (inDowntownCluster) {
                const dtCoords = [-120, 0, 120];
                bx = dtCoords[Math.floor(rnd() * dtCoords.length)];
                bz = dtCoords[Math.floor(rnd() * dtCoords.length)];
            }
            else if (inMidtownSuburbs) {
                const westX = [-480, -360, -240];
                const westZ = [-480, -360, -240, -120, 0, 120, 240, 360];
                bx = westX[Math.floor(rnd() * westX.length)];
                bz = westZ[Math.floor(rnd() * westZ.length)];
            }
            else {
                const pair = GRID_BLOCKS[Math.floor(rnd() * GRID_BLOCKS.length)];
                bx = pair[0];
                bz = pair[1];
            }
            const roadAxis: 'x' | 'z' = i === 0 ? 'x' : rnd() < 0.5 ? 'x' : 'z';
            let roadCoord: number;
            let roadPos: number;
            if (i === 0) {
                roadCoord = 60;
                roadPos = 4;
            }
            else if (inDowntownCluster) {
                const dtRoads = [-60, 60, 180];
                roadCoord = dtRoads[Math.floor(rnd() * dtRoads.length)];
                roadPos = -170 + rnd() * 340;
            }
            else if (inMidtownSuburbs) {
                roadCoord = roadAxis === 'x'
                    ? EW_ROADS[Math.floor(rnd() * EW_ROADS.length)]
                    : ROAD_COORDS[Math.floor(rnd() * 3)];
                roadPos = roadAxis === 'x' ? -520 + rnd() * 320 : -520 + rnd() * 900;
            }
            else {
                roadCoord = roadAxis === 'x'
                    ? EW_ROADS[Math.floor(rnd() * EW_ROADS.length)]
                    : ROAD_COORDS[Math.floor(rnd() * ROAD_COORDS.length)];
                roadPos = roadAxis === 'x' ? -510 + rnd() * 1020 : -510 + rnd() * 910;
            }
            const crossCenter: [
                number,
                number
            ] = inDowntownCluster
                ? [[-60, 60, 180][Math.floor(rnd() * 3)], [-60, 60, 180][Math.floor(rnd() * 3)]]
                : [
                    ROAD_COORDS[Math.floor(rnd() * ROAD_COORDS.length)],
                    EW_ROADS[Math.floor(rnd() * EW_ROADS.length)],
                ];
            const parkSpec = PARK_CENTERS[i % PARK_CENTERS.length];
            const parkRadius = parkSpec.minR + rnd() * (parkSpec.maxR - parkSpec.minR);
            out.push({
                id: i,
                mode,
                bx,
                bz,
                edge: (i === 0 ? 0 : Math.floor(rnd() * 4)) as 0 | 1 | 2 | 3,
                t: (rnd() * 2 - 1) * 0.85,
                roadAxis,
                roadCoord,
                roadPos,
                roadSide: i === 0 ? -1 : rnd() < 0.5 ? 1 : -1,
                crossAxis: rnd() < 0.5 ? 'x' : 'z',
                crossCenter,
                crossSide: rnd() < 0.5 ? 1 : -1,
                crossPos: (rnd() * 2 - 1) * CROSSWALK_HALF_SPAN,
                parkCenter: parkSpec.center,
                parkRadius,
                parkAngle: rnd() * Math.PI * 2,
                dir: rnd() < 0.5 ? 1 : -1,
                speed: i === 0 ? 1.15 : 1.2 + rnd() * 0.75,
                pauseTimer: i === 0 ? 0 : rnd() < 0.2 ? rnd() * 1.5 : 0,
                shirtColor: SHIRTS[i % SHIRTS.length],
                pantsColor: PANTS[i % PANTS.length],
                skinColor: SKINS[i % SKINS.length],
                hairColor: HAIRS[i % HAIRS.length],
                heightScale: i === 0 ? 1.0 : 0.94 + rnd() * 0.13,
                x: roadPos,
                z: roadCoord,
                yaw: 0,
                phase: rnd() * 10,
                relocateTimer: 6 + rnd() * 14,
            });
        }
        const socialHubs: {
            roadAxis: 'x' | 'z';
            roadCoord: number;
            roadPos: number;
            roadSide: 1 | -1;
        }[] = [
            { roadAxis: 'x', roadCoord: 60, roadPos: -2.0, roadSide: -1 },
            { roadAxis: 'x', roadCoord: 60, roadPos: 6.5, roadSide: -1 },
            { roadAxis: 'x', roadCoord: 60, roadPos: -4.0, roadSide: 1 },
            { roadAxis: 'z', roadCoord: -60, roadPos: 32, roadSide: 1 },
            { roadAxis: 'z', roadCoord: 60, roadPos: 36, roadSide: -1 },
            { roadAxis: 'x', roadCoord: 180, roadPos: 22, roadSide: -1 },
            { roadAxis: 'x', roadCoord: 180, roadPos: 112, roadSide: 1 },
            { roadAxis: 'x', roadCoord: -60, roadPos: 18, roadSide: 1 },
            { roadAxis: 'z', roadCoord: 300, roadPos: 20, roadSide: -1 },
            { roadAxis: 'z', roadCoord: 300, roadPos: -24, roadSide: 1 },
            { roadAxis: 'x', roadCoord: 300, roadPos: 256, roadSide: 1 },
            { roadAxis: 'x', roadCoord: 420, roadPos: -42, roadSide: -1 },
            { roadAxis: 'x', roadCoord: 420, roadPos: 95, roadSide: -1 },
            { roadAxis: 'x', roadCoord: 60, roadPos: -128, roadSide: -1 },
            { roadAxis: 'x', roadCoord: -300, roadPos: -338, roadSide: 1 },
            { roadAxis: 'z', roadCoord: -180, roadPos: 120, roadSide: 1 },
        ];
        socialHubs.forEach((hub, hIdx) => {
            const aIdx = 1 + hIdx * 2;
            const bIdx = aIdx + 1;
            if (bIdx >= out.length)
                return;
            for (const [offset, idx, dir] of [
                [-0.95, aIdx, 1],
                [0.95, bIdx, -1],
            ] as const) {
                const ped = out[idx];
                ped.mode = 'sidewalk';
                ped.roadAxis = hub.roadAxis;
                ped.roadCoord = hub.roadCoord;
                ped.roadPos = hub.roadPos + offset;
                ped.roadSide = hub.roadSide;
                ped.dir = dir;
                ped.pauseTimer = 0;
                if (hub.roadAxis === 'x') {
                    ped.x = ped.roadPos;
                    ped.z = ped.roadCoord + ped.roadSide * SIDEWALK_CURB_LANE + dir * 0.45;
                }
                else {
                    ped.x = ped.roadCoord + ped.roadSide * SIDEWALK_CURB_LANE + dir * 0.45;
                    ped.z = ped.roadPos;
                }
            }
        });
        return out;
    }, []);
    const routineWalkers = useMemo(() => {
        const accessible = accessibleCityPlaces(ALL_CITY_PLACES);
        const routines = buildRoutines(accessible, MAX_PEDS, { maxTripM: ROUTINE_MAX_TRIP_M, capacityOf: stationsFor }).filter((r) => isRoutineIndex(r.npcIndex));
        return new RoutineWalkers({
            places: ALL_CITY_PLACES,
            routines,
            hour: useGameStore.getState().timeOfDay,
            onMealDone: (i) => satisfyNpcHunger(i),
            isCrossingOccupied: (cx, cz) => {
                for (let t = 0; t < liveTrafficPoses.length; t++) {
                    const tr = liveTrafficPoses[t];
                    if (tr.active && isIntersectionOccupied(cx, cz, tr.x, tr.z, tr.y, 0.04))
                        return true;
                }
                return false;
            },
        });
    }, []);
    const geo = useMemo(() => ({
        leg: new THREE.CapsuleGeometry(0.056, 0.70, 4, 8),
        arm: new THREE.CapsuleGeometry(0.048, 0.40, 4, 8),
        torso: new THREE.CapsuleGeometry(0.155, 0.28, 4, 10).scale(1.12, 1.0, 0.68),
        head: new THREE.SphereGeometry(0.105, 12, 10).scale(0.92, 1.08, 0.96),
        hair: new THREE.SphereGeometry(0.108, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.56).scale(0.98, 0.94, 1.02),
        eye: new THREE.BoxGeometry(0.034, 0.034, 0.014),
        mouth: new THREE.BoxGeometry(0.07, 0.014, 0.014),
        bag: new THREE.BoxGeometry(0.18, 0.24, 0.14),
    }), []);
    const mats = useMemo(() => ({
        pants: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.8 }),
        shirt: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.7 }),
        head: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.65 }),
        hair: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.85 }),
        eye: new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.35 }),
        mouth: new THREE.MeshStandardMaterial({ color: '#7f1d1d', roughness: 0.6 }),
        bag: new THREE.MeshStandardMaterial({ color: '#d97706', roughness: 0.78 }),
    }), []);
    useEffect(() => {
        return () => {
            geo.leg.dispose();
            geo.arm.dispose();
            geo.torso.dispose();
            geo.head.dispose();
            geo.hair.dispose();
            geo.eye.dispose();
            geo.mouth.dispose();
            geo.bag.dispose();
            mats.pants.dispose();
            mats.shirt.dispose();
            mats.head.dispose();
            mats.hair.dispose();
            mats.bag.dispose();
        };
    }, [geo, mats]);
    const colors = useMemo(() => ({
        pants: peds.map((p) => new THREE.Color(p.pantsColor)),
        shirt: peds.map((p) => new THREE.Color(p.shirtColor)),
        skin: peds.map((p) => new THREE.Color(p.skinColor)),
        hair: peds.map((p) => new THREE.Color(p.hairColor)),
    }), [peds]);
    const scratch = useMemo(() => ({
        base: new THREE.Matrix4(),
        local: new THREE.Matrix4(),
        out: new THREE.Matrix4(),
        pos: new THREE.Vector3(),
        scale: new THREE.Vector3(1, 1, 1),
        localPos: new THREE.Vector3(),
        qYaw: new THREE.Quaternion(),
        qSwing: new THREE.Quaternion(),
        qFall: new THREE.Quaternion(),
    }), []);
    useFrame((state, rawDelta) => {
        if (activeInteriorId)
            return;
        const store = useGameStore.getState();
        const dt = clampDelta(rawDelta);
        const tSec = state.clock.elapsedTime;
        const { renderDistance, introPlaying: isIntro, cameraPerspective } = store;
        const useCamRef = isIntro || cameraPerspective === 'aerial' || cameraPerspective === 'cinematic';
        const refX = useCamRef ? state.camera.position.x : livePlayer.position.x;
        const refZ = useCamRef ? state.camera.position.z : livePlayer.position.z;
        const crowdFactor = computeCrowdWeatherFactor(store.timeOfDay, store.weather);
        const activePedCount = isIntro
            ? pedCount
            : Math.max(24, Math.min(pedCount, Math.round(pedCount * crowdFactor.activeRatio)));
        const walkSpeedMul = isIntro ? 1 : crowdFactor.speedMultiplier;
        const playerSpeed = Math.hypot(livePlayer.velocity.x, livePlayer.velocity.z);
        const playerInVehOrInt = Boolean(store.activeVehicleId || store.activeInteriorId || store.helicopterActive || store.boatingActive);
        const currentDistrict = getDistrictAt(livePlayer.position.x, livePlayer.position.z);
        if (!isIntro) {
            updateConversations(dt, activePedCount, livePlayer.position.x, livePlayer.position.z);
            updateResident(dt, livePlayer.position.x, livePlayer.position.z, store.timeOfDay, Math.random);
            updateNpcNeedsAndSchedules(activePedCount, store.timeOfDay, dt, isTalking);
        }
        const { base, local, out, pos, scale, localPos, qYaw, qSwing, qFall } = scratch;
        let visibleCount = 0;
        let faceCount = 0;
        let bagCount = 0;
        const writePart = (mesh: THREE.InstancedMesh | null, slot: number, baseM: THREE.Matrix4, lp: THREE.Vector3, rot: number) => {
            if (!mesh)
                return;
            qSwing.setFromAxisAngle(X_AXIS, rot);
            localPos.copy(lp);
            local.compose(localPos, qSwing, ONE);
            out.multiplyMatrices(baseM, local);
            mesh.setMatrixAt(slot, out);
        };
        const writeFace = (mesh: THREE.InstancedMesh | null, slot: number, baseM: THREE.Matrix4, rel: THREE.Vector3, nod: number) => {
            if (!mesh)
                return;
            qSwing.setFromAxisAngle(X_AXIS, nod);
            localPos.copy(rel).applyQuaternion(qSwing).add(HEAD);
            local.compose(localPos, qSwing, ONE);
            out.multiplyMatrices(baseM, local);
            mesh.setMatrixAt(slot, out);
        };
        const drawDist = Math.max(145, Math.min(isIntro ? 240 : 185, renderDistance));
        const recycleDist = Math.max(drawDist + 30, 235);
        const sirens = isIntro ? [] : mergedEmergencySirens();
        let colorsDirty = false;
        const prevSlots = prevSlotsRef.current;
        if (!isIntro) {
            routineWalkers.advanceAll(dt, store.timeOfDay, tSec, (idx) => livePedestrians.talking[idx] === 1 || livePedestrians.knockTimer[idx] > 0);
        }
        for (let i = 0; i < activePedCount; i++) {
            const p = peds[i];
            const talking = !isIntro && livePedestrians.talking[i] === 1;
            const knockT = livePedestrians.knockTimer[i];
            if (knockT > 0) {
                livePedestrians.knockTimer[i] = Math.max(0, knockT - dt);
                const drag = Math.exp(-3.2 * dt);
                livePedestrians.knockVx[i] *= drag;
                livePedestrians.knockVz[i] *= drag;
                livePedestrians.offsetX[i] += livePedestrians.knockVx[i] * dt;
                livePedestrians.offsetZ[i] += livePedestrians.knockVz[i] * dt;
            }
            else {
                const back = Math.exp(-1.4 * dt);
                livePedestrians.offsetX[i] *= back;
                livePedestrians.offsetZ[i] *= back;
            }
            p.relocateTimer -= dt;
            if (i > 0 && p.relocateTimer <= 0 && !talking && knockT <= 0 && p.mode !== 'boardwalk' && p.mode !== 'park' && !routineWalkers.controls(i)) {
                p.relocateTimer = 10 + Math.random() * 14;
                const distToRef = Math.hypot(p.x - refX, p.z - refZ);
                if (distToRef > recycleDist) {
                    const ang = Math.random() * Math.PI * 2;
                    const r = 65 + Math.random() * 145;
                    const targetX = Math.max(-510, Math.min(510, refX + Math.cos(ang) * r));
                    const targetZ = Math.max(-510, Math.min(395, refZ + Math.sin(ang) * r));
                    if (p.mode === 'sidewalk') {
                        if (p.roadAxis === 'x') {
                            p.roadCoord = nearestFrom(EW_ROADS, targetZ);
                            p.roadPos = targetX;
                        }
                        else {
                            p.roadCoord = nearestFrom(ROAD_COORDS, targetX);
                            p.roadPos = targetZ;
                        }
                    }
                    else if (p.mode === 'block') {
                        p.bx = nearestFrom(BLOCK_COORDS, targetX);
                        p.bz = Math.min(360, nearestFrom(BLOCK_COORDS, targetZ));
                    }
                    else if (p.mode === 'crosswalk') {
                        p.crossCenter = [nearestFrom(ROAD_COORDS, targetX), nearestFrom(EW_ROADS, targetZ)];
                    }
                }
            }
            const controlled = !isIntro && routineWalkers.controls(i);
            const routinePose = controlled ? routineWalkers.poseOf(i) : undefined;
            const hidden = routinePose?.kind === 'inside';
            let waitingAtLight = false;
            if (knockT > 0 || talking) {
            }
            else if (p.pauseTimer > 0) {
                p.pauseTimer -= dt;
            }
            else {
                if (p.mode === 'sidewalk') {
                    p.roadPos += p.speed * walkSpeedMul * p.dir * dt;
                    const minBound = -525;
                    const maxBound = p.roadAxis === 'x' ? 525 : 405;
                    if (p.roadPos > maxBound) {
                        p.roadPos = maxBound;
                        p.dir = -1;
                    }
                    else if (p.roadPos < minBound) {
                        p.roadPos = minBound;
                        p.dir = 1;
                    }
                    p.phase += dt * 7.5 * walkSpeedMul;
                }
                else if (p.mode === 'block') {
                    const edgeLen = BLOCK_PERIMETER_OFFSET * 2;
                    p.t += (p.speed * walkSpeedMul * p.dir * dt) / (edgeLen * 0.5);
                    if (p.t > 1) {
                        p.t = -1;
                        p.edge = (((p.edge + 1) % 4) as 0 | 1 | 2 | 3);
                    }
                    else if (p.t < -1) {
                        p.t = 1;
                        p.edge = (((p.edge + 3) % 4) as 0 | 1 | 2 | 3);
                    }
                    p.phase += dt * 7.5 * walkSpeedMul;
                }
                else if (p.mode === 'crosswalk') {
                    const trafficAxis = p.crossAxis === 'x' ? 'z' : 'x';
                    const sig = getTrafficSignalPhase(tSec, trafficAxis);
                    const onCurb = Math.abs(p.crossPos) >= ROAD_WIDTH * 0.5 + 0.35;
                    const headingIntoRoad = p.crossPos * p.dir < 0;
                    let carInBox = false;
                    if (onCurb && headingIntoRoad && sig === 'red') {
                        for (let tIdx = 0; tIdx < liveTrafficPoses.length; tIdx++) {
                            const tr = liveTrafficPoses[tIdx];
                            if (!tr.active)
                                continue;
                            if (isIntersectionOccupied(p.crossCenter[0], p.crossCenter[1], tr.x, tr.z, tr.y, 0.04)) {
                                carInBox = true;
                                break;
                            }
                        }
                    }
                    if (onCurb && headingIntoRoad && (sig !== 'red' || carInBox)) {
                        waitingAtLight = true;
                    }
                    else {
                        p.crossPos += p.speed * 1.15 * walkSpeedMul * p.dir * dt;
                        if (p.crossPos > CROSSWALK_HALF_SPAN) {
                            p.crossPos = CROSSWALK_HALF_SPAN;
                            p.dir = -1;
                            p.pauseTimer = 0.8 + Math.random() * 1.6;
                        }
                        else if (p.crossPos < -CROSSWALK_HALF_SPAN) {
                            p.crossPos = -CROSSWALK_HALF_SPAN;
                            p.dir = 1;
                            p.pauseTimer = 0.8 + Math.random() * 1.6;
                        }
                        p.phase += dt * 8.0 * walkSpeedMul;
                    }
                }
                else if (p.mode === 'boardwalk') {
                    p.roadPos += p.speed * walkSpeedMul * p.dir * dt;
                    if (p.roadPos > 410) {
                        p.roadPos = 410;
                        p.dir = -1;
                    }
                    else if (p.roadPos < -410) {
                        p.roadPos = -410;
                        p.dir = 1;
                    }
                    p.phase += dt * 7.2 * walkSpeedMul;
                }
                else {
                    p.parkAngle += (p.speed * walkSpeedMul * p.dir * dt) / Math.max(10, p.parkRadius);
                    p.phase += dt * 7.2 * walkSpeedMul;
                }
                if (!waitingAtLight && Math.random() < 0.0018) {
                    p.pauseTimer = 1.2 + Math.random() * 2.2;
                }
            }
            let groundY = SIDEWALK_HEIGHT;
            if (p.mode === 'sidewalk') {
                const laneOffset = p.roadSide * SIDEWALK_CURB_LANE + p.dir * 0.45;
                if (p.roadAxis === 'x') {
                    p.x = p.roadPos;
                    p.z = p.roadCoord + laneOffset;
                    p.yaw = p.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
                }
                else {
                    p.x = p.roadCoord + laneOffset;
                    p.z = p.roadPos;
                    p.yaw = p.dir > 0 ? 0 : Math.PI;
                }
            }
            else if (p.mode === 'block') {
                const off = BLOCK_PERIMETER_OFFSET;
                if (p.edge === 0) {
                    p.x = p.bx + p.t * off;
                    p.z = p.bz - off;
                    p.yaw = p.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
                }
                else if (p.edge === 1) {
                    p.x = p.bx + off;
                    p.z = p.bz + p.t * off;
                    p.yaw = p.dir > 0 ? 0 : Math.PI;
                }
                else if (p.edge === 2) {
                    p.x = p.bx - p.t * off;
                    p.z = p.bz + off;
                    p.yaw = p.dir > 0 ? -Math.PI / 2 : Math.PI / 2;
                }
                else {
                    p.x = p.bx - off;
                    p.z = p.bz - p.t * off;
                    p.yaw = p.dir > 0 ? Math.PI : 0;
                }
            }
            else if (p.mode === 'crosswalk') {
                if (p.crossAxis === 'x') {
                    p.x = p.crossCenter[0] + p.crossPos;
                    p.z = p.crossCenter[1] + p.crossSide * CROSSWALK_OFFSET;
                    p.yaw = p.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
                }
                else {
                    p.x = p.crossCenter[0] + p.crossSide * CROSSWALK_OFFSET;
                    p.z = p.crossCenter[1] + p.crossPos;
                    p.yaw = p.dir > 0 ? 0 : Math.PI;
                }
                groundY = Math.abs(p.crossPos) <= ROAD_WIDTH * 0.5 ? 0.04 : SIDEWALK_HEIGHT;
            }
            else if (p.mode === 'boardwalk') {
                p.x = p.roadPos;
                p.z = 526 + p.roadSide * 2.2;
                p.yaw = p.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
                groundY = 0.405;
            }
            else {
                p.x = p.parkCenter[0] + Math.cos(p.parkAngle) * p.parkRadius;
                p.z = p.parkCenter[1] + Math.sin(p.parkAngle) * p.parkRadius;
                const tangentX = -Math.sin(p.parkAngle) * p.dir;
                const tangentZ = Math.cos(p.parkAngle) * p.dir;
                p.yaw = Math.atan2(tangentX, tangentZ);
                groundY = SIDEWALK_HEIGHT + 0.05;
            }
            if (routinePose && routinePose.kind !== 'inside') {
                p.x = routinePose.x;
                p.z = routinePose.z;
                p.yaw = routinePose.yaw;
                if (routinePose.kind === 'walking' && !routinePose.moving)
                    waitingAtLight = true;
            }
            if (talking)
                p.yaw = livePedestrians.faceYaw[i];
            if (!isIntro && knockT <= 0 && !talking && i > 0) {
                const roughDistSq = (p.x - refX) * (p.x - refX) + (p.z - refZ) * (p.z - refZ);
                if (roughDistSq < 5625) {
                    const activeVehSpeed = liveActiveVehicle.activeId ? liveActiveVehicle.speed : 0;
                    let nearestSiren = Infinity;
                    for (let sIdx = 0; sIdx < sirens.length; sIdx++) {
                        const s = sirens[sIdx];
                        nearestSiren = Math.min(nearestSiren, Math.hypot(p.x - s.x, p.z - s.z));
                    }
                    const hazard = liveActiveVehicle.activeId
                        ? computePedestrianHazardOffset(p.x, p.z, liveActiveVehicle.position.x, liveActiveVehicle.position.z, activeVehSpeed, store.policePursuitActive, nearestSiren)
                        : sirens.length > 0
                            ? computePedestrianHazardOffset(p.x, p.z, sirens[0].x, sirens[0].z, 14, true, nearestSiren)
                            : null;
                    if (hazard) {
                        livePedestrians.offsetX[i] = Math.max(-2.6, Math.min(2.6, livePedestrians.offsetX[i] + hazard.dodgeVx * dt));
                        livePedestrians.offsetZ[i] = Math.max(-2.6, Math.min(2.6, livePedestrians.offsetZ[i] + hazard.dodgeVz * dt));
                        p.phase += dt * 5.0;
                    }
                    else if (!store.activeNpcDialogue && !controlled && (p.mode === 'sidewalk' || p.mode === 'park' || p.mode === 'boardwalk')) {
                        const steer = computeNpcApproachPlayer(i, p.x, p.z, livePlayer.position.x, livePlayer.position.z, playerSpeed, playerInVehOrInt, currentDistrict, store.timeOfDay, store.weather);
                        if (steer.shouldApproach) {
                            livePedestrians.offsetX[i] = Math.max(-1.4, Math.min(1.4, livePedestrians.offsetX[i] + steer.vx * dt * 0.55));
                            livePedestrians.offsetZ[i] = Math.max(-1.4, Math.min(1.4, livePedestrians.offsetZ[i] + steer.vz * dt * 0.55));
                            p.yaw = steer.yaw;
                            if (steer.curiosityQuestion) {
                                markNpcApproached(i, 32);
                                speakToPlayer(i, steer.curiosityQuestion, 6.2);
                            }
                        }
                    }
                }
            }
            const wx = p.x + livePedestrians.offsetX[i];
            const wz = p.z + livePedestrians.offsetZ[i];
            livePedestrians.x[i] = wx;
            livePedestrians.z[i] = wz;
            livePedestrians.hidden[i] = hidden ? 1 : 0;
            const dist = Math.hypot(wx - refX, wz - refZ);
            const visible = dist < drawDist;
            const kt = livePedestrians.knockTimer[i];
            const elapsed = PED_KNOCK_TIME - kt;
            const fallIn = Math.min(1, Math.max(0, elapsed - 0.25) / 0.35);
            const standUp = Math.min(1, Math.max(0, kt) / 0.8);
            const falling = kt > 0 ? fallIn * standUp : 0;
            pos.set(wx, groundY + falling * 0.12, wz);
            qYaw.setFromAxisAngle(UP, p.yaw);
            qFall.setFromAxisAngle(X_AXIS, -falling * (Math.PI / 2));
            qYaw.multiply(qFall);
            scale.set(1, p.heightScale, 1);
            base.compose(pos, qYaw, scale);
            if (!visible || hidden)
                continue;
            const moving = p.pauseTimer <= 0 && !waitingAtLight && kt <= 0 && !talking;
            const swing = moving ? Math.sin(p.phase) * 0.45 : 0;
            const carryingBag = (i % 7 === 2 || (p.mode === 'sidewalk' && i % 9 === 4)) && kt <= 0;
            const talkArmL = talking && kt <= 0 ? -0.32 + Math.sin(tSec * 3.4 + i) * 0.24 : -swing * 0.85;
            const talkArmR = talking && kt <= 0 ? -0.22 + Math.cos(tSec * 2.9 + i * 1.4) * 0.2 : carryingBag ? -0.32 + swing * 0.22 : swing * 0.85;
            const headNod = talking && kt <= 0 ? Math.sin(tSec * 4.2 + i * 1.9) * 0.085 : 0;
            const slot = visibleCount++;
            writePart(legLRef.current, slot, base, LEG_L, swing);
            writePart(legRRef.current, slot, base, LEG_R, -swing);
            writePart(armLRef.current, slot, base, ARM_L, talkArmL);
            writePart(armRRef.current, slot, base, ARM_R, talkArmR);
            writePart(torsoRef.current, slot, base, TORSO, 0);
            writePart(headRef.current, slot, base, HEAD, headNod);
            writePart(hairRef.current, slot, base, HAIR, headNod);
            if (carryingBag) {
                writePart(bagRef.current, bagCount++, base, BAG_REL, swing * 0.22);
            }
            if (dist < 28) {
                const fSlot = faceCount++;
                writeFace(eyeLRef.current, fSlot, base, EYE_L_REL, headNod);
                writeFace(eyeRRef.current, fSlot, base, EYE_R_REL, headNod);
                writeFace(mouthRef.current, fSlot, base, MOUTH_REL, headNod);
            }
            if (prevSlots[slot] !== i) {
                prevSlots[slot] = i;
                colorsDirty = true;
                legLRef.current?.setColorAt(slot, colors.pants[i]);
                legRRef.current?.setColorAt(slot, colors.pants[i]);
                armLRef.current?.setColorAt(slot, colors.shirt[i]);
                armRRef.current?.setColorAt(slot, colors.shirt[i]);
                torsoRef.current?.setColorAt(slot, colors.shirt[i]);
                headRef.current?.setColorAt(slot, colors.skin[i]);
                hairRef.current?.setColorAt(slot, colors.hair[i]);
            }
        }
        livePedestrians.count = activePedCount;
        for (const m of [
            legLRef.current,
            legRRef.current,
            armLRef.current,
            armRRef.current,
            torsoRef.current,
            headRef.current,
            hairRef.current,
        ]) {
            if (!m)
                continue;
            m.count = visibleCount;
            m.instanceMatrix.needsUpdate = true;
        }
        for (const m of [eyeLRef.current, eyeRRef.current, mouthRef.current]) {
            if (!m)
                continue;
            m.count = faceCount;
            m.instanceMatrix.needsUpdate = true;
        }
        if (bagRef.current) {
            bagRef.current.count = bagCount;
            bagRef.current.instanceMatrix.needsUpdate = true;
        }
        if (colorsDirty || prevCountRef.current !== visibleCount) {
            prevCountRef.current = visibleCount;
            for (const m of [
                legLRef.current,
                legRRef.current,
                armLRef.current,
                armRRef.current,
                torsoRef.current,
                headRef.current,
                hairRef.current,
            ]) {
                if (m?.instanceColor)
                    m.instanceColor.needsUpdate = true;
            }
        }
    });
    if (activeInteriorId)
        return null;
    const pedShadows = shadowsEnabled && !introPlaying && quality === 'ULTRA';
    return (<group>
      <instancedMesh ref={legLRef} args={[geo.leg, mats.pants, MAX_PEDS]} frustumCulled={false}/>
      <instancedMesh ref={legRRef} args={[geo.leg, mats.pants, MAX_PEDS]} frustumCulled={false}/>
      <instancedMesh ref={armLRef} args={[geo.arm, mats.shirt, MAX_PEDS]} frustumCulled={false}/>
      <instancedMesh ref={armRRef} args={[geo.arm, mats.shirt, MAX_PEDS]} frustumCulled={false}/>
      <instancedMesh ref={torsoRef} args={[geo.torso, mats.shirt, MAX_PEDS]} castShadow={pedShadows} frustumCulled={false}/>
      <instancedMesh ref={headRef} args={[geo.head, mats.head, MAX_PEDS]} frustumCulled={false}/>
      <instancedMesh ref={hairRef} args={[geo.hair, mats.hair, MAX_PEDS]} frustumCulled={false}/>
      <instancedMesh ref={eyeLRef} args={[geo.eye, mats.eye, MAX_PEDS]} frustumCulled={false}/>
      <instancedMesh ref={eyeRRef} args={[geo.eye, mats.eye, MAX_PEDS]} frustumCulled={false}/>
      <instancedMesh ref={mouthRef} args={[geo.mouth, mats.mouth, MAX_PEDS]} frustumCulled={false}/>
      <instancedMesh ref={bagRef} args={[geo.bag, mats.bag, MAX_PEDS]} frustumCulled={false}/>
    </group>);
}
