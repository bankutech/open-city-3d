import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { CIVIC_LOTS, civicLotDoorPoint, type CivicLot } from '../config/civicLots';
import { livePlayer } from '../vehicles/liveMotion';
import { CivicKindShell } from './CivicKinds';
import { useGroceryStore } from '../store/useGroceryStore';

const WALL = '#d8d2c4';
const TRIM = '#3b4250';
const GLASS = '#1d2a36';
const AWNING_RED = '#9c2b2b';
const AWNING_CREAM = '#e9e1cc';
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

/** Shared door proximity: sets nearShop in the grocery store only when the value changes. */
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

function GroceryStoreShell({ lot }: { lot: CivicLot }) {
  const { blockX: x, blockZ: z, width: w, depth: d } = lot;
  const signTex = useMemo(() => makeSignTexture(lot.name.toUpperCase()), [lot.name]);
  const wallMat = useMemo(() => new THREE.MeshStandardMaterial({ color: WALL, roughness: 0.82 }), []);
  const trimMat = useMemo(() => new THREE.MeshStandardMaterial({ color: TRIM, roughness: 0.5, metalness: 0.2 }), []);
  const glassMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: GLASS, roughness: 0.08, metalness: 0.4, transparent: true, opacity: 0.85 }),
    [],
  );
  const awningRedMat = useMemo(() => new THREE.MeshStandardMaterial({ color: AWNING_RED, roughness: 0.7 }), []);
  const awningCreamMat = useMemo(() => new THREE.MeshStandardMaterial({ color: AWNING_CREAM, roughness: 0.7 }), []);
  const asphaltMat = useMemo(() => new THREE.MeshStandardMaterial({ color: ASPHALT, roughness: 0.95 }), []);
  const paintMat = useMemo(() => new THREE.MeshStandardMaterial({ color: PAINT, roughness: 0.9 }), []);
  const signMat = useMemo(() => new THREE.MeshStandardMaterial({ map: signTex, emissive: '#f6c343', emissiveMap: signTex, emissiveIntensity: 0.35 }), [signTex]);
  const plantMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#3f6b3a', roughness: 0.9 }), []);

  const doorZ = z + lot.doorOffsetZ;
  const frontZ = z - d / 2;
  const stalls = [];
  for (let i = 0; i < 9; i++) {
    stalls.push(-w / 2 + 4 + i * 5.6);
  }

  return (
    <group>
      {/* Parking lot in front of the store, facing the road on the -Z side */}
      <mesh position={[x, 0.02, frontZ - 14]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={asphaltMat}>
        <planeGeometry args={[w + 14, 26]} />
      </mesh>
      {stalls.map((sx) => (
        <mesh key={`stall-${sx}`} position={[x + sx, 0.03, frontZ - 14]} rotation={[-Math.PI / 2, 0, 0]} material={paintMat}>
          <planeGeometry args={[0.14, 20]} />
        </mesh>
      ))}

      {/* Main two-storey shell */}
      <mesh position={[x, 4.2, z]} castShadow receiveShadow material={wallMat}>
        <boxGeometry args={[w, 8.4, d]} />
      </mesh>
      {/* Upper cornice band */}
      <mesh position={[x, 8.6, z]} castShadow material={trimMat}>
        <boxGeometry args={[w + 0.6, 0.5, d + 0.6]} />
      </mesh>
      {/* Parapet with rooftop units */}
      {[-w * 0.3, w * 0.1, w * 0.35].map((ox) => (
        <mesh key={`rtu-${ox}`} position={[x + ox, 9.4, z - 4]} castShadow material={trimMat}>
          <boxGeometry args={[4.6, 1.6, 3.4]} />
        </mesh>
      ))}

      {/* Glass storefront on the front wall, with mullions */}
      <mesh position={[x, 2.6, frontZ - 0.05]} material={glassMat}>
        <planeGeometry args={[w - 6, 3.9]} />
      </mesh>
      {Array.from({ length: 7 }, (_, i) => -w / 2 + 3 + (i * (w - 6)) / 6).map((mx) => (
        <mesh key={`mull-${mx}`} position={[x + mx, 2.6, frontZ - 0.08]} material={trimMat}>
          <boxGeometry args={[0.22, 3.95, 0.2]} />
        </mesh>
      ))}
      {/* Door frame at the shopper's entrance */}
      <mesh position={[x, 2.2, doorZ]} material={trimMat}>
        <boxGeometry args={[2.6, 4.4, 0.4]} />
      </mesh>

      {/* Striped awning across the storefront */}
      {Array.from({ length: 12 }, (_, i) => (
        <mesh key={`awn-${i}`} position={[x - w / 2 + 3 + i * ((w - 6) / 11), 5.2, frontZ - 1.1]} rotation={[0.25, 0, 0]} material={i % 2 ? awningCreamMat : awningRedMat} castShadow>
          <boxGeometry args={[(w - 6) / 11, 0.1, 2.2]} />
        </mesh>
      ))}

      {/* Lit sign board above the awning */}
      <mesh position={[x, 6.7, frontZ - 0.25]} material={signMat}>
        <planeGeometry args={[w - 12, (w - 12) * (192 / 1024)]} />
      </mesh>

      {/* Planters beside the door */}
      {[-4.4, 4.4].map((px) => (
        <group key={`planter-${px}`} position={[x + px, 0, frontZ - 1.6]}>
          <mesh position={[0, 0.5, 0]} material={trimMat} castShadow>
            <boxGeometry args={[1.4, 1, 1.4]} />
          </mesh>
          <mesh position={[0, 1.4, 0]} material={plantMat} castShadow>
            <sphereGeometry args={[0.9, 12, 10]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function InteractiveLotScene({ lot }: { lot: CivicLot }) {
  useShopProximity(lot);
  return <GroceryStoreShell lot={lot} />;
}

function CivicLotScene({ lot }: { lot: CivicLot }) {
  if (lot.interactive) return <InteractiveLotScene lot={lot} />;
  return <CivicKindShell lot={lot} />;
}

/** Renders every civic lot placed on the grid, plus its door proximity check. */
export function CivicBuildings() {
  return (
    <group>
      {CIVIC_LOTS.map((lot) => (
        <CivicLotScene key={lot.id} lot={lot} />
      ))}
    </group>
  );
}
