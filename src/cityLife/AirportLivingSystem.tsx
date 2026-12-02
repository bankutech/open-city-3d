import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { audioEngine } from '../audio/AudioEngine';
import { useGameStore } from '../store/useGameStore';
import { clampDelta } from '../utils/frameDelta';
import { livePlayer } from '../vehicles/liveMotion';
import { AIRPORT_GATES, BOARDING_ANNOUNCE_INTERVAL_SEC, createInitialAirportDirector, GATE_BY_ID, isPlayerNearAirport, stepAirportDirector, type AirportPassengerState, } from './airportSimulation';
interface AgentMeshRefs {
    root: THREE.Group | null;
    body: THREE.Group | null;
    leftLeg: THREE.Group | null;
    rightLeg: THREE.Group | null;
    leftArm: THREE.Group | null;
    rightArm: THREE.Group | null;
    head: THREE.Group | null;
    bag: THREE.Group | null;
}
const airportHumanMatCache = new Map<string, THREE.MeshStandardMaterial>();
function getHumanMat(color: string, roughness = 0.7, metalness = 0): THREE.MeshStandardMaterial {
    const key = `${color}|${roughness}|${metalness}`;
    let m = airportHumanMatCache.get(key);
    if (!m) {
        m = new THREE.MeshStandardMaterial({ color, roughness, metalness });
        airportHumanMatCache.set(key, m);
    }
    return m;
}
let cachedAirportHumanGeos: {
    leg: THREE.BoxGeometry;
    shoe: THREE.BoxGeometry;
    torso: THREE.BoxGeometry;
    badgeStripe: THREE.BoxGeometry;
    neck: THREE.CylinderGeometry;
    arm: THREE.BoxGeometry;
    hand: THREE.BoxGeometry;
    head: THREE.BoxGeometry;
    hair: THREE.BoxGeometry;
    cap: THREE.BoxGeometry;
    eye: THREE.BoxGeometry;
    mouth: THREE.BoxGeometry;
    bag: THREE.BoxGeometry;
    bagHandle: THREE.BoxGeometry;
} | null = null;
function getAirportHumanGeos() {
    if (!cachedAirportHumanGeos) {
        cachedAirportHumanGeos = {
            leg: new THREE.BoxGeometry(0.14, 0.72, 0.16),
            shoe: new THREE.BoxGeometry(0.15, 0.08, 0.22),
            torso: new THREE.BoxGeometry(0.4, 0.56, 0.22),
            badgeStripe: new THREE.BoxGeometry(0.08, 0.26, 0.02),
            neck: new THREE.CylinderGeometry(0.065, 0.075, 0.14, 8),
            arm: new THREE.BoxGeometry(0.11, 0.44, 0.12),
            hand: new THREE.BoxGeometry(0.1, 0.1, 0.1),
            head: new THREE.BoxGeometry(0.24, 0.25, 0.24),
            hair: new THREE.BoxGeometry(0.255, 0.09, 0.255),
            cap: new THREE.BoxGeometry(0.23, 0.03, 0.09),
            eye: new THREE.BoxGeometry(0.036, 0.036, 0.014),
            mouth: new THREE.BoxGeometry(0.07, 0.022, 0.014),
            bag: new THREE.BoxGeometry(0.18, 0.42, 0.3),
            bagHandle: new THREE.BoxGeometry(0.04, 0.3, 0.12),
        };
    }
    return cachedAirportHumanGeos;
}
const badgeTextureCache = new Map<string, THREE.CanvasTexture>();
function getSpeechBadgeTexture(text: string, borderColor: string): THREE.CanvasTexture {
    const key = `${text}|${borderColor}`;
    const cached = badgeTextureCache.get(key);
    if (cached)
        return cached;
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    if (ctx) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = 'rgba(7, 15, 28, 0.92)';
        ctx.beginPath();
        ctx.roundRect(12, 14, 488, 92, 20);
        ctx.fill();
        ctx.lineWidth = 5;
        ctx.strokeStyle = borderColor;
        ctx.stroke();
        ctx.fillStyle = borderColor;
        ctx.beginPath();
        ctx.arc(36, 60, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 28px "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(text, 56, 60);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    badgeTextureCache.set(key, tex);
    return tex;
}
export function ArticulatedAirportPerson({ shirtColor, pantsColor, skinColor, hairColor, bagColor, hasBadgeText, badgeColor, isUniformed = false, registerRefs, registerBadgeSprite, defaultBadgeTex, }: {
    shirtColor: string;
    pantsColor: string;
    skinColor: string;
    hairColor: string;
    bagColor?: string;
    hasBadgeText?: string;
    badgeColor?: string;
    isUniformed?: boolean;
    registerRefs?: (refs: AgentMeshRefs) => void;
    registerBadgeSprite?: (sprite: THREE.Sprite | null) => void;
    defaultBadgeTex?: THREE.CanvasTexture;
}) {
    const refs = useRef<AgentMeshRefs>({
        root: null,
        body: null,
        leftLeg: null,
        rightLeg: null,
        leftArm: null,
        rightArm: null,
        head: null,
        bag: null,
    });
    const badgeTex = useMemo(() => (hasBadgeText ? getSpeechBadgeTexture(hasBadgeText, badgeColor ?? '#38bdf8') : null), [hasBadgeText, badgeColor]);
    const geos = getAirportHumanGeos();
    const pantsMat = getHumanMat(pantsColor, 0.82);
    const shoeMat = getHumanMat('#0f172a', 0.7);
    const shirtMat = getHumanMat(shirtColor, 0.68);
    const skinMat = getHumanMat(skinColor, 0.65);
    const hairMat = getHumanMat(isUniformed ? '#0f172a' : hairColor, 0.85);
    const stripeMat = getHumanMat('#ffc23a', 0.4);
    const capMat = getHumanMat('#0284c7', 0.5);
    const eyeMat = getHumanMat('#0f172a', 0.7);
    const mouthMat = getHumanMat('#7c2d12', 0.7);
    const bagMat = bagColor ? getHumanMat(bagColor, 0.5, 0.2) : null;
    const handleMat = getHumanMat('#94a3b8', 0.45, 0.75);
    return (<group ref={(el) => {
            refs.current.root = el;
            registerRefs?.(refs.current);
        }}>
      <group ref={(el) => {
            refs.current.body = el;
        }}>
        
        <group position={[-0.1, 0.78, 0]} ref={(el) => {
            refs.current.leftLeg = el;
        }}>
          <mesh position={[0, -0.36, 0]} geometry={geos.leg} material={pantsMat}/>
          <mesh position={[0, -0.74, 0.03]} geometry={geos.shoe} material={shoeMat}/>
        </group>

        <group position={[0.1, 0.78, 0]} ref={(el) => {
            refs.current.rightLeg = el;
        }}>
          <mesh position={[0, -0.36, 0]} geometry={geos.leg} material={pantsMat}/>
          <mesh position={[0, -0.74, 0.03]} geometry={geos.shoe} material={shoeMat}/>
        </group>

        
        <mesh position={[0, 1.08, 0]} geometry={geos.torso} material={shirtMat}/>
        {isUniformed && <mesh position={[0, 1.18, 0.115]} geometry={geos.badgeStripe} material={stripeMat}/>}

        
        <mesh position={[0, 1.38, 0]} geometry={geos.neck} material={skinMat}/>

        
        <group position={[-0.26, 1.28, 0]} ref={(el) => {
            refs.current.leftArm = el;
        }}>
          <mesh position={[0, -0.22, 0]} geometry={geos.arm} material={shirtMat}/>
          <mesh position={[0, -0.46, 0]} geometry={geos.hand} material={skinMat}/>
        </group>

        <group position={[0.26, 1.28, 0]} ref={(el) => {
            refs.current.rightArm = el;
        }}>
          <mesh position={[0, -0.22, 0]} geometry={geos.arm} material={shirtMat}/>
          <mesh position={[0, -0.46, 0]} geometry={geos.hand} material={skinMat}/>
        </group>

        
        <group position={[0, 1.54, 0]} ref={(el) => {
            refs.current.head = el;
        }}>
          <mesh geometry={geos.head} material={skinMat}/>
          <mesh position={[0, 0.12, -0.01]} geometry={geos.hair} material={hairMat}/>
          {isUniformed && <mesh position={[0, 0.09, 0.13]} geometry={geos.cap} material={capMat}/>}
          <mesh position={[-0.05, 0.025, 0.122]} geometry={geos.eye} material={eyeMat}/>
          <mesh position={[0.05, 0.025, 0.122]} geometry={geos.eye} material={eyeMat}/>
          <mesh position={[0, -0.045, 0.122]} geometry={geos.mouth} material={mouthMat}/>
        </group>
      </group>

      
      {bagColor && bagMat && (<group position={[0.36, 0.28, -0.14]} ref={(el) => {
                refs.current.bag = el;
            }}>
          <mesh geometry={geos.bag} material={bagMat}/>
          <mesh position={[0, 0.34, 0]} geometry={geos.bagHandle} material={handleMat}/>
        </group>)}

      
      {badgeTex && (<sprite position={[0, 2.38, 0]} scale={[3.4, 0.85, 1]}>
          <spriteMaterial map={badgeTex} transparent depthWrite={false}/>
        </sprite>)}
      {registerBadgeSprite && defaultBadgeTex && (<sprite ref={registerBadgeSprite} position={[0, 2.38, 0]} scale={[3.8, 0.92, 1]} visible={false}>
          <spriteMaterial map={defaultBadgeTex} transparent depthWrite={false}/>
        </sprite>)}
    </group>);
}
function TicketCounterAgent({ position, label, phaseOffset = 0, }: {
    position: [
        number,
        number,
        number
    ];
    label?: string;
    phaseOffset?: number;
}) {
    const refs = useRef<AgentMeshRefs | null>(null);
    useFrame((state) => {
        const t = state.clock.elapsedTime + phaseOffset;
        const r = refs.current;
        if (!r)
            return;
        if (r.rightArm) {
            r.rightArm.rotation.x = -0.65 + Math.sin(t * 2.8) * 0.25;
            r.rightArm.rotation.z = -0.12;
        }
        if (r.leftArm) {
            r.leftArm.rotation.x = -0.5 + Math.cos(t * 2.2) * 0.16;
        }
        if (r.head) {
            r.head.rotation.y = Math.sin(t * 1.1) * 0.22;
        }
    });
    return (<group position={position} rotation={[0, Math.PI * 0.5, 0]}>
      <ArticulatedAirportPerson shirtColor="#0f172a" pantsColor="#0f172a" skinColor="#e2b494" hairColor="#1c1917" isUniformed hasBadgeText={label} badgeColor="#ffc23a" registerRefs={(r) => {
            refs.current = r;
        }}/>
    </group>);
}
const STATIC_ATTENDANTS: ReadonlyArray<{
    x: number;
    y: number;
    z: number;
    yaw: number;
    label?: string;
    phaseOffset: number;
}> = [
    { x: -697.8, y: 0.095, z: -95, yaw: Math.PI * 0.5, label: 'Tickets · Gate 2', phaseOffset: 0 },
    { x: -697.8, y: 0.095, z: -60, yaw: Math.PI * 0.5, label: 'Buy Tickets Here! Gates 2–4', phaseOffset: 1.4 },
    { x: -697.8, y: 0.095, z: -25, yaw: Math.PI * 0.5, label: 'Tickets · Gate 4', phaseOffset: 2.7 },
    ...AIRPORT_GATES.map((gate, gi) => ({
        x: -743.2,
        y: 0.095,
        z: gate.gz + 3.4,
        yaw: Math.PI * 0.5,
        label: gi === 0 ? `Jetway · ${gate.flight}` : undefined,
        phaseOffset: gi * 1.1,
    })),
];
const _groundDummy = new THREE.Object3D();
const _bodyDummy = new THREE.Object3D();
const _pivotDummy = new THREE.Object3D();
const _partDummy = new THREE.Object3D();
const _bodyWorldMat = new THREE.Matrix4();
const _groundWorldMat = new THREE.Matrix4();
const _pivotWorldMat = new THREE.Matrix4();
const _finalMat = new THREE.Matrix4();
const _zeroMat = new THREE.Matrix4().makeScale(0, 0, 0);
const _tmpColor = new THREE.Color();
export function AirportLivingSystem() {
    const directorRef = useRef(createInitialAirportDirector());
    const crowdGroupRef = useRef<THREE.Group | null>(null);
    const badgeSpritesRef = useRef<(THREE.Sprite | null)[]>([]);
    const staticSpriteRefs = useRef<(THREE.Sprite | null)[]>([]);
    const wasNearAirportRef = useRef(false);
    const lastStageBadgeRef = useRef<string[]>([]);
    const initialSnapshots = useMemo(() => {
        return directorRef.current.passengers.map((p) => ({ ...p }));
    }, []);
    const totalHumans = STATIC_ATTENDANTS.length + initialSnapshots.length;
    const paxCount = initialSnapshots.length;
    const torsoRef = useRef<THREE.InstancedMesh | null>(null);
    const legRef = useRef<THREE.InstancedMesh | null>(null);
    const shoeRef = useRef<THREE.InstancedMesh | null>(null);
    const armRef = useRef<THREE.InstancedMesh | null>(null);
    const handRef = useRef<THREE.InstancedMesh | null>(null);
    const headRef = useRef<THREE.InstancedMesh | null>(null);
    const hairRef = useRef<THREE.InstancedMesh | null>(null);
    const bagRef = useRef<THREE.InstancedMesh | null>(null);
    const bagHandleRef = useRef<THREE.InstancedMesh | null>(null);
    const stripeRef = useRef<THREE.InstancedMesh | null>(null);
    const capRef = useRef<THREE.InstancedMesh | null>(null);
    const geos = getAirportHumanGeos();
    const baseBodyMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.72 }), []);
    const shoeMat = getHumanMat('#0f172a', 0.7);
    const bagHandleMat = getHumanMat('#94a3b8', 0.45, 0.75);
    const stripeMat = getHumanMat('#ffc23a', 0.4);
    const capMat = getHumanMat('#0284c7', 0.5);
    const badgeTextures = useMemo(() => {
        return {
            arriving: getSpeechBadgeTexture('Heading to Ticket Desk...', '#94a3b8'),
            'buying-ticket': getSpeechBadgeTexture('Buying Flight Ticket!', '#ffc23a'),
            'walking-to-gate': getSpeechBadgeTexture('Ticket Ready -> To Gate', '#38bdf8'),
            'waiting-at-gate': getSpeechBadgeTexture('Waiting for PA Voice...', '#a78bfa'),
            'boarding-plane': getSpeechBadgeTexture('PA Called! Boarding Plane!', '#34d399'),
        };
    }, []);
    const staticBadgeTextures = useMemo(() => STATIC_ATTENDANTS.map((a) => (a.label ? getSpeechBadgeTexture(a.label, '#ffc23a') : null)), []);
    useLayoutEffect(() => {
        for (let idx = 0; idx < totalHumans; idx++) {
            const isStatic = idx < STATIC_ATTENDANTS.length;
            const pax = isStatic ? null : initialSnapshots[idx - STATIC_ATTENDANTS.length];
            const shirtHex = isStatic ? '#0f172a' : pax!.shirtColor;
            const pantsHex = isStatic ? '#0f172a' : pax!.pantsColor;
            const skinHex = isStatic ? '#e2b494' : pax!.skinColor;
            const hairHex = isStatic ? '#0f172a' : pax!.hairColor;
            if (torsoRef.current) {
                torsoRef.current.setColorAt(idx, _tmpColor.set(shirtHex));
            }
            if (armRef.current) {
                _tmpColor.set(shirtHex);
                armRef.current.setColorAt(idx * 2, _tmpColor);
                armRef.current.setColorAt(idx * 2 + 1, _tmpColor);
            }
            if (legRef.current) {
                _tmpColor.set(pantsHex);
                legRef.current.setColorAt(idx * 2, _tmpColor);
                legRef.current.setColorAt(idx * 2 + 1, _tmpColor);
            }
            if (handRef.current) {
                _tmpColor.set(skinHex);
                handRef.current.setColorAt(idx * 2, _tmpColor);
                handRef.current.setColorAt(idx * 2 + 1, _tmpColor);
            }
            if (headRef.current) {
                headRef.current.setColorAt(idx, _tmpColor.set(skinHex));
            }
            if (hairRef.current) {
                hairRef.current.setColorAt(idx, _tmpColor.set(hairHex));
            }
        }
        for (let pIdx = 0; pIdx < paxCount; pIdx++) {
            const pax = initialSnapshots[pIdx];
            if (bagRef.current) {
                bagRef.current.setColorAt(pIdx, _tmpColor.set(pax.bagColor ?? '#334155'));
            }
        }
        const meshes = [torsoRef.current, legRef.current, armRef.current, handRef.current, headRef.current, hairRef.current, bagRef.current];
        for (const mesh of meshes) {
            if (mesh?.instanceColor)
                mesh.instanceColor.needsUpdate = true;
        }
    }, [initialSnapshots, paxCount, totalHumans]);
    useFrame((state, rawDelta) => {
        const store = useGameStore.getState();
        if (store.isPaused)
            return;
        const dt = clampDelta(rawDelta);
        const director = directorRef.current;
        const px = livePlayer.position.x;
        const pz = livePlayer.position.z;
        const near = isPlayerNearAirport(px, pz, store.activeInteriorId);
        if (near && !wasNearAirportRef.current) {
            if (director.nextAnnouncementAt - director.elapsed > 3.2) {
                director.nextAnnouncementAt = director.elapsed + 2.8;
            }
        }
        wasNearAirportRef.current = near;
        const event = stepAirportDirector(director, dt);
        if (event && near && !store.introPlaying) {
            if (!store.muted) {
                const vol = Math.min(1, store.masterVolume * store.sfxVolume);
                audioEngine.playAirportAnnouncement(event.message, vol);
            }
            store.setAirportAnnouncement({
                flight: event.gate.flight,
                gate: event.gate.gateLabel,
                destination: event.gate.destination,
                text: event.message,
                expiresAt: Date.now() + 9200,
            });
        }
        const renderActive = px < -430 ||
            state.camera.position.x < -430 ||
            Math.hypot(px - 240, pz + 225) < 180;
        if (crowdGroupRef.current) {
            crowdGroupRef.current.visible = renderActive;
        }
        if (!renderActive)
            return;
        const elapsed = state.clock.elapsedTime;
        const writePose = (idx: number, visible: boolean, x: number, y: number, z: number, yaw: number, bodyY: number, legRotXLeft: number, legRotXRight: number, armRotXLeft: number, armRotXRight: number, armRotZRight: number, headRotY: number, uniformSlot: number) => {
            if (!visible) {
                torsoRef.current?.setMatrixAt(idx, _zeroMat);
                headRef.current?.setMatrixAt(idx, _zeroMat);
                hairRef.current?.setMatrixAt(idx, _zeroMat);
                legRef.current?.setMatrixAt(idx * 2, _zeroMat);
                legRef.current?.setMatrixAt(idx * 2 + 1, _zeroMat);
                shoeRef.current?.setMatrixAt(idx * 2, _zeroMat);
                shoeRef.current?.setMatrixAt(idx * 2 + 1, _zeroMat);
                armRef.current?.setMatrixAt(idx * 2, _zeroMat);
                armRef.current?.setMatrixAt(idx * 2 + 1, _zeroMat);
                handRef.current?.setMatrixAt(idx * 2, _zeroMat);
                handRef.current?.setMatrixAt(idx * 2 + 1, _zeroMat);
                if (uniformSlot >= 0) {
                    stripeRef.current?.setMatrixAt(uniformSlot, _zeroMat);
                    capRef.current?.setMatrixAt(uniformSlot, _zeroMat);
                }
                return;
            }
            _groundDummy.position.set(x, y, z);
            _groundDummy.rotation.set(0, yaw, 0);
            _groundDummy.scale.set(1, 1, 1);
            _groundDummy.updateMatrix();
            _groundWorldMat.copy(_groundDummy.matrix);
            _bodyDummy.position.set(x, y + bodyY, z);
            _bodyDummy.rotation.set(0, yaw, 0);
            _bodyDummy.scale.set(1, 1, 1);
            _bodyDummy.updateMatrix();
            _bodyWorldMat.copy(_bodyDummy.matrix);
            _partDummy.position.set(0, 1.08, 0);
            _partDummy.rotation.set(0, 0, 0);
            _partDummy.scale.set(1, 1, 1);
            _partDummy.updateMatrix();
            _finalMat.multiplyMatrices(_bodyWorldMat, _partDummy.matrix);
            torsoRef.current?.setMatrixAt(idx, _finalMat);
            if (uniformSlot >= 0) {
                _partDummy.position.set(0, 1.18, 0.115);
                _partDummy.updateMatrix();
                _finalMat.multiplyMatrices(_bodyWorldMat, _partDummy.matrix);
                stripeRef.current?.setMatrixAt(uniformSlot, _finalMat);
            }
            for (let sideIdx = 0; sideIdx < 2; sideIdx++) {
                const side = sideIdx === 0 ? -1 : 1;
                const rotX = sideIdx === 0 ? legRotXLeft : legRotXRight;
                _pivotDummy.position.set(side * 0.1, 0.78, 0);
                _pivotDummy.rotation.set(rotX, 0, 0);
                _pivotDummy.scale.set(1, 1, 1);
                _pivotDummy.updateMatrix();
                _pivotWorldMat.multiplyMatrices(_bodyWorldMat, _pivotDummy.matrix);
                _partDummy.position.set(0, -0.36, 0);
                _partDummy.rotation.set(0, 0, 0);
                _partDummy.updateMatrix();
                _finalMat.multiplyMatrices(_pivotWorldMat, _partDummy.matrix);
                legRef.current?.setMatrixAt(idx * 2 + sideIdx, _finalMat);
                _partDummy.position.set(0, -0.74, 0.03);
                _partDummy.updateMatrix();
                _finalMat.multiplyMatrices(_pivotWorldMat, _partDummy.matrix);
                shoeRef.current?.setMatrixAt(idx * 2 + sideIdx, _finalMat);
            }
            for (let sideIdx = 0; sideIdx < 2; sideIdx++) {
                const side = sideIdx === 0 ? -1 : 1;
                const rotX = sideIdx === 0 ? armRotXLeft : armRotXRight;
                const rotZ = sideIdx === 0 ? 0 : armRotZRight;
                _pivotDummy.position.set(side * 0.26, 1.28, 0);
                _pivotDummy.rotation.set(rotX, 0, rotZ);
                _pivotDummy.scale.set(1, 1, 1);
                _pivotDummy.updateMatrix();
                _pivotWorldMat.multiplyMatrices(_bodyWorldMat, _pivotDummy.matrix);
                _partDummy.position.set(0, -0.22, 0);
                _partDummy.rotation.set(0, 0, 0);
                _partDummy.updateMatrix();
                _finalMat.multiplyMatrices(_pivotWorldMat, _partDummy.matrix);
                armRef.current?.setMatrixAt(idx * 2 + sideIdx, _finalMat);
                _partDummy.position.set(0, -0.46, 0);
                _partDummy.updateMatrix();
                _finalMat.multiplyMatrices(_pivotWorldMat, _partDummy.matrix);
                handRef.current?.setMatrixAt(idx * 2 + sideIdx, _finalMat);
            }
            _pivotDummy.position.set(0, 1.54, 0);
            _pivotDummy.rotation.set(0, headRotY, 0);
            _pivotDummy.scale.set(1, 1, 1);
            _pivotDummy.updateMatrix();
            _pivotWorldMat.multiplyMatrices(_bodyWorldMat, _pivotDummy.matrix);
            headRef.current?.setMatrixAt(idx, _pivotWorldMat);
            _partDummy.position.set(0, 0.12, -0.01);
            _partDummy.rotation.set(0, 0, 0);
            _partDummy.updateMatrix();
            _finalMat.multiplyMatrices(_pivotWorldMat, _partDummy.matrix);
            hairRef.current?.setMatrixAt(idx, _finalMat);
            if (uniformSlot >= 0) {
                _partDummy.position.set(0, 0.09, 0.13);
                _partDummy.updateMatrix();
                _finalMat.multiplyMatrices(_pivotWorldMat, _partDummy.matrix);
                capRef.current?.setMatrixAt(uniformSlot, _finalMat);
            }
        };
        for (let aIdx = 0; aIdx < STATIC_ATTENDANTS.length; aIdx++) {
            const a = STATIC_ATTENDANTS[aIdx];
            const t = elapsed + a.phaseOffset;
            writePose(aIdx, true, a.x, a.y, a.z, a.yaw, 0, 0, 0, -0.5 + Math.cos(t * 2.2) * 0.16, -0.65 + Math.sin(t * 2.8) * 0.25, -0.12, Math.sin(t * 1.1) * 0.22, aIdx);
            const sp = staticSpriteRefs.current[aIdx];
            if (sp) {
                const dSq = (a.x - px) * (a.x - px) + (a.z - pz) * (a.z - pz);
                sp.visible = dSq < 92 * 92;
            }
        }
        const shownStage = new Set<string>();
        for (let i = 0; i < director.passengers.length; i++) {
            const p: AirportPassengerState = director.passengers[i];
            const instIdx = STATIC_ATTENDANTS.length + i;
            if (!p.visible) {
                writePose(instIdx, false, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -1);
                bagRef.current?.setMatrixAt(i, _zeroMat);
                bagHandleRef.current?.setMatrixAt(i, _zeroMat);
                const sp = badgeSpritesRef.current[i];
                if (sp)
                    sp.visible = false;
                continue;
            }
            const isWaitingSeated = p.stage === 'waiting-at-gate';
            const isBuying = p.stage === 'buying-ticket';
            const isBoardingWait = p.stage === 'boarding-plane' && p.stageTimer < p.boardingDelay;
            const isMoving = !isWaitingSeated && !isBuying && !isBoardingWait;
            const bodyY = isWaitingSeated ? -0.3 : isMoving ? Math.abs(Math.sin(p.walkPhase)) * 0.045 : 0;
            const legSwing = isMoving ? Math.sin(p.walkPhase) * 0.55 : 0;
            const legL = isWaitingSeated ? -1.38 : legSwing;
            const legR = isWaitingSeated ? -1.38 : -legSwing;
            const armL = isWaitingSeated ? -0.35 : isBuying ? -0.45 + Math.sin(elapsed * 3 + p.id) * 0.1 : -legSwing * 0.65;
            const armR = isWaitingSeated ? -0.35 : isBuying ? -0.68 + Math.sin(elapsed * 4 + p.id) * 0.16 : legSwing * 0.65;
            const headY = isWaitingSeated ? Math.sin(elapsed * 0.8 + p.id) * 0.25 : isBuying ? Math.sin(elapsed * 1.4 + p.id) * 0.12 : 0;
            writePose(instIdx, true, p.x, p.y, p.z, p.yaw, bodyY, legL, legR, armL, armR, 0, headY, -1);
            if (p.bagColor) {
                _pivotDummy.position.set(0.36, isWaitingSeated ? 0.22 : 0.28, isWaitingSeated ? 0.2 : -0.16);
                _pivotDummy.rotation.set(isMoving ? 0.16 : 0, 0, 0);
                _pivotDummy.scale.set(1, 1, 1);
                _pivotDummy.updateMatrix();
                _pivotWorldMat.multiplyMatrices(_groundWorldMat, _pivotDummy.matrix);
                bagRef.current?.setMatrixAt(i, _pivotWorldMat);
                _partDummy.position.set(0, 0.34, 0);
                _partDummy.rotation.set(0, 0, 0);
                _partDummy.scale.set(1, 1, 1);
                _partDummy.updateMatrix();
                _finalMat.multiplyMatrices(_pivotWorldMat, _partDummy.matrix);
                bagHandleRef.current?.setMatrixAt(i, _finalMat);
            }
            else {
                bagRef.current?.setMatrixAt(i, _zeroMat);
                bagHandleRef.current?.setMatrixAt(i, _zeroMat);
            }
            const sprite = badgeSpritesRef.current[i];
            if (sprite) {
                const distToPlayer = Math.hypot(p.x - px, p.z - pz);
                const stageKey = `${p.gateId}:${p.stage}`;
                const allowBadge = distToPlayer < 78 &&
                    p.stage !== 'boarded' &&
                    !shownStage.has(stageKey) &&
                    (p.stage === 'buying-ticket' ||
                        p.stage === 'waiting-at-gate' ||
                        p.stage === 'boarding-plane' ||
                        p.stage === 'walking-to-gate');
                if (allowBadge) {
                    shownStage.add(stageKey);
                    sprite.visible = true;
                    sprite.position.set(p.x, p.y + 2.38, p.z);
                    const gate = GATE_BY_ID[p.gateId];
                    const texKey = p.stage;
                    const desiredText = p.stage === 'buying-ticket'
                        ? `Buying Ticket · ${gate.flight}`
                        : p.stage === 'waiting-at-gate'
                            ? `Waiting · ${gate.gateLabel} (Listening)`
                            : p.stage === 'boarding-plane'
                                ? `PA Called! Boarding ${gate.gateLabel}`
                                : `To ${gate.gateLabel} Waiting Lounge`;
                    if (lastStageBadgeRef.current[i] !== desiredText) {
                        lastStageBadgeRef.current[i] = desiredText;
                        const color = texKey === 'buying-ticket'
                            ? '#ffc23a'
                            : texKey === 'boarding-plane'
                                ? '#34d399'
                                : texKey === 'waiting-at-gate'
                                    ? '#a78bfa'
                                    : '#38bdf8';
                        (sprite.material as THREE.SpriteMaterial).map = getSpeechBadgeTexture(desiredText, color);
                        (sprite.material as THREE.SpriteMaterial).needsUpdate = true;
                    }
                    void badgeTextures;
                }
                else {
                    sprite.visible = false;
                }
            }
        }
        const activeMeshes = [
            torsoRef.current,
            legRef.current,
            shoeRef.current,
            armRef.current,
            handRef.current,
            headRef.current,
            hairRef.current,
            bagRef.current,
            bagHandleRef.current,
            stripeRef.current,
            capRef.current,
        ];
        for (const mesh of activeMeshes) {
            if (mesh)
                mesh.instanceMatrix.needsUpdate = true;
        }
    });
    void BOARDING_ANNOUNCE_INTERVAL_SEC;
    return (<group ref={crowdGroupRef}>
      <instancedMesh ref={torsoRef} args={[geos.torso, baseBodyMat, totalHumans]} frustumCulled={false}/>
      <instancedMesh ref={legRef} args={[geos.leg, baseBodyMat, totalHumans * 2]} frustumCulled={false}/>
      <instancedMesh ref={shoeRef} args={[geos.shoe, shoeMat, totalHumans * 2]} frustumCulled={false}/>
      <instancedMesh ref={armRef} args={[geos.arm, baseBodyMat, totalHumans * 2]} frustumCulled={false}/>
      <instancedMesh ref={handRef} args={[geos.hand, baseBodyMat, totalHumans * 2]} frustumCulled={false}/>
      <instancedMesh ref={headRef} args={[geos.head, baseBodyMat, totalHumans]} frustumCulled={false}/>
      <instancedMesh ref={hairRef} args={[geos.hair, baseBodyMat, totalHumans]} frustumCulled={false}/>
      <instancedMesh ref={bagRef} args={[geos.bag, baseBodyMat, paxCount]} frustumCulled={false}/>
      <instancedMesh ref={bagHandleRef} args={[geos.bagHandle, bagHandleMat, paxCount]} frustumCulled={false}/>
      <instancedMesh ref={stripeRef} args={[geos.badgeStripe, stripeMat, STATIC_ATTENDANTS.length]} frustumCulled={false}/>
      <instancedMesh ref={capRef} args={[geos.cap, capMat, STATIC_ATTENDANTS.length]} frustumCulled={false}/>

      {STATIC_ATTENDANTS.map((a, aIdx) => staticBadgeTextures[aIdx] ? (<sprite key={`static-badge-${aIdx}`} ref={(sp) => {
                staticSpriteRefs.current[aIdx] = sp;
            }} position={[a.x, a.y + 2.38, a.z]} scale={[3.4, 0.85, 1]}>
            <spriteMaterial map={staticBadgeTextures[aIdx]!} transparent depthWrite={false}/>
          </sprite>) : null)}

      {initialSnapshots.map((p, idx) => (<sprite key={`ap-pax-badge-${p.id}`} ref={(sp) => {
                badgeSpritesRef.current[idx] = sp;
            }} position={[p.x, p.y + 2.38, p.z]} scale={[3.8, 0.92, 1]} visible={false}>
          <spriteMaterial map={badgeTextures['waiting-at-gate']} transparent depthWrite={false}/>
        </sprite>))}
    </group>);
}
export function AirportInteriorConcourseLife() {
    const directorRef = useRef({ elapsed: 0, announced: false, nextAnnounce: 3.5 });
    const waitingRefs = useRef<(AgentMeshRefs | null)[]>([]);
    const buyerRef = useRef<AgentMeshRefs | null>(null);
    useFrame((state, rawDelta) => {
        const store = useGameStore.getState();
        if (store.isPaused)
            return;
        const dt = clampDelta(rawDelta);
        const dir = directorRef.current;
        dir.elapsed += dt;
        if (dir.elapsed >= dir.nextAnnounce) {
            dir.announced = true;
            dir.nextAnnounce = dir.elapsed + 22;
            const msg = 'Attention FreeCity International Airport passengers, FreeCity Airlines Flight FC-118 is now boarding at the North Gate. Please proceed to the aircraft.';
            if (!store.muted) {
                audioEngine.playAirportAnnouncement(msg, Math.min(1, store.masterVolume * store.sfxVolume));
            }
            store.setAirportAnnouncement({
                flight: 'FC-118',
                gate: 'NORTH GATE',
                destination: 'Mega Airport Hub',
                text: msg,
                expiresAt: Date.now() + 9000,
            });
        }
        const b = buyerRef.current;
        if (b?.root) {
            const cycle = (dir.elapsed * 0.085) % 1;
            if (cycle < 0.35) {
                b.root.position.set(1.4, 0, -6.2);
                b.root.rotation.set(0, Math.PI, 0);
                if (b.leftLeg)
                    b.leftLeg.rotation.x = 0;
                if (b.rightLeg)
                    b.rightLeg.rotation.x = 0;
                if (b.rightArm)
                    b.rightArm.rotation.x = -0.7 + Math.sin(state.clock.elapsedTime * 3.2) * 0.2;
            }
            else {
                const walkT = (cycle - 0.35) / 0.65;
                b.root.position.set(1.4 * (1 - walkT), 0, -6.2 - walkT * 6.4);
                b.root.rotation.set(0, Math.PI, 0);
                const swing = Math.sin(dir.elapsed * 7.5) * 0.55;
                if (b.leftLeg)
                    b.leftLeg.rotation.x = swing;
                if (b.rightLeg)
                    b.rightLeg.rotation.x = -swing;
                if (b.rightArm)
                    b.rightArm.rotation.x = swing * 0.6;
                if (b.leftArm)
                    b.leftArm.rotation.x = -swing * 0.6;
            }
        }
        const cyclePhase = (dir.elapsed - 3.5 + 22) % 22;
        const isBoardingNow = dir.announced && cyclePhase < 9.5;
        const baseCoords: [
            number,
            number,
            number
        ][] = [
            [-8.2, 1.8, Math.PI / 2],
            [-8.2, 3.2, Math.PI / 2],
            [8.2, 2.5, -Math.PI / 2],
        ];
        for (let i = 0; i < baseCoords.length; i++) {
            const r = waitingRefs.current[i];
            if (!r?.root)
                continue;
            const [sx, sz, syaw] = baseCoords[i];
            if (!isBoardingNow) {
                r.root.visible = true;
                r.root.position.set(sx, 0, sz);
                r.root.rotation.set(0, syaw, 0);
                if (r.body)
                    r.body.position.y = -0.3;
                if (r.leftLeg)
                    r.leftLeg.rotation.x = -1.35;
                if (r.rightLeg)
                    r.rightLeg.rotation.x = -1.35;
                if (r.rightArm)
                    r.rightArm.rotation.x = -0.35;
                if (r.leftArm)
                    r.leftArm.rotation.x = -0.35;
            }
            else {
                const tWalk = Math.max(0, (cyclePhase - i * 0.6) / 6.5);
                if (tWalk >= 1) {
                    r.root.visible = false;
                }
                else {
                    r.root.visible = true;
                    const x = sx * (1 - tWalk);
                    const z = sz + (-12.8 - sz) * tWalk;
                    r.root.position.set(x, 0, z);
                    r.root.rotation.set(0, Math.atan2(-x, -12.8 - sz), 0);
                    if (r.body)
                        r.body.position.y = Math.abs(Math.sin(dir.elapsed * 7.5 + i)) * 0.04;
                    const swing = Math.sin(dir.elapsed * 7.8 + i) * 0.55;
                    if (r.leftLeg)
                        r.leftLeg.rotation.x = swing;
                    if (r.rightLeg)
                        r.rightLeg.rotation.x = -swing;
                    if (r.rightArm)
                        r.rightArm.rotation.x = swing * 0.65;
                    if (r.leftArm)
                        r.leftArm.rotation.x = -swing * 0.65;
                }
            }
        }
    });
    return (<group>
      
      <TicketCounterAgent position={[0, 0, -9.8]} label="Check-In & Boarding"/>

      
      <ArticulatedAirportPerson shirtColor="#0284c7" pantsColor="#1e293b" skinColor="#e2b494" hairColor="#1c1917" bagColor="#0369a1" hasBadgeText="Buying Ticket..." badgeColor="#ffc23a" registerRefs={(r) => {
            buyerRef.current = r;
        }}/>

      
      {[
            { shirt: '#e11d48', bag: '#991b1b', label: 'Waiting for PA Call' },
            { shirt: '#10b981', bag: '#374151', label: undefined },
            { shirt: '#f59e0b', bag: '#0f172a', label: undefined },
        ].map((cfg, idx) => (<ArticulatedAirportPerson key={`int-pax-${idx}`} shirtColor={cfg.shirt} pantsColor="#334155" skinColor="#c68b6e" hairColor="#3b2416" bagColor={cfg.bag} hasBadgeText={cfg.label} badgeColor="#34d399" registerRefs={(r) => {
                waitingRefs.current[idx] = r;
            }}/>))}
    </group>);
}
