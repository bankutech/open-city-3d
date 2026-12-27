import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { VehicleClass } from '../config/cityLayout';
import { animateCarModel, instantiateCarModel, resolveCarModelUrl, useCarTemplate, type CarModelFile } from './carModels';
import { ContactBlobShadow } from '../world/ContactBlobShadow';
import { applyMetallicFlakeShader } from '../rendering/automotivePaintShader';
import {
    getHeadlightBeamTexture,
    getLightGlowTexture,
    isLeftIndicatorLit,
    isRightIndicatorLit,
    type TurnSignalState,
} from './vehicleLighting';

export interface VehicleLiveAnim {
    steerAngle: number;
    wheelSpin: number;
    rollAngle: number;
    pitchAngle: number;
    braking: boolean;
    turnSignal?: TurnSignalState;
    nitroActive?: boolean;
}
interface VehicleMeshProps {
    vehicleClass: VehicleClass;
    color: string;
    vehicleId?: string;
    variantIndex?: number;
    modelFile?: CarModelFile;
    showTaxiSign?: boolean;
    headlightsOn?: boolean;
    braking?: boolean;
    turnSignal?: TurnSignalState;
    aiTraffic?: boolean;
    simplified?: boolean;
    animRef?: React.MutableRefObject<VehicleLiveAnim>;
    dirt?: number;
}
const DIRT_COLOR = new THREE.Color('#6b5a43');
interface CachedCarGeos {
    shellGeo: THREE.BufferGeometry;
    glassGeo: THREE.BufferGeometry;
}
const carGeoCache = new Map<VehicleClass, CachedCarGeos>();
function getCachedCarGeometry(vehicleClass: VehicleClass, length: number, width: number, bodyH: number, cabinH: number, isSports: boolean, isSuv: boolean): CachedCarGeos {
    const existing = carGeoCache.get(vehicleClass);
    if (existing)
        return existing;
    const hl = length * 0.5;
    const hw = width * 0.46;
    const bodyShape = new THREE.Shape();
    bodyShape.moveTo(-hl, 0.08);
    bodyShape.lineTo(hl * 0.96, 0.06);
    bodyShape.lineTo(hl, bodyH * 0.46);
    bodyShape.lineTo(hl * 0.94, bodyH * 0.72);
    bodyShape.lineTo(hl * 0.36, bodyH * 0.96);
    bodyShape.lineTo(-hl * 0.48, bodyH * 1.0);
    bodyShape.lineTo(-hl * 0.98, bodyH * 0.92);
    bodyShape.lineTo(-hl, bodyH * 0.4);
    bodyShape.closePath();
    const shellGeo = new THREE.ExtrudeGeometry(bodyShape, {
        depth: hw * 2,
        bevelEnabled: true,
        bevelThickness: 0.06,
        bevelSize: 0.05,
        bevelSegments: 2,
    });
    shellGeo.rotateY(-Math.PI / 2);
    shellGeo.translate(hw, 0, 0);
    const cabShape = new THREE.Shape();
    const frontGlassStart = hl * (isSports ? 0.32 : 0.38);
    const roofFront = hl * (isSports ? 0.02 : 0.1);
    const roofRear = -hl * (isSuv ? 0.78 : isSports ? 0.48 : 0.52);
    const rearGlassEnd = -hl * (isSuv ? 0.94 : 0.88);
    const baseCabY = bodyH * 0.88;
    const topCabY = bodyH + cabinH;
    cabShape.moveTo(rearGlassEnd, baseCabY);
    cabShape.lineTo(frontGlassStart, baseCabY);
    cabShape.lineTo(roofFront, topCabY);
    cabShape.lineTo(roofRear, topCabY);
    cabShape.closePath();
    const cabDepth = hw * 1.62;
    const glassGeo = new THREE.ExtrudeGeometry(cabShape, {
        depth: cabDepth,
        bevelEnabled: true,
        bevelThickness: 0.05,
        bevelSize: 0.04,
        bevelSegments: 2,
    });
    glassGeo.rotateY(-Math.PI / 2);
    glassGeo.translate(cabDepth * 0.5, 0, 0);
    const bundle = { shellGeo, glassGeo };
    carGeoCache.set(vehicleClass, bundle);
    return bundle;
}
interface GlbLodConfig {
    geos: CachedCarGeos;
    paintColor: THREE.Color;
    width: number;
    length: number;
    wheelR: number;
    roughness: number;
}
interface GlbCarBodyProps {
    template: THREE.Group;
    color: string;
    dirtFrac: number;
    castShadow: boolean;
    headlightsOn: boolean;
    braking: boolean;
    turnSignal: TurnSignalState;
    isPolice: boolean;
    aiTraffic: boolean;
    showTaxiSign: boolean;
    lodConfig: GlbLodConfig | null;
    animRef?: React.MutableRefObject<VehicleLiveAnim>;
}

interface LightRigProps {
    frontZ: number;
    rearZ: number;
    halfWidth: number;
    headY: number;
    tailY: number;
    headlightsOn: boolean;
    braking: boolean;
    turnSignal: TurnSignalState;
    beamLength: number;
    beamWidth: number;
    singleTrack?: boolean;
    animRef?: React.MutableRefObject<VehicleLiveAnim>;
}

const HEADLIGHT_MAT_OFF_EMISSIVE = new THREE.Color('#1e293b');
const HEADLIGHT_MAT_ON_EMISSIVE = new THREE.Color('#fff6dc');
const AMBER_ON_COLOR = new THREE.Color('#ffaa00');
const AMBER_OFF_COLOR = new THREE.Color('#4d2e08');
const TAIL_RUN_COLOR = new THREE.Color('#ef4444');
const TAIL_BRAKE_COLOR = new THREE.Color('#ff2a2a');
const TAIL_OFF_COLOR = new THREE.Color('#4a1212');
const _carWorldPos = new THREE.Vector3();
const GLB_LOD_DIST_SQ = 58 * 58;
const GLB_AI_LOD_DIST_SQ = 44 * 44;
const LIGHT_THROTTLE_DIST_SQ = 60 * 60;
const BEAM_CUTOFF_DIST_SQ = 85 * 85;
const LIGHT_CULL_DIST_SQ = 145 * 145;

