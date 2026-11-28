import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { Monitor, Plant } from '../furniture';
import { rng } from '../surfaces';
import { CampusWallClock, FireExtinguisherMount } from './UniversityGeometry';
import {
  getClassroomLayout,
  LECTURE_HALL_TIERS,
  LECTURE_ROW_OFFSETS_X,
  UNI_BUILDING,
  type RoomConfig,
} from './universityConfig';
import {
  getBulletinBoardTexture,
  getCampusMenuTexture,
  getCampusMonitorTexture,
  getRoomPlaqueTexture,
  getSharedUniMat,
  getWhiteboardContentTexture,
} from './universityMaterials';

const BOOK_COLORS = ['#7f1d1d', '#1e3a8a', '#14532d', '#78350f', '#3f3f46', '#9a6b2f', '#155e75', '#4c1d95'] as const;
const CHAIR_SHADES = ['#263850', '#334155', '#2a4a3f'] as const;

/** Shared instanced desk+chair renderer for classrooms & tiered lecture halls. */
function InstancedStudentChairs({
  placements,
  seatColor,
  withBackpacks = false,
}: {
  placements: { x: number; y: number; z: number; yaw: number }[];
  seatColor: string;
  withBackpacks?: boolean;
}) {
  const seatRef = useRef<THREE.InstancedMesh>(null);
  const backRef = useRef<THREE.InstancedMesh>(null);
  const legRef = useRef<THREE.InstancedMesh>(null);
  const packRef = useRef<THREE.InstancedMesh>(null);

  const seatGeo = useMemo(() => new THREE.BoxGeometry(0.44, 0.055, 0.44), []);
  const backGeo = useMemo(() => new THREE.BoxGeometry(0.42, 0.44, 0.05), []);
  const legGeo = useMemo(() => new THREE.CylinderGeometry(0.018, 0.018, 0.44, 6), []);
  const packGeo = useMemo(() => new THREE.BoxGeometry(0.28, 0.34, 0.14), []);

  const uphMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: seatColor, roughness: 0.72, metalness: 0.05 }),
    [seatColor],
  );
  const frameMat = useMemo(
    () => getSharedUniMat('uchair-metal', () => new THREE.MeshStandardMaterial({ color: '#1f2937', roughness: 0.4, metalness: 0.65 })),
    [],
  );
  const packMat = useMemo(
    () => getSharedUniMat('uchair-pack', () => new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.85 })),
    [],
  );

  const packIndices = useMemo(
    () => (withBackpacks ? placements.map((_, i) => i).filter((i) => i % 5 === 1) : []),
    [placements, withBackpacks],
  );

  useLayoutEffect(() => {
    const dummy = new THREE.Object3D();
    placements.forEach((p, i) => {
      const cos = Math.cos(p.yaw);
      const sin = Math.sin(p.yaw);
      const toWorld = (lx: number, ly: number, lz: number): [number, number, number] => [
        p.x + lx * cos + lz * sin,
        p.y + ly,
        p.z - lx * sin + lz * cos,
      ];

      const [sx, sy, sz] = toWorld(0, UNI_BUILDING.chairSeatHeight, 0);
      dummy.position.set(sx, sy, sz);
      dummy.rotation.set(0, p.yaw, 0);
      dummy.updateMatrix();
      seatRef.current?.setMatrixAt(i, dummy.matrix);

      const [bx, by, bz] = toWorld(0, UNI_BUILDING.chairSeatHeight + 0.25, -0.2);
      dummy.position.set(bx, by, bz);
      dummy.rotation.set(-0.08, p.yaw, 0);
      dummy.updateMatrix();
      backRef.current?.setMatrixAt(i, dummy.matrix);

      const corners: [number, number][] = [
        [-0.18, -0.18],
        [0.18, -0.18],
        [-0.18, 0.18],
        [0.18, 0.18],
      ];
      corners.forEach(([cx, cz], ci) => {
        const [lx, ly, lz] = toWorld(cx, 0.22, cz);
        dummy.position.set(lx, ly, lz);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        legRef.current?.setMatrixAt(i * 4 + ci, dummy.matrix);
      });
    });

    packIndices.forEach((seatIdx, pi) => {
      const p = placements[seatIdx];
      const cos = Math.cos(p.yaw);
      const sin = Math.sin(p.yaw);
      dummy.position.set(
        p.x - 0.27 * sin,
        p.y + UNI_BUILDING.chairSeatHeight + 0.18,
        p.z - 0.27 * cos,
      );
      dummy.rotation.set(0.06, p.yaw, 0);
      dummy.updateMatrix();
      packRef.current?.setMatrixAt(pi, dummy.matrix);
    });

    for (const m of [seatRef.current, backRef.current, legRef.current, packRef.current]) {
      if (m) m.instanceMatrix.needsUpdate = true;
    }
  }, [placements, packIndices]);

  useEffect(
    () => () => {
      seatGeo.dispose();
      backGeo.dispose();
      legGeo.dispose();
      packGeo.dispose();
      uphMat.dispose();
    },
    [seatGeo, backGeo, legGeo, packGeo, uphMat],
  );

  return (
    <group>
      <instancedMesh ref={seatRef} args={[seatGeo, uphMat, placements.length]} castShadow receiveShadow frustumCulled={false} />
      <instancedMesh ref={backRef} args={[backGeo, uphMat, placements.length]} castShadow frustumCulled={false} />
      <instancedMesh ref={legRef} args={[legGeo, frameMat, placements.length * 4]} frustumCulled={false} />
      {packIndices.length > 0 && (
        <instancedMesh ref={packRef} args={[packGeo, packMat, packIndices.length]} frustumCulled={false} />
      )}
    </group>
  );
}

