import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { CATEGORY_MAP, SUBTYPE_META } from '../config/cityCatalog';
import { getSurfaceHeight, SIDEWALK_HEIGHT, WEST_AIRPORT_BOUNDS } from '../config/cityLayout';
import { getCityPlaceById } from '../config/cityPlaces';
import { CITY_FACILITIES, type CityFacilitySpec } from '../config/cityPlacesData';
import { useGameStore } from '../store/useGameStore';
import { useIsBlenderReplaced } from './blenderCityStore';
import { PlazaFoodCourtScene } from './PlazaFoodCourtScene';
import { AirplaneModel } from './AirplaneMesh';
import { AirCargoTerminalModel, EvChargingKioskModel, FittedBuildingGltfModel, ModernBusShelterModel, ModernOfficeBuildingModel, WaterfrontObservatoryModel, getFittedBuildingMetrics, resolveFacilityBuildingModelKey } from './CityGltfModels';
import {
    ChildrenPlaygroundPark,
    OpenLocalMarketPavilion,
    SubstationCompoundStructure,
    WaterTankTowerStructure,
} from './ExteriorDetails';
import {
    BuildingPlinth,
    EntrancePlanterPair,
    FACILITY_ASPHALT as ASPHALT,
    FACILITY_GLASS as GLASS,
    FACILITY_GOLD as GOLD,
    FACILITY_GREEN as GREEN,
    FACILITY_POOL_WATER as POOL_WATER,
    FACILITY_SLATE as SLATE,
    FACILITY_STONE as STONE,
    FACILITY_TRIM as TRIM,
    FACILITY_WHITE as WHITE,
    FacadeWindowBands,
    IlluminatedDoorway,
    PerimeterWindowWrap,
    RooftopMechanicalPack,
    facilityMat as mat,
} from './facilityDoorways';

export { AirplaneModel };

const signTexCache = new Map<string, THREE.CanvasTexture>();
function getSignTex(text: string, bg: string, fg: string): THREE.CanvasTexture {
    const key = `${text}|${bg}|${fg}`;
    let tex = signTexCache.get(key);
    if (!tex) {
        const c = document.createElement('canvas');
        c.width = 640;
        c.height = 96;
        const ctx = c.getContext('2d');
        if (ctx) {
            ctx.fillStyle = bg;
            ctx.fillRect(0, 0, c.width, c.height);
            ctx.strokeStyle = fg;
            ctx.lineWidth = 3;
            ctx.strokeRect(3, 3, c.width - 6, c.height - 6);
            ctx.fillStyle = fg;
            ctx.font = '700 34px "Oswald", "Arial Narrow", sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(text.slice(0, 44), c.width / 2, c.height / 2 + 2, c.width - 28);
        }
        tex = new THREE.CanvasTexture(c);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 2;
        signTexCache.set(key, tex);
    }
    return tex;
}