function VehicleLightRig({
    frontZ,
    rearZ,
    halfWidth,
    headY,
    tailY,
    headlightsOn,
    braking,
    turnSignal,
    beamLength,
    beamWidth,
    singleTrack = false,
    animRef,
}: LightRigProps) {
    const glowTex = useMemo(() => getLightGlowTexture(), []);
    const beamTex = useMemo(() => getHeadlightBeamTexture(), []);
    const rigGroupRef = useRef<THREE.Group>(null);
    const beamGroupRef = useRef<THREE.Group>(null);
    const tickRef = useRef(0);
    const leftBulbMeshes = useRef<(THREE.Mesh | null)[]>([]);
    const rightBulbMeshes = useRef<(THREE.Mesh | null)[]>([]);
    const leftBulbRefs = useRef<(THREE.MeshBasicMaterial | null)[]>([]);
    const rightBulbRefs = useRef<(THREE.MeshBasicMaterial | null)[]>([]);
    const leftHaloRefs = useRef<(THREE.Mesh | null)[]>([]);
    const rightHaloRefs = useRef<(THREE.Mesh | null)[]>([]);
    const headHaloRefs = useRef<(THREE.Mesh | null)[]>([]);
    const tailHaloRefs = useRef<(THREE.Mesh | null)[]>([]);
    const indX = singleTrack ? Math.max(0.24, halfWidth * 0.72) : halfWidth * 0.72;
    const headX = singleTrack ? 0 : halfWidth * 0.6;
    const tailX = singleTrack ? 0 : halfWidth * 0.58;

    useFrame((state) => {
        const rig = rigGroupRef.current;
        let distSq = 0;
        if (rig) {
            rig.getWorldPosition(_carWorldPos);
            const dx = _carWorldPos.x - state.camera.position.x;
            const dy = _carWorldPos.y - state.camera.position.y;
            const dz = _carWorldPos.z - state.camera.position.z;
            distSq = dx * dx + dy * dy + dz * dz;
            if (distSq > LIGHT_CULL_DIST_SQ) {
                rig.visible = false;
                return;
            }
            rig.visible = true;
            if (distSq > LIGHT_THROTTLE_DIST_SQ) {
                tickRef.current = (tickRef.current + 1) & 3;
                if (tickRef.current !== 0)
                    return;
            }
        }
        const anim = animRef?.current;
        const activeSignal = anim?.turnSignal ?? turnSignal;
        const t = state.clock.elapsedTime;
        const leftOn = isLeftIndicatorLit(activeSignal, t);
        const rightOn = isRightIndicatorLit(activeSignal, t);
        const isBraking = Boolean(braking || anim?.braking);
        for (let i = 0; i < 2; i++) {
            const lMesh = leftBulbMeshes.current[i];
            if (lMesh)
                lMesh.visible = leftOn;
            const lm = leftBulbRefs.current[i];
            if (lm)
                lm.color.copy(leftOn ? AMBER_ON_COLOR : AMBER_OFF_COLOR);
            const lh = leftHaloRefs.current[i];
            if (lh)
                lh.visible = leftOn;
            const rMesh = rightBulbMeshes.current[i];
            if (rMesh)
                rMesh.visible = rightOn;
            const rm = rightBulbRefs.current[i];
            if (rm)
                rm.color.copy(rightOn ? AMBER_ON_COLOR : AMBER_OFF_COLOR);
            const rh = rightHaloRefs.current[i];
            if (rh)
                rh.visible = rightOn;
        }
        for (let i = 0; i < headHaloRefs.current.length; i++) {
            const hh = headHaloRefs.current[i];
            if (hh)
                hh.visible = headlightsOn;
        }
        for (let i = 0; i < tailHaloRefs.current.length; i++) {
            const th = tailHaloRefs.current[i];
            if (th) {
                th.visible = headlightsOn || isBraking;
                const s = isBraking ? 1.35 : 0.92;
                th.scale.set(s, s, 1);
            }
        }
        if (beamGroupRef.current)
            beamGroupRef.current.visible = headlightsOn && distSq < BEAM_CUTOFF_DIST_SQ;
    });

    const headPositions = singleTrack ? [0] : [-headX, headX];
    const tailPositions = singleTrack ? [0] : [-tailX, tailX];

    return (<group ref={rigGroupRef}>
      <group ref={beamGroupRef} visible={headlightsOn}>
        <mesh position={[0, 0.042, frontZ + beamLength * 0.45]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={2}>
          <planeGeometry args={[beamWidth, beamLength]}/>
          <meshBasicMaterial map={beamTex ?? undefined} color="#fff3cf" transparent opacity={singleTrack ? 0.16 : 0.18} blending={THREE.AdditiveBlending} depthWrite={false}/>
        </mesh>
      </group>

      {headPositions.map((hx, idx) => (<mesh key={`hh-${idx}`} ref={(el) => {
                headHaloRefs.current[idx] = el;
            }} position={[hx, headY, frontZ + 0.04]} visible={headlightsOn} renderOrder={3}>
          <planeGeometry args={[0.72, 0.72]}/>
          <meshBasicMaterial map={glowTex ?? undefined} color="#fff7d6" transparent opacity={0.78} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide}/>
        </mesh>))}

      {tailPositions.map((tx, idx) => (<mesh key={`th-${idx}`} ref={(el) => {
                tailHaloRefs.current[idx] = el;
            }} position={[tx, tailY, rearZ - 0.04]} rotation={[0, Math.PI, 0]} visible={headlightsOn || braking} renderOrder={3}>
          <planeGeometry args={[0.62, 0.52]}/>
          <meshBasicMaterial map={glowTex ?? undefined} color="#ff2a2a" transparent opacity={0.74} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide}/>
        </mesh>))}

      {[frontZ - 0.1, rearZ + 0.1].map((iz, idx) => {
            const iy = idx === 0 ? headY : tailY;
            const haloZ = idx === 0 ? frontZ - 0.02 : rearZ + 0.02;
            const haloRotY = idx === 0 ? 0 : Math.PI;
            return (<group key={`ind-row-${idx}`}>
            <mesh ref={(el) => {
                    leftBulbMeshes.current[idx] = el;
                }} position={[indX, iy, iz]} visible={false}>
              <boxGeometry args={[0.1, 0.06, 0.08]}/>
              <meshBasicMaterial ref={(el) => {
                    leftBulbRefs.current[idx] = el;
                }} color="#ffaa00"/>
            </mesh>
            <mesh ref={(el) => {
                    leftHaloRefs.current[idx] = el;
                }} position={[indX, iy, haloZ]} rotation={[0, haloRotY, 0]} visible={false} renderOrder={4}>
              <planeGeometry args={[0.62, 0.62]}/>
              <meshBasicMaterial map={glowTex ?? undefined} color="#ffb703" transparent opacity={0.96} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide}/>
            </mesh>

            <mesh ref={(el) => {
                    rightBulbMeshes.current[idx] = el;
                }} position={[-indX, iy, iz]} visible={false}>
              <boxGeometry args={[0.1, 0.06, 0.08]}/>
              <meshBasicMaterial ref={(el) => {
                    rightBulbRefs.current[idx] = el;
                }} color="#ffaa00"/>
            </mesh>
            <mesh ref={(el) => {
                    rightHaloRefs.current[idx] = el;
                }} position={[-indX, iy, haloZ]} rotation={[0, haloRotY, 0]} visible={false} renderOrder={4}>
              <planeGeometry args={[0.62, 0.62]}/>
              <meshBasicMaterial map={glowTex ?? undefined} color="#ffb703" transparent opacity={0.96} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide}/>
            </mesh>
          </group>);
        })}
    </group>);
}