/** Lecture Hall A (~120 tiered seats, aisles with nosings & handrails, podium lectern, mic, screen & whiteboard). */
export function LectureHallFactory({ showDetails }: { showDetails: boolean }) {
  const wbTex = useMemo(() => getWhiteboardContentTexture('cs', 11), []);
  const topMat = useMemo(
    () => getSharedUniMat('ulh-top', () => new THREE.MeshStandardMaterial({ color: '#9c7a54', roughness: 0.48 })),
    [],
  );
  const darkMetalMat = useMemo(
    () => getSharedUniMat('ulh-metal', () => new THREE.MeshStandardMaterial({ color: '#22262e', roughness: 0.45, metalness: 0.55 })),
    [],
  );
  const tierFloorMat = useMemo(
    () => getSharedUniMat('ulh-tier', () => new THREE.MeshStandardMaterial({ color: '#2c3545', roughness: 0.88 })),
    [],
  );
  const nosingMat = useMemo(
    () => getSharedUniMat('ulh-nosing', () => new THREE.MeshStandardMaterial({ color: '#b8943e', roughness: 0.35, metalness: 0.65 })),
    [],
  );

  const seatPlacements = useMemo(() => {
    const out: { x: number; y: number; z: number; yaw: number }[] = [];
    for (let row = 0; row < LECTURE_HALL_TIERS.rowCount; row++) {
      const rz = LECTURE_HALL_TIERS.firstRowZ + row * LECTURE_HALL_TIERS.rowPitch;
      const ry = row * LECTURE_HALL_TIERS.stepRise;
      for (const ox of LECTURE_ROW_OFFSETS_X) {
        out.push({ x: LECTURE_HALL_TIERS.aisleCenterX + ox, y: ry, z: rz + 0.25, yaw: Math.PI });
      }
    }
    return out;
  }, []);

  const deskGeo = useMemo(() => new THREE.BoxGeometry(0.76, 0.04, 0.38), []);
  const hookGeo = useMemo(() => new THREE.BoxGeometry(0.04, 0.08, 0.04), []);
  const desksRef = useRef<THREE.InstancedMesh>(null);
  const hooksRef = useRef<THREE.InstancedMesh>(null);

  useLayoutEffect(() => {
    const dummy = new THREE.Object3D();
    seatPlacements.forEach((s, i) => {
      dummy.position.set(s.x, s.y + UNI_BUILDING.deskHeight, s.z - 0.38);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      desksRef.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(s.x + 0.28, s.y + UNI_BUILDING.deskHeight - 0.14, s.z - 0.28);
      dummy.updateMatrix();
      hooksRef.current?.setMatrixAt(i, dummy.matrix);
    });
    if (desksRef.current) desksRef.current.instanceMatrix.needsUpdate = true;
    if (hooksRef.current) hooksRef.current.instanceMatrix.needsUpdate = true;
  }, [seatPlacements]);

  useEffect(() => () => { deskGeo.dispose(); hookGeo.dispose(); }, [deskGeo, hookGeo]);

  return (
    <group>
      {/* Raised Teaching Stage */}
      <mesh position={[LECTURE_HALL_TIERS.aisleCenterX, 0.21, -11.8]} material={topMat} receiveShadow>
        <boxGeometry args={[16.8, 0.42, 4.6]} />
      </mesh>
      {/* Lectern & Microphone */}
      <group position={[LECTURE_HALL_TIERS.aisleCenterX, 0.42, -11.4]}>
        <mesh position={[0, 0.55, 0]} castShadow>
          <boxGeometry args={[1.1, 1.1, 0.68]} />
          <meshStandardMaterial color="#4a3322" roughness={0.5} />
        </mesh>
        <mesh position={[-0.25, 1.24, 0.12]}>
          <cylinderGeometry args={[0.012, 0.015, 0.34, 8]} />
          <meshStandardMaterial color="#1f2937" metalness={0.7} />
        </mesh>
      </group>

      {/* Wall-mounted pull-down screen + porcelain whiteboard + marker tray */}
      <group position={[LECTURE_HALL_TIERS.aisleCenterX, 0, -14.78]}>
        <mesh position={[0, 2.75, 0.02]}>
          <boxGeometry args={[6.4, 2.8, 0.06]} />
          <meshStandardMaterial color="#c9cdd2" roughness={0.85} />
        </mesh>
        <mesh position={[0, 1.9, 0.07]}>
          <boxGeometry args={[5.8, 1.9, 0.05]} />
          <meshStandardMaterial map={wbTex} roughness={0.35} />
        </mesh>
        <mesh position={[0, UNI_BUILDING.whiteboardBottomY, 0.14]} material={darkMetalMat}>
          <boxGeometry args={[5.8, 0.05, 0.12]} />
        </mesh>
        {showDetails &&
          [-0.4, 0, 0.4].map((mx, i) => (
            <mesh key={mx} position={[mx, 0.94, 0.15]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.012, 0.012, 0.14, 6]} />
              <meshStandardMaterial color={i === 0 ? '#dc2626' : i === 1 ? '#1d4ed8' : '#111827'} />
            </mesh>
          ))}
      </group>

      {/* Stepped Stadium Floor Tiers & Contrasting Nosings + Aisle Handrails */}
      {Array.from({ length: LECTURE_HALL_TIERS.rowCount }).map((_, row) => {
        const ry = row * LECTURE_HALL_TIERS.stepRise;
        const rz = LECTURE_HALL_TIERS.firstRowZ + row * LECTURE_HALL_TIERS.rowPitch;
        if (row === 0) return null;
        return (
          <group key={`lhtier-${row}`}>
            <mesh position={[LECTURE_HALL_TIERS.aisleCenterX, ry * 0.5, rz]} material={tierFloorMat} receiveShadow>
              <boxGeometry args={[16.8, ry, LECTURE_HALL_TIERS.rowPitch]} />
            </mesh>
            <mesh position={[LECTURE_HALL_TIERS.aisleCenterX, ry - 0.01, rz - LECTURE_HALL_TIERS.rowPitch * 0.5 + 0.02]} material={nosingMat}>
              <boxGeometry args={[16.8, 0.022, 0.045]} />
            </mesh>
          </group>
        );
      })}

      {/* Aisle End Handrails */}
      {[-28.9, -27.2, -14.4, -12.7].map((rx) => (
        <mesh
          key={`lhrail-${rx}`}
          position={[rx, 1.85, 0.8]}
          rotation={[0.15, 0, 0]}
          material={darkMetalMat}
        >
          <cylinderGeometry args={[0.025, 0.025, 16.0, 8]} />
        </mesh>
      ))}

      {/* Instanced 120 Chair-Desks & Bag Hooks */}
      <instancedMesh ref={desksRef} args={[deskGeo, topMat, seatPlacements.length]} castShadow receiveShadow frustumCulled={false} />
      <instancedMesh ref={hooksRef} args={[hookGeo, darkMetalMat, seatPlacements.length]} frustumCulled={false} />
      <InstancedStudentChairs placements={seatPlacements} seatColor="#263850" withBackpacks={showDetails} />
      <CampusWallClock position={[LECTURE_HALL_TIERS.aisleCenterX + 5.2, 3.3, -14.76]} />
      <FireExtinguisherMount position={[-10.22, 0, 1.5]} rotation={[0, -Math.PI / 2, 0]} />
    </group>
  );
}

