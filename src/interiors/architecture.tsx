import { useLayoutEffect, useMemo, useRef, type ReactNode } from 'react';
import * as THREE from 'three';
import { RoundedBox } from '@react-three/drei';
import { floorTexture, wallTexture, contactShadowTexture, rng, type FloorKind } from './surfaces';
import { wallLayout, type Opening, type InteriorBlocker, interiorBlockers } from './layout';

export { wallLayout, interiorBlockers, resolveInteriorCollision } from './layout';
export type { Opening, WallPiece, InteriorBlocker } from './layout';

export const ROOM_HALF = 14;
export const WALL_THICKNESS = 0.4;
export const DOOR_WIDTH = 4.8;

const UNIT_BOX = new THREE.BoxGeometry(1, 1, 1);

interface WallProps {
  start: [number, number];
  end: [number, number];
  height: number;
  color: string;
  openings?: Opening[];
  frameColor?: string;
}

export function Wall({ start, end, height, color, openings = [], frameColor = '#1c222b' }: WallProps) {
  const dx = end[0] - start[0];
  const dz = end[1] - start[1];
  const length = Math.hypot(dx, dz);

  const angle = Math.atan2(-dz, dx);

  const parts = useMemo(() => wallLayout(length, height, openings), [length, height, openings]);

  const wallMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: wallTexture(color),
        color: '#ffffff',
        roughness: 0.92,
        metalness: 0,
      }),
    [color],
  );
  const frameMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: frameColor, roughness: 0.4, metalness: 0.6 }),
    [frameColor],
  );
  const glassMat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: '#b9d8ea',
        transparent: true,
        opacity: 0.16,
        roughness: 0.04,
        metalness: 0,
        ior: 1.5,
        specularIntensity: 1,
        envMapIntensity: 1.4,
        depthWrite: false,
      }),
    [],
  );
  const trimMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#e9e2d4', roughness: 0.55 }),
    [],
  );

  const base = useMemo(
    () =>
      wallLayout(
        length,
        0.12,
        openings
          .filter((o) => o.bottom < 0.12)
          .map((o) => ({ from: o.from, to: o.to, bottom: 0, top: 0.12, kind: 'door' as const })),
      ).solid,
    [length, openings],
  );

  return (
    <group position={[start[0], 0, start[1]]} rotation={[0, angle, 0]}>
      {parts.solid.map((p, i) => (
        <mesh
          key={`s${i}`}
          geometry={UNIT_BOX}
          material={wallMat}
          position={[(p.u0 + p.u1) / 2, (p.v0 + p.v1) / 2, 0]}
          scale={[p.u1 - p.u0, p.v1 - p.v0, WALL_THICKNESS]}
          castShadow
          receiveShadow
        />
      ))}
      {parts.glass.map((p, i) => {
        const span = p.u1 - p.u0;
        const bays = Math.max(1, Math.round(span / 1.8));
        return (
          <group key={`g${i}`}>
            <mesh
              geometry={UNIT_BOX}
              material={glassMat}
              position={[(p.u0 + p.u1) / 2, (p.v0 + p.v1) / 2, 0]}
              scale={[span, p.v1 - p.v0, 0.05]}
            />
            {Array.from({ length: bays + 1 }).map((_, m) => (
              <mesh
                key={`m${m}`}
                geometry={UNIT_BOX}
                material={frameMat}
                position={[p.u0 + (span * m) / bays, (p.v0 + p.v1) / 2, 0]}
                scale={[0.08, p.v1 - p.v0, 0.14]}
              />
            ))}
            <mesh
              geometry={UNIT_BOX}
              material={frameMat}
              position={[(p.u0 + p.u1) / 2, p.v0, 0]}
              scale={[span, 0.1, 0.14]}
            />
            <mesh
              geometry={UNIT_BOX}
              material={frameMat}
              position={[(p.u0 + p.u1) / 2, p.v1, 0]}
              scale={[span, 0.1, 0.14]}
            />
          </group>
        );
      })}

      {base.map((p, i) => (
        <mesh
          key={`b${i}`}
          geometry={UNIT_BOX}
          material={trimMat}
          position={[(p.u0 + p.u1) / 2, (p.v0 + p.v1) / 2, WALL_THICKNESS / 2 + 0.04]}
          scale={[p.u1 - p.u0, p.v1 - p.v0, 0.08]}
        />
      ))}
    </group>
  );
}

export interface WallSpec {
  openings?: Opening[];
  color?: string;
}

export interface RoomShellProps {
  width?: number;
  depth?: number;
  height: number;
  floor: FloorKind;
  floorTile?: number;
  wallColor: string;
  ceilingColor?: string;
  openSky?: boolean;
  walls: { north?: WallSpec; east?: WallSpec; south?: WallSpec; west?: WallSpec };
  children?: ReactNode;
}

