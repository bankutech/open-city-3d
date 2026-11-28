import { useEffect, useLayoutEffect, useMemo, useRef, type ReactNode } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '../../store/useGameStore';
import { WALL_THICKNESS } from '../architecture';
import { wallLayout, type Opening } from '../layout';
import {
  UNI_BUILDING,
  UNIVERSITY_FLOORS,
  type DoorSpec,
  type RoomConfig,
  type UniversityFloorId,
} from './universityConfig';
import {
  getBulletinBoardTexture,
  getExitSignTexture,
  getRoomPlaqueTexture,
  getSharedUniMat,
  getUniversityFloorMaterial,
  getUniversityWallMaterial,
} from './universityMaterials';

interface SwingingDoorProps {
  door: DoorSpec;
  isOpen: boolean;
  ceilingHeight: number;
}

function SwingingDoorUnit({ door, isOpen, ceilingHeight }: SwingingDoorProps) {
  const pivotLeftRef = useRef<THREE.Group>(null);
  const pivotRightRef = useRef<THREE.Group>(null);
  const angleRef = useRef(isOpen ? 1 : 0);

  const plaqueTex = useMemo(
    () => (door.plaque ? getRoomPlaqueTexture(door.plaque) : null),
    [door.plaque],
  );

  useFrame((_, rawDelta) => {
    const dt = Math.min(0.05, rawDelta);
    const target = isOpen ? 1 : 0;
    angleRef.current += (target - angleRef.current) * Math.min(1, dt * 8);
    const dir = door.swingDir ?? 1;
    const rad = angleRef.current * (Math.PI * 0.48) * dir;
    if (pivotLeftRef.current) {
      pivotLeftRef.current.rotation.y = rad;
    }
    if (pivotRightRef.current) {
      pivotRightRef.current.rotation.y = -rad;
    }
  });

  const isZAxisWall = door.axis === 'z';
  const leafColor = door.fireRated ? '#5e2323' : '#6c4d35';
  const frameMat = useMemo(
    () => getSharedUniMat('udoor-frame', () => new THREE.MeshStandardMaterial({ color: '#272c36', roughness: 0.45, metalness: 0.55 })),
    [],
  );
  const leafMat = useMemo(
    () => getSharedUniMat(`uleaf-${leafColor}`, () => new THREE.MeshStandardMaterial({ color: leafColor, roughness: 0.58, metalness: 0.05 })),
    [leafColor],
  );
  const handleMat = useMemo(
    () => getSharedUniMat('udoor-handle', () => new THREE.MeshStandardMaterial({ color: '#d4af37', roughness: 0.25, metalness: 0.85 })),
    [],
  );
  const glassMat = useMemo(
    () =>
      getSharedUniMat(
        'udoor-glass',
        () =>
          new THREE.MeshPhysicalMaterial({
            color: '#c9e0ee',
            transparent: true,
            opacity: 0.34,
            roughness: 0.06,
            metalness: 0,
            depthWrite: false,
          }),
      ),
    [],
  );

  const leafW = door.doubleDoor ? (door.width - 0.08) * 0.5 : door.width - 0.06;
  const transomH = Math.max(0.1, ceilingHeight - door.height);

  return (
    <group
      position={[door.x, 0, door.z]}
      rotation={[0, isZAxisWall ? 0 : Math.PI / 2, 0]}
    >
      {/* Jambs & Header Frame + Wall Transom above Door */}
      <mesh position={[-door.width * 0.5, door.height * 0.5, 0]} material={frameMat}>
        <boxGeometry args={[0.07, door.height, UNI_BUILDING.wallThickness + 0.05]} />
      </mesh>
      <mesh position={[door.width * 0.5, door.height * 0.5, 0]} material={frameMat}>
        <boxGeometry args={[0.07, door.height, UNI_BUILDING.wallThickness + 0.05]} />
      </mesh>
      <mesh position={[0, door.height + 0.035, 0]} material={frameMat}>
        <boxGeometry args={[door.width + 0.14, 0.07, UNI_BUILDING.wallThickness + 0.06]} />
      </mesh>
      <mesh position={[0, door.height + transomH * 0.5, 0]} material={getUniversityWallMaterial('#cfd2cd', 0.2)}>
        <boxGeometry args={[door.width, transomH, UNI_BUILDING.wallThickness]} />
      </mesh>

      {/* Swinging Door Leaf (or Twin Double Leaves) */}
      {door.id !== 'door-lobby-corridor' && (
        <>
          <group ref={pivotLeftRef} position={[-door.width * 0.5 + 0.03, 0, 0]}>
            <mesh position={[leafW * 0.5, door.height * 0.5, 0]} material={leafMat} castShadow>
              <boxGeometry args={[leafW, door.height - 0.02, 0.05]} />
            </mesh>
            {door.glassTop && (
              <mesh position={[leafW * 0.5, door.height * 0.68, 0]} material={glassMat}>
                <boxGeometry args={[leafW * 0.58, door.height * 0.34, 0.056]} />
              </mesh>
            )}
            <mesh position={[leafW - 0.12, 1.0, 0.04]} material={handleMat}>
              <boxGeometry args={[0.14, 0.03, 0.06]} />
            </mesh>
          </group>
          {door.doubleDoor && (
            <group ref={pivotRightRef} position={[door.width * 0.5 - 0.03, 0, 0]}>
              <mesh position={[-leafW * 0.5, door.height * 0.5, 0]} material={leafMat} castShadow>
                <boxGeometry args={[leafW, door.height - 0.02, 0.05]} />
              </mesh>
              {door.glassTop && (
                <mesh position={[-leafW * 0.5, door.height * 0.68, 0]} material={glassMat}>
                  <boxGeometry args={[leafW * 0.58, door.height * 0.34, 0.056]} />
                </mesh>
              )}
              <mesh position={[-leafW + 0.12, 1.0, 0.04]} material={handleMat}>
                <boxGeometry args={[0.14, 0.03, 0.06]} />
              </mesh>
            </group>
          )}
        </>
      )}

      {/* Room Number & Name Plaque mounted cleanly beside / above doorway */}
      {plaqueTex && (
        <group position={[0, door.height + 0.28, door.z < 0 ? 0.15 : -0.15]} rotation={[0, door.z < 0 ? 0 : Math.PI, 0]}>
          <mesh>
            <planeGeometry args={[1.05, 0.3]} />
            <meshStandardMaterial map={plaqueTex} roughness={0.45} />
          </mesh>
        </group>
      )}

      {/* Electrical switch & thermostat plate inside jamb */}
      <mesh position={[door.width * 0.5 + 0.24, 1.28, door.z < 0 ? -0.14 : 0.14]}>
        <boxGeometry args={[0.1, 0.14, 0.02]} />
        <meshStandardMaterial color="#d4d4d8" roughness={0.5} />
      </mesh>
    </group>
  );
}