/** Standard 30-seat Classroom Factory (tables, chairs, teacher laptop, whiteboard, projector, pull screen, bulletin board, clock, extinguisher). */
export function ClassroomFactory({ room, showDetails }: { room: RoomConfig; showDetails: boolean }) {
  const cl = useMemo(() => getClassroomLayout(room), [room]);
  const laptopTex = useMemo(() => getCampusMonitorTexture('lms', room.shortCode), [room.shortCode]);
  const wbTex = useMemo(() => getWhiteboardContentTexture(room.shortCode.includes('202') ? 'math' : 'cs', 3), [room.shortCode]);
  const bullTex = useMemo(() => getBulletinBoardTexture(2), []);

  const topMat = useMemo(
    () => getSharedUniMat('ucls-top', () => new THREE.MeshStandardMaterial({ color: '#c4b89f', roughness: 0.55 })),
    [],
  );
  const legMat = useMemo(
    () => getSharedUniMat('ucls-leg', () => new THREE.MeshStandardMaterial({ color: '#374151', roughness: 0.42, metalness: 0.55 })),
    [],
  );
  const topGeo = useMemo(() => new THREE.BoxGeometry(1.62, 0.04, 0.56), []);
  const legGeo = useMemo(() => new THREE.BoxGeometry(0.04, UNI_BUILDING.deskHeight - 0.02, 0.04), []);

  const tableTopRef = useRef<THREE.InstancedMesh>(null);
  const tableLegRef = useRef<THREE.InstancedMesh>(null);

  useLayoutEffect(() => {
    const dummy = new THREE.Object3D();
    cl.tablePositions.forEach((tp, i) => {
      dummy.position.set(tp.x, UNI_BUILDING.deskHeight, tp.z);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      tableTopRef.current?.setMatrixAt(i, dummy.matrix);

      const offsets: [number, number][] = [
        [-0.75, -0.23],
        [0.75, -0.23],
        [-0.75, 0.23],
        [0.75, 0.23],
      ];
      offsets.forEach(([ox, oz], li) => {
        dummy.position.set(tp.x + ox, UNI_BUILDING.deskHeight * 0.5, tp.z + oz);
        dummy.updateMatrix();
        tableLegRef.current?.setMatrixAt(i * 4 + li, dummy.matrix);
      });
    });
    if (tableTopRef.current) tableTopRef.current.instanceMatrix.needsUpdate = true;
    if (tableLegRef.current) tableLegRef.current.instanceMatrix.needsUpdate = true;
  }, [cl]);

  useEffect(() => () => { topGeo.dispose(); legGeo.dispose(); }, [topGeo, legGeo]);

  const studentChairs = useMemo(() => {
    const out: { x: number; y: number; z: number; yaw: number }[] = [];
    const yaw = cl.facingNorth ? Math.PI : 0;
    const chairSign = cl.facingNorth ? 1 : -1;
    for (const tp of cl.tablePositions) {
      for (const ox of [-0.42, 0.42]) {
        out.push({ x: tp.x + ox, y: 0, z: tp.z + 0.65 * chairSign, yaw });
      }
    }
    return out;
  }, [cl]);

  const frontRotY = cl.facingNorth ? 0 : Math.PI;
  const wallDir = cl.facingNorth ? 1 : -1;
  const cx = (room.bounds.xMin + room.bounds.xMax) * 0.5;
  const chairTint = CHAIR_SHADES[Math.abs(Math.round(cx)) % CHAIR_SHADES.length];

  return (
    <group>
      {/* Instanced 15 Paired Student Tables (30 seats) */}
      <instancedMesh ref={tableTopRef} args={[topGeo, topMat, cl.tablePositions.length]} castShadow receiveShadow frustumCulled={false} />
      <instancedMesh ref={tableLegRef} args={[legGeo, legMat, cl.tablePositions.length * 4]} frustumCulled={false} />
      <InstancedStudentChairs placements={studentChairs} seatColor={chairTint} withBackpacks={showDetails} />

      {/* Study Notebooks / Water Bottles on Sample Desks when close */}
      {showDetails &&
        cl.tablePositions.filter((_, i) => i % 2 === 0).map((tp, idx) => (
          <group key={`prop-${idx}`} position={[tp.x + (idx % 3 === 0 ? -0.35 : 0.3), UNI_BUILDING.deskHeight + 0.03, tp.z]}>
            <mesh castShadow>
              <boxGeometry args={[0.24, 0.018, 0.3]} />
              <meshStandardMaterial color={idx % 2 === 0 ? '#1e3a8a' : '#7f1d1d'} roughness={0.85} />
            </mesh>
            <mesh position={[0.22, 0.08, -0.05]}>
              <cylinderGeometry args={[0.032, 0.032, 0.16, 8]} />
              <meshStandardMaterial color="#0284c7" roughness={0.3} />
            </mesh>
          </group>
        ))}

      {/* Teacher's Desk & Docked Laptop */}
      <group position={[cl.teacherX, 0, cl.teacherZ]}>
        <mesh position={[0, UNI_BUILDING.deskHeight, 0]} material={topMat} castShadow receiveShadow>
          <boxGeometry args={[1.65, 0.05, 0.78]} />
        </mesh>
        {[-0.76, 0.76].map((lx) => (
          <mesh key={lx} position={[lx, UNI_BUILDING.deskHeight * 0.5, 0]} material={legMat}>
            <boxGeometry args={[0.05, UNI_BUILDING.deskHeight, 0.7]} />
          </mesh>
        ))}
        {/* Open Laptop resting firmly on desktop */}
        <group position={[0.2, UNI_BUILDING.deskHeight + 0.03, 0]} rotation={[0, frontRotY, 0]}>
          <mesh position={[0, 0.01, 0]}>
            <boxGeometry args={[0.36, 0.015, 0.24]} />
            <meshStandardMaterial color="#374151" metalness={0.5} roughness={0.3} />
          </mesh>
          <mesh position={[0, 0.12, -0.11]} rotation={[-0.18, 0, 0]}>
            <boxGeometry args={[0.36, 0.22, 0.012]} />
            <meshStandardMaterial map={laptopTex} emissiveMap={laptopTex} emissive="#ffffff" emissiveIntensity={0.45} />
          </mesh>
        </group>
      </group>

      {/* Porcelain Whiteboard (bottom edge at 0.9m) + Pull-down Screen + Ceiling Projector */}
      <group position={[cx, 0, cl.frontWallZ]} rotation={[0, frontRotY, 0]}>
        <mesh position={[0, UNI_BUILDING.whiteboardBottomY + 0.72, 0.04]}>
          <boxGeometry args={[4.4, 1.44, 0.04]} />
          <meshStandardMaterial map={wbTex} roughness={0.35} />
        </mesh>
        <mesh position={[0, UNI_BUILDING.whiteboardBottomY, 0.08]} material={legMat}>
          <boxGeometry args={[4.45, 0.04, 0.1]} />
        </mesh>
        <mesh position={[1.4, 2.1, 0.14]}>
          <boxGeometry args={[2.1, 1.35, 0.03]} />
          <meshStandardMaterial color="#c9cdd3" roughness={0.85} />
        </mesh>
      </group>
      <mesh position={[cx + 1.4, room.ceilingHeight - 0.35, cl.facingNorth ? cl.frontWallZ + 4.4 : cl.frontWallZ - 4.4]} material={legMat}>
        <boxGeometry args={[0.36, 0.14, 0.42]} />
      </mesh>

      {/* Bulletin Board, Analog Clock synced to timeOfDay & Fire Extinguisher */}
      <mesh position={[room.bounds.xMin + 0.18, 1.6, cl.teacherZ + wallDir * 2.5]} rotation={[0, Math.PI / 2, 0]}>
        <boxGeometry args={[1.6, 1.1, 0.04]} />
        <meshStandardMaterial map={bullTex} roughness={0.85} />
      </mesh>
      <CampusWallClock position={[cx - 3.6, 2.45, cl.frontWallZ + 0.04 * wallDir]} rotation={[0, frontRotY, 0]} />
      <FireExtinguisherMount position={[room.bounds.xMax - 0.65, 0, room.bounds.zMin < 0 ? -2.38 : 2.38]} rotation={[0, cl.facingNorth ? Math.PI : 0, 0]} />
    </group>
  );
}

