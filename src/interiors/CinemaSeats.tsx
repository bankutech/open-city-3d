import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { useGameStore } from '../store/useGameStore';
import { CINEMA_OCCUPIED_PATRONS, CINEMA_ROWS } from './cinemaLayout';
import { CinemaSnackCombo } from './furniture';

interface SeatPlacement {
  x: number;
  y: number;
  z: number;
  rowIndex: number;
  colIndex: number;
  vip: boolean;
  aisleSide: 'left' | 'right' | null;
}

const RED_UPHOLSTERY_SHADES = ['#94202c', '#9e1c30', '#a62639', '#8c1b29', '#992033'] as const;
const VIP_UPHOLSTERY_SHADES = ['#7a182d', '#861b34', '#6d1527'] as const;

function composeLocal(
  baseX: number,
  baseY: number,
  baseZ: number,
  lx: number,
  ly: number,
  lz: number,
  rx = 0,
  ry = Math.PI,
  rz = 0,
) {
  // Seat faces -Z (ry = Math.PI), so local X and Z negate in world space
  const cos = Math.cos(ry);
  const sin = Math.sin(ry);
  const wx = baseX + lx * cos + lz * sin;
  const wz = baseZ - lx * sin + lz * cos;
  const pos = new THREE.Vector3(wx, baseY + ly, wz);
  const quat = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz));
  const scale = new THREE.Vector3(1, 1, 1);
  return new THREE.Matrix4().compose(pos, quat, scale);
}

/**
 * Renders all 106 cinema seats (96 contoured standard seats + 10 VIP luxury recliners),
 * 14 seated audience patrons, seat-selection highlight indicator, and player snack tray
 * using InstancedMesh batches to keep draw calls minimal.
 */