/** Analog Wall Clock displaying live in-game solar clock hours & minutes. */
export function CampusWallClock({ position, rotation = [0, 0, 0] }: { position: [number, number, number]; rotation?: [number, number, number] }) {
  const hourRef = useRef<THREE.Mesh>(null);
  const minRef = useRef<THREE.Mesh>(null);

  useFrame(() => {
    const t = useGameStore.getState().timeOfDay;
    const h = ((t % 12) + 12) % 12;
    const m = (t - Math.floor(t)) * 60;
    if (hourRef.current) hourRef.current.rotation.z = -((h / 12) * Math.PI * 2);
    if (minRef.current) minRef.current.rotation.z = -((m / 60) * Math.PI * 2);
  });

  return (
    <group position={position} rotation={rotation}>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.24, 0.24, 0.05, 20]} />
        <meshStandardMaterial color="#1e293b" metalness={0.4} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0, 0.028]}>
        <circleGeometry args={[0.21, 20]} />
        <meshStandardMaterial color="#dbdeda" roughness={0.75} />
      </mesh>
      <mesh ref={hourRef} position={[0, 0, 0.032]}>
        <boxGeometry args={[0.02, 0.12, 0.01]} />
        <meshStandardMaterial color="#0f172a" />
      </mesh>
      <mesh ref={minRef} position={[0, 0, 0.035]}>
        <boxGeometry args={[0.012, 0.17, 0.01]} />
        <meshStandardMaterial color="#b91c1c" />
      </mesh>
    </group>
  );
}