function GlbCarBody({ template, color, dirtFrac, castShadow, headlightsOn, braking, turnSignal, isPolice, aiTraffic, showTaxiSign, lodConfig, animRef }: GlbCarBodyProps) {
    const instance = useMemo(() => instantiateCarModel(template, new THREE.Color(color), dirtFrac, castShadow), [template, color, dirtFrac, castShadow]);
    const containerRef = useRef<THREE.Group>(null);
    const glbRootRef = useRef<THREE.Group>(null);
    const lodGroupRef = useRef<THREE.Group>(null);
    const lodTickRef = useRef(0);
    const prevMatRef = useRef<{ hl: boolean | null; brk: boolean | null; runHl: boolean | null; amb: boolean | null }>({
        hl: null,
        brk: null,
        runHl: null,
        amb: null,
    });
    const sirenRedRef = useRef<THREE.MeshBasicMaterial>(null);
    const sirenBlueRef = useRef<THREE.MeshBasicMaterial>(null);
    const flameRef = useRef<THREE.Group>(null);
    const bounds = instance.bounds;
    const halfWidth = Math.max(0.85, (bounds.maxX - bounds.minX) * 0.5);
    const carH = Math.max(1.2, bounds.maxY - bounds.minY);
    const headY = bounds.minY + carH * 0.42;
    const tailY = bounds.minY + carH * 0.5;
    useEffect(() => () => {
        for (const mat of instance.ownedMaterials)
            mat.dispose();
    }, [instance]);
    useFrame((state) => {
        let useLod = false;
        if (lodConfig && !castShadow && containerRef.current) {
            containerRef.current.getWorldPosition(_carWorldPos);
            const dx = _carWorldPos.x - state.camera.position.x;
            const dy = _carWorldPos.y - state.camera.position.y;
            const dz = _carWorldPos.z - state.camera.position.z;
            const thresholdSq = aiTraffic ? GLB_AI_LOD_DIST_SQ : GLB_LOD_DIST_SQ;
            useLod = dx * dx + dy * dy + dz * dz > thresholdSq;
        }
        if (glbRootRef.current)
            glbRootRef.current.visible = !useLod;
        if (lodGroupRef.current)
            lodGroupRef.current.visible = useLod;
        if (useLod) {
            if (sirenRedRef.current && sirenBlueRef.current) {
                lodTickRef.current = (lodTickRef.current + 1) & 3;
                if (lodTickRef.current === 0) {
                    if (headlightsOn || !aiTraffic) {
                        const flash = Math.sin(state.clock.elapsedTime * 16) > 0;
                        sirenRedRef.current.color.set(flash ? '#ff3b3b' : '#450a0a');
                        sirenBlueRef.current.color.set(!flash ? '#38bdf8' : '#0c1e4a');
                    }
                    else {
                        sirenRedRef.current.color.set('#ef4444');
                        sirenBlueRef.current.color.set('#3b82f6');
                    }
                }
            }
            return;
        }
        const anim = animRef?.current;
        if (anim)
            animateCarModel(instance, anim.wheelSpin, anim.steerAngle);
        const prev = prevMatRef.current;
        if (prev.hl !== headlightsOn) {
            prev.hl = headlightsOn;
            const hlIntensity = headlightsOn ? 2.6 : 0.2;
            for (const m of instance.headlightMats) {
                if (m.name === 'Projector' || m.name === 'Bulb') {
                    m.emissive.copy(headlightsOn ? HEADLIGHT_MAT_ON_EMISSIVE : HEADLIGHT_MAT_OFF_EMISSIVE);
                    m.emissiveIntensity = headlightsOn ? 2.4 : 0.1;
                }
                else {
                    m.emissive.copy(headlightsOn ? HEADLIGHT_MAT_ON_EMISSIVE : HEADLIGHT_MAT_OFF_EMISSIVE);
                    m.emissiveIntensity = hlIntensity;
                }
            }
        }
        const isBraking = Boolean(braking || anim?.braking);
        if (prev.brk !== isBraking || prev.runHl !== headlightsOn) {
            prev.brk = isBraking;
            prev.runHl = headlightsOn;
            const tlIntensity = isBraking ? 3.1 : headlightsOn ? 1.55 : 0.2;
            for (const m of instance.taillightMats) {
                m.emissive.copy(isBraking ? TAIL_BRAKE_COLOR : headlightsOn ? TAIL_RUN_COLOR : TAIL_OFF_COLOR);
                m.emissiveIntensity = tlIntensity;
            }
        }
        const activeSignal = anim?.turnSignal ?? turnSignal;
        const amberBlink = isLeftIndicatorLit(activeSignal, state.clock.elapsedTime) || isRightIndicatorLit(activeSignal, state.clock.elapsedTime);
        if (prev.amb !== amberBlink) {
            prev.amb = amberBlink;
            for (const m of instance.amberMats) {
                m.emissive.copy(amberBlink ? AMBER_ON_COLOR : AMBER_OFF_COLOR);
                m.emissiveIntensity = amberBlink ? 2.4 : 0.08;
            }
        }
        if (sirenRedRef.current && sirenBlueRef.current) {
            if (headlightsOn || !aiTraffic) {
                const flash = Math.sin(state.clock.elapsedTime * 16) > 0;
                sirenRedRef.current.color.set(flash ? '#ff3b3b' : '#450a0a');
                sirenBlueRef.current.color.set(!flash ? '#38bdf8' : '#0c1e4a');
            }
            else {
                sirenRedRef.current.color.set('#ef4444');
                sirenBlueRef.current.color.set('#3b82f6');
            }
        }
        if (flameRef.current) {
            const active = Boolean(anim?.nitroActive);
            flameRef.current.visible = active;
            if (active) {
                flameRef.current.scale.z = 0.8 + Math.random() * 0.5;
            }
        }
    });
    return (<group ref={containerRef}>
      <group ref={glbRootRef}>
        <primitive object={instance.root}/>
      </group>
      {lodConfig && (<group ref={lodGroupRef} visible={false} position={[0, lodConfig.wheelR * 0.65, 0]}>
          <mesh geometry={lodConfig.geos.shellGeo}>
            <meshStandardMaterial color={isPolice ? '#f8fafc' : lodConfig.paintColor} roughness={lodConfig.roughness} metalness={0.36}/>
          </mesh>
          <mesh geometry={lodConfig.geos.glassGeo}>
            <meshStandardMaterial color="#0e1724" roughness={0.18} metalness={0.45}/>
          </mesh>
          <mesh position={[0, -lodConfig.wheelR * 0.14, 0]}>
            <boxGeometry args={[lodConfig.width * 0.88, 0.34, lodConfig.length * 0.8]}/>
            <meshStandardMaterial color="#111827" roughness={0.88}/>
          </mesh>
        </group>)}
      <VehicleLightRig frontZ={bounds.maxZ - 0.08} rearZ={bounds.minZ + 0.08} halfWidth={halfWidth} headY={headY} tailY={tailY} headlightsOn={headlightsOn} braking={braking} turnSignal={turnSignal} beamLength={aiTraffic ? 10.5 : 13.5} beamWidth={halfWidth * 3.8} animRef={animRef}/>
      {isPolice && (<group position={[0, 1.47, 0.04]}>
          <mesh>
            <boxGeometry args={[1.18, 0.05, 0.24]}/>
            <meshStandardMaterial color="#0f172a" roughness={0.35} metalness={0.6}/>
          </mesh>
          <mesh position={[-0.36, 0.07, 0]}>
            <boxGeometry args={[0.46, 0.12, 0.22]}/>
            <meshBasicMaterial ref={sirenRedRef} color="#ef4444"/>
          </mesh>
          <mesh position={[0.36, 0.07, 0]}>
            <boxGeometry args={[0.46, 0.12, 0.22]}/>
            <meshBasicMaterial ref={sirenBlueRef} color="#3b82f6"/>
          </mesh>
        </group>)}
      {showTaxiSign && (<group position={[0, 1.54, 0.12]}>
          <mesh>
            <boxGeometry args={[0.48, 0.16, 0.22]}/>
            <meshStandardMaterial color="#fbbf24" emissive="#f59e0b" emissiveIntensity={1.1} roughness={0.3}/>
          </mesh>
        </group>)}
      {!aiTraffic && (<group ref={flameRef} position={[0, 0.28, -2.38]} visible={false}>
          {[-0.42, 0.42].map((fx) => (<mesh key={fx} position={[fx, 0, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <coneGeometry args={[0.11, 0.7, 8]}/>
              <meshBasicMaterial color="#38bdf8" transparent opacity={0.85}/>
            </mesh>))}
        </group>)}
    </group>);
}

export function VehicleBodyMesh({ vehicleClass, color, vehicleId, variantIndex, modelFile, showTaxiSign = false, headlightsOn = false, braking = false, turnSignal = 'off', aiTraffic = false, simplified = aiTraffic, animRef, dirt = 0, }: VehicleMeshProps) {
    const dirtFrac = Math.max(0, Math.min(1, dirt / 100));
    const paintColor = useMemo(() => {
        const c = new THREE.Color(color);
        if (dirt > 0)
            c.lerp(DIRT_COLOR, Math.min(0.62, dirtFrac * 0.62));
        return c;
    }, [color, dirt, dirtFrac]);
    const shellRoughness = 0.16 + dirtFrac * 0.66;
    const shellClearcoat = Math.max(0, 1.0 - dirtFrac * 0.9);
    const shellClearcoatRoughness = 0.05 + dirtFrac * 0.6;
    const bodyGroupRef = useRef<THREE.Group>(null);
    const steerRefs = useRef<(THREE.Group | null)[]>([]);
    const spinRefs = useRef<(THREE.Group | null)[]>([]);
    const tailMatRefs = useRef<(THREE.MeshBasicMaterial | null)[]>([]);
    const sirenRedRef = useRef<THREE.MeshBasicMaterial>(null);
    const sirenBlueRef = useRef<THREE.MeshBasicMaterial>(null);
    const flameRef = useRef<THREE.Group>(null);
    const carModelUrlValue = resolveCarModelUrl(vehicleClass, { vehicleId, variantIndex, modelFile });
    const carTemplate = useCarTemplate(carModelUrlValue);
    const isBike = vehicleClass === 'motorcycle';
    const isCycle = vehicleClass === 'bicycle';
    const isBus = vehicleClass === 'bus';
    const isTruck = vehicleClass === 'truck';
    const isAmbulance = vehicleClass === 'ambulance';
    const isSuv = vehicleClass === 'suv';
    const isDrift = vehicleClass === 'drift';
    const isSports = vehicleClass === 'sports' || isDrift;
    const isPolice = vehicleClass === 'police';
    const flakePaintMat = useMemo(() => {
        const mat = new THREE.MeshPhysicalMaterial({
            color: isPolice ? '#f8fafc' : paintColor,
            roughness: shellRoughness,
            metalness: 0.48 - dirtFrac * 0.22,
            clearcoat: shellClearcoat,
            clearcoatRoughness: shellClearcoatRoughness,
        });
        applyMetallicFlakeShader(mat, { scale: 180, strength: 0.22, fadeDistance: 42 });
        return mat;
    }, [isPolice, paintColor, shellRoughness, dirtFrac, shellClearcoat, shellClearcoatRoughness]);
    useEffect(() => () => flakePaintMat.dispose(), [flakePaintMat]);
    const length = isBike ? 2.2 : isCycle ? 1.85 : isBus ? 11.5 : isTruck ? 7.8 : isAmbulance ? 5.9 : isSuv ? 4.7 : isDrift ? 4.4 : 4.6;
    const width = isBike ? 0.78 : isCycle ? 0.56 : isBus ? 2.5 : isTruck ? 2.45 : isAmbulance ? 2.18 : isSuv ? 1.92 : isDrift ? 1.9 : 1.84;
    const bodyH = isBike ? 0.72 : isCycle ? 0.65 : isBus ? 2.4 : isTruck ? 2.15 : isAmbulance ? 1.92 : isSuv ? 0.84 : isDrift ? 0.58 : isSports ? 0.62 : 0.7;
    const cabinH = isSuv ? 0.68 : isDrift ? 0.42 : isSports ? 0.46 : 0.54;
    const wheelbase = isBike ? 0.75 : isCycle ? 0.62 : isBus ? 3.2 : isTruck ? 2.6 : isAmbulance ? 1.82 : 1.42;
    const wheelR = isBike ? 0.34 : isCycle ? 0.35 : isBus || isTruck ? 0.48 : isAmbulance ? 0.4 : isSuv ? 0.41 : 0.36;
    const roofCenterZ = -length * (isSuv ? 0.17 : isSports ? 0.115 : 0.105);
    const roofCapLen = length * (isSuv ? 0.43 : isSports ? 0.24 : 0.3);
    const carGeos = useMemo(() => {
        if (isBike || isCycle || isBus || isTruck || isAmbulance)
            return null;
        return getCachedCarGeometry(vehicleClass, length, width, bodyH, cabinH, isSports, isSuv);
    }, [vehicleClass, isBike, isCycle, isBus, isTruck, isAmbulance, length, width, bodyH, cabinH, isSports, isSuv]);
    useFrame(() => {
        if (!animRef)
            return;
        const anim = animRef.current;
        if (bodyGroupRef.current) {
            bodyGroupRef.current.rotation.x = anim.pitchAngle;
            bodyGroupRef.current.rotation.z = anim.rollAngle;
        }
        for (const s of steerRefs.current) {
            if (s)
                s.rotation.y = anim.steerAngle;
        }
        for (const w of spinRefs.current) {
            if (w)
                w.rotation.x = anim.wheelSpin;
        }
        const brakeColor = anim.braking ? '#ff2a2a' : headlightsOn ? '#ef4444' : '#8f1d1d';
        for (const m of tailMatRefs.current) {
            if (m)
                m.color.set(brakeColor);
        }
        if (sirenRedRef.current && sirenBlueRef.current) {
            if (headlightsOn || !aiTraffic) {
                const flash = Math.sin(performance.now() * 0.016) > 0;
                sirenRedRef.current.color.set(flash ? '#ff3b3b' : '#450a0a');
                sirenBlueRef.current.color.set(!flash ? '#38bdf8' : '#0c1e4a');
            }
            else {
                sirenRedRef.current.color.set('#ef4444');
                sirenBlueRef.current.color.set('#3b82f6');
            }
        }
        if (flameRef.current) {
            flameRef.current.visible = Boolean(anim.nitroActive);
            if (anim.nitroActive) {
                flameRef.current.scale.z = 0.8 + Math.random() * 0.5;
            }
        }
    });
    if (carTemplate) {
        const lodConfig: GlbLodConfig | null = carGeos
            ? {
                geos: carGeos,
                paintColor,
                width,
                length,
                wheelR,
                roughness: shellRoughness,
            }
            : null;
        return (<group ref={bodyGroupRef}>
            <ContactBlobShadow width={width * 1.16} depth={length * 1.08} opacity={0.62} yOffset={0.03}/>
            <GlbCarBody template={carTemplate} color={color} dirtFrac={dirtFrac} castShadow={!aiTraffic && !simplified} headlightsOn={headlightsOn} braking={braking} turnSignal={turnSignal} isPolice={isPolice} aiTraffic={aiTraffic} showTaxiSign={showTaxiSign} lodConfig={lodConfig} animRef={animRef}/>
        </group>);
    }
    if (isCycle) {
        return (<group ref={bodyGroupRef}>
        <ContactBlobShadow width={0.75} depth={1.85} opacity={0.48} yOffset={0.025}/>
        <mesh position={[0, 0.64, 0.02]} rotation={[0.18, 0, 0]} castShadow={!aiTraffic}>
          <boxGeometry args={[0.06, 0.06, 0.78]}/>
          <meshStandardMaterial color={paintColor} roughness={0.28} metalness={0.55}/>
        </mesh>
        <mesh position={[0, 0.5, 0.18]} rotation={[-0.65, 0, 0]} castShadow={!aiTraffic}>
          <boxGeometry args={[0.055, 0.055, 0.62]}/>
          <meshStandardMaterial color={paintColor} roughness={0.28} metalness={0.55}/>
        </mesh>
        <mesh position={[0, 0.56, -0.18]} rotation={[0.25, 0, 0]} castShadow={!aiTraffic}>
          <cylinderGeometry args={[0.03, 0.03, 0.56, 8]}/>
          <meshStandardMaterial color="#e2e8f0" metalness={0.8} roughness={0.25}/>
        </mesh>
        <mesh position={[0, 0.85, -0.24]}>
          <boxGeometry args={[0.18, 0.06, 0.28]}/>
          <meshStandardMaterial color="#18181b" roughness={0.85}/>
        </mesh>
        <mesh position={[0, 0.62, 0.48]} rotation={[-0.25, 0, 0]}>
          <cylinderGeometry args={[0.025, 0.025, 0.64, 8]}/>
          <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.2}/>
        </mesh>
        <mesh position={[0, 0.92, 0.44]}>
          <boxGeometry args={[0.56, 0.04, 0.04]}/>
          <meshStandardMaterial color="#111827" roughness={0.4} metalness={0.6}/>
        </mesh>
        <mesh position={[0, 0.88, 0.54]}>
          <boxGeometry args={[0.1, 0.08, 0.08]}/>
          <meshBasicMaterial color={headlightsOn ? '#fff7d6' : '#cbd5e1'}/>
        </mesh>
        {[wheelbase, -wheelbase].map((wz, idx) => (<group key={idx} position={[0, wheelR, wz]} ref={(el) => {
                    if (idx === 0)
                        steerRefs.current[0] = el;
                }}>
            <group ref={(el) => {
                    spinRefs.current[idx] = el;
                }}>
              <mesh rotation={[0, Math.PI / 2, 0]}>
                <torusGeometry args={[wheelR - 0.03, 0.035, 8, 20]}/>
                <meshStandardMaterial color="#171717" roughness={0.85}/>
              </mesh>
              <mesh rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[wheelR * 0.82, wheelR * 0.82, 0.02, 12]}/>
                <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.25} transparent opacity={0.45}/>
              </mesh>
            </group>
          </group>))}
      </group>);
    }
    if (isBike) {
        return (<group ref={bodyGroupRef}>
        <ContactBlobShadow width={0.95} depth={2.2} opacity={0.54} yOffset={0.025}/>
        <mesh position={[0, 0.62, 0]} castShadow={!aiTraffic}>
          <boxGeometry args={[0.38, 0.36, 1.5]}/>
          <meshPhysicalMaterial color={paintColor} roughness={0.22} metalness={0.5} clearcoat={0.85}/>
        </mesh>
        <mesh position={[0, 0.85, 0.55]} rotation={[-0.45, 0, 0]} castShadow={!aiTraffic}>
          <boxGeometry args={[0.42, 0.32, 0.52]}/>
          <meshStandardMaterial color="#0f172a" roughness={0.2}/>
        </mesh>
        <mesh position={[0, 0.78, -0.25]}>
          <boxGeometry args={[0.32, 0.12, 0.62]}/>
          <meshStandardMaterial color="#18181b" roughness={0.85}/>
        </mesh>
        <mesh position={[0, 0.75, 0.84]}>
          <boxGeometry args={[0.24, 0.14, 0.08]}/>
          <meshBasicMaterial color={headlightsOn ? '#fff7d6' : '#cbd5e1'}/>
        </mesh>
        <VehicleLightRig frontZ={0.86} rearZ={-0.84} halfWidth={0.34} headY={0.75} tailY={0.76} headlightsOn={headlightsOn} braking={braking} turnSignal={turnSignal} beamLength={aiTraffic ? 8.5 : 11.5} beamWidth={1.6} singleTrack animRef={animRef}/>
        {[wheelbase, -wheelbase].map((wz, idx) => (<group key={idx} position={[0, wheelR, wz]} ref={(el) => {
                    if (idx === 0)
                        steerRefs.current[0] = el;
                }}>
            <group ref={(el) => {
                    spinRefs.current[idx] = el;
                }}>
              <mesh rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[wheelR, wheelR, 0.18, 16]}/>
                <meshStandardMaterial color="#171717" roughness={0.85}/>
              </mesh>
            </group>
          </group>))}
      </group>);
    }
    return (<group ref={bodyGroupRef}>
      <ContactBlobShadow width={width * 1.16} depth={length * 1.08} opacity={0.62} yOffset={0.03}/>

      {carGeos ? (<group position={[0, wheelR * 0.65, 0]}>
          <mesh geometry={carGeos.shellGeo} castShadow={!simplified} receiveShadow={!simplified}>
            {simplified ? (<meshStandardMaterial color={isPolice ? '#f8fafc' : paintColor} roughness={shellRoughness} metalness={0.44 - dirtFrac * 0.2}/>) : (<primitive object={flakePaintMat} attach="material"/>)}
          </mesh>

          <mesh geometry={carGeos.glassGeo}>
            <meshStandardMaterial color="#0e1724" roughness={0.12 + dirtFrac * 0.35} metalness={0.55}/>
          </mesh>

          <mesh position={[0, bodyH + cabinH + 0.015, roofCenterZ]}>
            <boxGeometry args={[width * 0.72, 0.06, roofCapLen]}/>
            <meshStandardMaterial color={isPolice ? '#f8fafc' : paintColor} roughness={shellRoughness} metalness={0.44 - dirtFrac * 0.2}/>
          </mesh>

          {!simplified && dirt > 12 && (
            <group>
              {[-width * 0.455, width * 0.455].map((sx, idx) => (
                <mesh key={`mud-${idx}`} position={[sx, wheelR * 0.45, 0]}>
                  <boxGeometry args={[0.05, 0.26, length * 0.68]}/>
                  <meshStandardMaterial color="#574431" roughness={0.95} transparent opacity={Math.min(0.85, dirtFrac * 0.92)}/>
                </mesh>
              ))}
              <mesh position={[0, wheelR * 0.55, -length * 0.49]}>
                <boxGeometry args={[width * 0.84, 0.28, 0.06]}/>
                <meshStandardMaterial color="#574431" roughness={0.95} transparent opacity={Math.min(0.82, dirtFrac * 0.88)}/>
              </mesh>
            </group>
          )}

          {!simplified && [-width * 0.47, width * 0.47].map((mx, idx) => (<mesh key={idx} position={[mx, bodyH + 0.08, length * 0.14]}>
              <boxGeometry args={[0.16, 0.1, 0.14]}/>
              <meshStandardMaterial color="#111827" roughness={0.3}/>
            </mesh>))}
        </group>) : isBus ? (<group>

          <mesh position={[0, wheelR + bodyH * 0.38, 0]} castShadow={!simplified} receiveShadow={!simplified}>
            <boxGeometry args={[width, bodyH * 0.64, length]}/>
            <meshStandardMaterial color={paintColor} roughness={0.28} metalness={0.34}/>
          </mesh>

          <mesh position={[0, wheelR + bodyH * 0.88, 0]}>
            <boxGeometry args={[width - 0.06, 0.84, length - 0.14]}/>
            <meshStandardMaterial color="#0f172a" roughness={0.12} metalness={0.5}/>
          </mesh>

          <mesh position={[0, wheelR + bodyH + 0.24, 0]}>
            <boxGeometry args={[width - 0.12, 0.26, length - 0.2]}/>
            <meshStandardMaterial color="#e2e8f0" roughness={0.5}/>
          </mesh>
          <mesh position={[0, wheelR + bodyH + 0.44, -0.8]}>
            <boxGeometry args={[1.4, 0.22, 2.8]}/>
            <meshStandardMaterial color="#94a3b8" roughness={0.55}/>
          </mesh>

          <mesh position={[0, wheelR + bodyH + 0.06, length * 0.5 - 0.02]}>
            <boxGeometry args={[1.65, 0.22, 0.08]}/>
            <meshBasicMaterial color="#fbbf24"/>
          </mesh>
          <mesh position={[0, wheelR + 0.65, -length * 0.5 - 0.02]}>
            <boxGeometry args={[1.6, 0.72, 0.06]}/>
            <meshStandardMaterial color="#1e293b" roughness={0.65}/>
          </mesh>

          <mesh position={[0, wheelR + 0.08, length * 0.5 + 0.04]}>
            <boxGeometry args={[width * 0.98, 0.34, 0.14]}/>
            <meshStandardMaterial color="#111827" roughness={0.6}/>
          </mesh>
          <mesh position={[0, wheelR + 0.08, -length * 0.5 - 0.04]}>
            <boxGeometry args={[width * 0.98, 0.34, 0.14]}/>
            <meshStandardMaterial color="#111827" roughness={0.6}/>
          </mesh>
        </group>) : isAmbulance ? (<group>
          <mesh position={[0, wheelR + 0.34, 0]} castShadow={!aiTraffic}>
            <boxGeometry args={[width * 0.92, 0.38, length - 0.25]}/>
            <meshStandardMaterial color="#1f2937" roughness={0.55}/>
          </mesh>
          <mesh position={[0, wheelR + 0.96, 1.95]} castShadow={!simplified}>
            <boxGeometry args={[width - 0.14, 1.18, 1.75]}/>
            <meshStandardMaterial color="#f8fafc" roughness={0.26} metalness={0.2}/>
          </mesh>
          <mesh position={[0, wheelR + 1.48, 2.25]}>
            <boxGeometry args={[width - 0.28, 0.62, 1.25]}/>
            <meshStandardMaterial color="#0f172a" roughness={0.14} metalness={0.5}/>
          </mesh>
          <mesh position={[0, wheelR + 1.38, -0.78]} castShadow={!aiTraffic} receiveShadow>
            <boxGeometry args={[width, 1.96, 3.85]}/>
            <meshStandardMaterial color="#ffffff" roughness={0.28} metalness={0.15}/>
          </mesh>
          <mesh position={[0, wheelR + 1.12, -0.78]}>
            <boxGeometry args={[width + 0.04, 0.24, 3.87]}/>
            <meshStandardMaterial color="#dc2626" roughness={0.35}/>
          </mesh>
          <mesh position={[0, wheelR + 0.88, -0.78]}>
            <boxGeometry args={[width + 0.03, 0.1, 3.86]}/>
            <meshStandardMaterial color="#2563eb" roughness={0.35}/>
          </mesh>
          {[-width * 0.505, width * 0.505].map((sx, idx) => (<group key={idx} position={[sx, wheelR + 1.66, -0.78]}>
              <mesh>
                <boxGeometry args={[0.04, 0.56, 0.18]}/>
                <meshBasicMaterial color="#ef4444"/>
              </mesh>
              <mesh>
                <boxGeometry args={[0.04, 0.18, 0.56]}/>
                <meshBasicMaterial color="#ef4444"/>
              </mesh>
            </group>))}
          <mesh position={[0, wheelR + 1.25, 2.84]}>
            <boxGeometry args={[0.52, 0.16, 0.05]}/>
            <meshBasicMaterial color="#ef4444"/>
          </mesh>
          <mesh position={[0, wheelR + 1.25, 2.84]}>
            <boxGeometry args={[0.16, 0.52, 0.05]}/>
            <meshBasicMaterial color="#ef4444"/>
          </mesh>
          <group position={[0, wheelR + 2.42, 0.72]}>
            <mesh position={[-0.42, 0, 0]}>
              <boxGeometry args={[0.62, 0.18, 0.34]}/>
              <meshBasicMaterial ref={sirenRedRef} color="#ef4444"/>
            </mesh>
            <mesh position={[0.42, 0, 0]}>
              <boxGeometry args={[0.62, 0.18, 0.34]}/>
              <meshBasicMaterial ref={sirenBlueRef} color="#f8fafc"/>
            </mesh>
          </group>
          <mesh position={[0, wheelR + 1.32, -2.72]}>
            <boxGeometry args={[width * 0.86, 1.72, 0.08]}/>
            <meshStandardMaterial color="#e2e8f0" roughness={0.45}/>
          </mesh>
          <mesh position={[0, wheelR + 1.32, -2.74]}>
            <boxGeometry args={[0.07, 1.68, 0.06]}/>
            <meshStandardMaterial color="#334155" metalness={0.6}/>
          </mesh>
        </group>) : (<group>

          <mesh position={[0, wheelR + 0.32, 0]} castShadow={!aiTraffic}>
            <boxGeometry args={[width * 0.88, 0.44, length - 0.3]}/>
            <meshStandardMaterial color="#1f2937" roughness={0.6} metalness={0.5}/>
          </mesh>

          <mesh position={[0, wheelR + 1.38, 2.45]} castShadow={!simplified}>
            <boxGeometry args={[width - 0.12, 1.85, 2.25]}/>
            <meshStandardMaterial color={paintColor} roughness={0.28} metalness={0.35}/>
          </mesh>
          <mesh position={[0, wheelR + 1.68, 2.78]}>
            <boxGeometry args={[width - 0.24, 0.74, 1.7]}/>
            <meshStandardMaterial color="#0f172a" roughness={0.14} metalness={0.5}/>
          </mesh>

          <mesh position={[0, wheelR + 1.72, -1.25]} castShadow={!aiTraffic} receiveShadow>
            <boxGeometry args={[width + 0.06, 2.38, 4.95]}/>
            <meshStandardMaterial color="#e2e8f0" roughness={0.62}/>
          </mesh>

          <mesh position={[0, wheelR + 1.72, -3.75]}>
            <boxGeometry args={[width * 0.86, 2.15, 0.08]}/>
            <meshStandardMaterial color="#cbd5e1" roughness={0.5} metalness={0.3}/>
          </mesh>
          <mesh position={[0, wheelR + 1.72, -3.77]}>
            <boxGeometry args={[0.08, 2.1, 0.06]}/>
            <meshStandardMaterial color="#475569" metalness={0.6}/>
          </mesh>
          <mesh position={[0, wheelR + 0.18, -length * 0.5 - 0.04]}>
            <boxGeometry args={[width * 0.94, 0.26, 0.14]}/>
            <meshStandardMaterial color="#1e293b" roughness={0.55}/>
          </mesh>
        </group>)}

      <mesh position={[0, wheelR * 0.65, 0]}>
        <boxGeometry args={[width * 0.94, 0.16, length * 0.96]}/>
        <meshStandardMaterial color="#0f141c" roughness={0.6}/>
      </mesh>
      <mesh position={[0, wheelR + bodyH * 0.25, length * 0.49]}>
        <boxGeometry args={[width * 0.52, bodyH * 0.34, 0.08]}/>
        <meshStandardMaterial color="#090d14" roughness={0.35} metalness={0.7}/>
      </mesh>

      {isPolice && (<>
          <mesh position={[0, wheelR + bodyH * 0.28, -0.1]}>
            <boxGeometry args={[width * 0.96, bodyH * 0.72, length * 0.42]}/>
            <meshStandardMaterial color="#0f172a" roughness={0.35}/>
          </mesh>
          <group position={[0, wheelR * 0.65 + bodyH + cabinH + 0.1, -0.2]}>
            <mesh position={[-0.36, 0, 0]}>
              <boxGeometry args={[0.55, 0.14, 0.26]}/>
              <meshBasicMaterial ref={sirenRedRef} color="#ef4444"/>
            </mesh>
            <mesh position={[0.36, 0, 0]}>
              <boxGeometry args={[0.55, 0.14, 0.26]}/>
              <meshBasicMaterial ref={sirenBlueRef} color="#3b82f6"/>
            </mesh>
          </group>
        </>)}

      {!aiTraffic && (<group ref={flameRef} position={[0, wheelR * 0.62, -length * 0.56]} visible={false}>
          {[-0.4, 0.4].map((fx) => (<mesh key={fx} position={[fx, 0, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <coneGeometry args={[0.12, 0.72, 8]}/>
              <meshBasicMaterial color="#38bdf8" transparent opacity={0.85}/>
            </mesh>))}
        </group>)}

      {isSports && (<group>
          <mesh position={[0, wheelR * 0.65 + bodyH + (isDrift ? 0.28 : 0.18), -length * 0.45]}>
            <boxGeometry args={[width * (isDrift ? 0.96 : 0.88), 0.06, isDrift ? 0.36 : 0.26]}/>
            <meshStandardMaterial color="#111827" roughness={0.28} metalness={0.68}/>
          </mesh>
          {isDrift && (<>
              <mesh position={[0, wheelR * 0.65 + 0.06, length * 0.49]}>
                <boxGeometry args={[width * 0.98, 0.08, 0.26]}/>
                <meshStandardMaterial color="#0f172a" roughness={0.3} metalness={0.6}/>
              </mesh>
              <mesh position={[0, wheelR * 0.65 + bodyH + 0.03, length * 0.26]}>
                <boxGeometry args={[0.38, 0.03, length * 0.34]}/>
                <meshStandardMaterial color="#111827" roughness={0.35}/>
              </mesh>
              {[-width * 0.38, width * 0.38].map((sx, idx) => (<mesh key={idx} position={[sx, wheelR * 0.65 + bodyH + 0.14, -length * 0.45]}>
                  <boxGeometry args={[0.05, 0.26, 0.22]}/>
                  <meshStandardMaterial color="#0f172a" metalness={0.7}/>
                </mesh>))}
            </>)}
          {[-0.45, 0.45].map((ex, idx) => (<mesh key={idx} position={[ex, wheelR * 0.62, -length * 0.5]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.075, 0.075, 0.18, 8]}/>
              <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.2}/>
            </mesh>))}
        </group>)}

      {[-width * 0.34, width * 0.34].map((hx, idx) => (<mesh key={`hl-${idx}`} position={[hx, wheelR + bodyH * 0.36, length * 0.495]}>
          <boxGeometry args={[0.36, 0.12, 0.07]}/>
          <meshBasicMaterial color={headlightsOn ? '#fff8dc' : '#cbd5e1'}/>
        </mesh>))}

      {[-width * 0.34, width * 0.34].map((tx, idx) => (<mesh key={`tl-${idx}`} position={[tx, wheelR + bodyH * 0.46, -length * 0.498]}>
          <boxGeometry args={[0.42, 0.12, 0.07]}/>
          <meshBasicMaterial ref={(el) => {
                tailMatRefs.current[idx] = el;
            }} color={braking ? '#ff2a2a' : headlightsOn ? '#ef4444' : '#8f1d1d'}/>
        </mesh>))}
      <VehicleLightRig frontZ={length * 0.49} rearZ={-length * 0.49} halfWidth={width * 0.48} headY={wheelR + bodyH * 0.36} tailY={wheelR + bodyH * 0.46} headlightsOn={headlightsOn} braking={braking} turnSignal={turnSignal} beamLength={aiTraffic ? 11.5 : 14.5} beamWidth={width * 2.4} animRef={animRef}/>
      {!simplified && (<mesh position={[0, wheelR + bodyH * 0.25, -length * 0.5]}>
          <boxGeometry args={[0.44, 0.16, 0.05]}/>
          <meshStandardMaterial color="#f8fafc" roughness={0.4}/>
        </mesh>)}

      {[
            [-width * 0.47, wheelbase, true],
            [width * 0.47, wheelbase, true],
            [-width * 0.47, -wheelbase, false],
            [width * 0.47, -wheelbase, false],
        ].map(([wx, wz, isFront], idx) => (<group key={idx} position={[wx as number, wheelR, wz as number]} ref={(el) => {
                if (isFront)
                    steerRefs.current[idx] = el;
            }}>
          <group ref={(el) => {
                spinRefs.current[idx] = el;
            }}>
            <mesh rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[wheelR, wheelR, 0.28, simplified ? 10 : 20]}/>
              <meshStandardMaterial color="#18181b" roughness={0.88}/>
            </mesh>
            {!simplified && (<>
                <mesh rotation={[0, 0, Math.PI / 2]}>
                  <cylinderGeometry args={[wheelR * 0.64, wheelR * 0.64, 0.3, 12]}/>
                  <meshStandardMaterial color="#cbd5e1" metalness={0.88} roughness={0.2}/>
                </mesh>
                <mesh rotation={[0, 0, Math.PI / 2]}>
                  <cylinderGeometry args={[wheelR * 0.24, wheelR * 0.24, 0.32, 8]}/>
                  <meshStandardMaterial color="#1e293b" metalness={0.8} roughness={0.3}/>
                </mesh>
              </>)}
          </group>
        </group>))}
    </group>);
}