/** Seminar Room with oval/U-shaped conference table, 12 ergonomic chairs, wall monitor, small whiteboard & window daylight. */
export function SeminarRoomFactory({ room }: { room: RoomConfig }) {
  const cx = (room.bounds.xMin + room.bounds.xMax) * 0.5;
  const cz = (room.bounds.zMin + room.bounds.zMax) * 0.5;
  const monTex = useMemo(() => getCampusMonitorTexture('lms', room.shortCode), [room.shortCode]);
  const wbTex = useMemo(() => getWhiteboardContentTexture('seminar', 7), []);
  const chairs = useMemo(
    () =>
      Array.from({ length: 12 }, (_, i) => {
        const ang = (i / 12) * Math.PI * 2;
        const sx = cx + Math.cos(ang) * 2.85;
        const sz = cz + Math.sin(ang) * 2.05;
        return { x: sx, y: 0, z: sz, yaw: Math.atan2(cx - sx, cz - sz) };
      }),
    [cx, cz],
  );
  const backWallZ = room.bounds.zMin < 0 ? room.bounds.zMin + 0.18 : room.bounds.zMax - 0.18;
  const backRotY = room.bounds.zMin < 0 ? 0 : Math.PI;

  return (
    <group>
      <mesh position={[cx, UNI_BUILDING.deskHeight, cz]} castShadow receiveShadow>
        <boxGeometry args={[4.4, 0.06, 2.8]} />
        <meshStandardMaterial color="#6d4c35" roughness={0.44} />
      </mesh>
      <mesh position={[cx, 0.37, cz]}>
        <boxGeometry args={[2.8, 0.72, 1.4]} />
        <meshStandardMaterial color="#1f2937" roughness={0.5} metalness={0.4} />
      </mesh>
      <InstancedStudentChairs placements={chairs} seatColor="#263850" />

      {/* Wall-mounted conference display + whiteboard */}
      <group position={[room.bounds.xMin + 0.18, 0, cz]} rotation={[0, Math.PI / 2, 0]}>
        <mesh position={[0, 1.85, 0.04]}>
          <boxGeometry args={[2.2, 1.25, 0.06]} />
          <meshStandardMaterial color="#111827" roughness={0.35} metalness={0.4} />
        </mesh>
        <mesh position={[0, 1.85, 0.08]}>
          <planeGeometry args={[2.04, 1.12]} />
          <meshStandardMaterial map={monTex} emissiveMap={monTex} emissive="#ffffff" emissiveIntensity={0.42} />
        </mesh>
      </group>
      <mesh position={[cx, 1.65, backWallZ]} rotation={[0, backRotY, 0]}>
        <boxGeometry args={[3.2, 1.35, 0.04]} />
        <meshStandardMaterial map={wbTex} roughness={0.38} />
      </mesh>
      <Plant position={[room.bounds.xMax - 0.9, 0, room.bounds.zMin + 0.9]} scale={0.8} />
    </group>
  );
}

