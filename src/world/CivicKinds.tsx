import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { CivicKind, CivicLot } from '../config/civicLots';
import { AirplaneModel } from './CityFacilities';

const matCache = new Map<string, THREE.MeshStandardMaterial>();
function mat(color: string, roughness = 0.8, metalness = 0, emissive?: string, opacity?: number): THREE.MeshStandardMaterial {
  const key = `${color}|${roughness}|${metalness}|${emissive ?? ''}|${opacity ?? 1}`;
  let m = matCache.get(key);
  if (!m) {
    m = new THREE.MeshStandardMaterial({
      color,
      roughness,
      metalness,
      emissive: emissive ?? '#000000',
      emissiveIntensity: emissive ? 0.4 : 0,
      transparent: opacity !== undefined && opacity < 1,
      opacity: opacity ?? 1,
    });
    matCache.set(key, m);
  }
  return m;
}

const GLASS = mat('#1d2a36', 0.1, 0.4, undefined, 0.88);
const TRIM = mat('#3b4250', 0.5, 0.2);
const ASPHALT = mat('#2a2e35', 0.95);
const PAINT = mat('#e8e6df', 0.9);
const GREEN = mat('#3f6b3a', 0.9);
const WATER = mat('#2b6a8c', 0.2, 0.1, undefined, 0.92);
const CONCRETE = mat('#b7b3a8', 0.9);

interface Box { x: number; y: number; z: number; w: number; h: number; d: number; m: THREE.Material; rx?: number; }
interface Cyl { x: number; y: number; z: number; r: number; h: number; m: THREE.Material; seg?: number; }

function Boxes({ items }: { items: Box[] }) {
  return (
    <>
      {items.map((b, i) => (
        <mesh key={i} position={[b.x, b.y, b.z]} rotation={[b.rx ?? 0, 0, 0]} castShadow receiveShadow material={b.m}>
          <boxGeometry args={[b.w, b.h, b.d]} />
        </mesh>
      ))}
    </>
  );
}

function Cylinders({ items }: { items: Cyl[] }) {
  return (
    <>
      {items.map((c, i) => (
        <mesh key={i} position={[c.x, c.y, c.z]} castShadow material={c.m}>
          <cylinderGeometry args={[c.r, c.r, c.h, c.seg ?? 16]} />
        </mesh>
      ))}
    </>
  );
}

function Sign({ x, y, z, w, h, text, bg, fg }: { x: number; y: number; z: number; w: number; h: number; text: string; bg: string; fg: string }) {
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
  return (
    <mesh position={[x, y, z]}>
      <planeGeometry args={[w, h]} />
      <meshStandardMaterial map={tex} emissive={fg} emissiveMap={tex} emissiveIntensity={0.25} />
    </mesh>
  );
}