export function CinemaSeats({ castShadows }: { castShadows: boolean }) {
  const activePrompt = useGameStore((s) => s.activePrompt);
  const seatedLabel = useGameStore((s) => s.seatedLabel);
  const cinemaHasSnacks = useGameStore((s) => s.cinemaHasSnacks);

  const { stdSeats, vipSeats, aisleLedSeats } = useMemo(() => {
    const std: SeatPlacement[] = [];
    const vip: SeatPlacement[] = [];
    const leds: SeatPlacement[] = [];

    for (const row of CINEMA_ROWS) {
      row.seatXs.forEach((x, col) => {
        // Columns bordering center aisle (col 5, 6 in 12-seat row) and side aisles (col 1, 2, 9, 10)
        let aisleSide: 'left' | 'right' | null = null;
        if (!row.vip) {
          if (col === 2 || col === 6 || col === 10) aisleSide = 'left';
          else if (col === 1 || col === 5 || col === 9) aisleSide = 'right';
        }
        const entry: SeatPlacement = {
          x,
          y: row.y,
          z: row.seatZ,
          rowIndex: row.index,
          colIndex: col,
          vip: row.vip,
          aisleSide,
        };
        if (row.vip) vip.push(entry);
        else std.push(entry);
        if (aisleSide) leds.push(entry);
      });
    }
    return { stdSeats: std, vipSeats: vip, aisleLedSeats: leds };
  }, []);

  // Shared geometries & materials for standard seats (6 instanced draw calls total)
  const stdGeos = useMemo(
    () => ({
      cushion: new RoundedBoxGeometry(0.56, 0.13, 0.56, 3, 0.045),
      backrest: new RoundedBoxGeometry(0.54, 0.78, 0.12, 3, 0.05),
      headrest: new RoundedBoxGeometry(0.46, 0.2, 0.14, 3, 0.055),
      shell: new RoundedBoxGeometry(0.58, 0.84, 0.055, 2, 0.025),
      frame: new THREE.BoxGeometry(0.06, 0.54, 0.34),
      armrest: new RoundedBoxGeometry(0.085, 0.065, 0.46, 2, 0.025),
      cupholder: new THREE.CylinderGeometry(0.055, 0.046, 0.08, 12),
      aisleCap: new THREE.BoxGeometry(0.025, 0.12, 0.08),
    }),
    [],
  );

  // Shared geometries for VIP Balcony Recliners (5 instanced draw calls total)
  const vipGeos = useMemo(
    () => ({
      plinth: new RoundedBoxGeometry(0.94, 0.26, 0.78, 2, 0.04),
      cushion: new RoundedBoxGeometry(0.74, 0.18, 0.64, 3, 0.06),
      footrest: new RoundedBoxGeometry(0.66, 0.1, 0.36, 3, 0.04),
      backrest: new RoundedBoxGeometry(0.76, 0.94, 0.18, 3, 0.06),
      headrest: new RoundedBoxGeometry(0.58, 0.24, 0.16, 3, 0.06),
      armrest: new RoundedBoxGeometry(0.16, 0.36, 0.68, 3, 0.04),
      cupRing: new THREE.TorusGeometry(0.052, 0.009, 8, 16),
    }),
    [],
  );

  // Consistent luxury velvet-leather tone across standard & VIP rows with subtle rim sheen contrast
  const mats = useMemo(
    () => ({
      upholstery: new THREE.MeshPhysicalMaterial({
        color: '#ffffff',
        roughness: 0.56,
        metalness: 0.08,
        sheen: 0.4,
        sheenRoughness: 0.54,
        sheenColor: new THREE.Color('#fda4af'),
        clearcoat: 0.14,
        clearcoatRoughness: 0.4,
        envMapIntensity: 1.45,
      }),
      vipUpholstery: new THREE.MeshPhysicalMaterial({
        color: '#ffffff',
        roughness: 0.54,
        metalness: 0.08,
        sheen: 0.42,
        sheenRoughness: 0.52,
        sheenColor: new THREE.Color('#fda4af'),
        clearcoat: 0.16,
        clearcoatRoughness: 0.38,
        envMapIntensity: 1.45,
      }),
      darkMetal: new THREE.MeshStandardMaterial({
        color: '#22232e',
        roughness: 0.34,
        metalness: 0.52,
        envMapIntensity: 1.25,
      }),
      armLeather: new THREE.MeshStandardMaterial({ color: '#281d26', roughness: 0.4, metalness: 0.18 }),
      vipPillow: new THREE.MeshPhysicalMaterial({
        color: '#9f1239',
        roughness: 0.52,
        metalness: 0.08,
        sheen: 0.35,
        sheenColor: new THREE.Color('#fda4af'),
      }),
      aisleGlow: new THREE.MeshStandardMaterial({
        color: '#fbbf24',
        emissive: '#fbbf24',
        emissiveIntensity: 0.65,
      }),
      cupGlow: new THREE.MeshStandardMaterial({
        color: '#fbbf24',
        emissive: '#f59e0b',
        emissiveIntensity: 0.9,
      }),
    }),
    [],
  );

  useEffect(() => {
    return () => {
      Object.values(stdGeos).forEach((g) => g.dispose());
      Object.values(vipGeos).forEach((g) => g.dispose());
      Object.values(mats).forEach((m) => m.dispose());
    };
  }, [stdGeos, vipGeos, mats]);

  // Standard seat instanced refs
  const stdCushionRef = useRef<THREE.InstancedMesh>(null);
  const stdBackRef = useRef<THREE.InstancedMesh>(null);
  const stdHeadRef = useRef<THREE.InstancedMesh>(null);
  const stdShellRef = useRef<THREE.InstancedMesh>(null);
  const stdFrameRef = useRef<THREE.InstancedMesh>(null);
  const stdArmRef = useRef<THREE.InstancedMesh>(null);
  const stdCupRef = useRef<THREE.InstancedMesh>(null);
  const aisleLedRef = useRef<THREE.InstancedMesh>(null);

  // VIP seat instanced refs
  const vipPlinthRef = useRef<THREE.InstancedMesh>(null);
  const vipCushionRef = useRef<THREE.InstancedMesh>(null);
  const vipFootRef = useRef<THREE.InstancedMesh>(null);
  const vipBackRef = useRef<THREE.InstancedMesh>(null);
  const vipHeadRef = useRef<THREE.InstancedMesh>(null);
  const vipArmRef = useRef<THREE.InstancedMesh>(null);
  const vipCupRef = useRef<THREE.InstancedMesh>(null);

  useLayoutEffect(() => {
    const color = new THREE.Color();

    stdSeats.forEach((s, i) => {
      const shade = RED_UPHOLSTERY_SHADES[(s.rowIndex * 7 + s.colIndex * 3) % RED_UPHOLSTERY_SHADES.length];
      color.set(shade);

      stdCushionRef.current?.setMatrixAt(i, composeLocal(s.x, s.y, s.z, 0, 0.45, 0.03));
      stdCushionRef.current?.setColorAt(i, color);

      stdBackRef.current?.setMatrixAt(i, composeLocal(s.x, s.y, s.z, 0, 0.92, -0.23, -0.1));
      stdBackRef.current?.setColorAt(i, color);

      stdHeadRef.current?.setMatrixAt(i, composeLocal(s.x, s.y, s.z, 0, 1.24, -0.24, -0.1));
      stdHeadRef.current?.setColorAt(i, color);

      stdShellRef.current?.setMatrixAt(i, composeLocal(s.x, s.y, s.z, 0, 0.92, -0.29, -0.1));
      stdCupRef.current?.setMatrixAt(i, composeLocal(s.x, s.y, s.z, 0.31, 0.61, 0.25));

      // Two legs and two armrests per seat
      stdFrameRef.current?.setMatrixAt(i * 2, composeLocal(s.x, s.y, s.z, -0.29, 0.27, 0.02));
      stdFrameRef.current?.setMatrixAt(i * 2 + 1, composeLocal(s.x, s.y, s.z, 0.29, 0.27, 0.02));

      stdArmRef.current?.setMatrixAt(i * 2, composeLocal(s.x, s.y, s.z, -0.31, 0.62, 0.02));
      stdArmRef.current?.setMatrixAt(i * 2 + 1, composeLocal(s.x, s.y, s.z, 0.31, 0.62, 0.02));
    });

    aisleLedSeats.forEach((s, i) => {
      const lx = s.aisleSide === 'left' ? -0.34 : 0.34;
      aisleLedRef.current?.setMatrixAt(i, composeLocal(s.x, s.y, s.z, lx, 0.34, 0.18));
    });

    vipSeats.forEach((s, i) => {
      const shade = VIP_UPHOLSTERY_SHADES[(s.colIndex * 5) % VIP_UPHOLSTERY_SHADES.length];
      color.set(shade);

      vipPlinthRef.current?.setMatrixAt(i, composeLocal(s.x, s.y, s.z, 0, 0.13, 0));
      vipCushionRef.current?.setMatrixAt(i, composeLocal(s.x, s.y, s.z, 0, 0.38, 0.05));
      vipCushionRef.current?.setColorAt(i, color);

      vipFootRef.current?.setMatrixAt(i, composeLocal(s.x, s.y, s.z, 0, 0.24, 0.44, 0.52));
      vipFootRef.current?.setColorAt(i, color);

      vipBackRef.current?.setMatrixAt(i, composeLocal(s.x, s.y, s.z, 0, 0.88, -0.27, -0.16));
      vipBackRef.current?.setColorAt(i, color);

      vipHeadRef.current?.setMatrixAt(i, composeLocal(s.x, s.y, s.z, 0, 1.24, -0.29, -0.16));

      vipArmRef.current?.setMatrixAt(i * 2, composeLocal(s.x, s.y, s.z, -0.44, 0.46, 0.02));
      vipArmRef.current?.setMatrixAt(i * 2 + 1, composeLocal(s.x, s.y, s.z, 0.44, 0.46, 0.02));

      vipCupRef.current?.setMatrixAt(i * 2, composeLocal(s.x, s.y, s.z, -0.44, 0.65, 0.24, Math.PI / 2));
      vipCupRef.current?.setMatrixAt(i * 2 + 1, composeLocal(s.x, s.y, s.z, 0.44, 0.65, 0.24, Math.PI / 2));
    });

    const allMeshes = [
      stdCushionRef.current,
      stdBackRef.current,
      stdHeadRef.current,
      stdShellRef.current,
      stdFrameRef.current,
      stdArmRef.current,
      stdCupRef.current,
      aisleLedRef.current,
      vipPlinthRef.current,
      vipCushionRef.current,
      vipFootRef.current,
      vipBackRef.current,
      vipHeadRef.current,
      vipArmRef.current,
      vipCupRef.current,
    ];
    for (const m of allMeshes) {
      if (!m) continue;
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
  }, [stdSeats, vipSeats, aisleLedSeats]);

  // Seat-selection highlight ring when player stands near an empty seat
  const hoveredSeat = useMemo(() => {
    if (activePrompt?.actionType !== 'sit-seat' || !activePrompt.targetId.startsWith('cinema-')) return null;
    const parts = activePrompt.targetId.split('-');
    const r = Number(parts[1]);
    const c = Number(parts[2]);
    const row = CINEMA_ROWS[r];
    if (!row || !Number.isFinite(c) || row.seatXs[c] === undefined) return null;
    return { x: row.seatXs[c], y: row.y, z: row.seatZ, vip: row.vip };
  }, [activePrompt]);

  // Player's active seated snack combo placement
  const playerSeatedPos = useMemo(() => {
    if (!cinemaHasSnacks || !seatedLabel) return null;
    for (const row of CINEMA_ROWS) {
      for (let col = 0; col < row.seatXs.length; col++) {
        const expected = row.vip
          ? `VIP RECLINER ${row.label.replace('VIP ', '')}-${col + 1}`
          : `CINEMA ${row.label}-${col + 1}`;
        if (expected === seatedLabel) {
          return { x: row.seatXs[col], y: row.y, z: row.seatZ, vip: row.vip };
        }
      }
    }
    return null;
  }, [cinemaHasSnacks, seatedLabel]);

  const hoverRingRef = useRef<THREE.Mesh>(null);
  useFrame((state) => {
    if (hoverRingRef.current) {
      const pulse = 1 + Math.sin(state.clock.elapsedTime * 5) * 0.08;
      hoverRingRef.current.scale.set(pulse, pulse, 1);
    }
  });

  return (
    <group>
      {/* Standard Stadium Seats (Instanced) */}
      <instancedMesh
        ref={stdCushionRef}
        args={[stdGeos.cushion, mats.upholstery, stdSeats.length]}
        castShadow={castShadows}
        receiveShadow
        frustumCulled={false}
      />
      <instancedMesh
        ref={stdBackRef}
        args={[stdGeos.backrest, mats.upholstery, stdSeats.length]}
        castShadow={castShadows}
        frustumCulled={false}
      />
      <instancedMesh
        ref={stdHeadRef}
        args={[stdGeos.headrest, mats.upholstery, stdSeats.length]}
        frustumCulled={false}
      />
      <instancedMesh
        ref={stdShellRef}
        args={[stdGeos.shell, mats.darkMetal, stdSeats.length]}
        frustumCulled={false}
      />
      <instancedMesh
        ref={stdFrameRef}
        args={[stdGeos.frame, mats.darkMetal, stdSeats.length * 2]}
        frustumCulled={false}
      />
      <instancedMesh
        ref={stdArmRef}
        args={[stdGeos.armrest, mats.armLeather, stdSeats.length * 2]}
        frustumCulled={false}
      />
      <instancedMesh
        ref={stdCupRef}
        args={[stdGeos.cupholder, mats.darkMetal, stdSeats.length]}
        frustumCulled={false}
      />
      <instancedMesh
        ref={aisleLedRef}
        args={[stdGeos.aisleCap, mats.aisleGlow, aisleLedSeats.length]}
        frustumCulled={false}
      />

      {/* VIP Balcony Recliners (Instanced) */}
      <instancedMesh
        ref={vipPlinthRef}
        args={[vipGeos.plinth, mats.darkMetal, vipSeats.length]}
        receiveShadow
        frustumCulled={false}
      />
      <instancedMesh
        ref={vipCushionRef}
        args={[vipGeos.cushion, mats.vipUpholstery, vipSeats.length]}
        castShadow={castShadows}
        frustumCulled={false}
      />
      <instancedMesh
        ref={vipFootRef}
        args={[vipGeos.footrest, mats.vipUpholstery, vipSeats.length]}
        frustumCulled={false}
      />
      <instancedMesh
        ref={vipBackRef}
        args={[vipGeos.backrest, mats.vipUpholstery, vipSeats.length]}
        castShadow={castShadows}
        frustumCulled={false}
      />
      <instancedMesh
        ref={vipHeadRef}
        args={[vipGeos.headrest, mats.vipPillow, vipSeats.length]}
        frustumCulled={false}
      />
      <instancedMesh
        ref={vipArmRef}
        args={[vipGeos.armrest, mats.armLeather, vipSeats.length * 2]}
        frustumCulled={false}
      />
      <instancedMesh
        ref={vipCupRef}
        args={[vipGeos.cupRing, mats.cupGlow, vipSeats.length * 2]}
        frustumCulled={false}
      />

      {/* Audience Patrons watching the movie */}
      <CinemaPatrons />

      {/* Interactive Golden Seat-Selection Marker */}
      {hoveredSeat && (
        <group position={[hoveredSeat.x, hoveredSeat.y + 0.54, hoveredSeat.z]}>
          <mesh ref={hoverRingRef} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.32, 0.42, 24]} />
            <meshBasicMaterial color="#fbbf24" transparent opacity={0.85} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[0, 0.35, 0]}>
            <cylinderGeometry args={[0.26, 0.32, 0.65, 16, 1, true]} />
            <meshBasicMaterial
              color="#fbbf24"
              transparent
              opacity={0.14}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
        </group>
      )}

      {/* Player Popcorn & Drink Combo when seated with snacks */}
      {playerSeatedPos && (
        <group position={[playerSeatedPos.x, playerSeatedPos.y, playerSeatedPos.z]} rotation={[0, Math.PI, 0]}>
          <CinemaSnackCombo position={[playerSeatedPos.vip ? -0.44 : -0.31, 0.65, 0.08]} />
          <mesh position={[playerSeatedPos.vip ? 0.44 : 0.31, 0.72, 0.24]}>
            <cylinderGeometry args={[0.045, 0.036, 0.16, 12]} />
            <meshStandardMaterial color="#0284c7" roughness={0.4} />
          </mesh>
        </group>
      )}
    </group>
  );
}