/** University Library with instanced bookshelf books, oak reading tables, task lamps, study carrels & checkout desk. */
export function LibraryFactory({ room, showDetails }: { room: RoomConfig; showDetails: boolean }) {
  const cx = (room.bounds.xMin + room.bounds.xMax) * 0.5;
  const cz = (room.bounds.zMin + room.bounds.zMax) * 0.5;
  const spanW = room.bounds.xMax - room.bounds.xMin;
  const shelfXs = useMemo(() => (spanW > 24 ? [cx - 8, cx - 2, cx + 4] : [cx - 4.5, cx + 4.5]), [spanW, cx]);
  const monTex = useMemo(() => getCampusMonitorTexture('library', 'CATALOG'), []);

  // Instanced library books across all shelves (hundreds of varied books in 1 draw call)
  const booksRef = useRef<THREE.InstancedMesh>(null);
  const bookSpecs = useMemo(() => {
    const r = rng(Math.abs(Math.round(cx * 17)) + 11);
    const out: { x: number; y: number; z: number; sx: number; sy: number; sz: number; color: string }[] = [];
    shelfXs.forEach((sx) => {
      for (let shelfIdx = 0; shelfIdx < 5; shelfIdx++) {
        const yBase = 0.18 + shelfIdx * 0.44;
        for (const zSide of [-0.14, 0.14]) {
          let cursor = -1.3;
          while (cursor < 1.25) {
            const bw = 0.032 + r() * 0.04;
            const bh = 0.22 + r() * 0.12;
            if (r() > 0.1) {
              out.push({
                x: sx + cursor,
                y: yBase + bh * 0.5,
                z: cz - 1.5 + zSide,
                sx: bw,
                sy: bh,
                sz: 0.18,
                color: BOOK_COLORS[Math.floor(r() * BOOK_COLORS.length)],
              });
            }
            cursor += bw + 0.008;
          }
        }
      }
    });
    return out;
  }, [shelfXs, cx, cz]);

  const bookGeo = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  const bookMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.72 }), []);
  const woodMat = useMemo(
    () => getSharedUniMat('ulib-wood', () => new THREE.MeshStandardMaterial({ color: '#583b27', roughness: 0.52 })),
    [],
  );

  useLayoutEffect(() => {
    const m = booksRef.current;
    if (!m) return;
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();
    bookSpecs.forEach((b, i) => {
      dummy.position.set(b.x, b.y, b.z);
      dummy.scale.set(b.sx, b.sy, b.sz);
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
      col.set(b.color);
      m.setColorAt(i, col);
    });
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, [bookSpecs]);

  useEffect(() => () => { bookGeo.dispose(); bookMat.dispose(); }, [bookGeo, bookMat]);

  const studyChairs = useMemo(
    () =>
      shelfXs.flatMap((tx) =>
        [-0.7, 0.7].map((side) => ({
          x: tx + side,
          y: 0,
          z: cz + 2.85,
          yaw: Math.PI,
        })),
      ),
    [shelfXs, cz],
  );

  return (
    <group>
      {/* Floor-to-ceiling oak book stacks */}
      {shelfXs.map((sx) => (
        <group key={`stack-${sx}`} position={[sx, 0, cz - 1.5]}>
          <mesh position={[0, 1.28, 0]} material={woodMat} castShadow receiveShadow>
            <boxGeometry args={[2.9, 2.55, 0.56]} />
          </mesh>
          {[0.18, 0.62, 1.06, 1.5, 1.94, 2.38].map((sy) => (
            <mesh key={sy} position={[0, sy, 0]} material={woodMat}>
              <boxGeometry args={[2.86, 0.03, 0.58]} />
            </mesh>
          ))}
        </group>
      ))}
      {showDetails && (
        <instancedMesh ref={booksRef} args={[bookGeo, bookMat, bookSpecs.length]} frustumCulled={false} />
      )}

      {/* Reading Tables with Green-Glass Task Lamps */}
      {shelfXs.map((sx, idx) => (
        <group key={`rtbl-${idx}`} position={[sx, 0, cz + 2.1]}>
          <mesh position={[0, UNI_BUILDING.deskHeight, 0]} material={woodMat} castShadow receiveShadow>
            <boxGeometry args={[2.6, 0.05, 1.05]} />
          </mesh>
          <mesh position={[0, UNI_BUILDING.deskHeight + 0.22, 0]}>
            <cylinderGeometry args={[0.02, 0.03, 0.42, 8]} />
            <meshStandardMaterial color="#b48a34" metalness={0.8} roughness={0.3} />
          </mesh>
          <mesh position={[0, UNI_BUILDING.deskHeight + 0.42, 0]}>
            <cylinderGeometry args={[0.08, 0.14, 0.1, 10]} />
            <meshStandardMaterial color="#065f46" emissive="#fcd34d" emissiveIntensity={0.45} roughness={0.25} />
          </mesh>
        </group>
      ))}

      {/* North Wall Study Carrels */}
      {[-3.2, 0, 3.2].map((ox) => (
        <group key={`carrel-${ox}`} position={[room.bounds.xMax - 2.4, 0, room.bounds.zMin + 1.2 + ox * 0.4]}>
          <mesh position={[0, 0.75, 0]} material={woodMat}>
            <boxGeometry args={[0.95, 0.04, 0.7]} />
          </mesh>
          <mesh position={[0, 1.02, -0.34]} material={woodMat}>
            <boxGeometry args={[0.95, 0.56, 0.03]} />
          </mesh>
        </group>
      ))}

      {/* Library Circulation Desk & Book Return Slot */}
      <group position={[room.bounds.xMax - 2.6, 0, cz + 3.6]}>
        <mesh position={[0, 0.48, 0]} material={woodMat} castShadow>
          <boxGeometry args={[2.8, 0.96, 0.85]} />
        </mesh>
        <Monitor screen={monTex} position={[-0.4, 0.98, 0]} rotation={[0, -0.25, 0]} w={0.54} h={0.34} />
        <mesh position={[1.0, 0.5, 0]}>
          <boxGeometry args={[0.55, 0.98, 0.65]} />
          <meshStandardMaterial color="#27272a" roughness={0.5} />
        </mesh>
        <mesh position={[1.0, 0.82, -0.33]}>
          <boxGeometry args={[0.36, 0.06, 0.02]} />
          <meshStandardMaterial color="#d4af37" metalness={0.85} />
        </mesh>
      </group>

      <InstancedStudentChairs placements={studyChairs} seatColor="#2a4a3f" />
    </group>
  );
}