export function RoomShell({
  width = ROOM_HALF * 2,
  depth = ROOM_HALF * 2,
  height,
  floor,
  floorTile = 4,
  wallColor,
  ceilingColor = '#e9e4da',
  openSky = false,
  walls,
  children,
}: RoomShellProps) {
  const hw = width / 2;
  const hd = depth / 2;
  const floorMap = useMemo(
    () => floorTexture(floor, [width / floorTile, depth / floorTile]),
    [floor, floorTile, width, depth],
  );
  const floorMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: floorMap,
        roughness: floor === 'marble' ? 0.22 : floor === 'carpet' ? 0.95 : 0.5,
        metalness: floor === 'marble' ? 0.08 : 0,
      }),
    [floorMap, floor],
  );
  const ceilingMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: ceilingColor, roughness: 0.85, side: THREE.DoubleSide }),
    [ceilingColor],
  );

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={floorMat}>
        <planeGeometry args={[width, depth]} />
      </mesh>
      {!openSky && (
        <mesh position={[0, height + 0.02, 0]} rotation={[Math.PI / 2, 0, 0]} material={ceilingMat} receiveShadow>
          <planeGeometry args={[width + 1.0, depth + 1.0]} />
        </mesh>
      )}
      <Wall
        start={[-hw, -hd]}
        end={[hw, -hd]}
        height={height}
        color={wallColor}
        openings={walls.north?.openings}
      />
      <Wall
        start={[hw, -hd]}
        end={[hw, hd]}
        height={height}
        color={walls.east?.color ?? wallColor}
        openings={walls.east?.openings}
      />
      <Wall
        start={[hw, hd]}
        end={[-hw, hd]}
        height={height}
        color={walls.south?.color ?? wallColor}
        openings={walls.south?.openings}
      />
      <Wall
        start={[-hw, hd]}
        end={[-hw, -hd]}
        height={height}
        color={walls.west?.color ?? wallColor}
        openings={walls.west?.openings}
      />
      {children}
    </group>
  );
}

export function ContactShadow({
  x,
  z,
  w,
  d,
  opacity = 0.55,
}: {
  x: number;
  z: number;
  w: number;
  d: number;
  opacity?: number;
}) {
  const map = useMemo(() => contactShadowTexture(), []);
  return (
    <mesh position={[x, 0.012, z]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={1}>
      <planeGeometry args={[w * 1.25, d * 1.25]} />
      <meshBasicMaterial map={map} transparent opacity={opacity} depthWrite={false} color="#000000" />
    </mesh>
  );
}

export { RoundedBox };

export function Blocker({ x, z, w, d }: { x: number; z: number; w: number; d: number }) {
  useLayoutEffect(() => {
    const b: InteriorBlocker = { x, z, hw: w / 2, hd: d / 2 };
    interiorBlockers.push(b);
    return () => {
      const i = interiorBlockers.indexOf(b);
      if (i >= 0) interiorBlockers.splice(i, 1);
    };
  }, [x, z, w, d]);
  return null;
}

export function CityBackdrop() {
  const towers = useMemo(() => {
    const r = rng(77);
    const out: { x: number; z: number; w: number; h: number; d: number; c: THREE.Color }[] = [];
    for (let i = 0; i < 160; i++) {
      const a = r() * Math.PI * 2;
      const dist = 95 + r() * 90;
      const h = 14 + Math.pow(r(), 2) * 120;
      const shade = 0.12 + r() * 0.12;
      out.push({
        x: Math.cos(a) * dist,
        z: Math.sin(a) * dist,
        w: 8 + r() * 16,
        h,
        d: 8 + r() * 16,
        c: new THREE.Color().setRGB(shade * 0.8, shade * 0.9, shade * 1.15),
      });
    }
    return out;
  }, []);

  const skyMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: {
          top: { value: new THREE.Color('#2d4a73') },
          horizon: { value: new THREE.Color('#e9a77a') },
        },
        vertexShader: `
          varying vec3 vDir;
          void main() {
            vDir = normalize(position);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform vec3 top;
          uniform vec3 horizon;
          varying vec3 vDir;
          void main() {
            float h = clamp(vDir.y, 0.0, 1.0);
            vec3 c = mix(horizon, top, pow(h, 0.45));
            gl_FragColor = vec4(c, 1.0);
          }
        `,
      }),
    [],
  );

  const towersRef = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = towersRef.current;
    if (!mesh) return;
    const m = new THREE.Matrix4();
    const p = new THREE.Vector3();
    const q = new THREE.Quaternion();
    const sc = new THREE.Vector3();
    towers.forEach((t, i) => {
      p.set(t.x, t.h / 2 - 2, t.z);
      sc.set(t.w, t.h, t.d);
      m.compose(p, q, sc);
      mesh.setMatrixAt(i, m);
      mesh.setColorAt(i, t.c);
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [towers]);

  return (
    <group>
      <mesh material={skyMat} renderOrder={-1}>
        <sphereGeometry args={[320, 32, 16]} />
      </mesh>
      <instancedMesh ref={towersRef} args={[undefined, undefined, towers.length]} frustumCulled={false}>
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial color="#ffffff" fog={false} />
      </instancedMesh>
    </group>
  );
}