function CinemaPatrons() {
  const headRefs = useRef<(THREE.Mesh | null)[]>([]);
  const patrons = useMemo(
    () =>
      CINEMA_OCCUPIED_PATRONS.map((p) => {
        const row = CINEMA_ROWS[p.row];
        const x = row.seatXs[p.col];
        return { ...p, x, y: row.y, z: row.seatZ };
      }),
    [],
  );

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    patrons.forEach((p, idx) => {
      const h = headRefs.current[idx];
      if (h) {
        h.rotation.y = p.headOffset + Math.sin(t * 0.55 + idx) * 0.06;
        h.rotation.x = -0.05 + Math.sin(t * 0.9 + idx) * 0.025;
      }
    });
  });

  return (
    <group>
      {patrons.map((p, idx) => (
        <group key={`patron-${idx}`} position={[p.x, p.y, p.z]} rotation={[0, Math.PI, 0]}>
          <mesh position={[0, 0.84, -0.08]}>
            <boxGeometry args={[0.36, 0.5, 0.2]} />
            <meshStandardMaterial color={p.jacket} roughness={0.78} />
          </mesh>
          <mesh position={[0, 0.96, 0.02]}>
            <boxGeometry args={[0.15, 0.24, 0.05]} />
            <meshStandardMaterial color={p.shirt} roughness={0.8} />
          </mesh>
          {[-0.1, 0.1].map((lx) => (
            <group key={lx}>
              <mesh position={[lx, 0.55, 0.14]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.06, 0.055, 0.34, 8]} />
                <meshStandardMaterial color="#1f2937" roughness={0.85} />
              </mesh>
              <mesh position={[lx, 0.3, 0.31]}>
                <cylinderGeometry args={[0.05, 0.045, 0.38, 8]} />
                <meshStandardMaterial color="#1f2937" roughness={0.85} />
              </mesh>
            </group>
          ))}
          <mesh
            ref={(el) => {
              headRefs.current[idx] = el;
            }}
            position={[0, 1.24, -0.06]}
          >
            <sphereGeometry args={[0.13, 12, 10]} />
            <meshStandardMaterial color="#e0b291" roughness={0.68} />
            <mesh position={[0, 0.04, -0.02]}>
              <sphereGeometry args={[0.136, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.58]} />
              <meshStandardMaterial color={p.hair} roughness={0.85} />
            </mesh>
          </mesh>
          {p.hasPopcorn && <CinemaSnackCombo position={[-0.31, 0.65, 0.12]} />}
        </group>
      ))}
    </group>
  );
}