function facingYaw(facing: CityFacilitySpec['facing']): number {
    switch (facing) {
        case 'south':
            return 0;
        case 'north':
            return Math.PI;
        case 'east':
            return Math.PI * 0.5;
        case 'west':
            return -Math.PI * 0.5;
    }
}
function AirTrafficRadarHead({ y }: {
    y: number;
}) {
    const radarRef = useRef<THREE.Group>(null);
    useFrame((state) => {
        if (radarRef.current) {
            radarRef.current.rotation.y = state.clock.elapsedTime * 1.15;
        }
    });
    return (<group ref={radarRef} position={[0, y, 0]}>
      <mesh position={[0, 0.55, 0]} material={TRIM} castShadow>
        <cylinderGeometry args={[0.35, 0.5, 1.1, 10]}/>
      </mesh>
      <mesh position={[0, 1.35, 0]} material={mat('#f59e0b', 0.35, 0.35, '#f59e0b', 0.45)} castShadow>
        <boxGeometry args={[5.4, 0.72, 0.55]}/>
      </mesh>
      <mesh position={[0, 2.05, 0]} material={mat('#ef4444', 0.2, 0.1, '#ef4444', 1.8)}>
        <sphereGeometry args={[0.32, 10, 10]}/>
      </mesh>
    </group>);
}
function ensureReadableSignFg(fg: string, bg: string): string {
    const parse = (hex: string) => {
        const h = hex.replace('#', '');
        if (h.length !== 6)
            return [255, 255, 255];
        return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
    };
    const [r, g, b] = parse(fg);
    const [br, bgc, bb] = parse(bg);
    const lumFg = 0.299 * r + 0.587 * g + 0.114 * b;
    const lumBg = 0.299 * br + 0.587 * bgc + 0.114 * bb;
    if (Math.abs(lumFg - lumBg) < 70) {
        return lumBg < 128 ? '#f8fafc' : '#0f172a';
    }
    return fg;
}
function FacilitySign({ text, bg, fg, w, h, y, z, }: {
    text: string;
    bg: string;
    fg: string;
    w: number;
    h: number;
    y: number;
    z: number;
}) {
    const readableFg = ensureReadableSignFg(fg, bg);
    const tex = useMemo(() => getSignTex(text.toUpperCase(), bg, readableFg), [text, bg, readableFg]);
    return (<mesh position={[0, y, z]}>
      <planeGeometry args={[w, h]}/>
      <meshStandardMaterial map={tex} emissive={readableFg} emissiveMap={tex} emissiveIntensity={0.28}/>
    </mesh>);
}
function SpaPavilionBody({ fac, localW, accent, wallColor, }: {
    fac: CityFacilitySpec;
    localW: number;
    accent: string;
    wallColor: string;
}) {
    const stone = mat('#ece7de', 0.82, 0.04);
    const slate = mat('#2b3640', 0.6, 0.2);
    const timber = mat('#9a7452', 0.7, 0.05);
    const plaster = mat(wallColor, 0.8, 0.05);
    const trim = mat(accent, 0.4, 0.35);
    const frame = mat('#1c222b', 0.4, 0.6);
    const leaf = mat('#3f7d4f', 0.9, 0);
    const lamp = mat('#fff3d1', 0.5, 0, '#fde68a', 1.1);
    const bollards = [-5.5, -2.5, 2.5, 5.5];
    return (<group>
      <mesh position={[0, 0.25, 0]} material={slate} receiveShadow>
        <boxGeometry args={[localW - 0.4, 0.5, 11.6]}/>
      </mesh>

      <mesh position={[0, 3.8, -0.5]} material={plaster} castShadow receiveShadow>
        <boxGeometry args={[14, 6.6, 9]}/>
      </mesh>
      <mesh position={[0, 3.4, 4.02]} material={GLASS}>
        <planeGeometry args={[12, 5.2]}/>
      </mesh>
      {[-5.5, -3.3, -1.1, 1.1, 3.3, 5.5].map((x) => (<mesh key={`mullion-${x}`} position={[x, 3.4, 4.06]} material={frame}>
          <boxGeometry args={[0.12, 5.2, 0.12]}/>
        </mesh>))}

      <mesh position={[0, 7.3, 0.2]} material={slate} castShadow>
        <boxGeometry args={[16.4, 0.4, 10.4]}/>
      </mesh>
      <mesh position={[0, 7.0, 5.3]} material={trim}>
        <boxGeometry args={[16.4, 0.2, 0.25]}/>
      </mesh>
      <mesh position={[0, 6.9, 3.2]} material={lamp}>
        <boxGeometry args={[12, 0.06, 0.3]}/>
      </mesh>

      <mesh position={[-8.3, 2.6, -2.2]} material={stone} castShadow receiveShadow>
        <boxGeometry args={[3.4, 4.2, 6.4]}/>
      </mesh>
      <mesh position={[8.3, 2.6, -2.2]} material={timber} castShadow receiveShadow>
        <boxGeometry args={[3.4, 4.2, 6.4]}/>
      </mesh>
      {[-8.3, 8.3].map((x) => (<mesh key={`wing-glass-${x}`} position={[x, 2.6, 1.03]} material={GLASS}>
          <planeGeometry args={[2.4, 2.6]}/>
        </mesh>))}
      <mesh position={[0, 0.9, 1.7]} material={leaf}>
        <boxGeometry args={[3.2, 1.0, 0.7]}/>
      </mesh>

      <IlluminatedDoorway width={3.6} height={3.3} z={4.12} accent={accent} withCanopy={false}/>
      <mesh position={[0, 5.3, 5.0]} material={slate} castShadow>
        <boxGeometry args={[7.2, 0.3, 1.8]}/>
      </mesh>
      {[-3.4, 3.4].map((x) => (<mesh key={`canopy-post-${x}`} position={[x, 2.65, 5.6]} material={timber} castShadow>
          <boxGeometry args={[0.2, 5.3, 0.2]}/>
        </mesh>))}
      <FacilitySign text={fac.name} bg="#0f172a" fg={accent} w={Math.min(localW - 4, 11)} h={1.1} y={6.4} z={4.12}/>

      {[-6.0, 6.0].map((x) => (<group key={`planter-${x}`}>
          <mesh position={[x, 0.8, 5.2]} material={stone} castShadow>
            <boxGeometry args={[2.2, 0.6, 1.0]}/>
          </mesh>
          <mesh position={[x, 1.7, 5.2]} material={leaf} castShadow>
            <sphereGeometry args={[0.7, 12, 10]}/>
          </mesh>
        </group>))}
      {bollards.map((x) => (<mesh key={`bollard-${x}`} position={[x, 0.4, 5.8]} material={lamp}>
          <cylinderGeometry args={[0.12, 0.12, 0.5, 8]}/>
        </mesh>))}
    </group>);
}
function FacilityArchitecture({ fac }: {
    fac: CityFacilitySpec;
}) {
    const subMeta = SUBTYPE_META[fac.subType];
    const catMeta = CATEGORY_MAP[subMeta.category];
    const arch = subMeta.archKind;
    const yaw = facingYaw(fac.facing);
    const localW = fac.facing === 'east' || fac.facing === 'west' ? fac.d : fac.w;
    const localD = fac.facing === 'east' || fac.facing === 'west' ? fac.w : fac.d;
    const h = fac.h;
    const wallColor = fac.color ?? '#dce2e8';
    const accent = fac.trimColor ?? catMeta.color;
    const wallMat = mat(wallColor, 0.78, 0.08);
    const accentMat = mat(accent, 0.48, 0.25);
    const roofMat = mat('#475569', 0.65, 0.25);
    const frontZ = localD * 0.5;
    const signW = Math.min(localW - 2, 18);
    const signH = Math.max(1.4, Math.min(2.6, signW * 0.18));
    const isOnWestAirport = fac.x >= WEST_AIRPORT_BOUNDS.minX &&
        fac.x <= WEST_AIRPORT_BOUNDS.maxX &&
        fac.z >= WEST_AIRPORT_BOUNDS.minZ &&
        fac.z <= WEST_AIRPORT_BOUNDS.maxZ;
    const groundY = isOnWestAirport || fac.z > 650 ? getSurfaceHeight(fac.x, fac.z) : fac.z > 430 ? 0.16 : SIDEWALK_HEIGHT;
    if (fac.id === 'fac-palmwood-house-1' ||
        fac.id === 'fac-palmwood-house-2' ||
        fac.id === 'fac-palmwood-house-3' ||
        fac.id === 'fac-palmwood-house-4' ||
        (fac.isBuildingShell && h <= 55)) {
        const isHouse = fac.id.startsWith('fac-palmwood-house-');
        const modelKey = isHouse ? 'suburban-villa' : 'hotel-midrise';
        const fitW = Math.max(4, localW - 0.5);
        const fitD = Math.max(4, localD - 0.5);
        const fitH = Math.max(5, h);
        const metrics = getFittedBuildingMetrics(modelKey, fitW, fitH, fitD);
        return (<group position={[fac.x, groundY, fac.z]} rotation={[0, yaw, 0]}>
        <FittedBuildingGltfModel modelKey={modelKey} targetW={fitW} targetH={fitH} targetD={fitD} position={[0, 0.04, 0]}/>
        <group position={[0, 0, metrics.signZ]}>
          <mesh position={[0, metrics.signY, -0.06]} material={SLATE}>
            <boxGeometry args={[Math.min(fitW - 2, 14), 1.45, 0.12]}/>
          </mesh>
          <FacilitySign text={fac.name} bg="#0b1320" fg={accent} w={Math.min(fitW - 2.4, 13.6)} h={1.25} y={metrics.signY} z={0.03}/>
        </group>
      </group>);
    }
    if (fac.isBuildingShell) {
        const signY = 5.8;
        const shellSignW = Math.min(localW - 3, 20);
        const shellSignH = 2.1;
        const signZ = frontZ + 0.22;
        return (<group position={[fac.x, groundY, fac.z]} rotation={[0, yaw, 0]}>
        <mesh position={[0, 2.4, frontZ + 0.04]} material={GLASS}>
          <planeGeometry args={[Math.max(8, localW - 6), 3.8]}/>
        </mesh>
        {[-localW * 0.36, localW * 0.36].map((px) => (<group key={`sh-pil-${px}`} position={[px, 0, frontZ + 1.2]}>
            <mesh position={[0, 2.4, 0]} material={STONE} castShadow>
              <boxGeometry args={[0.85, 4.8, 0.85]}/>
            </mesh>
            <mesh position={[0, 0.6, 1.4]} material={TRIM} castShadow>
              <boxGeometry args={[1.5, 0.9, 1.2]}/>
            </mesh>
            <mesh position={[0, 1.35, 1.4]} material={GREEN} castShadow>
              <sphereGeometry args={[0.75, 10, 8]}/>
            </mesh>
          </group>))}
        <IlluminatedDoorway width={4.6} height={3.5} z={frontZ + 0.08} accent={accent} withCanopy/>
        <FacilitySign text={fac.name} bg="#0b1320" fg={accent} w={shellSignW} h={shellSignH} y={signY} z={signZ}/>
      </group>);
    }
    if (fac.id === 'fac-central-plaza-park' ||
        fac.id === 'fac-midtown-botanical-garden' ||
        fac.id === 'fac-university-quad-park' ||
        fac.id === 'fac-palmwood-pond-park' ||
        fac.id === 'fac-university-stadium' ||
        fac.id === 'fac-harbor-warehouse' ||
        fac.id === 'fac-east-industrial-estate') {
        return (<group position={[fac.x, groundY, fac.z]} rotation={[0, yaw, 0]}>
        <FacilitySign text={fac.name} bg="#0b1320" fg={accent} w={14} h={1.9} y={2.4} z={frontZ - 1.5}/>
        <mesh position={[-6.4, 1.2, frontZ - 1.5]} material={TRIM} castShadow>
          <cylinderGeometry args={[0.14, 0.14, 2.4, 8]}/>
        </mesh>
        <mesh position={[6.4, 1.2, frontZ - 1.5]} material={TRIM} castShadow>
          <cylinderGeometry args={[0.14, 0.14, 2.4, 8]}/>
        </mesh>
      </group>);
    }
    if (fac.id === 'fac-midtown-creator-cowork') {
        const graniteApron = mat('#cbd5e1', 0.8, 0.06);
        const plazaWalk = mat('#475569', 0.72, 0.1);
        return (<group position={[fac.x, groundY, fac.z]} rotation={[0, yaw, 0]}>
        <mesh position={[0, 0.04, 0]} material={graniteApron} receiveShadow>
          <boxGeometry args={[localW - 1.2, 0.08, localD - 1.2]}/>
        </mesh>
        <mesh position={[0, 0.06, 11.4]} material={plazaWalk} receiveShadow>
          <boxGeometry args={[8.4, 0.08, 7.6]}/>
        </mesh>
        <ModernOfficeBuildingModel position={[0, 0.08, -0.7]} scale={1.22}/>
        <group position={[0, 0, 8.45]}>
          <mesh position={[0, 5.85, -0.08]} material={SLATE} castShadow>
            <boxGeometry args={[10.4, 1.3, 0.14]}/>
          </mesh>
          <FacilitySign text={fac.name} bg="#0f172a" fg="#38bdf8" w={10.1} h={1.12} y={5.85} z={0.02}/>
        </group>
      </group>);
    }
    if (fac.id === 'fac-marine-observatory') {
        const coastalSlate = mat('#334155', 0.78, 0.08);
        const boardwalkTrim = mat('#94a3b8', 0.74, 0.06);
        return (<group position={[fac.x, groundY, fac.z]} rotation={[0, yaw, 0]}>
        <mesh position={[0, 0.04, 0]} material={coastalSlate} receiveShadow>
          <boxGeometry args={[localW - 1.0, 0.08, localD - 1.0]}/>
        </mesh>
        <mesh position={[0, 0.06, 13.4]} material={boardwalkTrim} receiveShadow>
          <boxGeometry args={[9.6, 0.08, 8.2]}/>
        </mesh>
        <WaterfrontObservatoryModel position={[0, 0.08, 0]} scale={0.88}/>
        <group position={[0, 0, 9.65]}>
          <mesh position={[0, 9.25, -0.08]} material={SLATE} castShadow>
            <boxGeometry args={[12.8, 1.4, 0.14]}/>
          </mesh>
          <FacilitySign text={fac.name} bg="#082f49" fg="#22d3ee" w={12.4} h={1.2} y={9.25} z={0.02}/>
        </group>
      </group>);
    }
    if (fac.id === 'fac-eclipse-vip-plaza') {
        const clubStone = mat('#2a3142', 0.62, 0.14);
        const upperStone = mat('#343c50', 0.56, 0.16);
        const travertine = mat('#ded7c7', 0.72, 0.05);
        const awningDeck = mat('#252b3b', 0.48, 0.28);
        const neonPink = mat('#ec4899', 0.2, 0.25, '#ec4899', 2.2);
        const neonCyan = mat('#38bdf8', 0.2, 0.25, '#38bdf8', 1.9);
        const warmGlow = mat('#fef3c7', 0.18, 0.08, '#f59e0b', 1.35);
        const atriumGlass = mat('#2c1d3d', 0.12, 0.35, '#f472b6', 0.65, 0.9);
        const sofaVelvet = mat('#701a75', 0.82, 0.04);
        const carpet = mat('#9d174d', 0.88, 0.02);
        const ropeMat = mat('#7f1d1d', 0.84, 0.04);
        const woodDeck = mat('#4b3629', 0.78, 0.04);
        return (<group position={[fac.x, groundY, fac.z]} rotation={[0, yaw, 0]}>
        <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]} material={ASPHALT} receiveShadow>
          <planeGeometry args={[localW, localD]}/>
        </mesh>
        <mesh position={[0, 0.08, 2.4]} rotation={[-Math.PI / 2, 0, 0]} material={mat('#252b3b', 0.84, 0.06)} receiveShadow>
          <planeGeometry args={[localW - 1.4, 9.8]}/>
        </mesh>
        <mesh position={[0, 0.42, -4.1]} material={travertine} castShadow receiveShadow>
          <boxGeometry args={[48.8, 0.84, 7.2]}/>
        </mesh>
        <mesh position={[0, 4.4, -4.1]} material={clubStone} castShadow receiveShadow>
          <boxGeometry args={[48.0, 7.6, 6.6]}/>
        </mesh>
        <mesh position={[0, 8.35, -4.1]} material={upperStone} castShadow>
          <boxGeometry args={[49.0, 0.46, 7.4]}/>
        </mesh>
        <mesh position={[0, 8.65, -4.1]} material={neonPink}>
          <boxGeometry args={[49.2, 0.18, 7.5]}/>
        </mesh>
        <mesh position={[0, 4.6, -0.78]} material={atriumGlass}>
          <planeGeometry args={[38.0, 4.2]}/>
        </mesh>
        <FacadeWindowBands width={46} height={8.0} x={0} z={-0.74} startY={5.6} floorSpacing={2.8} maxFloors={1} accent="#f472b6" mullionStep={4.2}/>
        <FacadeWindowBands width={46} height={8.0} x={0} z={-7.44} startY={5.2} floorSpacing={2.8} maxFloors={1} accent="#38bdf8" mullionStep={4.4} rotationY={Math.PI}/>
        {[-21.5, -13.5, -6.5, 6.5, 13.5, 21.5].map((px, idx) => (<group key={`pil-${px}`} position={[px, 4.4, -0.74]}>
            <mesh material={travertine} castShadow>
              <boxGeometry args={[0.9, 7.8, 0.34]}/>
            </mesh>
            <mesh position={[0, 0, 0.2]} material={idx % 2 === 0 ? neonPink : neonCyan}>
              <boxGeometry args={[0.14, 7.2, 0.1]}/>
            </mesh>
          </group>))}
        <group position={[0, 8.58, -4.1]}>
          <mesh position={[0, 0.18, 0]} material={upperStone} castShadow>
            <boxGeometry args={[32.0, 0.36, 4.8]}/>
          </mesh>
          <mesh position={[0, 0.36, 0]} material={neonCyan}>
            <boxGeometry args={[32.4, 0.12, 5.0]}/>
          </mesh>
          {[-12, -6, 0, 6, 12].map((bx) => (<mesh key={`perg-${bx}`} position={[bx, 0.38, 0]} material={GOLD} castShadow>
              <boxGeometry args={[0.24, 0.14, 5.2]}/>
            </mesh>))}
        </group>
        <mesh position={[0, 0.12, 3.35]} rotation={[-Math.PI / 2, 0, 0]} material={carpet} receiveShadow>
          <planeGeometry args={[8.2, 9.2]}/>
        </mesh>
        <IlluminatedDoorway width={4.8} height={3.6} z={-0.78} accent="#ec4899" withCanopy={false}/>
        <group position={[0, 0, 2.6]}>
          {[-5.6, 5.6].map((cx) => (<group key={`col-${cx}`} position={[cx, 0, 2.2]}>
              <mesh position={[0, 0.25, 0]} material={travertine} castShadow>
                <boxGeometry args={[0.9, 0.5, 0.9]}/>
              </mesh>
              <mesh position={[0, 2.6, 0]} material={GOLD} castShadow>
                <cylinderGeometry args={[0.22, 0.26, 4.7, 12]}/>
              </mesh>
              <mesh position={[0, 2.6, 0.24]} material={neonPink}>
                <boxGeometry args={[0.08, 4.1, 0.08]}/>
              </mesh>
            </group>))}
          <mesh position={[0, 5.05, 0.2]} material={awningDeck} castShadow>
            <boxGeometry args={[13.6, 0.52, 5.6]}/>
          </mesh>
          <mesh position={[0, 4.76, 0.2]} rotation={[Math.PI / 2, 0, 0]} material={warmGlow}>
            <planeGeometry args={[12.4, 4.8]}/>
          </mesh>
          <mesh position={[0, 5.32, 3.04]} material={neonPink}>
            <boxGeometry args={[13.7, 0.14, 0.14]}/>
          </mesh>
          <mesh position={[0, 4.78, 3.04]} material={GOLD}>
            <boxGeometry args={[13.7, 0.14, 0.14]}/>
          </mesh>
          <FacilitySign text="ECLIPSE VIP LOUNGE" bg="#0b0f1c" fg="#f472b6" w={12.0} h={1.55} y={5.95} z={3.02}/>
          <FacilitySign text="VALET & SKYLOUNGE" bg="#111827" fg="#fde68a" w={8.8} h={0.78} y={4.1} z={3.02}/>
        </group>
        {[-3.9, 3.9].map((rx) => [0.6, 3.4, 6.2].map((rz) => (<group key={`stanchion-${rx}-${rz}`} position={[rx, 0, rz]}>
            <mesh position={[0, 0.55, 0]} material={GOLD} castShadow>
              <cylinderGeometry args={[0.06, 0.1, 1.1, 10]}/>
            </mesh>
            <mesh position={[0, 1.12, 0]} material={GOLD}>
              <sphereGeometry args={[0.1, 10, 8]}/>
            </mesh>
          </group>)))}
        {[-3.9, 3.9].map((rx) => (<mesh key={`rope-${rx}`} position={[rx, 0.94, 3.4]} material={ropeMat}>
            <boxGeometry args={[0.06, 0.06, 5.6]}/>
          </mesh>))}
        <EntrancePlanterPair spanX={7.8} z={6.4}/>
        {[-18.5, 18.5].map((lx) => (<group key={lx} position={[lx, 0, 3.2]}>
            <mesh position={[0, 0.34, 0]} material={woodDeck} castShadow receiveShadow>
              <boxGeometry args={[14.2, 0.44, 6.2]}/>
            </mesh>
            <mesh position={[0, 3.55, 0]} material={awningDeck} castShadow>
              <boxGeometry args={[14.4, 0.34, 6.4]}/>
            </mesh>
            <mesh position={[0, 3.35, 0]} rotation={[Math.PI / 2, 0, 0]} material={warmGlow}>
              <planeGeometry args={[12.8, 5.0]}/>
            </mesh>
            <mesh position={[0, 3.42, 3.24]} material={neonPink}>
              <boxGeometry args={[14.4, 0.14, 0.14]}/>
            </mesh>
            <mesh position={[0, 3.68, 3.24]} material={neonCyan}>
              <boxGeometry args={[14.4, 0.1, 0.1]}/>
            </mesh>
            {[-6.4, 6.4].map((px) => [-2.5, 2.5].map((pz) => (<mesh key={`${px}-${pz}`} position={[px, 1.95, pz]} material={GOLD} castShadow>
                <cylinderGeometry args={[0.14, 0.16, 3.2, 10]}/>
              </mesh>)))}
            {[-3.4, 3.4].map((bx) => (<group key={`booth-${bx}`} position={[bx, 0.56, 0]}>
                <mesh position={[0, 0.25, -0.7]} material={sofaVelvet} castShadow>
                  <boxGeometry args={[4.4, 0.5, 1.1]}/>
                </mesh>
                <mesh position={[0, 0.65, -1.15]} material={sofaVelvet} castShadow>
                  <boxGeometry args={[4.4, 0.65, 0.28]}/>
                </mesh>
                <mesh position={[0, 0.28, 0.45]} material={warmGlow} castShadow>
                  <boxGeometry args={[2.2, 0.42, 0.9]}/>
                </mesh>
                <mesh position={[0, 0.52, 0.45]} material={GOLD}>
                  <cylinderGeometry args={[0.18, 0.12, 0.22, 10]}/>
                </mesh>
              </group>))}
          </group>))}
      </group>);
    }
    if (fac.id === 'fac-freecity-drift-circuit' || fac.id === 'fac-freecity-intl-airport') {
        return <group />;
    }
    if (fac.id === 'fac-plaza-food-court') {
        return <PlazaFoodCourtScene fac={fac}/>;
    }
    if (fac.subType === 'residential-street') {
        return (<group position={[fac.x, groundY, fac.z]} rotation={[0, yaw, 0]}>
        <mesh position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]} material={STONE} receiveShadow>
          <planeGeometry args={[localW, localD]}/>
        </mesh>
        <mesh position={[-localW * 0.42, 2.2, 0]} material={TRIM} castShadow>
          <cylinderGeometry args={[0.14, 0.16, 4.4, 8]}/>
        </mesh>
        <mesh position={[localW * 0.42, 2.2, 0]} material={TRIM} castShadow>
          <cylinderGeometry args={[0.14, 0.16, 4.4, 8]}/>
        </mesh>
        <FacilitySign text={fac.name} bg="#052e16" fg="#86efac" w={5.6} h={1.25} y={3.8} z={0.12}/>
      </group>);
    }
    if (fac.subType === 'bus-stop') {
        return (<group position={[fac.x, groundY, fac.z]} rotation={[0, yaw, 0]}>
        <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]} material={STONE} receiveShadow>
          <planeGeometry args={[localW - 0.6, localD - 0.6]}/>
        </mesh>
        <ModernBusShelterModel position={[0, 0.04, 0]} scale={Math.min(1.25, Math.max(0.85, localW / 6.5))}/>
        <FacilitySign text={fac.name} bg="#0f172a" fg="#38bdf8" w={Math.min(localW - 1.4, 8)} h={0.85} y={3.4} z={frontZ - 0.8}/>
      </group>);
    }
    if (fac.subType === 'air-cargo-terminal') {
        const fitW = Math.max(4, localW - 0.4);
        const fitD = Math.max(4, localD - 0.4);
        const fitH = Math.max(4.5, h);
        const scaleZ = fitD / 60;
        const scaleY = fitH / 16;
        return (<group position={[fac.x, groundY, fac.z]} rotation={[0, yaw, 0]}>
        <AirCargoTerminalModel targetW={fitW} targetH={fitH} targetD={fitD}/>
        <FacilitySign text="AIR CARGO TERMINAL" bg="#0b1320" fg={accent} w={Math.min(20.5, fitW * 0.48)} h={2.1} y={10.95 * scaleY} z={26.94 * scaleZ}/>
      </group>);
    }
    const glbKey = fac.subType !== 'air-traffic-control' && fac.subType !== 'airport-ground-ops' && fac.id !== 'fac-driving-test-centre'
        ? resolveFacilityBuildingModelKey(arch, fac.subType, localW, h)
        : null;
    if (glbKey) {
        const apronMat = mat('#334155', 0.82, 0.06);
        const fitW = Math.max(4, localW - 0.5);
        const fitD = Math.max(4, localD - 0.5);
        const fitH = Math.max(4.5, h);
        const metrics = getFittedBuildingMetrics(glbKey, fitW, fitH, fitD);
        const glbSignW = Math.min(fitW - 1.6, 14.5);
        const glbSignH = Math.max(0.85, Math.min(1.65, glbSignW * 0.14));
        return (<group position={[fac.x, groundY, fac.z]} rotation={[0, yaw, 0]}>
        <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} material={apronMat} receiveShadow>
          <planeGeometry args={[localW - 0.2, localD - 0.2]}/>
        </mesh>
        <FittedBuildingGltfModel modelKey={glbKey} targetW={fitW} targetH={fitH} targetD={fitD} position={[0, 0.03, 0]}/>
        <group position={[0, 0, metrics.signZ]}>
          <mesh position={[0, metrics.signY, -0.06]} material={SLATE}>
            <boxGeometry args={[glbSignW + 0.4, glbSignH + 0.22, 0.12]}/>
          </mesh>
          <FacilitySign text={fac.name} bg="#0b1320" fg={accent} w={glbSignW} h={glbSignH} y={metrics.signY} z={0.03}/>
        </group>
      </group>);
    }
    let body: React.ReactNode = null;
    switch (arch) {
        case 'hospital-tower':
            body = (<group>
          <mesh position={[0, h * 0.5, 0]} material={wallMat} castShadow receiveShadow>
            <boxGeometry args={[localW - 2, h, localD - 4]}/>
          </mesh>
          <mesh position={[0, h * 0.5, (localD - 4) * 0.5 + 0.08]} material={GLASS}>
            <planeGeometry args={[localW - 6, h - 5]}/>
          </mesh>
          <FacadeWindowBands width={localW - 4.5} height={h - 2} z={(localD - 4) * 0.5 + 0.12} startY={6.2} floorSpacing={4.6} accent={accent}/>
          <FacadeWindowBands width={localD - 4} height={h - 2} x={(localW - 2) * 0.5 + 0.04} z={0} startY={6.2} floorSpacing={4.6} accent={accent} rotationY={Math.PI * 0.5}/>
          <mesh position={[0, h + 0.25, 0]} material={SLATE} castShadow>
            <boxGeometry args={[12, 0.45, 12]}/>
          </mesh>
          <mesh position={[0, 4.4, frontZ - 0.5]} material={WHITE} castShadow>
            <boxGeometry args={[14, 0.6, 6]}/>
          </mesh>
          <mesh position={[-6, 2.2, frontZ + 2.2]} material={accentMat} castShadow>
            <boxGeometry args={[0.7, 4.4, 0.7]}/>
          </mesh>
          <mesh position={[6, 2.2, frontZ + 2.2]} material={accentMat} castShadow>
            <boxGeometry args={[0.7, 4.4, 0.7]}/>
          </mesh>
          <IlluminatedDoorway width={4.8} height={3.5} z={(localD - 4) * 0.5 + 0.1} accent={accent} withCanopy={false}/>
          <mesh position={[0, h - 3.6, (localD - 4) * 0.5 + 0.22]} material={mat('#ef4444', 0.3, 0.1, '#ef4444', 0.8)}>
            <boxGeometry args={[4.4, 1.3, 0.3]}/>
          </mesh>
          <mesh position={[0, h - 3.6, (localD - 4) * 0.5 + 0.22]} material={mat('#ef4444', 0.3, 0.1, '#ef4444', 0.8)}>
            <boxGeometry args={[1.3, 4.4, 0.3]}/>
          </mesh>
          <FacilitySign text={fac.name} bg="#ffffff" fg="#b91c1c" w={signW} h={signH} y={6.4} z={(localD - 4) * 0.5 + 0.2}/>
        </group>);
            break;
        case 'airport-hub':
            body = (<group>
          <mesh position={[0, h * 0.44, 0]} material={mat('#e2e8f0', 0.52, 0.15)} castShadow receiveShadow>
            <boxGeometry args={[localW - 4, h * 0.88, localD - 4]}/>
          </mesh>
          <mesh position={[0, 0.07, 0]} material={TRIM} receiveShadow>
            <boxGeometry args={[localW - 2.6, 0.14, localD - 2.6]}/>
          </mesh>
          {[-2, -1, 0, 1, 2].map((wi) => (<mesh key={wi} position={[wi * ((localW - 2) / 5), h * 0.94 + Math.cos(wi * 0.85) * 1.15, 0]} material={mat('#cbd5e1', 0.32, 0.52)} castShadow>
              <boxGeometry args={[(localW + 2) / 5, 0.65, localD + 1.5]}/>
            </mesh>))}
          <mesh position={[0, h * 0.88, frontZ - 1.4]} material={accentMat}>
            <boxGeometry args={[localW - 3, 0.45, 0.3]}/>
          </mesh>
          <mesh position={[0, h * 0.46, frontZ - 1.9]} material={GLASS}>
            <planeGeometry args={[localW - 7, h * 0.62]}/>
          </mesh>
          {Array.from({ length: 7 }, (_, i) => -localW * 0.5 + 4 + (i * (localW - 8)) / 6).map((mx) => (<mesh key={mx} position={[mx, h * 0.46, frontZ - 1.82]} material={TRIM} castShadow>
              <boxGeometry args={[0.38, h * 0.66, 0.38]}/>
            </mesh>))}
          <mesh position={[0, 4.4, frontZ + 0.4]} material={mat('#0f172a', 0.4, 0.45)} castShadow>
            <boxGeometry args={[localW * 0.65, 0.42, 4.8]}/>
          </mesh>
          <mesh position={[0, 4.16, frontZ + 2.4]} material={mat('#22d3ee', 0.2, 0.2, '#22d3ee', 0.85)}>
            <boxGeometry args={[localW * 0.58, 0.1, 0.16]}/>
          </mesh>
          {[-6.4, 6.4].map((cx) => (<mesh key={`t2-col-${cx}`} position={[cx, 2.2, frontZ + 2.2]} material={TRIM} castShadow>
              <cylinderGeometry args={[0.22, 0.26, 4.4, 10]}/>
            </mesh>))}
          <IlluminatedDoorway width={7.2} height={3.8} z={frontZ - 1.72} accent={accent} withCanopy={false}/>
          <FacilitySign text="TERMINAL 2 · INTL" bg="#081424" fg="#22d3ee" w={Math.min(34, localW - 10)} h={3.2} y={h * 0.82} z={frontZ - 1.4}/>
        </group>);
            break;
        case 'rail-station':
            body = (<group>
          <mesh position={[0, 0.05, 0]} material={mat('#475569', 0.95)} receiveShadow>
            <boxGeometry args={[localW, 0.1, localD]}/>
          </mesh>
          <mesh position={[0, 2.8, -localD * 0.26]} material={wallMat} castShadow receiveShadow>
            <boxGeometry args={[localW - 4, 5.6, Math.max(8, localD * 0.36)]}/>
          </mesh>
          <mesh position={[0, 6.4, -localD * 0.26]} material={GLASS} castShadow>
            <boxGeometry args={[localW - 2.4, 1.8, Math.max(9.2, localD * 0.38)]}/>
          </mesh>
          <mesh position={[0, 7.6, -localD * 0.26]} material={accentMat} castShadow>
            <boxGeometry args={[localW - 1.4, 0.55, Math.max(10, localD * 0.4)]}/>
          </mesh>
          <IlluminatedDoorway width={4.8} height={3.4} z={-localD * 0.26 + Math.max(8, localD * 0.36) * 0.5 + 0.06} accent={accent}/>
          {[-0.8, 1.6, 3.8].map((rz) => (<mesh key={rz} position={[0, 0.16, rz]} material={mat('#94a3b8', 0.35, 0.8)}>
              <boxGeometry args={[localW - 2, 0.14, 0.16]}/>
            </mesh>))}
          <mesh position={[0, 4.8, 2.4]} material={SLATE} castShadow>
            <boxGeometry args={[localW - 4, 0.35, 4.5]}/>
          </mesh>
          {[-17, 17].map((cx) => (<group key={cx} position={[cx, 2.2, 2.4]}>
              <mesh material={mat('#e2e8f0', 0.35, 0.35)} castShadow>
                <boxGeometry args={[Math.min(24, localW * 0.4), 3.2, 2.8]}/>
              </mesh>
              <mesh position={[0, 0.2, 1.44]} material={accentMat}>
                <boxGeometry args={[Math.min(23, localW * 0.38), 0.45, 0.08]}/>
              </mesh>
            </group>))}
          <FacilitySign text={fac.name} bg="#0f172a" fg="#22d3ee" w={Math.min(signW, 20)} h={signH} y={6.2} z={frontZ - 0.8}/>
        </group>);
            break;
        case 'transit-bay':
            body = (<group>
          <mesh position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]} material={ASPHALT} receiveShadow>
            <planeGeometry args={[localW - 2, localD - 2]}/>
          </mesh>
          <mesh position={[0, 4.4, -2]} material={accentMat} castShadow>
            <boxGeometry args={[localW - 4, 0.5, localD * 0.55]}/>
          </mesh>
          {[-localW * 0.34, 0, localW * 0.34].map((px) => (<mesh key={px} position={[px, 2.2, -2]} material={TRIM} castShadow>
              <cylinderGeometry args={[0.25, 0.25, 4.4, 10]}/>
            </mesh>))}
          <mesh position={[0, 2.1, -localD * 0.22]} material={GLASS}>
            <boxGeometry args={[Math.max(4, localW - 6), 3.6, 0.14]}/>
          </mesh>
          <mesh position={[0, 0.48, -localD * 0.12]} material={mat('#92400e', 0.72)} castShadow>
            <boxGeometry args={[Math.min(5.4, localW * 0.45), 0.36, 0.65]}/>
          </mesh>
          <mesh position={[0, 0.09, localD * 0.24]} material={mat('#eab308', 0.55)}>
            <boxGeometry args={[localW - 3.2, 0.06, 0.45]}/>
          </mesh>
          <FacilitySign text={fac.name} bg="#111827" fg="#facc15" w={signW} h={signH} y={4.8} z={frontZ * 0.45}/>
        </group>);
            break;
        case 'fuel-ev-canopy': {
            const canopyY = Math.min(5.0, Math.max(3.8, h - 0.75));
            const loungeH = Math.min(Math.max(4.4, h - 0.15), 4.9);
            const doorH = Math.min(3.35, Math.max(3.2, loungeH - 0.55));
            const loungeW = Math.min(localW - 2, localW * 0.55);
            const loungeD = Math.min(localD * 0.26, localD * 0.42 - 2.2);
            const loungeZ = -localD * 0.28;
            const martFrontZ = loungeZ + loungeD * 0.5;
            const isEvHub = fac.subType === 'ev-charging';
            const colSpan = Math.max(6.5, (localW - 8) * 0.36);
            body = (<group>
          <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]} material={ASPHALT} receiveShadow>
            <planeGeometry args={[localW - 0.4, localD - 0.4]}/>
          </mesh>
          <mesh position={[0, canopyY, 2]} material={WHITE} castShadow>
            <boxGeometry args={[localW - 2.2, 0.55, localD * 0.44]}/>
          </mesh>
          <mesh position={[0, canopyY + 0.36, 2]} material={accentMat}>
            <boxGeometry args={[localW - 1.8, 0.28, localD * 0.45]}/>
          </mesh>
          <mesh position={[0, canopyY + 0.56, 2]} rotation={[-0.08, 0, 0]} material={mat('#0c4a6e', 0.3, 0.55)} castShadow>
            <boxGeometry args={[localW - 3.6, 0.16, localD * 0.38]}/>
          </mesh>
          {[-colSpan, 0, colSpan].map((px) => (<group key={px} position={[px, 0, 2]}>
              <mesh position={[0, canopyY * 0.5, 0]} material={TRIM}>
                <boxGeometry args={[0.6, canopyY, 0.6]}/>
              </mesh>
              {isEvHub ? (<EvChargingKioskModel position={[2.2, 0, 0]} scale={0.84}/>) : (<>
                  <mesh position={[2.2, 1.15, 0]} material={accentMat}>
                    <boxGeometry args={[1.15, 2.2, 0.85]}/>
                  </mesh>
                  <mesh position={[2.2, 1.48, 0.44]} material={mat('#064e3b', 0.25, 0.15, '#4ade80', 1.3)}>
                    <planeGeometry args={[0.82, 0.46]}/>
                  </mesh>
                  <mesh position={[2.2, 1.15, -0.44]} material={mat('#064e3b', 0.25, 0.15, '#4ade80', 1.1)}>
                    <planeGeometry args={[0.82, 0.46]}/>
                  </mesh>
                  <mesh position={[1.56, 1.1, 0]} material={SLATE}>
                    <boxGeometry args={[0.14, 1.35, 0.18]}/>
                  </mesh>
                </>)}
            </group>))}
          <mesh position={[0, loungeH * 0.5, loungeZ]} material={wallMat} castShadow receiveShadow>
            <boxGeometry args={[loungeW, loungeH, loungeD]}/>
          </mesh>
          <mesh position={[0, loungeH + 0.12, loungeZ]} material={accentMat}>
            <boxGeometry args={[loungeW + 0.3, 0.24, loungeD + 0.3]}/>
          </mesh>
          {[-localW * 0.16, localW * 0.16].map((wx) => (<mesh key={wx} position={[wx, Math.min(2.15, loungeH * 0.48), martFrontZ + 0.03]} material={GLASS}>
              <planeGeometry args={[localW * 0.14, Math.min(2.2, loungeH * 0.46)]}/>
            </mesh>))}
          <IlluminatedDoorway width={3.0} height={doorH} z={martFrontZ + 0.05} accent={accent} withCanopy={false}/>
          <FacilitySign text="24/7 EV LOUNGE & CAFE" bg="#052e16" fg="#4ade80" w={Math.min(10, localW * 0.38)} h={0.78} y={loungeH - 0.52} z={martFrontZ + 0.06}/>
          <FacilitySign text={fac.name} bg="#0f172a" fg="#4ade80" w={signW} h={Math.min(signH, 1.2)} y={canopyY + 0.14} z={2 + localD * 0.225 + 0.06}/>
        </group>);
            break;
        }
        case 'water-tower':
            body = (<WaterTankTowerStructure name={fac.name} localW={localW} localD={localD} h={h} wallMat={wallMat} accentMat={accentMat}/>);
            break;
        case 'substation-yard':
            body = (<SubstationCompoundStructure name={fac.name} localW={localW} localD={localD} h={h} accentMat={accentMat}/>);
            break;
        case 'water-plant': {
            const clarR = Math.min(10.8, Math.max(3.6, (localW - 3.6) * 0.22), Math.max(3.6, (localD - 11.5) * 0.42));
            const clarX = Math.max(clarR + 0.9, Math.min(localW * 0.5 - clarR - 0.8, localW * 0.24));
            const clarZ = -localD * 0.16;
            const opsW = Math.min(localW - 2.4, Math.max(12, localW * 0.44));
            const opsD = Math.min(8.0, Math.max(5.2, localD * 0.24));
            const opsH = Math.min(h, Math.max(6.8, h * 0.88));
            const opsZ = frontZ - 2.4 - opsD * 0.5;
            const opsFrontZ = opsZ + opsD * 0.5;
            body = (<group>
          <mesh position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]} material={SLATE} receiveShadow>
            <planeGeometry args={[localW - 0.6, localD - 0.6]}/>
          </mesh>
          {[-clarX, clarX].map((cx) => (<group key={cx} position={[cx, 0, clarZ]}>
              <mesh position={[0, 1.4, 0]} material={STONE} castShadow>
                <cylinderGeometry args={[clarR, clarR + 0.3, 2.8, 28]}/>
              </mesh>
              <mesh position={[0, 2.65, 0]} rotation={[-Math.PI / 2, 0, 0]} material={POOL_WATER}>
                <circleGeometry args={[Math.max(2.6, clarR - 0.8), 28]}/>
              </mesh>
              <mesh position={[0, 3.0, 0]} material={TRIM}>
                <boxGeometry args={[Math.max(4, clarR * 1.85), 0.45, 0.95]}/>
              </mesh>
            </group>))}
          <mesh position={[0, opsH * 0.5, opsZ]} material={wallMat} castShadow receiveShadow>
            <boxGeometry args={[opsW, opsH, opsD]}/>
          </mesh>
          <mesh position={[0, opsH - 0.35, opsZ]} material={accentMat} castShadow>
            <boxGeometry args={[opsW + 0.35, 0.7, opsD + 0.35]}/>
          </mesh>
          {h > 10 && (<mesh position={[0, h - (h - opsH) * 0.5, opsZ]} material={TRIM} castShadow>
              <boxGeometry args={[opsW * 0.56, Math.max(0.5, h - opsH), opsD * 0.62]}/>
            </mesh>)}
          <mesh position={[0, Math.min(opsH - 1.4, 5.2), opsFrontZ + 0.04]} material={GLASS}>
            <planeGeometry args={[Math.max(5.6, opsW * 0.56), 1.6]}/>
          </mesh>
          <IlluminatedDoorway width={3.8} height={3.3} z={opsFrontZ + 0.08} accent="#38bdf8" withCanopy={false}/>
          <FacilitySign text={fac.name} bg="#082f49" fg="#38bdf8" w={Math.min(opsW - 1.2, 18)} h={Math.min(2.0, opsH * 0.24)} y={Math.min(opsH - 1.1, 6.2)} z={opsFrontZ + 0.14}/>
        </group>);
            break;
        }
        case 'memorial-cemetery':
            body = (<group>
          <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]} material={GREEN} receiveShadow>
            <planeGeometry args={[localW - 0.6, localD - 0.6]}/>
          </mesh>
          <mesh position={[0, 0.08, 0]} rotation={[-Math.PI / 2, 0, 0]} material={STONE}>
            <planeGeometry args={[localW - 2.4, 2.8]}/>
          </mesh>
          <mesh position={[0, 0.09, 0]} rotation={[-Math.PI / 2, 0, 0]} material={STONE}>
            <planeGeometry args={[2.8, localD - 2.4]}/>
          </mesh>
          <mesh position={[-24, 3.2, 0]} material={STONE} castShadow>
            <boxGeometry args={[10, 6.4, 9]}/>
          </mesh>
          <IlluminatedDoorway width={3.2} height={3.25} x={-24} z={4.58} accent="#e2e8f0" withCanopy={false}/>
          {[-12, -4, 4, 12, 20, 28].map((hx) => [-8, 8].map((hz) => (<mesh key={`${hx}-${hz}`} position={[hx, 0.65, hz]} material={mat('#cbd5e1', 0.7)} castShadow>
                <boxGeometry args={[0.9, 1.3, 0.35]}/>
              </mesh>)))}
          {[-9.6, 9.6].map((gx) => (<mesh key={`cem-pier-${gx}`} position={[gx, 2.3, frontZ - 1.4]} material={STONE} castShadow>
              <boxGeometry args={[1.4, 4.6, 1.4]}/>
            </mesh>))}
          <mesh position={[0, 4.75, frontZ - 1.4]} material={TRIM} castShadow>
            <boxGeometry args={[20.8, 0.55, 1.5]}/>
          </mesh>
          <FacilitySign text={fac.name} bg="#1f2937" fg="#e2e8f0" w={18} h={2.0} y={5.9} z={frontZ - 0.62}/>
        </group>);
            break;
        case 'aquatic-pool':
            body = (<group>
          <mesh position={[0, 0.25, 0]} material={STONE} receiveShadow>
            <boxGeometry args={[localW - 0.6, 0.5, localD - 0.6]}/>
          </mesh>
          <mesh position={[0, 0.54, -2.5]} rotation={[-Math.PI / 2, 0, 0]} material={POOL_WATER}>
            <planeGeometry args={[localW - 8, Math.max(8, localD - 14)]}/>
          </mesh>
          <mesh position={[0, h * 0.5, frontZ - 3.6]} material={wallMat} castShadow receiveShadow>
            <boxGeometry args={[localW - 2.4, h, 4.8]}/>
          </mesh>
          <mesh position={[0, Math.min(h - 1.1, 4.8), frontZ - 1.14]} material={GLASS}>
            <planeGeometry args={[Math.max(6, localW - 10), 1.5]}/>
          </mesh>
          <IlluminatedDoorway width={4.2} height={3.25} z={frontZ - 1.1} accent="#22d3ee"/>
          <FacilitySign text={fac.name} bg="#083344" fg="#22d3ee" w={signW} h={signH} y={Math.min(h - 1.0, 5.8)} z={frontZ - 1.04}/>
        </group>);
            break;
        case 'playground-park':
            body = (<ChildrenPlaygroundPark name={fac.name} localW={localW} localD={localD}/>);
            break;
        case 'park-plaza': {
            const parkR = Math.min(localW, localD) * 0.22;
            const edgeX = Math.max(4, localW * 0.34);
            const edgeZ = Math.max(4, localD * 0.34);
            body = (<group>
          <mesh position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]} material={GREEN} receiveShadow>
            <planeGeometry args={[localW - 2, localD - 2]}/>
          </mesh>
          <mesh position={[0, 0.07, 0]} rotation={[-Math.PI / 2, 0, 0]} material={STONE} receiveShadow>
            <planeGeometry args={[localW - 3, 2.8]}/>
          </mesh>
          <mesh position={[0, 0.07, 0]} rotation={[-Math.PI / 2, 0, 0]} material={STONE} receiveShadow>
            <planeGeometry args={[2.8, localD - 3]}/>
          </mesh>
          <mesh position={[0, 0.36, 0]} material={STONE} castShadow receiveShadow>
            <cylinderGeometry args={[parkR + 0.55, parkR + 0.75, 0.65, 24]}/>
          </mesh>
          <mesh position={[0, 0.7, 0]} rotation={[-Math.PI / 2, 0, 0]} material={POOL_WATER}>
            <circleGeometry args={[parkR, 24]}/>
          </mesh>
          <mesh position={[0, 1.35, 0]} material={STONE} castShadow>
            <cylinderGeometry args={[0.45, 0.75, 1.6, 12]}/>
          </mesh>
          <mesh position={[0, 2.2, 0]} material={POOL_WATER}>
            <cylinderGeometry args={[1.35, 0.5, 0.28, 16]}/>
          </mesh>
          {[[-edgeX, -edgeZ], [edgeX, -edgeZ], [-edgeX, edgeZ], [edgeX, edgeZ]].map(([tx, tz], idx) => (
            <group key={`park-corner-${idx}`} position={[tx, 0, tz]}>
              <mesh position={[0, 1.4, 0]} material={mat('#5c4033', 0.9)} castShadow>
                <cylinderGeometry args={[0.24, 0.32, 2.8, 8]}/>
              </mesh>
              <mesh position={[0, 3.1, 0]} material={mat('#2d6a3e', 0.88)} castShadow>
                <sphereGeometry args={[1.85, 10, 8]}/>
              </mesh>
              <mesh position={[tx < 0 ? 1.8 : -1.8, 1.5, 0]} material={TRIM} castShadow>
                <cylinderGeometry args={[0.09, 0.12, 3.0, 8]}/>
              </mesh>
              <mesh position={[tx < 0 ? 1.8 : -1.8, 3.1, 0]} material={mat('#fef3c7', 0.25, 0.1, '#fde68a', 1.2)}>
                <sphereGeometry args={[0.26, 8, 8]}/>
              </mesh>
            </group>
          ))}
          {[-parkR - 1.9, parkR + 1.9].map((bx, i) => (
            <mesh key={`pbench-${i}`} position={[bx, 0.42, 0]} material={mat('#78350f', 0.75)} castShadow>
              <boxGeometry args={[0.85, 0.45, 2.6]}/>
            </mesh>
          ))}
          <FacilitySign text={fac.name} bg="#064e3b" fg="#a7f3d0" w={signW} h={signH} y={2.5} z={frontZ - 1.2}/>
        </group>);
            break;
        }
        case 'gated-enclave':
            if (localW < 52 || localD < 52) {
                body = (<group>
            <mesh position={[0, h * 0.5, 0]} material={wallMat} castShadow receiveShadow>
              <boxGeometry args={[localW - 2.4, h, localD - 2.4]}/>
            </mesh>
            <mesh position={[0, h + 0.45, 0]} material={accentMat} castShadow>
              <boxGeometry args={[localW - 1.6, 0.9, localD - 1.6]}/>
            </mesh>
            <mesh position={[0, 3.0, frontZ - 1.15]} material={GLASS}>
              <planeGeometry args={[localW - 6, 4.6]}/>
            </mesh>
            <FacadeWindowBands width={localW - 2.4} height={h} z={frontZ - 1.14} startY={7.2} accent={accent} maxFloors={4}/>
            <IlluminatedDoorway width={Math.min(4.6, localW * 0.38)} height={3.5} z={frontZ - 1.12} accent={accent}/>
            <FacilitySign text={fac.name} bg="#052e16" fg="#86efac" w={signW} h={signH} y={6.4} z={frontZ - 0.9}/>
          </group>);
            }
            else {
                body = (<group>
            <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]} material={GREEN} receiveShadow>
              <planeGeometry args={[localW - 2, localD - 2]}/>
            </mesh>
            <mesh position={[-5, 2.4, frontZ - 3]} material={wallMat} castShadow>
              <boxGeometry args={[6, 4.8, 5]}/>
            </mesh>
            <IlluminatedDoorway width={2.4} height={2.8} x={-5} z={frontZ - 0.44} accent="#86efac" withCanopy={false}/>
            <mesh position={[2, 1.3, frontZ - 2.5]} material={mat('#ef4444', 0.4)}>
              <boxGeometry args={[8.5, 0.2, 0.2]}/>
            </mesh>
            {[
                        [-18, -16],
                        [18, -16],
                        [-18, 12],
                        [18, 12],
                    ].map(([vx, vz], i) => (<group key={i} position={[vx, 0, vz]}>
                <mesh position={[0, 3.6, 0]} material={wallMat} castShadow receiveShadow>
                  <boxGeometry args={[20, 7.2, 18]}/>
                </mesh>
                <mesh position={[0, 8.6, 0]} rotation={[0, Math.PI / 4, 0]} material={mat('#7c2d12', 0.75)} castShadow>
                  <coneGeometry args={[14.5, 3.2, 4]}/>
                </mesh>
                {[-5.2, 5.2].map((wx) => (<mesh key={`ev-w-${wx}`} position={[wx, 4.2, 9.04]} material={GLASS}>
                    <planeGeometry args={[3.4, 2.0]}/>
                  </mesh>))}
                <IlluminatedDoorway width={3.4} height={3.1} z={9.08} accent={accent} withCanopy={false}/>
              </group>))}
            <FacilitySign text={fac.name} bg="#052e16" fg="#86efac" w={18} h={2.2} y={5.4} z={frontZ - 0.3}/>
          </group>);
            }
            break;
        case 'coastal-resort': {
            const rw = localW - 4;
            const rd = localD * 0.56;
            const rz = -localD * 0.14;
            body = (<group>
          <group position={[0, 0, rz]}>
            <BuildingPlinth bodyW={rw} bodyD={rd} h={0.6}/>
            <mesh position={[0, h * 0.45, 0]} material={wallMat} castShadow receiveShadow>
              <boxGeometry args={[rw, h * 0.9, rd]}/>
            </mesh>
            <mesh position={[0, h * 0.9 + 1.8, 0]} rotation={[0, Math.PI / 4, 0]} material={accentMat} castShadow>
              <coneGeometry args={[localW * 0.35, 3.6, 4]}/>
            </mesh>
            <PerimeterWindowWrap bodyW={rw} bodyD={rd} h={h * 0.9} startY={5.6} accent={accent} frontToo/>
            <IlluminatedDoorway width={5.0} height={3.5} z={rd * 0.5 + 0.08} accent="#22d3ee"/>
            <EntrancePlanterPair spanX={Math.min(rw * 0.36, 4.4)} z={rd * 0.5 + 1.0} leafColor="#2d6a3e"/>
            <FacilitySign text={fac.name} bg="#0f172a" fg="#22d3ee" w={signW} h={signH} y={6.2} z={rd * 0.5 + 0.28}/>
          </group>
          <mesh position={[0, 0.16, localD * 0.24]} material={mat('#9a7452', 0.72, 0.05)} receiveShadow>
            <boxGeometry args={[localW * 0.76, 0.2, localD * 0.36]}/>
          </mesh>
          <mesh position={[0, 0.28, localD * 0.24]} rotation={[-Math.PI / 2, 0, 0]} material={POOL_WATER}>
            <planeGeometry args={[localW * 0.62, localD * 0.24]}/>
          </mesh>
          {[-localW * 0.26, 0, localW * 0.26].map((lx, i) => (
            <mesh key={`rlounge-${i}`} position={[lx, 0.42, localD * 0.39]} material={WHITE} castShadow>
              <boxGeometry args={[1.2, 0.28, 2.0]}/>
            </mesh>
          ))}
        </group>);
            break;
        }
        case 'it-campus':
            body = (<group>
          <mesh position={[0, Math.min(h * 0.25, 10) * 0.5, 0]} material={wallMat} castShadow receiveShadow>
            <boxGeometry args={[localW - 2, Math.min(h * 0.25, 10), localD - 3]}/>
          </mesh>
          <mesh position={[-localW * 0.27, h * 0.5, 0]} material={wallMat} castShadow receiveShadow>
            <boxGeometry args={[localW * 0.4, h, localD - 4]}/>
          </mesh>
          <mesh position={[localW * 0.27, h * 0.5, 0]} material={wallMat} castShadow receiveShadow>
            <boxGeometry args={[localW * 0.4, h, localD - 4]}/>
          </mesh>
          <mesh position={[0, h * 0.5, 0]} material={GLASS} castShadow receiveShadow>
            <boxGeometry args={[localW * 0.36, h, localD - 5.2]}/>
          </mesh>
          <mesh position={[0, h + 0.4, 0]} material={accentMat} castShadow>
            <boxGeometry args={[localW - 2.2, 0.8, localD - 3.6]}/>
          </mesh>
          <FacadeWindowBands width={localW * 0.4} height={h} z={frontZ - 1.94} startY={6.2} floorSpacing={4.4} accent="#38bdf8"/>
          <IlluminatedDoorway width={5.6} height={3.8} z={frontZ - 1.4} accent="#38bdf8"/>
          <FacilitySign text={fac.name} bg="#082f49" fg="#38bdf8" w={signW} h={signH} y={6.2} z={frontZ - 1.28}/>
        </group>);
            break;
        case 'industrial-factory':
            if (fac.subType === 'aircraft-hangar') {
                const crewDoorX = -Math.min(localW * 0.4, 10.2);
                const bayW = Math.min(localW * 0.44, 17);
                const bayH = h * 0.64;
                body = (<group>
            <mesh position={[0, h * 0.42, 0]} material={mat('#cbd5e1', 0.55, 0.25)} castShadow receiveShadow>
              <boxGeometry args={[localW - 2, h * 0.84, localD - 2]}/>
            </mesh>
            <mesh position={[0, h * 0.88, 0]} material={mat('#0284c7', 0.4, 0.35)} castShadow>
              <boxGeometry args={[localW, h * 0.14, localD + 0.8]}/>
            </mesh>
            {[-localW * 0.28, 0, localW * 0.28].map((rx) => (<mesh key={rx} position={[rx, h * 0.97, 0]} material={SLATE} castShadow>
                <boxGeometry args={[localW * 0.18, 0.8, localD - 2]}/>
              </mesh>))}
            <mesh position={[localW * 0.12, bayH * 0.5, frontZ - 0.86]} material={mat('#0f172a', 0.55, 0.35)}>
              <boxGeometry args={[bayW, bayH, 0.36]}/>
            </mesh>
            <mesh position={[localW * 0.12, bayH + 0.25, frontZ - 0.72]} material={mat('#f59e0b', 0.3, 0.2, '#f59e0b', 0.7)}>
              <boxGeometry args={[bayW, 0.22, 0.22]}/>
            </mesh>
            <IlluminatedDoorway width={3.2} height={3.1} x={crewDoorX} z={frontZ - 0.78} accent="#38bdf8"/>
            <FacilitySign text={fac.name} bg="#0f172a" fg="#38bdf8" w={Math.min(28, localW - 10)} h={2.8} y={h * 0.82} z={frontZ - 0.55}/>
          </group>);
                break;
            }
            if (fac.subType === 'airport-ground-ops') {
                const opsW = localW - 0.5;
                const opsD = localD - 0.5;
                const bayX = Math.min(localW * 0.28, 11.5);
                body = (<group>
            <mesh position={[0, h * 0.43, 0]} material={wallMat} castShadow receiveShadow>
              <boxGeometry args={[opsW, h * 0.86, opsD]}/>
            </mesh>
            <mesh position={[0, h * 0.88, 0]} material={SLATE} castShadow>
              <boxGeometry args={[opsW + 0.1, h * 0.06, opsD + 0.1]}/>
            </mesh>
            <mesh position={[0, h * 0.86, opsD * 0.5 + 0.04]} material={accentMat}>
              <boxGeometry args={[opsW, 0.34, 0.18]}/>
            </mesh>
            <mesh position={[localW * 0.24, Math.min(h - 1.2, h * 0.91 + 0.8), -localD * 0.16]} material={WHITE} castShadow>
              <sphereGeometry args={[1.2, 12, 10]}/>
            </mesh>
            <mesh position={[-localW * 0.24, h * 0.95, -localD * 0.16]} material={TRIM} castShadow>
              <cylinderGeometry args={[0.12, 0.18, Math.max(0.8, h * 0.09), 8]}/>
            </mesh>
            <FacadeWindowBands width={opsW} height={h * 0.86} z={opsD * 0.5 + 0.04} startY={5.6} maxFloors={2} accent={accent}/>
            {[-bayX, bayX].map((bx) => (<group key={`ap-bay-${bx}`} position={[bx, 2.2, opsD * 0.5 + 0.06]}>
                <mesh material={SLATE} castShadow>
                  <boxGeometry args={[6.4, 4.4, 0.2]}/>
                </mesh>
                <mesh position={[0, 2.32, 0.08]} material={accentMat}>
                  <boxGeometry args={[6.8, 0.24, 0.2]}/>
                </mesh>
              </group>))}
            <IlluminatedDoorway width={4.4} height={3.3} z={opsD * 0.5 + 0.08} accent={accent} withCanopy={false}/>
            <FacilitySign text="AIRPORT GROUND OPS" bg="#0b1320" fg={accent} w={Math.min(24, localW - 6)} h={Math.max(1.6, Math.min(2.4, h * 0.18))} y={Math.min(h - 1.2, 6.2)} z={opsD * 0.5 + 0.14}/>
          </group>);
                break;
            }
            body = (<group>
          <mesh position={[0, 5.2, 0]} material={wallMat} castShadow receiveShadow>
            <boxGeometry args={[localW - 0.6, 10.4, localD - 0.6]}/>
          </mesh>
          {[-18, -6, 6, 18].map((sx) => (<mesh key={sx} position={[sx, 11.8, 0]} material={SLATE} castShadow>
              <boxGeometry args={[7, 3.0, localD - 4]}/>
            </mesh>))}
          {[-localW * 0.28, localW * 0.28].map((cx) => (<mesh key={cx} position={[cx, 12, -localD * 0.25]} material={TRIM} castShadow>
              <cylinderGeometry args={[1.4, 1.8, 24, 14]}/>
            </mesh>))}
          <FacadeWindowBands width={localW - 0.6} height={10.4} z={(localD - 0.6) * 0.5 + 0.06} startY={6.2} maxFloors={2} accent="#fb923c"/>
          <IlluminatedDoorway width={4.2} height={3.25} z={(localD - 0.6) * 0.5 + 0.08} accent="#fb923c"/>
          <FacilitySign text={fac.name} bg="#18181b" fg="#fb923c" w={signW} h={signH} y={7.4} z={(localD - 0.6) * 0.5 + 0.14}/>
        </group>);
            break;
        case 'waste-depot': {
            const hallW = localW - 1.2;
            const hallD = localD * 0.44;
            const hallH = Math.min(h, Math.max(7.2, h * 0.88));
            const hallZ = frontZ - 2.3 - hallD * 0.5;
            const hallFrontZ = hallZ + hallD * 0.5;
            const skipW = Math.min(7.5, localW * 0.24);
            const skipX = Math.max(skipW * 0.68, Math.min(localW * 0.5 - skipW * 0.5 - 0.6, localW * 0.28));
            const stackH = Math.max(0.4, h - hallH);
            body = (<group>
          <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]} material={ASPHALT} receiveShadow>
            <planeGeometry args={[localW - 0.5, localD - 0.5]}/>
          </mesh>
          <mesh position={[0, hallH * 0.5, hallZ]} material={wallMat} castShadow receiveShadow>
            <boxGeometry args={[hallW, hallH, hallD]}/>
          </mesh>
          {h > hallH + 0.3 && (<mesh position={[-hallW * 0.22, hallH + stackH * 0.5, hallZ - hallD * 0.15]} material={TRIM} castShadow>
              <cylinderGeometry args={[1.1, 1.35, stackH, 12]}/>
            </mesh>)}
          <FacadeWindowBands width={hallW} height={hallH} z={hallFrontZ + 0.04} startY={5.6} maxFloors={2} accent="#4ade80"/>
          <IlluminatedDoorway width={3.8} height={3.3} z={hallFrontZ + 0.08} accent="#4ade80" withCanopy={false}/>
          {[
                    [-skipX, '#2563eb'],
                    [0, '#16a34a'],
                    [skipX, '#eab308'],
                ].map(([bx, col]) => (<mesh key={String(bx)} position={[Number(bx), 1.6, -localD * 0.28]} material={mat(String(col), 0.6)} castShadow>
              <boxGeometry args={[skipW, 3.2, Math.min(6.0, localD * 0.2)]}/>
            </mesh>))}
          <FacilitySign text={fac.name} bg="#052e16" fg="#4ade80" w={Math.min(hallW - 1.2, signW)} h={signH} y={Math.min(hallH - 1.0, 6.2)} z={hallFrontZ + 0.14}/>
        </group>);
            break;
        }
        case 'civic-colonnade': {
            const colSpan = Math.max(2.6, (localW - 6) * 0.45);
            const colOffsets = [-colSpan, -colSpan * 0.5, 0, colSpan * 0.5, colSpan];
            const isCourt = fac.subType === 'court';
            const isCityHall = fac.subType === 'municipal-corporation';
            body = (<group>
          <mesh position={[0, h * 0.5, 0]} material={wallMat} castShadow receiveShadow>
            <boxGeometry args={[localW - 3, h, localD - 6]}/>
          </mesh>
          {colOffsets.map((px, idx) => (<mesh key={idx} position={[px, h * 0.45, frontZ - 2.2]} material={WHITE} castShadow>
              <cylinderGeometry args={[0.38, 0.44, h * 0.9, 12]}/>
            </mesh>))}
          <mesh position={[0, h + 0.8, 0]} material={accentMat} castShadow>
            <boxGeometry args={[localW - 2, 1.6, localD - 3]}/>
          </mesh>
          {isCourt && (<mesh position={[0, h + 2.4, frontZ - 3.0]} material={STONE} castShadow>
              <boxGeometry args={[localW * 0.58, 1.8, 2.2]}/>
            </mesh>)}
          {isCityHall && (<group position={[0, h + 1.6, 0]}>
              <mesh position={[0, 1.4, 0]} material={STONE} castShadow>
                <cylinderGeometry args={[localW * 0.22, localW * 0.26, 2.8, 16]}/>
              </mesh>
              <mesh position={[0, 3.0, 0]} material={GOLD} castShadow>
                <sphereGeometry args={[localW * 0.21, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.52]}/>
              </mesh>
            </group>)}
          <FacadeWindowBands width={localW - 3} height={h} z={frontZ - 2.94} startY={5.4} accent="#facc15"/>
          <FacadeWindowBands width={localD - 6} height={h} x={(localW - 3) * 0.5 + 0.04} z={0} startY={5.4} accent="#facc15" rotationY={Math.PI * 0.5}/>
          <FacadeWindowBands width={localD - 6} height={h} x={-(localW - 3) * 0.5 - 0.04} z={0} startY={5.4} accent="#facc15" rotationY={-Math.PI * 0.5}/>
          <IlluminatedDoorway width={Math.min(4.8, localW * 0.36)} height={3.5} z={frontZ - 2.9} accent="#facc15" withCanopy={false}/>
          <FacilitySign text={fac.name} bg="#0f172a" fg="#facc15" w={signW} h={signH} y={h - 2.5} z={frontZ - 2.8}/>
        </group>);
            break;
        }
        case 'theatre-hall':
            body = (<group>
          <mesh position={[0, h * 0.46, 0]} material={wallMat} castShadow receiveShadow>
            <boxGeometry args={[localW - 2, h * 0.88, localD - 3]}/>
          </mesh>
          <mesh position={[0, h * 0.96, -4]} material={roofMat} castShadow>
            <boxGeometry args={[localW * 0.72, h * 0.24, localD * 0.42]}/>
          </mesh>
          <mesh position={[0, 4.1, frontZ - 0.5]} material={mat('#fbbf24', 0.3, 0.4, '#f59e0b', 0.5)} castShadow>
            <boxGeometry args={[localW - 2.6, 1.0, 2.6]}/>
          </mesh>
          {[-4.2, 4.2].map((px) => (<mesh key={`th-vit-${px}`} position={[px, 2.2, frontZ - 1.44]} material={mat('#fef08a', 0.25, 0.1, '#f59e0b', 0.55)}>
              <planeGeometry args={[1.9, 2.5]}/>
            </mesh>))}
          <IlluminatedDoorway width={4.8} height={3.4} z={frontZ - 1.4} accent="#fde047" withCanopy={false}/>
          <FacilitySign text={fac.name} bg="#450a0a" fg="#fde047" w={signW} h={signH} y={h * 0.62} z={frontZ - 1.3}/>
        </group>);
            break;
        case 'club-lounge': {
            const clubBodyMat = mat('#272b3f', 0.54, 0.2);
            const goldTrimMat = mat('#e8c88a', 0.28, 0.82, '#f5c86b', 0.55);
            const neonPink = mat('#ff2d95', 0.2, 0.25, '#ff2d95', 2.4);
            const neonBlue = mat('#38bdf8', 0.2, 0.25, '#38bdf8', 2.0);
            const bulbMat = mat('#fff3c4', 0.2, 0.1, '#ffd166', 3.2);
            const carpetMat = mat('#831843', 0.9, 0.02);
            const ropeMat = mat('#7f1d1d', 0.85, 0.02);
            const bulbs = Array.from({ length: 9 }, (_, i) => -6 + i * 1.5);
            body = (<group>
          <mesh position={[0, h * 0.48, 0]} material={clubBodyMat} castShadow receiveShadow>
            <boxGeometry args={[localW - 2, h * 0.92, localD - 3]}/>
          </mesh>
          <FacadeWindowBands width={localW - 2.4} height={h * 0.92} z={frontZ - 1.44} startY={5.4} accent="#ff2d95"/>
          <FacadeWindowBands width={localD - 3.4} height={h * 0.92} x={(localW - 2) * 0.5 + 0.04} z={0} startY={5.4} accent="#38bdf8" rotationY={Math.PI * 0.5}/>
          <FacadeWindowBands width={localD - 3.4} height={h * 0.92} x={-(localW - 2) * 0.5 - 0.04} z={0} startY={5.4} accent="#ff2d95" rotationY={-Math.PI * 0.5}/>
          <mesh position={[0, h - 0.6, 0]} material={mat('#c026d3', 0.2, 0.2, '#e879f9', 0.9)}>
            <boxGeometry args={[localW - 1.6, 0.55, localD - 2.6]}/>
          </mesh>
          <mesh position={[0, 4.55, frontZ + 1.3]} material={mat('#221c33', 0.5, 0.4)} castShadow>
            <boxGeometry args={[localW - 3.2, 0.4, 3.4]}/>
          </mesh>
          <mesh position={[0, 4.78, frontZ + 2.95]} material={goldTrimMat}>
            <boxGeometry args={[localW - 3.0, 0.14, 0.16]}/>
          </mesh>
          <mesh position={[0, 4.34, frontZ + 2.96]} material={neonPink}>
            <boxGeometry args={[localW - 3.4, 0.1, 0.14]}/>
          </mesh>
          {bulbs.map((bx) => (<mesh key={`bulb-${bx}`} position={[bx, 4.18, frontZ + 3.02]} material={bulbMat}>
              <boxGeometry args={[0.16, 0.16, 0.16]}/>
            </mesh>))}
          <mesh position={[0, 0.05, frontZ + 3.6]} rotation={[-Math.PI / 2, 0, 0]} material={carpetMat} receiveShadow>
            <planeGeometry args={[4.8, 7.4]}/>
          </mesh>
          {[-2.7, 2.7].map((px) => [1.4, 4.4].map((pz) => (<group key={`post-${px}-${pz}`} position={[px, 0, frontZ + pz]}>
                <mesh position={[0, 0.55, 0]} material={goldTrimMat} castShadow>
                  <cylinderGeometry args={[0.075, 0.075, 1.1, 10]}/>
                </mesh>
                <mesh position={[0, 1.12, 0]} material={goldTrimMat}>
                  <sphereGeometry args={[0.11, 12, 8]}/>
                </mesh>
              </group>)))}
          {[-2.7, 2.7].map((px) => (<mesh key={`rope-${px}`} position={[px, 0.95, frontZ + 2.9]} material={ropeMat}>
              <boxGeometry args={[0.06, 0.06, 2.9]}/>
            </mesh>))}
          {[-localW / 2 + 1.0, localW / 2 - 1.0].map((px, i) => (<mesh key={`fin-${px}`} position={[px, h * 0.52, frontZ - 1.44]} material={i === 0 ? neonBlue : neonPink}>
              <boxGeometry args={[0.34, h * 0.86, 0.16]}/>
            </mesh>))}
          <IlluminatedDoorway width={4.8} height={3.5} z={frontZ - 1.4} accent="#ff2d95" withCanopy={false}/>
          {[-5.4, 5.4].map((px) => (<mesh key={`spk-${px}`} position={[px, 0.85, frontZ - 1.1]} material={mat('#1e2433', 0.4, 0.45)} castShadow>
              <boxGeometry args={[1.1, 1.7, 0.9]}/>
            </mesh>))}
          <FacilitySign text={fac.name} bg="#090d16" fg="#f0abfc" w={signW} h={signH} y={6.5} z={frontZ - 1.3}/>
          <FacilitySign text="BOTTLE SERVICE" bg="#090d16" fg="#f5c86b" w={Math.min(localW - 6, 8)} h={1.0} y={3.92} z={frontZ - 1.28}/>
        </group>);
            break;
        }
        case 'amusement-ride': {
            const wheelR = Math.min(7.2, Math.max(4.5, (h - 4.0) * 0.5));
            const hubY = h - wheelR - 0.55;
            body = (<group>
          <mesh position={[0, 0.14, 0]} rotation={[-Math.PI / 2, 0, 0]} material={STONE} receiveShadow>
            <planeGeometry args={[localW - 0.6, localD - 0.6]}/>
          </mesh>
          <group position={[-localW * 0.18, hubY, -3]}>
            <mesh material={mat('#f43f5e', 0.3, 0.4, '#f43f5e', 0.45)} castShadow>
              <torusGeometry args={[wheelR, 0.45, 10, 24]}/>
            </mesh>
            <mesh material={GOLD}>
              <torusGeometry args={[wheelR * 0.6, 0.2, 8, 16]}/>
            </mesh>
            {[-2.2, 2.2].map((ax, idx) => (<mesh key={idx} position={[0, -hubY * 0.5, ax]} rotation={[0, 0, idx === 0 ? 0.22 : -0.22]} material={WHITE} castShadow>
                <cylinderGeometry args={[0.32, 0.48, hubY + 0.5, 8]}/>
              </mesh>))}
          </group>
          <group position={[localW * 0.2, 0, 2]}>
            <mesh position={[0, 2.4, 0]} material={mat('#38bdf8', 0.4, 0.2)} castShadow>
              <cylinderGeometry args={[5.2, 5.2, 4.8, 14]}/>
            </mesh>
            <mesh position={[0, 6.2, 0]} material={mat('#facc15', 0.35, 0.2)} castShadow>
              <coneGeometry args={[5.8, 3.2, 14]}/>
            </mesh>
          </group>
          <mesh position={[0, 2.6, frontZ - 3.6]} material={accentMat} castShadow>
            <boxGeometry args={[12.5, 5.2, 2.8]}/>
          </mesh>
          <IlluminatedDoorway width={3.8} height={3.3} z={frontZ - 2.16} accent="#fde047" withCanopy={false}/>
          <FacilitySign text={fac.name} bg="#3b0764" fg="#fde047" w={Math.min(12, signW)} h={Math.min(1.6, signH)} y={4.2} z={frontZ - 2.12}/>
        </group>);
            break;
        }
        case 'car-wash-bay':
            body = (<group>
          <mesh position={[0, 0.1, 0]} rotation={[-Math.PI / 2, 0, 0]} material={SLATE} receiveShadow>
            <planeGeometry args={[localW - 0.4, localD - 0.4]}/>
          </mesh>
          <mesh position={[0, 0.125, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mat('#0f172a', 0.12, 0.35)} receiveShadow>
            <planeGeometry args={[6.4, localD - 0.4]}/>
          </mesh>
          <mesh position={[0, 0.135, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mat('#334155', 0.5, 0.7)}>
            <planeGeometry args={[1.1, localD - 0.6]}/>
          </mesh>
          {[-3.25, 3.25].map((gx) => (<mesh key={`guide-${gx}`} position={[gx, 0.22, 0]} material={mat('#facc15', 0.4, 0.2)} castShadow>
              <boxGeometry args={[0.26, 0.22, localD - 1.2]}/>
            </mesh>))}
          <mesh position={[0, h * 0.88, 0]} material={accentMat} castShadow>
            <boxGeometry args={[localW - 0.6, 0.85, localD - 0.6]}/>
          </mesh>
          <mesh position={[0, h * 0.81, 0]} material={mat('#0e7490', 0.35, 0.4, '#22d3ee', 0.22)}>
            <boxGeometry args={[6.8, 0.18, localD - 1.4]}/>
          </mesh>
          {[-localW * 0.34, localW * 0.34].map((kx, i) => (<group key={`wash-side-${i}`} position={[kx, 0, 0]}>
              <mesh position={[0, h * 0.44, -localD * 0.28]} material={mat('#0891b2', 0.25, 0.55)} castShadow>
                <boxGeometry args={[1.1, h * 0.88, 1.1]}/>
              </mesh>
              <mesh position={[0, h * 0.44, localD * 0.28]} material={mat('#0891b2', 0.25, 0.55)} castShadow>
                <boxGeometry args={[1.1, h * 0.88, 1.1]}/>
              </mesh>
            </group>))}
          <mesh position={[-localW * 0.34, 2.05, 0]} material={wallMat} castShadow receiveShadow>
            <boxGeometry args={[localW * 0.24, 4.1, localD * 0.52]}/>
          </mesh>
          <mesh position={[-localW * 0.218, 2.1, 0]} material={GLASS}>
            <boxGeometry args={[0.08, 1.8, localD * 0.34]}/>
          </mesh>
          <group position={[-localW * 0.34, 0, localD * 0.26]}>
            <IlluminatedDoorway width={2.6} height={3.25} z={0} accent={accent} withCanopy={false}/>
          </group>
          {[-2.4, 2.4].map((vz, idx) => (<group key={`vac-${idx}`} position={[localW * 0.33, 0, vz]}>
              <mesh position={[0, 1.05, 0]} material={mat('#0284c7', 0.3, 0.45)} castShadow>
                <cylinderGeometry args={[0.42, 0.46, 2.1, 14]}/>
              </mesh>
              <mesh position={[0, 2.25, 0]} material={mat('#e2e8f0', 0.25, 0.7)}>
                <cylinderGeometry args={[0.3, 0.42, 0.32, 12]}/>
              </mesh>
            </group>))}
          <FacilitySign text={`${fac.name} · DRIVE-THRU`} bg="#083344" fg="#22d3ee" w={signW} h={signH} y={h * 0.89} z={(localD - 0.6) * 0.5 + 0.08}/>
        </group>);
            break;
        case 'monument-obelisk': {
            const plinthD = localD * 0.65;
            const shaftH = Math.max(4.0, h - 5.2);
            const coneH = 2.0;
            body = (<group>
          <mesh position={[0, 1.0, 0]} material={STONE} castShadow receiveShadow>
            <boxGeometry args={[localW * 0.65, 2.0, plinthD]}/>
          </mesh>
          <mesh position={[0, 2.6, 0]} material={TRIM} castShadow>
            <boxGeometry args={[localW * 0.46, 1.2, localD * 0.46]}/>
          </mesh>
          <mesh position={[0, 3.2 + shaftH * 0.5, 0]} material={wallMat} castShadow>
            <cylinderGeometry args={[1.1, 2.2, shaftH, 4]}/>
          </mesh>
          <mesh position={[0, h - coneH * 0.5, 0]} material={GOLD}>
            <coneGeometry args={[1.15, coneH, 4]}/>
          </mesh>
          <FacilitySign text={fac.name} bg="#1c1917" fg="#fde047" w={Math.min(localW * 0.6, 12)} h={1.3} y={1.1} z={plinthD * 0.5 + 0.06}/>
        </group>);
            break;
        }
        case 'museum-heritage': {
            const mw = localW - 2.6;
            const md = localD - 4;
            const mh = h * 0.82;
            const colXs = [-Math.min(5.2, mw * 0.34), -Math.min(2.2, mw * 0.15), Math.min(2.2, mw * 0.15), Math.min(5.2, mw * 0.34)];
            body = (<group>
          <mesh position={[0, 0.18, 0]} material={STONE} receiveShadow>
            <boxGeometry args={[localW - 1.4, 0.36, localD - 1.8]}/>
          </mesh>
          <BuildingPlinth bodyW={mw} bodyD={md} h={0.75}/>
          <mesh position={[0, mh * 0.5, 0]} material={wallMat} castShadow receiveShadow>
            <boxGeometry args={[mw, mh, md]}/>
          </mesh>
          <mesh position={[0, mh + 0.35, 0]} material={STONE} castShadow>
            <boxGeometry args={[mw + 0.8, 0.7, md + 0.8]}/>
          </mesh>
          <mesh position={[0, h * 0.92, 0]} material={GOLD} castShadow>
            <sphereGeometry args={[Math.min(4.8, localW * 0.34), 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55]}/>
          </mesh>
          <mesh position={[0, h * 0.92 + Math.min(4.8, localW * 0.34) * 0.52, 0]} material={GOLD} castShadow>
            <cylinderGeometry args={[0.16, 0.45, 1.8, 12]}/>
          </mesh>
          {colXs.map((px, ci) => (<mesh key={`mus-col-${ci}`} position={[px, h * 0.36, frontZ - 1.5]} material={WHITE} castShadow>
              <cylinderGeometry args={[0.32, 0.38, h * 0.7, 12]}/>
            </mesh>))}
          <mesh position={[0, h * 0.74, frontZ - 1.35]} material={STONE} castShadow>
            <boxGeometry args={[Math.min(13, mw * 0.82), 0.75, 1.8]}/>
          </mesh>
          <PerimeterWindowWrap bodyW={mw} bodyD={md} h={mh} startY={5.8} maxFloors={3} accent="#fcd34d" frontToo/>
          <IlluminatedDoorway width={Math.min(5.4, localW * 0.38)} height={3.5} z={md * 0.5 + 0.08} accent="#fcd34d"/>
          <EntrancePlanterPair spanX={Math.min(mw * 0.36, 4.2)} z={md * 0.5 + 1.0}/>
          <FacilitySign text={fac.name} bg="#1c1917" fg="#fcd34d" w={signW} h={signH} y={h * 0.75} z={frontZ - 0.5}/>
        </group>);
            break;
        }
        case 'viewpoint-deck':
            body = (<group>
          <mesh position={[0, 0.7, 0]} material={mat('#78350f', 0.8, 0.05)} castShadow receiveShadow>
            <boxGeometry args={[localW - 1, 1.4, localD - 1]}/>
          </mesh>
          <mesh position={[0, 2.2, -localD * 0.36]} material={accentMat} castShadow>
            <boxGeometry args={[localW * 0.6, 0.4, 2.4]}/>
          </mesh>
          {[-localW * 0.24, localW * 0.24].map((tx, idx) => (<group key={idx} position={[tx, 2.1, frontZ - 2]}>
              <mesh material={TRIM} castShadow>
                <cylinderGeometry args={[0.14, 0.18, 1.4, 8]}/>
              </mesh>
              <mesh position={[0, 0.75, 0.25]} rotation={[Math.PI * 0.46, 0, 0]} material={SLATE}>
                <cylinderGeometry args={[0.18, 0.14, 0.7, 8]}/>
              </mesh>
            </group>))}
          <FacilitySign text={fac.name} bg="#1e293b" fg="#fcd34d" w={signW} h={signH} y={3.1} z={-localD * 0.25}/>
        </group>);
            break;
        case 'street-kiosk': {
            const isAtm = fac.subType === 'atm';
            const isToilet = fac.subType === 'public-toilet';
            const isFoodKiosk = fac.subType === 'tea-stall' || fac.subType === 'juice-shop' || fac.subType === 'street-food';
            const bw = localW - 0.5;
            const bd = localD - 0.5;
            const bodyFrontZ = bd * 0.5;
            const doorW = Math.min(2.8, Math.max(2.55, localW * 0.38));
            const doorH = isToilet
                ? Math.min(h - 1.32, Math.max(3.2, h * 0.68))
                : Math.min(h - 1.05, Math.max(3.22, h * 0.72));
            body = (<group>
          <mesh position={[0, h * 0.47, 0]} material={wallMat} castShadow receiveShadow>
            <boxGeometry args={[bw, h * 0.94, bd]}/>
          </mesh>
          <mesh position={[0, h - 0.16, 0]} material={accentMat}>
            <boxGeometry args={[localW - 0.1, 0.32, localD - 0.1]}/>
          </mesh>
          {isAtm ? (<>
              <mesh position={[-bw * 0.28, 1.55, bodyFrontZ + 0.04]} material={mat('#10b981', 0.25, 0.2, '#34d399', 1.4)}>
                <planeGeometry args={[Math.min(1.5, localW * 0.24), 1.1]}/>
              </mesh>
              {[-bw * 0.36, bw * 0.36].map((bx) => (<mesh key={bx} position={[bx, 0.5, bodyFrontZ + 0.25]} material={mat('#eab308', 0.45)} castShadow>
                  <cylinderGeometry args={[0.1, 0.1, 1.0, 8]}/>
                </mesh>))}
            </>) : isToilet ? (<>
              {[-Math.max(2.2, doorW * 0.5 + 0.8), Math.max(2.2, doorW * 0.5 + 0.8)].map((sx) => (<mesh key={`wc-wing-${sx}`} position={[sx, h * 0.42, bodyFrontZ + 0.18]} material={TRIM} castShadow>
                  <boxGeometry args={[Math.max(1.2, bw * 0.18), h * 0.72, 0.16]}/>
                </mesh>))}
              <FacilitySign text="M / F · ACCESSIBLE WC" bg="#0f172a" fg="#38bdf8" w={Math.min(bw - 0.8, 5.2)} h={0.42} y={doorH + 0.26} z={bodyFrontZ + 0.29}/>
            </>) : (<>
              <mesh position={[0, h * 0.56, bodyFrontZ + 0.04]} material={GLASS}>
                <planeGeometry args={[bw - 1.2, h * 0.38]}/>
              </mesh>
              {isFoodKiosk && (<>
                  <mesh position={[0, 1.05, bodyFrontZ + 0.16]} material={mat('#78350f', 0.65)} castShadow>
                    <boxGeometry args={[bw - 1.2, 0.14, 0.48]}/>
                  </mesh>
                  <mesh position={[0, h * 0.82, bodyFrontZ + 0.22]} rotation={[0.25, 0, 0]} material={accentMat}>
                    <boxGeometry args={[bw - 0.6, 0.16, 0.8]}/>
                  </mesh>
                </>)}
            </>)}
          <IlluminatedDoorway width={doorW} height={doorH} z={bodyFrontZ + 0.04} accent={accent} withCanopy={false}/>
          <FacilitySign text={fac.name} bg="#0f172a" fg={accent} w={Math.min(localW - 0.6, 10)} h={0.54} y={h - 0.28} z={(localD - 0.1) * 0.5 + 0.06}/>
        </group>);
            break;
        }
        case 'library-rotunda':
            body = (<group>
          <mesh position={[0, h * 0.42, 0]} material={wallMat} castShadow receiveShadow>
            <boxGeometry args={[localW - 3, h * 0.84, localD - 4]}/>
          </mesh>
          <mesh position={[0, h * 0.92, 0]} material={roofMat} castShadow>
            <cylinderGeometry args={[localW * 0.28, localW * 0.3, h * 0.24, 24]}/>
          </mesh>
          <mesh position={[0, h * 1.04, 0]} material={mat('#4b7b6b', 0.45, 0.35)} castShadow>
            <sphereGeometry args={[localW * 0.26, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.52]}/>
          </mesh>
          {[-7, -3.5, 3.5, 7].map((px) => (<mesh key={px} position={[px, h * 0.4, frontZ - 1.5]} material={WHITE} castShadow>
              <cylinderGeometry args={[0.38, 0.42, h * 0.8, 10]}/>
            </mesh>))}
          <FacadeWindowBands width={localW - 3} height={h * 0.84} z={frontZ - 1.94} startY={5.4} accent="#fde68a"/>
          <IlluminatedDoorway width={4.8} height={3.5} z={frontZ - 1.9} accent="#fde68a" withCanopy={false}/>
          <FacilitySign text={fac.name} bg="#1f2937" fg="#fde68a" w={signW} h={signH} y={h * 0.82} z={frontZ - 1.8}/>
        </group>);
            break;
        case 'parking-deck': {
            const levels = Math.max(4, Math.round(h / 3.4));
            const deckH = h / levels;
            const bw = localW - 0.6;
            const bd = localD - 0.6;
            const deckFrontZ = bd * 0.5;
            const coreZ = deckFrontZ - 2.7;
            body = (<group>
          <mesh position={[0, 0.15, 0]} material={ASPHALT} receiveShadow>
            <boxGeometry args={[bw, 0.3, bd]}/>
          </mesh>
          {Array.from({ length: levels }, (_, lvl) => {
                    const ly = (lvl + 1) * deckH;
                    return (<group key={lvl}>
                <mesh position={[0, ly - 0.2, 0]} material={STONE} castShadow receiveShadow>
                  <boxGeometry args={[bw - 0.8, 0.4, bd - 0.8]}/>
                </mesh>
                <mesh position={[0, Math.min(h - 0.25, ly + 0.35), (bd - 1.2) * 0.5]} material={wallMat} castShadow>
                  <boxGeometry args={[bw - 0.8, 0.8, 0.42]}/>
                </mesh>
                <mesh position={[0, Math.min(h - 0.25, ly + 0.35), -(bd - 1.2) * 0.5]} material={wallMat} castShadow>
                  <boxGeometry args={[bw - 0.8, 0.8, 0.42]}/>
                </mesh>
              </group>);
                })}
          {[
                    [-bw * 0.46, -bd * 0.46],
                    [bw * 0.46, -bd * 0.46],
                    [-bw * 0.46, bd * 0.46],
                    [bw * 0.46, bd * 0.46],
                ].map(([cx, cz], ci) => (<mesh key={ci} position={[cx, h * 0.5, cz]} material={TRIM} castShadow>
              <boxGeometry args={[1.3, h, 1.3]}/>
            </mesh>))}
          {[-bw * 0.46, bw * 0.46].map((px, i) => (<mesh key={i} position={[px, h * 0.5, 0]} material={TRIM} castShadow>
              <boxGeometry args={[0.9, h, bd - 1.2]}/>
            </mesh>))}
          <mesh position={[-localW * 0.25, h * 0.5, coreZ]} material={wallMat} castShadow receiveShadow>
            <boxGeometry args={[5.4, h, 5.4]}/>
          </mesh>
          {Array.from({ length: Math.min(4, levels - 1) }, (_, ri) => (
            <mesh key={`ramp-${ri}`} position={[localW * 0.18, (ri + 0.5) * deckH, -2]} rotation={[0.25, 0, 0]} material={STONE} castShadow>
              <boxGeometry args={[4.4, 0.32, 9.6]}/>
            </mesh>
          ))}
          <mesh position={[localW * 0.2, 2.45, deckFrontZ - 0.6]} material={mat('#eab308', 0.45)}>
            <boxGeometry args={[6.4, 0.28, 0.28]}/>
          </mesh>
          <mesh position={[localW * 0.2, 1.1, deckFrontZ - 1.2]} material={mat('#dc2626', 0.45)}>
            <boxGeometry args={[3.6, 0.14, 0.14]}/>
          </mesh>
          <IlluminatedDoorway width={3.6} height={3.25} x={-localW * 0.25} z={deckFrontZ + 0.08} accent="#38bdf8" withCanopy={false}/>
          <FacilitySign text={`P · ${fac.name}`} bg="#1d4ed8" fg="#ffffff" w={signW} h={signH} y={h - 0.9} z={deckFrontZ - 0.2}/>
        </group>);
            break;
        }
        case 'bank-classical':
            body = (<group>
          <mesh position={[0, h * 0.5, 0]} material={wallMat} castShadow receiveShadow>
            <boxGeometry args={[localW - 3, h, localD - 4]}/>
          </mesh>
          {[-10, -5, 0, 5, 10].map((px) => (<mesh key={px} position={[px, h * 0.46, frontZ - 1.4]} material={WHITE} castShadow>
              <cylinderGeometry args={[0.42, 0.46, h * 0.9, 12]}/>
            </mesh>))}
          <mesh position={[0, h + 0.6, 0]} material={TRIM} castShadow>
            <boxGeometry args={[localW - 2, 1.2, localD - 2]}/>
          </mesh>
          <FacadeWindowBands width={localW - 3} height={h} z={frontZ - 1.94} startY={5.6} accent="#e9d28a"/>
          <FacadeWindowBands width={localD - 4} height={h} x={(localW - 3) * 0.5 + 0.04} z={0} startY={5.6} accent="#e9d28a" rotationY={Math.PI * 0.5}/>
          <IlluminatedDoorway width={4.8} height={3.6} z={frontZ - 1.9} accent="#e9d28a" withCanopy={false}/>
          <FacilitySign text={fac.name} bg="#0f172a" fg="#e9d28a" w={signW} h={signH} y={h - 2.0} z={frontZ - 1.8}/>
        </group>);
            break;
        case 'police-fort': {
            const pilX = Math.max(5.6, (localW - 4) * 0.42);
            body = (<group>
          <mesh position={[0, h * 0.5, 0]} material={wallMat} castShadow receiveShadow>
            <boxGeometry args={[localW - 3, h, localD - 3]}/>
          </mesh>
          <mesh position={[0, 0.12, 0]} material={STONE} receiveShadow>
            <boxGeometry args={[localW - 1.8, 0.24, localD - 2.0]}/>
          </mesh>
          {[-pilX, pilX].map((px) => (<mesh key={`pd-pil-${px}`} position={[px, 2.2, frontZ - 1.5]} material={STONE} castShadow receiveShadow>
              <boxGeometry args={[3.4, 4.4, 0.9]}/>
            </mesh>))}
          <mesh position={[0, 4.3, frontZ - 0.5]} material={TRIM} castShadow>
            <boxGeometry args={[9.8, 0.36, 2.6]}/>
          </mesh>
          <mesh position={[0, h + 0.5, 0]} material={accentMat} castShadow>
            <boxGeometry args={[localW - 2, 1.0, localD - 2]}/>
          </mesh>
          <mesh position={[0, h + 1.5, frontZ - 4]} material={mat('#2563eb', 0.2, 0.3, '#3b82f6', 0.9)}>
            <boxGeometry args={[4.8, 0.8, 1.2]}/>
          </mesh>
          <mesh position={[localW * 0.3, h + 5, 0]} material={TRIM}>
            <cylinderGeometry args={[0.16, 0.3, 10, 8]}/>
          </mesh>
          <mesh position={[-localW * 0.25, h + 2.2, 0]} material={SLATE} castShadow>
            <cylinderGeometry args={[1.4, 1.8, 2.8, 12]}/>
          </mesh>
          <mesh position={[0, 2.35, frontZ - 1.44]} material={GLASS}>
            <planeGeometry args={[Math.max(8, localW - 6.4), 3.7]}/>
          </mesh>
          {[-4.2, -1.8, 1.8, 4.2].map((bx) => (<mesh key={`pd-boll-${bx}`} position={[bx, 0.55, frontZ + 0.6]} material={TRIM} castShadow>
              <cylinderGeometry args={[0.14, 0.16, 1.1, 10]}/>
            </mesh>))}
          <FacadeWindowBands width={localW - 3} height={h} z={frontZ - 1.42} startY={8.6} floorSpacing={4.4} accent="#2563eb"/>
          <FacadeWindowBands width={localD - 3} height={h} x={(localW - 3) * 0.5 + 0.04} z={0} startY={8.6} floorSpacing={4.4} accent="#2563eb" rotationY={Math.PI * 0.5}/>
          <FacadeWindowBands width={localD - 3} height={h} x={-(localW - 3) * 0.5 - 0.04} z={0} startY={8.6} floorSpacing={4.4} accent="#2563eb" rotationY={-Math.PI * 0.5}/>
          <IlluminatedDoorway width={5.2} height={3.6} z={frontZ - 1.32} accent="#3b82f6" withCanopy={false}/>
          <FacilitySign text={fac.name} bg="#1e3a8a" fg="#f8fafc" w={signW} h={signH} y={Math.max(5.5, Math.min(h - 1.4, 5.8))} z={frontZ - 1.16}/>
        </group>);
            break;
        }
        case 'fire-hall': {
            const baySpan = Math.max(5.8, (localW - 10) * 0.34);
            const bayW = Math.min(5.2, Math.max(3.6, localW * 0.18));
            const isAmb = fac.subType === 'ambulance-station';
            body = (<group>
          <mesh position={[0, h * 0.5, 0]} material={wallMat} castShadow receiveShadow>
            <boxGeometry args={[localW - 3, h, localD - 3]}/>
          </mesh>
          {[-baySpan, baySpan].map((bx) => (<group key={bx} position={[bx, 2.6, frontZ - 1.4]}>
              <mesh material={SLATE}>
                <boxGeometry args={[bayW, 5.2, 0.28]}/>
              </mesh>
              <mesh position={[0, 1.4, 0.16]} material={GLASS}>
                <planeGeometry args={[bayW - 0.8, 1.1]}/>
              </mesh>
              <mesh position={[0, 2.75, 0.2]} material={mat(isAmb ? '#0284c7' : '#ef4444', 0.3, 0.2, isAmb ? '#38bdf8' : '#ef4444', 1.1)}>
                <boxGeometry args={[bayW * 0.7, 0.22, 0.14]}/>
              </mesh>
            </group>))}
          {!isAmb && (<mesh position={[localW * 0.3, h + 3.2, 0]} material={accentMat} castShadow>
              <boxGeometry args={[5, 6.4, 5]}/>
            </mesh>)}
          <FacadeWindowBands width={localW - 3} height={h} z={frontZ - 1.42} startY={7.2} accent={isAmb ? '#0284c7' : '#ef4444'}/>
          <IlluminatedDoorway width={4.2} height={3.4} z={frontZ - 1.38} accent={isAmb ? '#0284c7' : '#ef4444'}/>
          <FacilitySign text={fac.name} bg={isAmb ? '#0c4a6e' : '#991b1b'} fg="#fef2f2" w={signW} h={signH} y={Math.max(6.2, h - 1.6)} z={frontZ - 1.24}/>
        </group>);
            break;
        }
        case 'suburban-villa':
            body = (<group>
          <mesh position={[0, h * 0.42, 0]} material={wallMat} castShadow receiveShadow>
            <boxGeometry args={[localW - 3, h * 0.72, localD - 3]}/>
          </mesh>
          <mesh position={[0, h * 0.92, 0]} rotation={[0, Math.PI / 4, 0]} material={accentMat} castShadow>
            <coneGeometry args={[Math.max(localW, localD) * 0.52, h * 0.42, 4]}/>
          </mesh>
          <mesh position={[localW * 0.24, h * 0.95, -localD * 0.16]} material={STONE} castShadow>
            <boxGeometry args={[1.1, h * 0.38, 1.1]}/>
          </mesh>
          {[-2.6, 2.6].map((px) => (<mesh key={px} position={[px, 1.85, frontZ - 0.85]} material={WHITE} castShadow>
              <cylinderGeometry args={[0.18, 0.22, 3.7, 10]}/>
            </mesh>))}
          <mesh position={[0, 3.72, frontZ - 0.95]} material={TRIM} castShadow>
            <boxGeometry args={[6.4, 0.32, 1.8]}/>
          </mesh>
          {[-localW * 0.34, localW * 0.34].map((hx) => (<mesh key={hx} position={[hx, 0.45, frontZ - 0.8]} material={GREEN} castShadow>
              <boxGeometry args={[localW * 0.22, 0.9, 1.0]}/>
            </mesh>))}
          <mesh position={[0, 2.1, frontZ - 1.44]} material={GLASS}>
            <planeGeometry args={[localW * 0.56, 2.4]}/>
          </mesh>
          <IlluminatedDoorway width={3.6} height={3.1} z={frontZ - 1.38} accent={accent}/>
          <FacilitySign text={fac.name} bg="#1f2937" fg="#fde68a" w={Math.min(localW - 4, 14)} h={1.5} y={4.8} z={frontZ - 1.28}/>
        </group>);
            break;
        case 'apartment-midrise': {
            const bw = localW - 3;
            const bd = localD - 3;
            const balCount = Math.min(5, Math.max(0, Math.floor((h - 5.2) / 3.6)));
            body = (<group>
          <BuildingPlinth bodyW={bw} bodyD={bd} h={0.75}/>
          <mesh position={[0, h * 0.5, 0]} material={wallMat} castShadow receiveShadow>
            <boxGeometry args={[bw, h, bd]}/>
          </mesh>
          {Array.from({ length: balCount }, (_, fl) => {
              const by = 6.2 + fl * 3.6;
              return (<group key={`bal-${fl}`}>
                <mesh position={[0, by, frontZ - 1.1]} material={STONE} castShadow>
                  <boxGeometry args={[localW - 5, 0.32, 1.4]}/>
                </mesh>
                <mesh position={[0, by + 0.58, frontZ - 0.42]} material={GLASS}>
                  <boxGeometry args={[localW - 5.1, 0.85, 0.08]}/>
                </mesh>
                <mesh position={[0, by + 1.02, frontZ - 0.42]} material={TRIM}>
                  <boxGeometry args={[localW - 4.9, 0.08, 0.14]}/>
                </mesh>
              </group>);
          })}
          <mesh position={[0, h + 1.2, -3]} material={roofMat} castShadow>
            <cylinderGeometry args={[2.2, 2.2, 2.4, 14]}/>
          </mesh>
          <RooftopMechanicalPack bodyW={bw} bodyD={bd} y={h} accent="#86efac"/>
          <PerimeterWindowWrap bodyW={bw} bodyD={bd} h={h} startY={7.4} floorSpacing={3.6} accent="#86efac" frontToo/>
          <IlluminatedDoorway width={4.4} height={3.4} z={frontZ - 1.38} accent="#86efac"/>
          <EntrancePlanterPair spanX={Math.min(bw * 0.36, 4.2)} z={frontZ - 0.35}/>
          <FacilitySign text={fac.name} bg="#0f172a" fg="#86efac" w={signW} h={signH} y={5.2} z={frontZ - 1.24}/>
        </group>);
            break;
        }
        case 'cinema-marquee':
        case 'mall-atrium': {
            const bw = localW - 2;
            const bd = localD - 2;
            const bulbSpan = Math.max(4, Math.floor((localW - 5) / 1.4));
            body = (<group>
          <BuildingPlinth bodyW={bw} bodyD={bd} h={0.7}/>
          <mesh position={[0, h * 0.5, 0]} material={wallMat} castShadow receiveShadow>
            <boxGeometry args={[bw, h, bd]}/>
          </mesh>
          <mesh position={[0, h + 0.9, 0]} material={GLASS} castShadow>
            <boxGeometry args={[localW * 0.65, 1.8, localD * 0.55]}/>
          </mesh>
          <RooftopMechanicalPack bodyW={bw} bodyD={bd} y={h} accent={accent}/>
          <mesh position={[0, 4.4, frontZ - 0.2]} material={accentMat} castShadow>
            <boxGeometry args={[localW - 4, 1.0, 2.8]}/>
          </mesh>
          {Array.from({ length: bulbSpan }, (_, bi) => {
              const bx = -(localW - 5.2) * 0.5 + (bi * (localW - 5.2)) / Math.max(1, bulbSpan - 1);
              return (<mesh key={`marq-b-${bi}`} position={[bx, 3.88, frontZ + 1.15]} material={mat('#fef08a', 0.2, 0.1, '#fde047', 1.6)}>
                <sphereGeometry args={[0.12, 8, 6]}/>
              </mesh>);
          })}
          {[-bw * 0.44, bw * 0.44].map((px, i) => (<mesh key={`mall-pil-${i}`} position={[px, h * 0.5, frontZ - 0.85]} material={TRIM} castShadow>
              <boxGeometry args={[0.85, h, 0.55]}/>
            </mesh>))}
          <mesh position={[0, 2.4, frontZ - 0.9]} material={GLASS}>
            <planeGeometry args={[localW - 6, 4.2]}/>
          </mesh>
          <PerimeterWindowWrap bodyW={bw} bodyD={bd} h={h} startY={6.8} accent={accent} maxFloors={4} frontToo/>
          <IlluminatedDoorway width={5.0} height={3.5} z={frontZ - 0.84} accent={accent} withCanopy={false}/>
          <EntrancePlanterPair spanX={Math.min(bw * 0.36, 4.6)} z={frontZ + 0.2}/>
          <FacilitySign text={fac.name} bg="#090d16" fg={accent} w={signW} h={signH} y={Math.min(h - 2, 10.5)} z={frontZ - 0.85}/>
        </group>);
            break;
        }
        case 'stadium-arena':
        case 'convention-hall': {
            const bw = localW - 0.6;
            const bd = localD - 0.6;
            const deckH = h * 0.72;
            const domeH = h * 0.25;
            const poleH = Math.max(2.0, h * 0.24 - 0.45);
            const buttressXs = [-bw * 0.4, -bw * 0.18, bw * 0.18, bw * 0.4];
            body = (<group>
          <BuildingPlinth bodyW={bw} bodyD={bd} h={0.85}/>
          <mesh position={[0, deckH * 0.5, 0]} material={wallMat} castShadow receiveShadow>
            <boxGeometry args={[bw, deckH, bd]}/>
          </mesh>
          <mesh position={[0, deckH + domeH * 0.5, 0]} material={roofMat} castShadow>
            <cylinderGeometry args={[localW * 0.38, localW * 0.44, domeH, 24]}/>
          </mesh>
          <mesh position={[0, deckH + 0.15, 0]} material={mat(accent, 0.3, 0.3, accent, 0.7)}>
            <boxGeometry args={[bw + 0.3, 0.45, bd + 0.3]}/>
          </mesh>
          {buttressXs.map((bx, i) => (<group key={`stad-rib-${i}`}>
              <mesh position={[bx, deckH * 0.5, bd * 0.5 + 0.15]} material={STONE} castShadow>
                <boxGeometry args={[0.75, deckH, 0.65]}/>
              </mesh>
              <mesh position={[bx, deckH * 0.5, -bd * 0.5 - 0.15]} material={STONE} castShadow>
                <boxGeometry args={[0.75, deckH, 0.65]}/>
              </mesh>
            </group>))}
          {[[-bw * 0.44, -bd * 0.44], [bw * 0.44, -bd * 0.44], [-bw * 0.44, bd * 0.44], [bw * 0.44, bd * 0.44]].map(([lx, lz], idx) => (
            <group key={`stad-lgt-${idx}`} position={[lx, deckH, lz]}>
              <mesh position={[0, poleH * 0.5, 0]} material={TRIM} castShadow>
                <cylinderGeometry args={[0.24, 0.34, poleH, 8]}/>
              </mesh>
              <mesh position={[0, poleH + 0.3, 0]} material={mat('#f8fafc', 0.2, 0.2, '#fef08a', 1.7)}>
                <boxGeometry args={[2.4, 0.6, 0.5]}/>
              </mesh>
            </group>
          ))}
          <PerimeterWindowWrap bodyW={bw} bodyD={bd} h={deckH} startY={5.4} maxFloors={3} accent={accent}/>
          <mesh position={[0, 3.0, bd * 0.5 + 0.04]} material={GLASS}>
            <planeGeometry args={[localW - 6, 5.0]}/>
          </mesh>
          <IlluminatedDoorway width={6.0} height={3.8} z={bd * 0.5 + 0.08} accent={accent}/>
          <FacilitySign text={fac.name} bg="#0b1320" fg={accent} w={signW} h={signH} y={7.4} z={bd * 0.5 + 0.16}/>
        </group>);
            break;
        }
        case 'corporate-glass': {
            const bw = localW - 2;
            const bd = localD - 2;
            body = (<group>
          <BuildingPlinth bodyW={bw} bodyD={bd} h={0.75}/>
          <mesh position={[0, h * 0.5, 0]} material={wallMat} castShadow receiveShadow>
            <boxGeometry args={[bw, h, bd]}/>
          </mesh>
          <mesh position={[0, h + 0.35, 0]} material={accentMat} castShadow>
            <boxGeometry args={[localW - 1.2, 0.7, localD - 1.2]}/>
          </mesh>
          <RooftopMechanicalPack bodyW={bw} bodyD={bd} y={h + 0.68} accent={accent} tall={h >= 24}/>
          <mesh position={[0, Math.min(3.4, h * 0.45), frontZ - 0.94]} material={GLASS}>
            <planeGeometry args={[localW - 4.4, Math.min(5.2, h * 0.7)]}/>
          </mesh>
          {Array.from({ length: 7 }, (_, i) => -localW * 0.5 + 2.4 + (i * (localW - 4.8)) / 6).map((mx) => (<mesh key={`cg-mull-${mx}`} position={[mx, Math.min(3.4, h * 0.45), frontZ - 0.88]} material={TRIM}>
              <boxGeometry args={[0.18, Math.min(5.25, h * 0.7), 0.16]}/>
            </mesh>))}
          <mesh position={[0, 4.35, frontZ - 0.86]} material={accentMat}>
            <boxGeometry args={[localW - 4.0, 0.22, 0.2]}/>
          </mesh>
          <PerimeterWindowWrap bodyW={bw} bodyD={bd} h={h} startY={7.0} floorSpacing={4.2} accent={accent} frontToo/>
          <IlluminatedDoorway width={4.8} height={3.5} z={frontZ - 0.84} accent={accent}/>
          <EntrancePlanterPair spanX={Math.min(bw * 0.38, 4.4)} z={frontZ + 0.1}/>
          <FacilitySign text={fac.name} bg="#090d16" fg={accent} w={signW} h={signH} y={Math.min(h - 1.4, 8.2)} z={frontZ - 0.72}/>
        </group>);
            break;
        }
        case 'dining-bistro':
        case 'retail-shop': {
            const bw = localW - 2;
            const bd = localD - 2;
            body = (<group>
          <BuildingPlinth bodyW={bw} bodyD={bd} h={0.62}/>
          <mesh position={[0, h * 0.5, 0]} material={wallMat} castShadow receiveShadow>
            <boxGeometry args={[bw, h, bd]}/>
          </mesh>
          <mesh position={[0, h + 0.28, 0]} material={TRIM} castShadow>
            <boxGeometry args={[localW - 1.4, 0.56, localD - 1.4]}/>
          </mesh>
          <RooftopMechanicalPack bodyW={bw} bodyD={bd} y={h + 0.54} accent={accent}/>
          <mesh position={[0, 2.35, frontZ - 0.94]} material={GLASS}>
            <planeGeometry args={[localW - 4.8, 3.5]}/>
          </mesh>
          <mesh position={[0, 2.35, frontZ - 1.16]} material={mat('#fef3c7', 0.25, 0.05, '#fbbf24', 0.5)}>
            <boxGeometry args={[localW - 6.2, 0.12, 0.16]}/>
          </mesh>
          {Array.from({ length: 5 }, (_, i) => -localW * 0.5 + 2.8 + (i * (localW - 5.6)) / 4).map((mx) => (<mesh key={`shop-mull-${mx}`} position={[mx, 2.35, frontZ - 0.88]} material={TRIM}>
              <boxGeometry args={[0.16, 3.55, 0.16]}/>
            </mesh>))}
          <mesh position={[0, 4.25, frontZ - 0.4]} material={accentMat} castShadow>
            <boxGeometry args={[localW - 3.6, 0.22, 1.6]}/>
          </mesh>
          {fac.subType === 'pharmacy' && (<>
              <mesh position={[localW * 0.36, 4.9, frontZ - 0.65]} material={mat('#16a34a', 0.3, 0.1, '#22c55e', 1.4)}>
                <boxGeometry args={[0.9, 0.26, 0.12]}/>
              </mesh>
              <mesh position={[localW * 0.36, 4.9, frontZ - 0.65]} material={mat('#16a34a', 0.3, 0.1, '#22c55e', 1.4)}>
                <boxGeometry args={[0.26, 0.9, 0.12]}/>
              </mesh>
            </>)}
          <PerimeterWindowWrap bodyW={bw} bodyD={bd} h={h} startY={6.4} floorSpacing={3.4} maxFloors={4} accent={accent}/>
          <IlluminatedDoorway width={4.2} height={3.1} z={frontZ - 0.84} accent={accent} withCanopy={false}/>
          <EntrancePlanterPair spanX={Math.min(bw * 0.36, 4.0)} z={frontZ + 0.12}/>
          <FacilitySign text={fac.name} bg="#0f172a" fg={accent} w={Math.min(localW - 4, 12)} h={Math.max(0.8, Math.min(1.15, h * 0.08))} y={4.9} z={frontZ - 0.72}/>
          {Array.from({ length: Math.max(0, Math.floor((h - 6.0) / 3.4)) }, (_, fi) => {
                const wy = 6.6 + fi * 3.4;
                const bays = Math.max(2, Math.round((localW - 5.4) / 2.6));
                return (<group key={`shop-upper-${fi}`}>
              <mesh position={[0, wy, frontZ - 0.94]} material={GLASS}>
                <planeGeometry args={[localW - 5.4, 1.9]}/>
              </mesh>
              <mesh position={[0, wy - 1.08, frontZ - 0.86]} material={TRIM}>
                <boxGeometry args={[localW - 5.0, 0.18, 0.34]}/>
              </mesh>
              <mesh position={[0, wy + 1.02, frontZ - 0.86]} material={accentMat}>
                <boxGeometry args={[localW - 5.0, 0.12, 0.26]}/>
              </mesh>
              {Array.from({ length: bays + 1 }, (_, mi) => (<mesh key={`shop-upper-mull-${fi}-${mi}`} position={[-localW * 0.5 + 2.7 + (mi * (localW - 5.4)) / bays, wy, frontZ - 0.9]} material={TRIM}>
                  <boxGeometry args={[0.12, 2.0, 0.16]}/>
                </mesh>))}
            </group>);
            })}
        </group>);
            break;
        }
        case 'spa-pavilion':
            body = <SpaPavilionBody fac={fac} localW={localW} accent={accent} wallColor={wallColor}/>;
            break;
        case 'clinic-pavilion': {
            const bw = localW - 2;
            const bd = localD - 2;
            body = (<group>
          <BuildingPlinth bodyW={bw} bodyD={bd} h={0.68}/>
          <mesh position={[0, h * 0.5, 0]} material={wallMat} castShadow receiveShadow>
            <boxGeometry args={[bw, h, bd]}/>
          </mesh>
          <RooftopMechanicalPack bodyW={bw} bodyD={bd} y={h} accent={accent}/>
          <mesh position={[0, 2.6, frontZ - 0.94]} material={GLASS}>
            <planeGeometry args={[localW - 5.2, 3.8]}/>
          </mesh>
          <mesh position={[0, 4.3, frontZ + 0.1]} material={WHITE} castShadow>
            <boxGeometry args={[10.5, 0.45, 3.6]}/>
          </mesh>
          {[-4.4, 4.4].map((cx) => (<mesh key={cx} position={[cx, 2.1, frontZ + 1.5]} material={accentMat} castShadow>
              <cylinderGeometry args={[0.22, 0.25, 4.2, 10]}/>
            </mesh>))}
          <mesh position={[localW * 0.34, Math.min(h - 1.1, 6.6), frontZ - 0.8]} material={mat('#ef4444', 0.25, 0.1, '#ef4444', 1.2)}>
            <boxGeometry args={[1.1, 0.34, 0.16]}/>
          </mesh>
          <mesh position={[localW * 0.34, Math.min(h - 1.1, 6.6), frontZ - 0.8]} material={mat('#ef4444', 0.25, 0.1, '#ef4444', 1.2)}>
            <boxGeometry args={[0.34, 1.1, 0.16]}/>
          </mesh>
          <PerimeterWindowWrap bodyW={bw} bodyD={bd} h={h} startY={6.2} floorSpacing={3.8} accent={accent} frontToo/>
          <IlluminatedDoorway width={4.4} height={3.3} z={frontZ - 0.84} accent={accent} withCanopy={false}/>
          <EntrancePlanterPair spanX={Math.min(bw * 0.34, 4.0)} z={frontZ + 1.4}/>
          <FacilitySign text={fac.name} bg="#ffffff" fg="#0284c7" w={signW} h={signH} y={Math.min(h - 1.2, 6.6)} z={frontZ - 0.82}/>
        </group>);
            break;
        }
        case 'hotel-tower':
        case 'highrise-tower':
            if (fac.subType === 'air-traffic-control') {
                const bw = localW - 0.5;
                const bd = localD - 0.5;
                const shaftH = h * 0.82;
                body = (<group>
            <mesh position={[0, 3.2, 0]} material={mat('#cbd5e1', 0.65)} castShadow receiveShadow>
              <boxGeometry args={[bw, 6.4, bd]}/>
            </mesh>
            <mesh position={[0, 2.35, bd * 0.5 + 0.04]} material={GLASS}>
              <planeGeometry args={[bw - 3.2, 3.6]}/>
            </mesh>
            {[-bw * 0.42, bw * 0.42].map((bx) => (<mesh key={`atc-bcn-${bx}`} position={[bx, 6.65, bd * 0.5 - 0.4]} material={mat('#ef4444', 0.2, 0.1, '#ef4444', 1.4)}>
                <sphereGeometry args={[0.24, 8, 8]}/>
              </mesh>))}
            <mesh position={[0, shaftH * 0.5 + 2.5, 0]} material={mat('#e2e8f0', 0.5, 0.12)} castShadow receiveShadow>
              <cylinderGeometry args={[3.9, 5.8, shaftH, 12]}/>
            </mesh>
            <mesh position={[0, h - 7.8, 0]} material={TRIM} castShadow>
              <cylinderGeometry args={[8.6, 5.2, 2.2, 16]}/>
            </mesh>
            <mesh position={[0, h - 5.2, 0]} material={mat('#0ea5e9', 0.14, 0.45, '#38bdf8', 0.35, 0.86)} castShadow>
              <cylinderGeometry args={[9.4, 8.2, 5.2, 16]}/>
            </mesh>
            {Array.from({ length: 8 }, (_, mi) => {
                        const a = (mi / 8) * Math.PI * 2;
                        return (<mesh key={mi} position={[Math.cos(a) * 8.85, h - 5.2, Math.sin(a) * 8.85]} rotation={[0, -a, 0]} material={TRIM}>
                  <boxGeometry args={[0.28, 5.4, 0.28]}/>
                </mesh>);
                    })}
            <mesh position={[0, h - 2.9, 0]} material={SLATE} castShadow>
              <cylinderGeometry args={[9.8, 9.6, 0.9, 16]}/>
            </mesh>
            <AirTrafficRadarHead y={h - 2.5}/>
            <IlluminatedDoorway width={4.0} height={3.3} z={bd * 0.5 + 0.06} accent="#22d3ee"/>
            <FacilitySign text="FREECITY ATC TOWER" bg="#071220" fg="#22d3ee" w={signW} h={signH} y={5.6} z={bd * 0.5 + 0.12}/>
          </group>);
                break;
            }
            {
                const bw = localW - 2;
                const bd = localD - 2;
                body = (<group>
          <BuildingPlinth bodyW={bw} bodyD={bd} h={0.85}/>
          <mesh position={[0, h * 0.5, 0]} material={wallMat} castShadow receiveShadow>
            <boxGeometry args={[bw, h, bd]}/>
          </mesh>
          <mesh position={[0, h + 0.6, 0]} material={accentMat} castShadow>
            <boxGeometry args={[localW * 0.68, 1.2, localD * 0.68]}/>
          </mesh>
          <RooftopMechanicalPack bodyW={bw} bodyD={bd} y={h} accent={accent} tall={h >= 24}/>
          <PerimeterWindowWrap bodyW={bw} bodyD={bd} h={h} startY={6.8} floorSpacing={4.8} maxFloors={10} accent={accent} frontToo/>
          <mesh position={[0, 4.4, frontZ + 0.35]} material={TRIM} castShadow>
            <boxGeometry args={[10.0, 0.5, 4.2]}/>
          </mesh>
          {[-4.2, 4.2].map((cx) => (<mesh key={cx} position={[cx, 2.1, frontZ + 2.0]} material={WHITE} castShadow>
              <cylinderGeometry args={[0.24, 0.28, 4.2, 12]}/>
            </mesh>))}
          <IlluminatedDoorway width={4.8} height={3.6} z={frontZ - 0.84} accent={accent} withCanopy={false}/>
          <EntrancePlanterPair spanX={Math.min(bw * 0.36, 4.8)} z={frontZ + 1.8}/>
          <FacilitySign text={fac.name} bg="#0f172a" fg={accent} w={signW} h={signH} y={5.6} z={frontZ - 0.82}/>
        </group>);
                break;
            }
        case 'academic-hall': {
            const bw = localW - 2;
            const bd = localD - 2;
            body = (<group>
          <BuildingPlinth bodyW={bw} bodyD={bd} h={0.7}/>
          <mesh position={[0, h * 0.5, 0]} material={wallMat} castShadow receiveShadow>
            <boxGeometry args={[bw, h, bd]}/>
          </mesh>
          <mesh position={[0, h + 0.35, 0]} material={STONE} castShadow>
            <boxGeometry args={[localW - 1.2, 0.7, localD - 1.2]}/>
          </mesh>
          <RooftopMechanicalPack bodyW={bw} bodyD={bd} y={h + 0.68} accent={accent}/>
          {[-localW * 0.34, -localW * 0.16, localW * 0.16, localW * 0.34].map((cx, i) => (<mesh key={i} position={[cx, h * 0.5, frontZ - 0.8]} material={STONE} castShadow>
              <boxGeometry args={[0.7, h, 0.6]}/>
            </mesh>))}
          <PerimeterWindowWrap bodyW={bw} bodyD={bd} h={h} startY={5.6} floorSpacing={4.0} accent={accent} frontToo/>
          <IlluminatedDoorway width={4.6} height={3.5} z={frontZ - 0.84} accent={accent}/>
          <EntrancePlanterPair spanX={Math.min(bw * 0.36, 4.2)} z={frontZ + 0.12}/>
          <FacilitySign text={fac.name} bg="#1e293b" fg={accent} w={signW} h={signH} y={Math.min(h - 1.4, 7.4)} z={frontZ - 0.44}/>
        </group>);
            break;
        }
        case 'auto-service': {
            const bw = localW - 2;
            const bd = localD - 2;
            body = (<group>
          <BuildingPlinth bodyW={bw} bodyD={bd} h={0.55}/>
          <mesh position={[0, h * 0.5, 0]} material={wallMat} castShadow receiveShadow>
            <boxGeometry args={[bw, h, bd]}/>
          </mesh>
          <mesh position={[0, h + 0.25, 0]} material={accentMat} castShadow>
            <boxGeometry args={[localW - 1.4, 0.5, localD - 1.4]}/>
          </mesh>
          <RooftopMechanicalPack bodyW={bw} bodyD={bd} y={h + 0.5} accent={accent}/>
          {[-localW * 0.28, localW * 0.28].map((bx, idx) => (<group key={idx} position={[bx, 2.2, frontZ - 0.92]}>
              <mesh material={mat('#1e293b', 0.45, 0.55)}>
                <boxGeometry args={[localW * 0.26, 4.2, 0.14]}/>
              </mesh>
              {[-0.8, 0.1].map((ry) => (<mesh key={`slat-${ry}`} position={[0, ry, 0.08]} material={TRIM}>
                  <boxGeometry args={[localW * 0.24, 0.08, 0.06]}/>
                </mesh>))}
              <mesh position={[0, 1.0, 0.08]} material={GLASS}>
                <planeGeometry args={[localW * 0.22, 1.1]}/>
              </mesh>
              <mesh position={[0, 2.15, 0.12]} material={mat('#f59e0b', 0.3, 0.2, '#f59e0b', 1.2)}>
                <boxGeometry args={[localW * 0.24, 0.14, 0.1]}/>
              </mesh>
              {[-localW * 0.14, localW * 0.14].map((px) => (<mesh key={`bol-${px}`} position={[px, -1.65, 0.65]} material={mat('#eab308', 0.45)} castShadow>
                  <cylinderGeometry args={[0.1, 0.12, 0.9, 8]}/>
                </mesh>))}
            </group>))}
          <PerimeterWindowWrap bodyW={bw} bodyD={bd} h={h} startY={6.2} maxFloors={2} accent={accent} frontToo/>
          <IlluminatedDoorway width={3.6} height={3.2} z={frontZ - 0.84} accent={accent}/>
          <FacilitySign text={fac.name} bg="#0b1320" fg={accent} w={signW} h={signH} y={Math.min(h - 1.2, 6.2)} z={frontZ - 0.82}/>
        </group>);
            break;
        }
        case 'local-market':
            body = (<OpenLocalMarketPavilion name={fac.name} localW={localW} localD={localD}/>);
            break;
        default: {
            const bw = localW - 2;
            const bd = localD - 2;
            body = (<group>
          <BuildingPlinth bodyW={bw} bodyD={bd} h={0.68}/>
          <mesh position={[0, h * 0.5, 0]} material={wallMat} castShadow receiveShadow>
            <boxGeometry args={[bw, h, bd]}/>
          </mesh>
          <mesh position={[0, h + 0.3, 0]} material={accentMat} castShadow>
            <boxGeometry args={[localW - 1.2, 0.6, localD - 1.2]}/>
          </mesh>
          <RooftopMechanicalPack bodyW={bw} bodyD={bd} y={h + 0.6} accent={accent}/>
          <mesh position={[0, Math.min(3.0, h * 0.45), frontZ - 0.95]} material={GLASS}>
            <planeGeometry args={[localW - 5, Math.min(4.2, h * 0.65)]}/>
          </mesh>
          <PerimeterWindowWrap bodyW={bw} bodyD={bd} h={h} startY={6.0} floorSpacing={4.0} accent={accent} frontToo/>
          <IlluminatedDoorway width={4.4} height={3.3} z={frontZ - 0.84} accent={accent}/>
          <EntrancePlanterPair spanX={Math.min(bw * 0.36, 4.2)} z={frontZ + 0.12}/>
          <FacilitySign text={fac.name} bg="#0b1320" fg={accent} w={signW} h={signH} y={Math.min(h - 1.4, 7.2)} z={frontZ - 0.82}/>
        </group>);
        }
    }
    return (<group position={[fac.x, groundY, fac.z]} rotation={[0, yaw, 0]}>
      {body}
    </group>);
}
export function shouldRenderFacilityAtDistance(dx: number, dz: number, facW: number, facD: number, renderDistance: number, introPlaying: boolean, isHighlighted: boolean, facH = 12): boolean {
    if (isHighlighted)
        return true;
    const effectiveRange = introPlaying
        ? Math.max(renderDistance + 160, 480)
        : facH >= 38
            ? renderDistance + 120
            : facH >= 18
                ? Math.min(renderDistance * 0.34, 245)
                : Math.min(renderDistance * 0.28, 210);
    const maxDist = effectiveRange + Math.max(facW, facD) * 0.55;
    return dx * dx + dz * dz <= maxDist * maxDist;
}
function FacilitySlot({ fac }: { fac: CityFacilitySpec }) {
    const replaced = useIsBlenderReplaced(fac.id);
    if (replaced) return null;
    return <FacilityArchitecture fac={fac} />;
}