/** Realistic Faculty Office with docked LMS UI monitor, bookshelf, mug/papers/jacket, plant, window & nameplate. */
export function FacultyOfficeFactory({ room, showDetails }: { room: RoomConfig; showDetails: boolean }) {
  const cx = (room.bounds.xMin + room.bounds.xMax) * 0.5;
  const cz = (room.bounds.zMin + room.bounds.zMax) * 0.5;
  const monTex = useMemo(
    () => getCampusMonitorTexture('faculty', room.facultyName ?? room.shortCode),
    [room.facultyName, room.shortCode],
  );
  const plaqueTex = useMemo(
    () => getRoomPlaqueTexture(`${room.facultyName ?? 'Dr. Faculty'}, ${room.department ?? 'Campus'}`),
    [room.facultyName, room.department],
  );

  return (
    <group>
      {/* Solid Timber Faculty Desk resting directly on floor */}
      <mesh position={[cx, UNI_BUILDING.deskHeight, cz - 1.5]} castShadow receiveShadow>
        <boxGeometry args={[1.75, 0.055, 0.84]} />
        <meshStandardMaterial color="#583c27" roughness={0.46} />
      </mesh>
      {[-0.78, 0.78].map((lx) => (
        <mesh key={lx} position={[cx + lx, UNI_BUILDING.deskHeight * 0.5, cz - 1.5]}>
          <boxGeometry args={[0.06, UNI_BUILDING.deskHeight, 0.76]} />
          <meshStandardMaterial color="#27272a" metalness={0.5} roughness={0.4} />
        </mesh>
      ))}
      <Monitor screen={monTex} position={[cx - 0.15, UNI_BUILDING.deskHeight + 0.03, cz - 1.72]} rotation={[0, 0, 0]} w={0.62} h={0.36} />
      <InstancedStudentChairs placements={[{ x: cx, y: 0, z: cz - 0.62, yaw: Math.PI }]} seatColor="#334155" />

      {/* Personal Office Items: Coffee mug, paper stack, jacket on hook */}
      {showDetails && (
        <group>
          <mesh position={[cx + 0.45, UNI_BUILDING.deskHeight + 0.08, cz - 1.38]}>
            <cylinderGeometry args={[0.042, 0.038, 0.1, 10]} />
            <meshStandardMaterial color="#7f1d1d" roughness={0.35} />
          </mesh>
          <mesh position={[cx - 0.56, UNI_BUILDING.deskHeight + 0.05, cz - 1.42]}>
            <boxGeometry args={[0.24, 0.04, 0.3]} />
            <meshStandardMaterial color="#dcd9cf" roughness={0.88} />
          </mesh>
          <mesh position={[room.bounds.xMax - 0.18, 1.48, cz]}>
            <boxGeometry args={[0.14, 0.75, 0.42]} />
            <meshStandardMaterial color="#1e293b" roughness={0.85} />
          </mesh>
        </group>
      )}

      {/* Faculty Bookshelf + Potted Plant + Door Nameplate */}
      <mesh position={[room.bounds.xMin + 0.45, 1.15, cz]} castShadow>
        <boxGeometry args={[0.45, 2.3, 2.1]} />
        <meshStandardMaterial color="#4e3524" roughness={0.58} />
      </mesh>
      <Plant position={[room.bounds.xMax - 0.85, 0, room.bounds.zMin + 0.9]} scale={0.75} />
      <mesh position={[cx + 0.95, 1.55, room.bounds.zMax + 0.15]}>
        <planeGeometry args={[0.68, 0.18]} />
        <meshStandardMaterial map={plaqueTex} roughness={0.45} />
      </mesh>
    </group>
  );
}