export function FireExtinguisherMount({ position, rotation = [0, 0, 0] }: { position: [number, number, number]; rotation?: [number, number, number] }) {
  return (
    <group position={position} rotation={rotation}>
      <mesh position={[0, 1.05, 0.06]} castShadow>
        <cylinderGeometry args={[0.075, 0.075, 0.44, 12]} />
        <meshStandardMaterial color="#991b1b" roughness={0.35} metalness={0.25} />
      </mesh>
      <mesh position={[0, 1.3, 0.06]}>
        <cylinderGeometry args={[0.025, 0.025, 0.08, 8]} />
        <meshStandardMaterial color="#111827" metalness={0.6} />
      </mesh>
    </group>
  );
}

function InstancedLockers({ startX, count, z, facingZ }: { startX: number; count: number; z: number; facingZ: number }) {
  const bodyRef = useRef<THREE.InstancedMesh>(null);
  const accentRef = useRef<THREE.InstancedMesh>(null);
  const bodyGeo = useMemo(() => new THREE.BoxGeometry(0.46, 1.85, 0.48), []);
  const slotGeo = useMemo(() => new THREE.BoxGeometry(0.32, 0.04, 0.02), []);
  const bodyMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#ffffff',
        roughness: 0.46,
        metalness: 0.42,
      }),
    [],
  );
  const slotMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#1f2937', roughness: 0.5 }),
    [],
  );

  useLayoutEffect(() => {
    const color = new THREE.Color();
    const dummy = new THREE.Object3D();
    for (let i = 0; i < count; i++) {
      const lx = startX + i * 0.48;
      dummy.position.set(lx, 0.925, z);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      bodyRef.current?.setMatrixAt(i, dummy.matrix);
      color.set(i % 4 === 0 ? '#3b4a5e' : '#435366');
      bodyRef.current?.setColorAt(i, color);

      dummy.position.set(lx, 1.56, z + facingZ * 0.245);
      dummy.updateMatrix();
      accentRef.current?.setMatrixAt(i, dummy.matrix);
    }
    if (bodyRef.current) {
      bodyRef.current.instanceMatrix.needsUpdate = true;
      if (bodyRef.current.instanceColor) bodyRef.current.instanceColor.needsUpdate = true;
    }
    if (accentRef.current) {
      accentRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [count, startX, z, facingZ]);

  useEffect(
    () => () => {
      bodyGeo.dispose();
      slotGeo.dispose();
      bodyMat.dispose();
      slotMat.dispose();
    },
    [bodyGeo, slotGeo, bodyMat, slotMat],
  );

  return (
    <group>
      <instancedMesh ref={bodyRef} args={[bodyGeo, bodyMat, count]} castShadow receiveShadow frustumCulled={false} />
      <instancedMesh ref={accentRef} args={[slotGeo, slotMat, count]} frustumCulled={false} />
    </group>
  );
}

function InstancedTrofferLights({
  rooms,
  glowIntensity,
  isNight,
}: {
  rooms: RoomConfig[];
  glowIntensity: number;
  isNight: boolean;
}) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const coords = useMemo(() => {
    const out: { x: number; y: number; z: number; sx: number; sz: number }[] = [];
    for (const r of rooms) {
      const w = r.bounds.xMax - r.bounds.xMin;
      const d = r.bounds.zMax - r.bounds.zMin;
      const nx = Math.max(1, Math.round(w / 6.5));
      const nz = Math.max(1, Math.round(d / 6.0));
      for (let ix = 0; ix < nx; ix++) {
        for (let iz = 0; iz < nz; iz++) {
          const tx = r.bounds.xMin + ((ix + 0.5) / nx) * w;
          const tz = r.bounds.zMin + ((iz + 0.5) / nz) * d;
          out.push({ x: tx, y: r.ceilingHeight - 0.03, z: tz, sx: 1.4, sz: 0.55 });
        }
      }
    }
    return out;
  }, [rooms]);

  const geo = useMemo(() => new THREE.PlaneGeometry(1, 1), []);
  const mat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#20242a',
        emissive: '#f1f5f9',
        emissiveIntensity: 0.9,
        roughness: 0.35,
      }),
    [],
  );

  useEffect(() => {
    mat.emissiveIntensity = (isNight ? 0.55 : 0.95) * glowIntensity;
  }, [mat, glowIntensity, isNight]);

  useLayoutEffect(() => {
    const m = meshRef.current;
    if (!m) return;
    const dummy = new THREE.Object3D();
    coords.forEach((c, i) => {
      dummy.position.set(c.x, c.y, c.z);
      dummy.rotation.set(Math.PI / 2, 0, 0);
      dummy.scale.set(c.sx, c.sz, 1);
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  }, [coords]);

  useEffect(() => () => { geo.dispose(); mat.dispose(); }, [geo, mat]);

  return <instancedMesh ref={meshRef} args={[geo, mat, coords.length]} frustumCulled={false} />;
}

interface UniversityGeometryProps {
  floor: UniversityFloorId;
  visibleRooms: RoomConfig[];
  openDoors: Record<string, boolean>;
  trofferGlowIntensity: number;
  isNight: boolean;
}

/**
 * Generates perimeter exterior facade windows, interior corridor & room partition walls,
 * wainscot rails, swinging doors, floor slabs, acoustic ceilings, instanced lockers,
 * instanced troffers, clocks, exit signs, and the stairwell/elevator vertical core.
 */
export function UniversityGeometry({
  floor,
  visibleRooms,
  openDoors,
  trofferGlowIntensity,
  isNight,
}: UniversityGeometryProps) {
  const cfg = UNIVERSITY_FLOORS[floor];
  const glassMat = useMemo(
    () =>
      getSharedUniMat(
        'u-ext-glass',
        () =>
          new THREE.MeshPhysicalMaterial({
            color: '#c4dcee',
            transparent: true,
            opacity: 0.22,
            roughness: 0.05,
            metalness: 0,
            depthWrite: false,
          }),
      ),
    [],
  );
  const mullionMat = useMemo(
    () => getSharedUniMat('u-mullion', () => new THREE.MeshStandardMaterial({ color: '#1e2430', roughness: 0.35, metalness: 0.65 })),
    [],
  );
  const wainscotMat = useMemo(
    () => getSharedUniMat('u-wainscot', () => new THREE.MeshStandardMaterial({ color: '#5b4330', roughness: 0.62 })),
    [],
  );
  const goldTrimMat = useMemo(
    () => getSharedUniMat('u-gold-trim', () => new THREE.MeshStandardMaterial({ color: '#d4af37', metalness: 0.85, roughness: 0.24 })),
    [],
  );
  const exitTex = useMemo(() => getExitSignTexture(), []);
  const bullTex = useMemo(() => getBulletinBoardTexture(floor + 1), [floor]);

  const outerH = floor === 0 ? 4.65 : 3.5;

  // Build exterior shell walls (N, S, W, E) from room window specs
  const exteriorWalls = useMemo(() => {
    const collectOpenings = (side: 'north' | 'south' | 'east' | 'west'): Opening[] => {
      const ops: Opening[] = [];
      for (const r of cfg.rooms) {
        const baseOffset =
          side === 'north' || side === 'south'
            ? r.bounds.xMin + UNI_BUILDING.halfW
            : r.bounds.zMin + UNI_BUILDING.halfD;
        for (const w of r.windows) {
          if (w.wall === side) {
            ops.push({
              from: baseOffset + w.fromOffset,
              to: baseOffset + w.toOffset,
              bottom: w.sillHeight,
              top: w.headHeight,
              kind: 'window',
            });
          }
        }
        if (side === 'south' && r.type === 'lobby') {
          ops.push({
            from: UNI_BUILDING.halfW - 1.3,
            to: UNI_BUILDING.halfW + 1.3,
            bottom: 0,
            top: 2.45,
            kind: 'window',
          });
        }
      }
      return ops;
    };

    const specs: {
      key: string;
      pos: [number, number, number];
      rotY: number;
      len: number;
      openings: Opening[];
    }[] = [
      {
        key: 'ext-n',
        pos: [-UNI_BUILDING.halfW, 0, -UNI_BUILDING.halfD],
        rotY: 0,
        len: UNI_BUILDING.width,
        openings: collectOpenings('north'),
      },
      {
        key: 'ext-s',
        pos: [-UNI_BUILDING.halfW, 0, UNI_BUILDING.halfD],
        rotY: 0,
        len: UNI_BUILDING.width,
        openings: collectOpenings('south'),
      },
      {
        key: 'ext-w',
        pos: [-UNI_BUILDING.halfW, 0, UNI_BUILDING.halfD],
        rotY: Math.PI / 2,
        len: UNI_BUILDING.depth,
        openings: collectOpenings('west'),
      },
      {
        key: 'ext-e',
        pos: [UNI_BUILDING.halfW, 0, UNI_BUILDING.halfD],
        rotY: Math.PI / 2,
        len: UNI_BUILDING.depth,
        openings: collectOpenings('east'),
      },
    ];
    return specs.map((sp) => ({
      ...sp,
      parts: wallLayout(sp.len, outerH, sp.openings),
    }));
  }, [cfg, outerH]);

  // Build interior corridor walls (z = +-2.2) & partition cross-walls with doorway cuts
  const interiorWalls = useMemo(() => {
    const out: ReactNode[] = [];
    const allDoors = cfg.rooms.flatMap((r) => r.doors);
    const northObs: Opening[] = allDoors
      .filter((d) => d.axis === 'z' && Math.abs(d.z + 2.2) < 0.05)
      .map((d) => ({
        from: d.x - (floor === 0 ? -10 : -30) - d.width * 0.5,
        to: d.x - (floor === 0 ? -10 : -30) + d.width * 0.5,
        bottom: 0,
        top: d.height,
        kind: 'door' as const,
      }));
    const southObs: Opening[] = allDoors
      .filter((d) => d.axis === 'z' && Math.abs(d.z - 2.2) < 0.05)
      .map((d) => ({
        from: d.x - (floor === 0 ? -10 : -30) - d.width * 0.5,
        to: d.x - (floor === 0 ? -10 : -30) + d.width * 0.5,
        bottom: 0,
        top: d.height,
        kind: 'door' as const,
      }));

    const startX = floor === 0 ? -10 : -30;
    const spanLen = 30 - startX;
    const wallMat = getUniversityWallMaterial('#c9ccc6', 0.25);

    const nLayout = wallLayout(spanLen, 3.35, northObs);
    nLayout.solid.forEach((p, idx) => {
      const w = p.u1 - p.u0;
      const h = p.v1 - p.v0;
      const uMid = startX + (p.u0 + p.u1) * 0.5;
      out.push(
        <mesh key={`cn-${idx}`} position={[uMid, (p.v0 + p.v1) * 0.5, -2.2]} material={wallMat} castShadow receiveShadow>
          <boxGeometry args={[w, h, UNI_BUILDING.wallThickness]} />
        </mesh>,
      );
      if (p.v0 < 0.2 && h >= 1.2) {
        out.push(
          <mesh key={`cn-w-${idx}`} position={[uMid, 0.52, -2.06]} material={wainscotMat}>
            <boxGeometry args={[w, 1.04, 0.04]} />
          </mesh>,
        );
      }
    });

    const sLayout = wallLayout(spanLen, 3.35, southObs);
    sLayout.solid.forEach((p, idx) => {
      const w = p.u1 - p.u0;
      const h = p.v1 - p.v0;
      const uMid = startX + (p.u0 + p.u1) * 0.5;
      out.push(
        <mesh key={`cs-${idx}`} position={[uMid, (p.v0 + p.v1) * 0.5, 2.2]} material={wallMat} castShadow receiveShadow>
          <boxGeometry args={[w, h, UNI_BUILDING.wallThickness]} />
        </mesh>,
      );
      if (p.v0 < 0.2 && h >= 1.2) {
        out.push(
          <mesh key={`cs-w-${idx}`} position={[uMid, 0.52, 2.06]} material={wainscotMat}>
            <boxGeometry args={[w, 1.04, 0.04]} />
          </mesh>,
        );
      }
    });

    // North-south partition walls dividing rooms
    const xMap = new Map<number, { zMin: number; zMax: number; height: number }[]>();
    for (const r of cfg.rooms) {
      if (r.type === 'corridor') continue;
      for (const wx of [r.bounds.xMin, r.bounds.xMax]) {
        if (wx <= -29.9 || wx >= 29.9) continue;
        const arr = xMap.get(wx) ?? [];
        const dup = arr.some((seg) => Math.abs(seg.zMin - r.bounds.zMin) < 0.05 && Math.abs(seg.zMax - r.bounds.zMax) < 0.05);
        if (!dup) arr.push({ zMin: r.bounds.zMin, zMax: r.bounds.zMax, height: r.ceilingHeight });
        xMap.set(wx, arr);
      }
    }
    xMap.forEach((segs, wx) => {
      segs.forEach((seg, sIdx) => {
        const sLen = seg.zMax - seg.zMin;
        const xObs: Opening[] = allDoors
          .filter((d) => d.axis === 'x' && Math.abs(d.x - wx) < 0.05 && d.z > seg.zMin && d.z < seg.zMax)
          .map((d) => ({
            from: d.z - seg.zMin - d.width * 0.5,
            to: d.z - seg.zMin + d.width * 0.5,
            bottom: 0,
            top: d.height,
            kind: 'door' as const,
          }));
        const segLayout = wallLayout(sLen, Math.max(3.35, seg.height), xObs);
        segLayout.solid.forEach((p, i) => {
          const zMid = seg.zMin + (p.u0 + p.u1) * 0.5;
          out.push(
            <mesh
              key={`xw-${wx}-${sIdx}-${i}`}
              position={[wx, (p.v0 + p.v1) * 0.5, zMid]}
              material={wallMat}
              castShadow
              receiveShadow
            >
              <boxGeometry args={[UNI_BUILDING.wallThickness, p.v1 - p.v0, p.u1 - p.u0]} />
            </mesh>,
          );
        });
      });
    });

    return out;
  }, [cfg, floor, wainscotMat]);

  const allDoors = useMemo(() => cfg.rooms.flatMap((r) => r.doors), [cfg]);

  return (
    <group>
      {/* Room-driven Floor Tiles & Acoustic Ceilings */}
      {cfg.rooms.map((r, idx) => {
        const w = r.bounds.xMax - r.bounds.xMin;
        const d = r.bounds.zMax - r.bounds.zMin;
        const cx = (r.bounds.xMin + r.bounds.xMax) * 0.5;
        const cz = (r.bounds.zMin + r.bounds.zMax) * 0.5;
        const rep: [number, number] = [Math.max(1, Math.round(w / 4)), Math.max(1, Math.round(d / 4))];
        const floorMat = getUniversityFloorMaterial(r.floorKind, rep, r.wear);
        const ceilMat = getSharedUniMat(
          'u-ceil-acoustic',
          () => new THREE.MeshStandardMaterial({ color: '#c4c7cc', roughness: 0.88, side: THREE.DoubleSide }),
        );
        return (
          <group key={r.id}>
            <mesh
              position={[cx, idx * 0.001, cz]}
              rotation={[-Math.PI / 2, 0, 0]}
              material={floorMat}
              receiveShadow
            >
              <planeGeometry args={[w, d]} />
            </mesh>
            <mesh position={[cx, r.ceilingHeight, cz]} rotation={[Math.PI / 2, 0, 0]} material={ceilMat}>
              <planeGeometry args={[w + 0.3, d + 0.3]} />
            </mesh>
          </group>
        );
      })}

      {/* Outer Solid & Windowed Campus Perimeter Walls */}
      {exteriorWalls.map((ew) => {
        const wallMat = getUniversityWallMaterial('#cfd2cd', 0.18);
        return (
          <group key={ew.key} position={ew.pos} rotation={[0, ew.rotY, 0]}>
            {ew.parts.solid.map((p, i) => (
              <mesh
                key={`s-${i}`}
                position={[(p.u0 + p.u1) * 0.5, (p.v0 + p.v1) * 0.5, 0]}
                material={wallMat}
                castShadow
                receiveShadow
              >
                <boxGeometry args={[p.u1 - p.u0, p.v1 - p.v0, WALL_THICKNESS]} />
              </mesh>
            ))}
            {ew.parts.glass.map((p, i) => (
              <group key={`g-${i}`}>
                <mesh position={[(p.u0 + p.u1) * 0.5, (p.v0 + p.v1) * 0.5, 0]} material={glassMat}>
                  <boxGeometry args={[p.u1 - p.u0, p.v1 - p.v0, 0.05]} />
                </mesh>
                <mesh position={[(p.u0 + p.u1) * 0.5, p.v0, 0]} material={mullionMat}>
                  <boxGeometry args={[p.u1 - p.u0, 0.08, 0.14]} />
                </mesh>
                <mesh position={[(p.u0 + p.u1) * 0.5, p.v1, 0]} material={mullionMat}>
                  <boxGeometry args={[p.u1 - p.u0, 0.08, 0.14]} />
                </mesh>
              </group>
            ))}
          </group>
        );
      })}

      {/* Interior Corridor & Cross-Wall Partitions */}
      {interiorWalls}

      {/* Hinged Interactive Doors */}
      {allDoors.map((door) => (
        <SwingingDoorUnit
          key={door.id}
          door={door}
          isOpen={Boolean(openDoors[door.id])}
          ceilingHeight={floor === 0 ? 3.35 : 3.35}
        />
      ))}

      {/* Instanced Ceiling Fluorescent Troffers across Visible Rooms */}
      <InstancedTrofferLights
        rooms={visibleRooms}
        glowIntensity={trofferGlowIntensity}
        isNight={isNight}
      />

      {/* Corridor Institutional Features: Instanced Lockers, Notice Boards, Water Fountain, Clock, Exit Signs */}
      <InstancedLockers startX={-4.0} count={14} z={1.92} facingZ={-1} />
      <group position={[5.6, 0, -2.02]}>
        <mesh position={[0, 1.55, 0]}>
          <boxGeometry args={[2.0, 1.35, 0.05]} />
          <meshStandardMaterial map={bullTex} roughness={0.82} />
        </mesh>
      </group>
      {/* Wall-mounted stainless steel drinking fountain */}
      <group position={[11.2, 0.85, -2.0]}>
        <mesh castShadow>
          <boxGeometry args={[0.48, 0.36, 0.34]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.78} roughness={0.28} />
        </mesh>
        <mesh position={[0, 0.22, 0.05]}>
          <cylinderGeometry args={[0.025, 0.025, 0.1, 8]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.85} roughness={0.2} />
        </mesh>
      </group>
      <CampusWallClock position={[0, 2.55, -2.04]} />
      <FireExtinguisherMount position={[-8.6, 0, -2.04]} />

      {/* Exit Signs & Stairwell/Elevator Gold Accent Framing */}
      {[
        { x: 14.0, y: 2.55, z: 2.02, ry: 0 },
        { x: 0, y: 2.65, z: 14.78, ry: Math.PI },
        { x: 29.6, y: 2.55, z: 0, ry: -Math.PI / 2 },
      ].map((ex, i) => (
        <mesh key={`exit-${i}`} position={[ex.x, ex.y, ex.z]} rotation={[0, ex.ry, 0]}>
          <boxGeometry args={[0.68, 0.24, 0.06]} />
          <meshStandardMaterial color="#052e16" emissiveMap={exitTex} emissive="#ffffff" emissiveIntensity={0.85} />
        </mesh>
      ))}

      {/* Core Vertical Circulation: Steel/Concrete Stairs & Twin-Door Campus Elevator */}
      <group position={[14.0, 0, 8.6]}>
        {/* Stainless Steel & Gold-Trimmed Elevator Bank */}
        <group position={[-1.9, 0, 5.8]} rotation={[0, Math.PI, 0]}>
          <mesh position={[0, 1.4, 0]} castShadow>
            <boxGeometry args={[3.0, 2.8, 0.24]} />
            <meshStandardMaterial color="#374151" metalness={0.55} roughness={0.35} />
          </mesh>
          <mesh position={[0, 2.5, 0.13]} material={goldTrimMat}>
            <boxGeometry args={[2.5, 0.08, 0.04]} />
          </mesh>
          {[-0.58, 0.58].map((dx) => (
            <mesh key={dx} position={[dx, 1.12, 0.14]}>
              <boxGeometry args={[1.1, 2.15, 0.05]} />
              <meshStandardMaterial color="#9ca3af" metalness={0.82} roughness={0.24} />
            </mesh>
          ))}
          <mesh position={[0, 2.38, 0.14]}>
            <planeGeometry args={[0.56, 0.24]} />
            <meshStandardMaterial color="#111827" emissive="#fbbf24" emissiveIntensity={0.6} />
          </mesh>
          <mesh position={[1.38, 1.12, 0.15]} material={goldTrimMat}>
            <boxGeometry args={[0.14, 0.34, 0.03]} />
          </mesh>
        </group>

        {/* Concrete & Brushed Steel Multi-Flight Campus Stairwell */}
        <group position={[2.2, 0, 0.5]}>
          {Array.from({ length: 12 }).map((_, s) => (
            <group key={`st-${s}`} position={[0, s * 0.25 + 0.125, -2.6 + s * 0.48]}>
              <mesh receiveShadow castShadow>
                <boxGeometry args={[2.4, 0.25, 0.5]} />
                <meshStandardMaterial color="#646a72" roughness={0.78} />
              </mesh>
              <mesh position={[0, 0.13, -0.23]} material={goldTrimMat}>
                <boxGeometry args={[2.36, 0.015, 0.04]} />
              </mesh>
            </group>
          ))}
          <mesh position={[-1.12, 1.9, 0.2]} rotation={[-0.48, 0, 0]}>
            <cylinderGeometry args={[0.025, 0.025, 6.2, 8]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.8} roughness={0.25} />
          </mesh>
          <mesh position={[1.12, 1.9, 0.2]} rotation={[-0.48, 0, 0]}>
            <cylinderGeometry args={[0.025, 0.025, 6.2, 8]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.8} roughness={0.25} />
          </mesh>
        </group>
      </group>
    </group>
  );
}