export function CityFacilities() {
    const selectedPlaceId = useGameStore((s) => s.selectedPlaceId);
    const gpsDestinationId = useGameStore((s) => s.gpsDestinationId);
    const selectedPlace = selectedPlaceId ? getCityPlaceById(selectedPlaceId) : undefined;
    const gpsPlace = gpsDestinationId && !getCityPlaceById(gpsDestinationId)?.landmarkDest
        ? getCityPlaceById(gpsDestinationId)
        : undefined;
    const facilityGroupRefs = useRef<(THREE.Group | null)[]>([]);
    const lastCullRef = useRef({ x: 99999, z: 99999, rd: -1, intro: false, sel: '', gps: '' });
    useFrame((state) => {
        const cam = state.camera.position;
        const st = useGameStore.getState();
        const sel = st.selectedPlaceId ?? '';
        const gps = st.gpsDestinationId ?? '';
        const last = lastCullRef.current;
        const movedSq = (cam.x - last.x) * (cam.x - last.x) + (cam.z - last.z) * (cam.z - last.z);
        if (movedSq < 324 &&
            last.rd === st.renderDistance &&
            last.intro === st.introPlaying &&
            last.sel === sel &&
            last.gps === gps) {
            return;
        }
        last.x = cam.x;
        last.z = cam.z;
        last.rd = st.renderDistance;
        last.intro = st.introPlaying;
        last.sel = sel;
        last.gps = gps;
        for (let i = 0; i < CITY_FACILITIES.length; i++) {
            const grp = facilityGroupRefs.current[i];
            if (!grp)
                continue;
            const fac = CITY_FACILITIES[i];
            grp.visible = shouldRenderFacilityAtDistance(fac.x - cam.x, fac.z - cam.z, fac.w, fac.d, st.renderDistance, st.introPlaying, fac.id === sel || fac.id === gps, fac.h);
        }
    });
    return (<group>
      {CITY_FACILITIES.map((fac, idx) => (<group key={fac.id} ref={(el) => {
                facilityGroupRefs.current[idx] = el;
            }}>
          <FacilitySlot fac={fac}/>
        </group>))}

      {selectedPlace && (<group position={[selectedPlace.position[0], 0.28, selectedPlace.position[2]]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[
                Math.max(selectedPlace.size[0], selectedPlace.size[2]) * 0.54,
                Math.max(selectedPlace.size[0], selectedPlace.size[2]) * 0.6,
                32,
            ]}/>
            <meshBasicMaterial color="#ffc23a" transparent opacity={0.85} side={THREE.DoubleSide}/>
          </mesh>
        </group>)}

      {gpsPlace && (<mesh position={[gpsPlace.position[0], gpsPlace.size[1] + 24, gpsPlace.position[2]]}>
          <cylinderGeometry args={[0.35, 0.9, 44, 10]}/>
          <meshBasicMaterial color={gpsPlace.accentColor} transparent opacity={0.34} depthWrite={false}/>
        </mesh>)}
    </group>);
}