export function CafeteriaFactory({ room }: { room: RoomConfig }) {
  const cx = (room.bounds.xMin + room.bounds.xMax) * 0.5;
  const menuTex = useMemo(() => getCampusMenuTexture(), []);
  const tblPos: [number, number][] = [
    [cx - 4.5, -7.2],
    [cx, -7.2],
    [cx + 4.5, -7.2],
  ];
  const stools = useMemo(
    () => tblPos.map(([tx, tz]) => ({ x: tx, y: 0, z: tz + 0.95, yaw: Math.PI })),
    [cx],
  );

  return (
    <group>
      {/* Service Counter & Overhead Menu Board */}
      <mesh position={[cx + 4.6, 0.54, -12.6]} castShadow receiveShadow>
        <boxGeometry args={[6.0, 1.08, 1.1]} />
        <meshStandardMaterial color="#3b2b20" roughness={0.5} />
      </mesh>
      <mesh position={[cx + 4.6, 2.4, -14.78]}>
        <planeGeometry args={[4.4, 1.3]} />
        <meshStandardMaterial map={menuTex} emissiveMap={menuTex} emissive="#ffffff" emissiveIntensity={0.45} />
      </mesh>

      {/* Bank of Campus Vending Machines */}
      {[-7.5, -5.8, -4.1].map((vx, i) => (
        <group key={vx} position={[cx + vx, 0, -13.9]}>
          <mesh position={[0, 1.02, 0]} castShadow>
            <boxGeometry args={[1.05, 2.04, 0.85]} />
            <meshStandardMaterial color={i === 1 ? '#7f1d1d' : '#1e293b'} roughness={0.38} metalness={0.35} />
          </mesh>
          <mesh position={[0, 1.15, 0.44]}>
            <planeGeometry args={[0.78, 1.18]} />
            <meshStandardMaterial color="#0f172a" emissive={i === 1 ? '#fca5a5' : '#bae6fd'} emissiveIntensity={0.35} />
          </mesh>
        </group>
      ))}

      {/* Bistro Cafe Tables */}
      {tblPos.map(([tx, tz], i) => (
        <group key={`btbl-${i}`} position={[tx, 0, tz]}>
          <mesh position={[0, 0.74, 0]} castShadow>
            <cylinderGeometry args={[0.62, 0.62, 0.04, 18]} />
            <meshStandardMaterial color="#b49a78" roughness={0.45} />
          </mesh>
          <mesh position={[0, 0.37, 0]}>
            <cylinderGeometry args={[0.045, 0.06, 0.72, 10]} />
            <meshStandardMaterial color="#1f2937" metalness={0.65} />
          </mesh>
        </group>
      ))}
      <InstancedStudentChairs placements={stools} seatColor="#78350f" />
    </group>
  );
}