function Apron({ lot }: { lot: CivicLot }) {
  const frontZ = lot.blockZ - lot.depth / 2;
  return (
    <group>
      <mesh position={[lot.blockX, 0.02, frontZ - 14]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={ASPHALT}>
        <planeGeometry args={[lot.width + 14, 26]} />
      </mesh>
      {Array.from({ length: 9 }, (_, i) => (
        <mesh key={i} position={[lot.blockX - lot.width / 2 + 4 + i * 5.6, 0.03, frontZ - 14]} rotation={[-Math.PI / 2, 0, 0]} material={PAINT}>
          <planeGeometry args={[0.14, 20]} />
        </mesh>
      ))}
    </group>
  );
}

function Body({ lot, h, color, roof = 'flat' }: { lot: CivicLot; h: number; color: string; roof?: 'flat' | 'parapet' }) {
  const m = mat(color, 0.82);
  return (
    <group>
      <mesh position={[lot.blockX, h / 2, lot.blockZ]} castShadow receiveShadow material={m}>
        <boxGeometry args={[lot.width, h, lot.depth]} />
      </mesh>
      {roof === 'parapet' && (
        <mesh position={[lot.blockX, h + 0.3, lot.blockZ]} castShadow material={TRIM}>
          <boxGeometry args={[lot.width + 0.6, 0.6, lot.depth + 0.6]} />
        </mesh>
      )}
    </group>
  );
}

function Storefront({ lot, y = 2.4, h = 3.6 }: { lot: CivicLot; y?: number; h?: number }) {
  const frontZ = lot.blockZ - lot.depth / 2;
  return (
    <mesh position={[lot.blockX, y, frontZ - 0.05]} material={GLASS}>
      <planeGeometry args={[lot.width - 6, h]} />
    </mesh>
  );
}

function ShellFor({ lot }: { lot: CivicLot }) {
  const x = lot.blockX;
  const z = lot.blockZ;
  const frontZ = z - lot.depth / 2;
  const kind: CivicKind = lot.kind;

  switch (kind) {
    case 'hospital':
      return (
        <group>
          <Apron lot={lot} />
          <Body lot={lot} h={11} color="#e9eef2" roof="parapet" />
          <Storefront lot={lot} />
          <Sign x={x} y={8.6} z={frontZ - 0.25} w={22} h={3.2} text="HOSPITAL" bg="#ffffff" fg="#c62828" />
          <Boxes items={[{ x: x + 16, y: 2.8, z: frontZ - 6, w: 6, h: 5.6, d: 8, m: TRIM }, { x: x - 18, y: 1.5, z: frontZ - 3, w: 3, h: 3, d: 6, m: PAINT }]} />
          <Sign x={x + 16} y={6.2} z={frontZ - 10.1} w={3.2} h={3.2} text="+" bg="#c62828" fg="#ffffff" />
        </group>
      );
    case 'police-station':
      return (
        <group>
          <Apron lot={lot} />
          <Body lot={lot} h={8.8} color="#cfd6de" roof="parapet" />
          <Storefront lot={lot} />
          <Boxes items={[{ x, y: 9.5, z, w: 10, h: 1.4, d: 6, m: mat('#1e3a6e') }]} />
          <Sign x={x} y={7.2} z={frontZ - 0.25} w={26} h={3} text="POLICE" bg="#1e3a6e" fg="#f8fafc" />
          <Cylinders items={[{ x: x + 22, y: 6, z: frontZ - 3, r: 0.12, h: 12, m: PAINT }]} />
        </group>
      );
    case 'fire-station':
      return (
        <group>
          <Apron lot={lot} />
          <Body lot={lot} h={8} color="#b13a2b" roof="parapet" />
          <Boxes items={[
            { x: x - 14, y: 3, z: frontZ - 0.1, w: 9, h: 6, d: 0.3, m: mat('#2a2f36', 0.6) },
            { x: x, y: 3, z: frontZ - 0.1, w: 9, h: 6, d: 0.3, m: mat('#2a2f36', 0.6) },
            { x: x + 14, y: 3, z: frontZ - 0.1, w: 9, h: 6, d: 0.3, m: mat('#2a2f36', 0.6) },
            { x: x + 20, y: 12, z, w: 12, h: 24, d: 14, m: mat('#c1483a') },
          ]} />
          <Sign x={x} y={7.4} z={frontZ - 0.25} w={26} h={3} text="FIRE STATION" bg="#fbe3d6" fg="#b13a2b" />
        </group>
      );
    case 'restaurant':
    case 'cafe':
      return (
        <group>
          <Apron lot={lot} />
          <Body lot={lot} h={6.5} color={kind === 'cafe' ? '#c9b79c' : '#d9c0a8'} roof="parapet" />
          <Storefront lot={lot} />
          <Boxes items={[{ x, y: 5.4, z: frontZ - 1.2, w: lot.width - 8, h: 0.4, d: 2.6, m: mat(kind === 'cafe' ? '#2f5d4a' : '#7a2e2e') }]} />
          <Sign x={x} y={6.9} z={frontZ - 0.25} w={20} h={2.6} text={kind === 'cafe' ? 'COFFEE' : 'KITCHEN'} bg="#1b1b1b" fg="#f6c343" />
          {[-12, 12].map((tx) => (
            <Cylinders key={tx} items={[{ x: x + tx, y: 0.8, z: frontZ - 6, r: 0.6, h: 1.6, m: PAINT, seg: 12 }]} />
          ))}
        </group>
      );
    case 'shopping-mall':
      return (
        <group>
          <Apron lot={lot} />
          <Body lot={lot} h={16} color="#dfe3e8" roof="parapet" />
          <Storefront lot={lot} y={3} h={5.5} />
          <Sign x={x} y={11.2} z={frontZ - 0.25} w={36} h={4.2} text="RIVERSIDE MALL" bg="#0d1b2a" fg="#f6c343" />
          <Boxes items={[{ x, y: 16.8, z, w: 26, h: 1.2, d: 10, m: GLASS }]} />
        </group>
      );
    case 'school':
      return (
        <group>
          <Apron lot={lot} />
          <Body lot={lot} h={9} color="#e6d9a8" roof="parapet" />
          <Storefront lot={lot} y={2.2} h={3} />
          <Boxes items={[{ x: x + 10, y: 5, z: frontZ - 0.2, w: 16, h: 0.5, d: 0.2, m: mat('#e0b230') }, { x: x - 18, y: 0.2, z: z + 4, w: 14, h: 0.3, d: 10, m: mat('#4c8c5a') }]} />
          <Cylinders items={[{ x: x + 22, y: 7, z: frontZ - 3, r: 0.1, h: 14, m: PAINT }]} />
        </group>
      );
    case 'apartments': {
      const floors = 5;
      const floorH = 3.2;
      return (
        <group>
          <Apron lot={lot} />
          <Body lot={lot} h={floors * floorH} color="#b5a88f" roof="parapet" />
          {Array.from({ length: floors }, (_, f) =>
            [-16, -6, 4, 14].map((ox) => (
              <mesh key={`${f}-${ox}`} position={[x + ox, 1.6 + f * floorH, frontZ - 0.6]} castShadow material={mat('#6f7b87', 0.5)}>
                <boxGeometry args={[4, 0.3, 1.2]} />
              </mesh>
            )),
          )}
          <Storefront lot={lot} y={1.4} h={2.6} />
        </group>
      );
    }
    case 'hotel':
      return (
        <group>
          <Apron lot={lot} />
          <Body lot={lot} h={20} color="#d4cbbf" roof="parapet" />
          <Storefront lot={lot} y={2.4} h={3.4} />
          <Sign x={x} y={23} z={frontZ - 0.25} w={30} h={3.4} text="GRAND HOTEL" bg="#1d2a36" fg="#f6c343" />
          <Boxes items={[{ x, y: 22, z, w: 14, h: 4, d: 10, m: mat('#c8bfb1') }]} />
        </group>
      );
    case 'office':
      return (
        <group>
          <Apron lot={lot} />
          <Body lot={lot} h={24} color="#8d9aa8" roof="parapet" />
          <mesh position={[x, 12, frontZ - 0.05]} material={GLASS}>
            <planeGeometry args={[lot.width - 4, 22]} />
          </mesh>
          {Array.from({ length: 8 }, (_, i) => (
            <mesh key={i} position={[x - lot.width / 2 + 4 + i * 6.2, 12, frontZ - 0.1]} material={TRIM}>
              <boxGeometry args={[0.18, 22, 0.18]} />
            </mesh>
          ))}
          <Sign x={x} y={2.2} z={frontZ - 0.25} w={22} h={2.6} text="MERIDIAN" bg="#0d1b2a" fg="#eef2f8" />
        </group>
      );
    case 'bank':
      return (
        <group>
          <Apron lot={lot} />
          <Body lot={lot} h={8} color="#e4dfd2" roof="parapet" />
          {[-20, -10, 0, 10, 20].map((ox) => (
            <Cylinders key={ox} items={[{ x: x + ox, y: 4, z: frontZ - 1.2, r: 0.5, h: 8, m: PAINT, seg: 14 }]} />
          ))}
          <Sign x={x} y={8.6} z={frontZ - 0.25} w={26} h={2.8} text="FIRST CIVIC BANK" bg="#14202c" fg="#e9d28a" />
        </group>
      );
    case 'petrol-station': {
      const canopyZ = frontZ - 9;
      return (
        <group>
          <Apron lot={lot} />
          <Boxes items={[
            { x, y: 5.4, z: canopyZ, w: 30, h: 0.6, d: 12, m: mat('#e7e9ec', 0.5) },
            { x: x - 11, y: 2.7, z: canopyZ - 0.2, w: 0.5, h: 5.4, d: 0.5, m: TRIM },
            { x: x + 11, y: 2.7, z: canopyZ - 0.2, w: 0.5, h: 5.4, d: 0.5, m: TRIM },
            { x: x, y: 1.1, z: canopyZ, w: 3, h: 1.6, d: 1, m: mat('#c62828') },
            { x: x - 6, y: 1.1, z: canopyZ, w: 1.4, h: 1.6, d: 0.9, m: mat('#1b1b1b') },
            { x: x + 6, y: 1.1, z: canopyZ, w: 1.4, h: 1.6, d: 0.9, m: mat('#1b1b1b') },
            { x: x + 22, y: 4, z: frontZ + 4, w: 1.2, h: 8, d: 1.2, m: TRIM },
          ]} />
          <Sign x={x + 22} y={7.6} z={frontZ + 3.4} w={6} h={2.6} text="FUEL" bg="#c62828" fg="#ffffff" />
          <Body lot={lot} h={4} color="#e9ecef" roof="parapet" />
        </group>
      );
    }
    case 'park':
      return (
        <group>
          <mesh position={[x, 0.04, z]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={GREEN}>
            <planeGeometry args={[lot.width, lot.depth]} />
          </mesh>
          <mesh position={[x + 12, 0.06, z + 4]} rotation={[-Math.PI / 2, 0, 0]} material={WATER}>
            <circleGeometry args={[7, 28]} />
          </mesh>
          {[[-18, -8], [-6, 10], [16, -6], [20, 10], [-22, 8]].map(([tx, tz]) => (
            <group key={`${tx}-${tz}`} position={[x + tx, 0, z + tz]}>
              <mesh position={[0, 1.4, 0]} castShadow material={TRIM}>
                <cylinderGeometry args={[0.25, 0.3, 2.8, 8]} />
              </mesh>
              <mesh position={[0, 3.6, 0]} castShadow material={GREEN}>
                <sphereGeometry args={[1.8, 14, 12]} />
              </mesh>
            </group>
          ))}
        </group>
      );
    case 'bus-stop':
      return (
        <group>
          <Apron lot={lot} />
          <Boxes items={[
            { x, y: 2.6, z: frontZ - 2, w: 10, h: 0.25, d: 3.2, m: GLASS },
            { x, y: 4.6, z: frontZ - 2, w: 10.4, h: 0.3, d: 3.6, m: TRIM },
            { x: x - 4.8, y: 1.3, z: frontZ - 2, w: 0.2, h: 2.6, d: 0.2, m: TRIM },
            { x: x + 4.8, y: 1.3, z: frontZ - 2, w: 0.2, h: 2.6, d: 0.2, m: TRIM },
            { x, y: 0.4, z: frontZ - 4, w: 2.4, h: 0.4, d: 0.8, m: TRIM },
          ]} />
          <Cylinders items={[{ x: x + 6, y: 2.5, z: frontZ - 2, r: 0.08, h: 5, m: TRIM }]} />
        </group>
      );
    case 'railway-station':
      return (
        <group>
          <Apron lot={lot} />
          <Body lot={lot} h={7} color="#c4bfb4" roof="parapet" />
          <Boxes items={[
            { x, y: 8.4, z: frontZ - 3, w: lot.width - 4, h: 0.5, d: 7, m: GLASS },
            { x, y: 0.4, z: frontZ - 8, w: lot.width - 4, h: 0.8, d: 3, m: CONCRETE },
            { x: x + 22, y: 11, z: z, w: 6, h: 22, d: 6, m: mat('#8f8a80') },
          ]} />
          <Sign x={x} y={6.2} z={frontZ - 0.25} w={26} h={2.6} text="UNION RAIL" bg="#1f2a36" fg="#f6c343" />
        </group>
      );
    case 'airport-terminal':
      return (
        <group>
          <Apron lot={lot} />
          <Body lot={lot} h={10} color="#dde3ea" roof="parapet" />
          <Storefront lot={lot} y={2.8} h={4.4} />
          <Boxes items={[{ x: x - 20, y: 14, z, w: 6, h: 12, d: 6, m: mat('#e4e8ee') }]} />
          <Cylinders items={[{ x: x + 22, y: 20, z: z + 2, r: 2.4, h: 40, m: mat('#e8ecf1', 0.6), seg: 20 }, { x: x + 22, y: 41, z: z + 2, r: 4, h: 3, m: GLASS, seg: 20 }]} />
          <Sign x={x} y={9} z={frontZ - 0.25} w={30} h={2.8} text="DEPARTURES" bg="#0d1b2a" fg="#f6c343" />
          <AirportAirplanes x={x} z={z} />
        </group>
      );
    case 'parking-garage': {
      const levels = 5;
      return (
        <group>
          <Apron lot={lot} />
          <mesh position={[x, 0.15, z]} material={ASPHALT} receiveShadow>
            <boxGeometry args={[lot.width - 4, 0.3, lot.depth - 4]} />
          </mesh>
          {Array.from({ length: levels }, (_, i) => {
            const ly = (i + 1) * 3.2;
            return (
              <group key={i}>
                <Boxes items={[
                  { x, y: ly - 0.18, z, w: lot.width - 5, h: 0.38, d: lot.depth - 5, m: CONCRETE },
                  { x, y: ly + 0.45, z: z - (lot.depth - 5.4) / 2, w: lot.width - 5, h: 1.0, d: 0.45, m: mat('#c8c4b8', 0.85) },
                  { x, y: ly + 0.45, z: z + (lot.depth - 5.4) / 2, w: lot.width - 5, h: 1.0, d: 0.45, m: mat('#c8c4b8', 0.85) },
                ]} />
              </group>
            );
          })}
          <Boxes items={[
            { x: x - lot.width / 2 + 2.8, y: 8.4, z, w: 0.9, h: 16.8, d: lot.depth - 5, m: TRIM },
            { x: x + lot.width / 2 - 2.8, y: 8.4, z, w: 0.9, h: 16.8, d: lot.depth - 5, m: TRIM },
            { x: x - lot.width / 2 + 2.8, y: 8.5, z: z - lot.depth / 2 + 2.8, w: 1.4, h: 17, d: 1.4, m: TRIM },
            { x: x + lot.width / 2 - 2.8, y: 8.5, z: z - lot.depth / 2 + 2.8, w: 1.4, h: 17, d: 1.4, m: TRIM },
            { x: x - lot.width / 2 + 2.8, y: 8.5, z: z + lot.depth / 2 - 2.8, w: 1.4, h: 17, d: 1.4, m: TRIM },
            { x: x + lot.width / 2 - 2.8, y: 8.5, z: z + lot.depth / 2 - 2.8, w: 1.4, h: 17, d: 1.4, m: TRIM },
            { x: x - lot.width * 0.26, y: 9.2, z, w: 6.2, h: 18.4, d: 6.2, m: CONCRETE },
          ]} />
          <Sign x={x} y={16.5} z={frontZ + 2.1} w={26} h={2.4} text="PARKING" bg="#1d4ed8" fg="#ffffff" />
        </group>
      );
    }
    case 'industrial':
      return (
        <group>
          <Apron lot={lot} />
          <Body lot={lot} h={10} color="#8e9196" roof="parapet" />
          {Array.from({ length: 4 }, (_, i) => (
            <Boxes key={i} items={[{ x: x - 18 + i * 12, y: 12.4, z, w: 6, h: 3.2, d: lot.depth - 4, m: mat('#6e7278', 0.7), rx: 0 }]} />
          ))}
          <Cylinders items={[{ x: x + 22, y: 12, z: z - 8, r: 1.2, h: 24, m: mat('#5a5e64', 0.8), seg: 14 }]} />
          <Boxes items={[{ x: x - 14, y: 3.4, z: frontZ - 0.1, w: 10, h: 6.6, d: 0.3, m: mat('#4a5058', 0.6) }]} />
        </group>
      );
    default:
      return null;
  }
}

function AirportAirplanes({ x, z }: { x: number; z: number }) {
  const skyPlaneRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    const g = skyPlaneRef.current;
    if (!g) return;
    const t = state.clock.elapsedTime * 0.2;
    const radius = 84;
    const px = x + Math.cos(t) * radius;
    const pz = z + 8 + Math.sin(t) * radius;
    const py = 46 + Math.sin(t * 2) * 2.8;
    g.position.set(px, py, pz);
    g.rotation.y = -t - Math.PI / 2;
  });

  return (
    <group>
      
      <group position={[x - 39, 0.16, z + 2]} rotation={[0, -Math.PI / 2, 0]}>
        <AirplaneModel scale={0.86} livery="#0284c7" withGear cabinDoorOpen />
      </group>
      <mesh position={[x - 33.4, 3.6, z - 0.5]} material={mat('#dbeafe', 0.35, 0.4)} castShadow>
        <boxGeometry args={[9.2, 2.2, 2.4]} />
      </mesh>
      
      <group position={[x + 39, 0.16, z + 2]} rotation={[0, Math.PI / 2, 0]}>
        <AirplaneModel scale={0.84} livery="#e11d48" withGear cabinDoorOpen />
      </group>
      <mesh position={[x + 33.4, 3.6, z - 0.5]} material={mat('#dbeafe', 0.35, 0.4)} castShadow>
        <boxGeometry args={[9.2, 2.2, 2.4]} />
      </mesh>
      
      <group ref={skyPlaneRef} position={[x + 84, 46, z + 8]}>
        <group rotation={[0.2, 0, 0.04]}>
          <AirplaneModel scale={1.85} livery="#0284c7" withGear={false} widebody />
        </group>
      </group>
    </group>
  );
}

export function CivicKindShell({ lot }: { lot: CivicLot }) {
  return <ShellFor lot={lot} />;
}
