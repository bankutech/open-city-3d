import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { CIVIC_LOTS, civicLotDoorPoint, type CivicLot } from '../config/civicLots';
import { livePlayer } from '../vehicles/liveMotion';
import { CivicKindShell } from './CivicKinds';
import { FittedBuildingGltfModel, getFittedBuildingMetrics } from './CityGltfModels';
import { useGroceryStore } from '../store/useGroceryStore';
import { useIsBlenderReplaced } from './blenderCityStore';
const TRIM = '#3b4250';
const AWNING_RED = '#9c2b2b';
const ASPHALT = '#2a2e35';
const PAINT = '#e8e6df';
function makeSignTexture(text: string): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 192;
    const ctx = canvas.getContext('2d');
    if (ctx) {
        ctx.fillStyle = '#14202c';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = '#f6c343';
        ctx.font = '700 118px "Oswald", "Arial Narrow", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 6);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
}
function useShopProximity(lot: CivicLot) {
    const [dx, dz] = civicLotDoorPoint(lot);
    const lastNear = useRef<boolean | null>(null);
    useFrame(() => {
        const p = livePlayer.position;
        const near = Math.hypot(p.x - dx, p.z - dz) < lot.promptRadius;
        if (near !== lastNear.current) {
            lastNear.current = near;
            useGroceryStore.getState().setNearShop(near ? lot.id : null);
        }
    });
}
function GroceryStoreShell({ lot }: {
    lot: CivicLot;
}) {
    const { blockX: x, blockZ: z, width: w, depth: d } = lot;
    const signTex = useMemo(() => makeSignTexture(lot.name.toUpperCase()), [lot.name]);
    const trimMat = useMemo(() => new THREE.MeshStandardMaterial({ color: TRIM, roughness: 0.5, metalness: 0.2 }), []);
    const awningRedMat = useMemo(() => new THREE.MeshStandardMaterial({ color: AWNING_RED, roughness: 0.7 }), []);
    const asphaltMat = useMemo(() => new THREE.MeshStandardMaterial({ color: ASPHALT, roughness: 0.95 }), []);
    const paintMat = useMemo(() => new THREE.MeshStandardMaterial({ color: PAINT, roughness: 0.9 }), []);
    const signMat = useMemo(() => new THREE.MeshStandardMaterial({ map: signTex, emissive: '#f6c343', emissiveMap: signTex, emissiveIntensity: 0.35 }), [signTex]);
    const frontZ = z - d / 2;
    const fitW = w - 0.5;
    const fitD = d - 0.5;
    const fitH = 9.2;
    const metrics = useMemo(() => getFittedBuildingMetrics('supermarket-pavilion', fitW, fitH, fitD), [fitW, fitD]);
    const stalls = [];
    for (let i = 0; i < 9; i++) {
        stalls.push(-w / 2 + 4 + i * 5.6);
    }
    return (<group>
      <mesh position={[x, 0.02, frontZ - 14]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={asphaltMat}>
        <planeGeometry args={[w + 14, 26]}/>
      </mesh>
      {stalls.map((sx) => (<mesh key={`stall-${sx}`} position={[x + sx, 0.03, frontZ - 14]} rotation={[-Math.PI / 2, 0, 0]} material={paintMat}>
          <planeGeometry args={[0.14, 20]}/>
        </mesh>))}
      <FittedBuildingGltfModel modelKey="supermarket-pavilion" targetW={fitW} targetH={fitH} targetD={fitD} position={[x, 0.02, z]} rotationY={Math.PI}/>
      <mesh position={[x, metrics.signY, z - metrics.signZ - 0.08]} rotation={[0, Math.PI, 0]} material={signMat}>
        <planeGeometry args={[15, 2.2]}/>
      </mesh>
      <mesh position={[x + 12.5, 0.65, frontZ - 3.6]} material={trimMat} castShadow>
        <boxGeometry args={[3.2, 1.3, 4.2]}/>
      </mesh>
      {[-12, -9].map((cx) => (<mesh key={`crate-${cx}`} position={[x + cx, 0.55, frontZ - 1.1]} material={awningRedMat} castShadow>
          <boxGeometry args={[2.2, 1.1, 1.1]}/>
        </mesh>))}
    </group>);
}
function CivicLotScene({ lot }: {
    lot: CivicLot;
}) {
    useShopProximity(lot);
    const replaced = useIsBlenderReplaced(lot.id);
    if (replaced)
        return null;
    if (lot.kind === 'supermarket')
        return <GroceryStoreShell lot={lot}/>;
    return <CivicKindShell lot={lot}/>;
}
export function CivicBuildings() {
    return (<group>
      {CIVIC_LOTS.map((lot) => (<CivicLotScene key={lot.id} lot={lot}/>))}
    </group>);
}