export function RestroomFactory({ room }: { room: RoomConfig }) {
  const cx = (room.bounds.xMin + room.bounds.xMax) * 0.5;
  const cz = (room.bounds.zMin + room.bounds.zMax) * 0.5;
  return (
    <group>
      {/* Phenolic Stall Partitions */}
      {[-3.2, -1.6, 0, 1.6].map((ox) => (
        <mesh key={ox} position={[cx + ox, 1.05, room.bounds.zMax - 1.25]}>
          <boxGeometry args={[0.05, 1.9, 1.9]} />
          <meshStandardMaterial color="#4b5563" roughness={0.45} />
        </mesh>
      ))}
      {/* Vanity Counter, Porcelain Sinks, Mirrors & Hand Dryers */}
      <mesh position={[room.bounds.xMin + 0.7, 0.84, cz - 1.0]} castShadow>
        <boxGeometry args={[0.75, 0.1, 4.2]} />
        <meshStandardMaterial color="#9ca3af" roughness={0.32} />
      </mesh>
      {[-1.3, 0, 1.3].map((sz) => (
        <group key={sz} position={[room.bounds.xMin + 0.68, 0, cz - 1.0 + sz]}>
          <mesh position={[0, 0.89, 0]}>
            <cylinderGeometry args={[0.24, 0.18, 0.08, 12]} />
            <meshStandardMaterial color="#d4d7dc" roughness={0.2} />
          </mesh>
          <mesh position={[-0.45, 1.48, 0]} rotation={[0, Math.PI / 2, 0]}>
            <planeGeometry args={[0.9, 1.05]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.88} roughness={0.08} />
          </mesh>
        </group>
      ))}
      {/* Wall-mounted Hand Dryer & Sanitary Bin */}
      <mesh position={[room.bounds.xMin + 0.3, 1.25, cz + 2.1]}>
        <boxGeometry args={[0.2, 0.28, 0.26]} />
        <meshStandardMaterial color="#d1d5db" metalness={0.7} roughness={0.25} />
      </mesh>
      <mesh position={[room.bounds.xMin + 0.45, 0.28, cz + 2.1]}>
        <cylinderGeometry args={[0.16, 0.14, 0.54, 10]} />
        <meshStandardMaterial color="#374151" metalness={0.5} />
      </mesh>
    </group>
  );
}

export function LobbyFactory({ room }: { room: RoomConfig }) {
  const cx = (room.bounds.xMin + room.bounds.xMax) * 0.5;
  const monTex = useMemo(() => getCampusMonitorTexture('directory', 'RECEPTION & SCHEDULE'), []);
  const bullTex = useMemo(() => getBulletinBoardTexture(9), []);
  const mapTex = useMemo(() => getCampusMonitorTexture('directory', 'CAMPUS MAP'), []);

  return (
    <group>
      {/* Heavy-duty Entrance Floor Mat inside South Doors */}
      <mesh position={[cx, 0.015, 13.7]} receiveShadow>
        <boxGeometry args={[4.4, 0.02, 2.1]} />
        <meshStandardMaterial color="#27292e" roughness={0.95} />
      </mesh>

      {/* Timber & Brushed Brass Reception Counter */}
      <group position={[cx + 4.8, 0, 7.4]}>
        <mesh position={[0, 0.54, 0]} castShadow receiveShadow>
          <boxGeometry args={[4.4, 1.08, 1.1]} />
          <meshStandardMaterial color="#4a3322" roughness={0.46} />
        </mesh>
        <mesh position={[0, 1.09, 0]}>
          <boxGeometry args={[4.5, 0.05, 1.2]} />
          <meshStandardMaterial color="#c4b8a6" roughness={0.3} />
        </mesh>
        <mesh position={[0, 0.1, 0.56]}>
          <boxGeometry args={[4.2, 0.06, 0.02]} />
          <meshStandardMaterial color="#d4af37" metalness={0.85} />
        </mesh>
        <Monitor screen={monTex} position={[-0.6, 1.12, -0.1]} rotation={[0, Math.PI, 0]} />
      </group>

      {/* Campus Map Directory Pedestal */}
      <group position={[cx - 5.2, 0, 7.4]}>
        <mesh position={[0, 0.72, 0]} castShadow>
          <boxGeometry args={[1.35, 1.44, 0.65]} />
          <meshStandardMaterial color="#1f2937" metalness={0.45} roughness={0.35} />
        </mesh>
        <mesh position={[0, 1.38, 0.34]}>
          <planeGeometry args={[1.15, 0.72]} />
          <meshStandardMaterial map={mapTex} emissiveMap={mapTex} emissive="#ffffff" emissiveIntensity={0.45} />
        </mesh>
      </group>

      {/* Notice Board & Events Display + Waiting Benches + Plants */}
      <mesh position={[-9.78, 1.7, 7.6]} rotation={[0, Math.PI / 2, 0]}>
        <boxGeometry args={[2.2, 1.4, 0.06]} />
        <meshStandardMaterial map={bullTex} roughness={0.82} />
      </mesh>
      {[
        { x: -5.2, ry: Math.PI / 2 },
        { x: 5.2, ry: -Math.PI / 2 },
      ].map((b) => (
        <mesh key={b.x} position={[cx + b.x, 0.24, 10.6]} rotation={[0, b.ry, 0]} castShadow>
          <boxGeometry args={[2.4, 0.44, 0.68]} />
          <meshStandardMaterial color="#60442f" roughness={0.55} />
        </mesh>
      ))}
      <Plant position={[-7.8, 0, 13.6]} scale={0.9} />
      <Plant position={[7.8, 0, 13.6]} scale={0.9} />
    </group>
  );
}
