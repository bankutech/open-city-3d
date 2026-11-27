import { useEffect, useMemo, useRef, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { BuildingDestination } from '../config/destinations';
import { SIDEWALK_HEIGHT } from '../config/cityLayout';
import { useGameStore } from '../store/useGameStore';
import { liveHelicopterPose } from '../vehicles/liveMotion';
import { createArchitecturalBoxGeometry } from './architectureGeo';
import { DeveloperHelicopterMesh, HelipadPlatform } from './CityHelipad';
import { getCityTextures } from './textures';
import { SignBoard } from './SignBoard';

interface DreamHouseExteriorProps {
  dest: BuildingDestination;
  introPlaying: boolean;
  doorLeftRef: RefObject<THREE.Mesh | null>;
  doorRightRef: RefObject<THREE.Mesh | null>;
  ringRef: RefObject<THREE.Mesh | null>;
  doorBackWallZ: number;
  pavilionDepth: number;
}

export function DreamHouseExterior({
  dest,
  introPlaying,
  doorLeftRef,
  doorRightRef,
  ringRef,
  doorBackWallZ,
  pavilionDepth,
}: DreamHouseExteriorProps) {
  const textures = useMemo(() => getCityTextures(), []);
  const [ex, ez] = dest.entranceOffset;
  const facingYaw = Math.atan2(ex, ez);
  const parkedChopperRef = useRef<THREE.Group>(null);

  useFrame(() => {
    if (parkedChopperRef.current) {
      const store = useGameStore.getState();
      parkedChopperRef.current.visible = !(store.helicopterActive && liveHelicopterPose.origin === 'dreamhouse');
    }
  });

  const geos = useMemo(() => {
    const groundGlass = createArchitecturalBoxGeometry(30, 11.2, 52, 26, 20);
    const level2Glass = createArchitecturalBoxGeometry(54, 11.4, 48, 30, 22);
    const level3Glass = createArchitecturalBoxGeometry(42, 10.6, 40, 28, 20);
    return { groundGlass, level2Glass, level3Glass };
  }, []);

  useEffect(() => {
    return () => {
      geos.groundGlass.dispose();
      geos.level2Glass.dispose();
      geos.level3Glass.dispose();
    };
  }, [geos]);

  return (
    <group position={[dest.position[0], SIDEWALK_HEIGHT, dest.position[2]]}>
      {/* Base courtyard plinth & travertine estate terrace */}
      <mesh position={[0, 0.06, 0]} receiveShadow>
        <boxGeometry args={[78, 0.12, 78]} />
        <meshStandardMaterial color="#333c4a" roughness={0.65} />
      </mesh>
      <mesh position={[0, 0.22, 0]} receiveShadow>
        <boxGeometry args={[70, 0.22, 70]} />
        <meshStandardMaterial color="#b8afa0" roughness={0.55} />
      </mesh>

      {/* Covered glass arrival walkway linking smart entrance (z=44) to ground pavilion (z=28) */}
      <mesh position={[0, 0.36, 34]} receiveShadow>
        <boxGeometry args={[10.4, 0.12, 16]} />
        <meshStandardMaterial color="#d8cfc0" roughness={0.3} metalness={0.1} />
      </mesh>
      <mesh position={[0, 5.2, 34]} castShadow>
        <boxGeometry args={[11.2, 0.45, 16.4]} />
        <meshStandardMaterial color="#161f2c" metalness={0.75} roughness={0.28} />
      </mesh>
      {[-4.8, 4.8].map((wx) => (
        <mesh key={`walk-led-${wx}`} position={[wx, 4.92, 34]}>
          <boxGeometry args={[0.16, 0.08, 15.6]} />
          <meshStandardMaterial color="#22d3ee" emissive="#22d3ee" emissiveIntensity={1.1} />
        </mesh>
      ))}

      {/* Private West Garden & Reflecting Water Pool */}
      <group position={[-22, 0.32, 2]}>
        {/* Dark slate reflecting pool */}
        <mesh position={[1, 0.06, 16]} receiveShadow>
          <boxGeometry args={[14, 0.14, 18]} />
          <meshStandardMaterial color="#0f172a" roughness={0.22} metalness={0.35} />
        </mesh>
        <mesh position={[1, 0.15, 16]}>
          <boxGeometry args={[13.2, 0.04, 17.2]} />
          <meshStandardMaterial
            color="#0ea5e9"
            emissive="#0891b2"
            emissiveIntensity={0.45}
            roughness={0.08}
            metalness={0.3}
            transparent
            opacity={0.78}
          />
        </mesh>
        {/* Stepped garden planters & lush trees */}
        {[-18, -5, 7].map((gz, i) => (
          <group key={`garden-bed-${gz}`} position={[-6.5, 0, gz]}>
            <mesh position={[0, 0.35, 0]} castShadow receiveShadow>
              <boxGeometry args={[6.4, 0.7, 9.2]} />
              <meshStandardMaterial color="#4b5563" roughness={0.7} />
            </mesh>
            <mesh position={[0, 0.78, 0]}>
              <boxGeometry args={[5.6, 0.24, 8.4]} />
              <meshStandardMaterial color="#2c5930" roughness={0.9} />
            </mesh>
            <mesh position={[0, 2.2, -1.6]} castShadow>
              <cylinderGeometry args={[0.16, 0.24, 2.8, 7]} />
              <meshStandardMaterial color="#4e3928" roughness={0.9} />
            </mesh>
            <mesh position={[0, 4.0, -1.6]} castShadow>
              <icosahedronGeometry args={[1.9 + (i % 2) * 0.25, 1]} />
              <meshStandardMaterial color="#346c38" roughness={0.85} />
            </mesh>
            <mesh position={[0.4, 1.5, 2.2]} castShadow>
              <icosahedronGeometry args={[1.05, 1]} />
              <meshStandardMaterial color="#2f6635" roughness={0.88} />
            </mesh>
          </group>
        ))}
        {/* Pathway warm bollard lights */}
        {[-16, -4, 8, 22].map((bz) => (
          <group key={`bollard-${bz}`} position={[10.2, 0, bz]}>
            <mesh position={[0, 0.45, 0]} castShadow>
              <cylinderGeometry args={[0.12, 0.14, 0.9, 8]} />
              <meshStandardMaterial color="#1f2937" metalness={0.7} roughness={0.3} />
            </mesh>
            <mesh position={[0, 0.85, 0]}>
              <cylinderGeometry args={[0.13, 0.13, 0.14, 8]} />
              <meshStandardMaterial color="#fef08a" emissive="#ffc23a" emissiveIntensity={1.6} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Level 1 Main Glass & Travertine Pavilion */}
      <group position={[-1, 0.32, 0]}>
        <mesh position={[0, 5.6, 0]} geometry={geos.groundGlass} castShadow receiveShadow>
          <meshStandardMaterial
            map={textures.glassTowerMap}
            emissiveMap={textures.glassTowerEmissive}
            roughnessMap={textures.glassTowerRoughness}
            emissive="#ffe2b0"
            emissiveIntensity={0.65}
            color="#8bb3d4"
            roughness={0.16}
            metalness={0.55}
            envMapIntensity={1.2}
          />
        </mesh>
        {/* Architectural travertine stone feature walls flanking ground wing */}
        <mesh position={[-15.2, 5.6, -12]} castShadow receiveShadow>
          <boxGeometry args={[1.4, 11.4, 24]} />
          <meshStandardMaterial color="#cfc5b4" roughness={0.52} />
        </mesh>
        <mesh position={[15.2, 5.6, -12]} castShadow receiveShadow>
          <boxGeometry args={[1.4, 11.4, 24]} />
          <meshStandardMaterial color="#cfc5b4" roughness={0.52} />
        </mesh>
      </group>

      {/* East Wing Futuristic Cyber-Garage & Concept EV Bay */}
      <group position={[23.5, 0.32, 11]}>
        <mesh position={[0, 4.1, 0]} castShadow receiveShadow>
          <boxGeometry args={[19, 8.2, 26]} />
          <meshStandardMaterial color="#192334" metalness={0.62} roughness={0.32} />
        </mesh>
        {/* Garage roof slab + cyan ambient LED under-strip */}
        <mesh position={[0, 8.45, 0.8]} castShadow>
          <boxGeometry args={[20.8, 0.75, 28]} />
          <meshStandardMaterial color="#0f172a" metalness={0.78} roughness={0.25} />
        </mesh>
        <mesh position={[0, 8.05, 14.4]}>
          <boxGeometry args={[18.8, 0.14, 0.16]} />
          <meshStandardMaterial color="#22d3ee" emissive="#22d3ee" emissiveIntensity={1.4} />
        </mesh>
        {/* Translucent dual cyber-glass garage bays facing South (+Z) */}
        {[-4.4, 4.4].map((gx) => (
          <group key={`garage-bay-${gx}`} position={[gx, 0, 13.05]}>
            <mesh position={[0, 3.1, 0]}>
              <boxGeometry args={[7.4, 5.8, 0.18]} />
              <meshStandardMaterial
                color="#7dd3fc"
                emissive="#0ea5e9"
                emissiveIntensity={0.28}
                transparent
                opacity={0.48}
                roughness={0.12}
                metalness={0.4}
              />
            </mesh>
            {/* Horizontal anodized garage slats */}
            {[1.2, 2.4, 3.6, 4.8].map((sy) => (
              <mesh key={sy} position={[0, sy, 0.11]}>
                <boxGeometry args={[7.5, 0.08, 0.06]} />
                <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.25} />
              </mesh>
            ))}
            {/* Sleek EV coupe silhouette parked inside lit bay */}
            <mesh position={[0, 0.8, -4.0]}>
              <boxGeometry args={[2.3, 0.9, 4.8]} />
              <meshStandardMaterial color="#0f172a" metalness={0.7} roughness={0.2} />
            </mesh>
            <mesh position={[0, 1.38, -4.2]}>
              <boxGeometry args={[1.85, 0.52, 2.5]} />
              <meshStandardMaterial color="#38bdf8" emissive="#0284c7" emissiveIntensity={0.35} roughness={0.15} />
            </mesh>
          </group>
        ))}
        {/* EV Wall Charger Beacon */}
        <mesh position={[0, 2.4, 13.18]}>
          <boxGeometry args={[0.45, 1.4, 0.14]} />
          <meshStandardMaterial color="#22d3ee" emissive="#22d3ee" emissiveIntensity={1.5} />
        </mesh>
      </group>

      {/* Structural Diagonal V-Struts supporting the Level 2 West Cantilever */}
      {[-12, 10].map((sz) => (
        <group key={`strut-${sz}`} position={[-21, 0.32, sz]}>
          <mesh position={[-3.2, 5.7, 0]} rotation={[0, 0, 0.42]} castShadow>
            <boxGeometry args={[0.85, 12.6, 0.95]} />
            <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.25} />
          </mesh>
          <mesh position={[2.2, 5.7, 0]} rotation={[0, 0, -0.35]} castShadow>
            <boxGeometry args={[0.85, 12.2, 0.95]} />
            <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.25} />
          </mesh>
        </group>
      ))}

      {/* Level 2 Cantilevered Glass & Titanium Living / Skill Lab Wing (y = 11.6..23.6m) */}
      <group position={[-5, 11.6, -2]}>
        {/* Timber & titanium soffit floor slab */}
        <mesh position={[0, 0.35, 0]} castShadow receiveShadow>
          <boxGeometry args={[56, 0.7, 50]} />
          <meshStandardMaterial color="#182232" metalness={0.72} roughness={0.3} />
        </mesh>
        <mesh position={[-12, -0.02, 0]}>
          <boxGeometry args={[30, 0.08, 48]} />
          <meshStandardMaterial color="#735138" roughness={0.55} />
        </mesh>
        {/* Panoramic Level 2 glass volume */}
        <mesh position={[0, 6.4, 0]} geometry={geos.level2Glass} castShadow receiveShadow>
          <meshStandardMaterial
            map={textures.glassTowerMap}
            emissiveMap={textures.glassTowerEmissive}
            roughnessMap={textures.glassTowerRoughness}
            emissive="#ffe2b0"
            emissiveIntensity={0.7}
            color="#88b6d6"
            roughness={0.14}
            metalness={0.58}
            envMapIntensity={1.25}
          />
        </mesh>
        {/* Cantilevered South & West Glass Balconies */}
        <mesh position={[0, 0.38, 27.2]} castShadow receiveShadow>
          <boxGeometry args={[56, 0.55, 4.6]} />
          <meshStandardMaterial color="#273244" metalness={0.65} roughness={0.32} />
        </mesh>
        <mesh position={[0, 1.35, 29.45]}>
          <boxGeometry args={[56, 1.35, 0.12]} />
          <meshStandardMaterial color="#93c5fd" transparent opacity={0.38} roughness={0.1} metalness={0.2} />
        </mesh>
        <mesh position={[-30.2, 0.38, 0]} castShadow receiveShadow>
          <boxGeometry args={[4.6, 0.55, 50]} />
          <meshStandardMaterial color="#273244" metalness={0.65} roughness={0.32} />
        </mesh>
        <mesh position={[-32.45, 1.35, 0]}>
          <boxGeometry args={[0.12, 1.35, 50]} />
          <meshStandardMaterial color="#93c5fd" transparent opacity={0.38} roughness={0.1} metalness={0.2} />
        </mesh>
        {/* Crisp architectural LED accent band */}
        <mesh position={[0, 12.25, 0]}>
          <boxGeometry args={[56.4, 0.35, 50.4]} />
          <meshStandardMaterial color="#0f172a" metalness={0.8} roughness={0.25} />
        </mesh>
        <mesh position={[0, 12.05, 25.25]}>
          <boxGeometry args={[56, 0.14, 0.12]} />
          <meshStandardMaterial color="#22d3ee" emissive="#22d3ee" emissiveIntensity={1.45} />
        </mesh>
      </group>

      {/* Level 3 Asymmetrical Upper Studio & Solar-Louver Canopy (y = 23.6..34.8m) */}
      <group position={[7, 23.8, 2]}>
        <mesh position={[0, 0.35, 0]} castShadow receiveShadow>
          <boxGeometry args={[44, 0.7, 42]} />
          <meshStandardMaterial color="#1b2434" metalness={0.75} roughness={0.28} />
        </mesh>
        <mesh position={[0, 6.0, 0]} geometry={geos.level3Glass} castShadow receiveShadow>
          <meshStandardMaterial
            map={textures.glassTowerMap}
            emissiveMap={textures.glassTowerEmissive}
            roughnessMap={textures.glassTowerRoughness}
            emissive="#ffe2b0"
            emissiveIntensity={0.62}
            color="#75a3c7"
            roughness={0.15}
            metalness={0.6}
            envMapIntensity={1.2}
          />
        </mesh>
        {/* Vertical architectural solar louvers on South & East faces */}
        {[-16, -8, 0, 8, 16].map((lx) => (
          <mesh key={`louver-${lx}`} position={[lx, 6.0, 20.4]} castShadow>
            <boxGeometry args={[0.38, 10.6, 1.1]} />
            <meshStandardMaterial color="#273244" metalness={0.78} roughness={0.25} />
          </mesh>
        ))}
        {/* West Level 3 Cantilevered Sky Terrace Deck */}
        <mesh position={[-28, 0.35, 0]} castShadow receiveShadow>
          <boxGeometry args={[12, 0.55, 36]} />
          <meshStandardMaterial color="#5c422f" roughness={0.6} />
        </mesh>
        <mesh position={[-33.9, 1.3, 0]}>
          <boxGeometry args={[0.12, 1.35, 36]} />
          <meshStandardMaterial color="#93c5fd" transparent opacity={0.38} roughness={0.1} />
        </mesh>
        <mesh position={[-28, 1.3, 17.9]}>
          <boxGeometry args={[12, 1.35, 0.12]} />
          <meshStandardMaterial color="#93c5fd" transparent opacity={0.38} roughness={0.1} />
        </mesh>
        {/* Angled sculptural futuristic roof overhang */}
        <mesh position={[0, 11.7, 0]} rotation={[-0.045, 0, 0]} castShadow>
          <boxGeometry args={[48, 0.85, 46]} />
          <meshStandardMaterial color="#111827" metalness={0.82} roughness={0.22} />
        </mesh>
        <mesh position={[0, 11.2, 22.9]} rotation={[-0.045, 0, 0]}>
          <boxGeometry args={[47.6, 0.18, 0.14]} />
          <meshStandardMaterial color="#ffc23a" emissive="#ffc23a" emissiveIntensity={1.55} />
        </mesh>
      </group>

      {/* Rooftop Terrace, Sky Garden & Helipad Beacon (y = 35.4..46m) */}
      <group position={[7, 35.8, 2]}>
        {/* Glass balustrade around rooftop terrace */}
        <mesh position={[0, 0.7, 22.4]}>
          <boxGeometry args={[45, 1.35, 0.14]} />
          <meshStandardMaterial color="#93c5fd" transparent opacity={0.36} roughness={0.1} />
        </mesh>
        <mesh position={[0, 0.7, -22.4]}>
          <boxGeometry args={[45, 1.35, 0.14]} />
          <meshStandardMaterial color="#93c5fd" transparent opacity={0.36} roughness={0.1} />
        </mesh>
        <mesh position={[-22.4, 0.7, 0]}>
          <boxGeometry args={[0.14, 1.35, 45]} />
          <meshStandardMaterial color="#93c5fd" transparent opacity={0.36} roughness={0.1} />
        </mesh>
        <mesh position={[22.4, 0.7, 0]}>
          <boxGeometry args={[0.14, 1.35, 45]} />
          <meshStandardMaterial color="#93c5fd" transparent opacity={0.36} roughness={0.1} />
        </mesh>
        {/* Rooftop Sky Garden Planter Beds */}
        {[-16, 16].map((rx) => (
          <group key={`roof-garden-${rx}`} position={[rx, 0, -14]}>
            <mesh position={[0, 0.35, 0]} castShadow>
              <boxGeometry args={[9, 0.7, 4.2]} />
              <meshStandardMaterial color="#334155" roughness={0.6} />
            </mesh>
            <mesh position={[0, 0.85, 0]}>
              <boxGeometry args={[8.2, 0.45, 3.4]} />
              <meshStandardMaterial color="#2f6635" roughness={0.9} />
            </mesh>
          </group>
        ))}
        {/* Rooftop Solar Louver Pergola */}
        <group position={[11, 0, 9]}>
          {[-4, 4].map((px) =>
            [-4, 4].map((pz) => (
              <mesh key={`${px}${pz}`} position={[px, 2.0, pz]} castShadow>
                <boxGeometry args={[0.35, 4.0, 0.35]} />
                <meshStandardMaterial color="#1f2937" metalness={0.8} roughness={0.25} />
              </mesh>
            )),
          )}
          <mesh position={[0, 4.0, 0]} castShadow>
            <boxGeometry args={[10.5, 0.25, 10.5]} />
            <meshStandardMaterial color="#1e293b" metalness={0.75} roughness={0.28} />
          </mesh>
        </group>
        {/* Elevated Helipad Sky-Deck & Parked Air-1 Helicopter (world [0, 37.65, 0], matching 2D Radar 'H') */}
        <HelipadPlatform
          position={[-7, 1.85, -2]}
          radius={10.2}
          height={0.55}
          accentColor="#22d3ee"
          elevatedPylons
        />
        <group ref={parkedChopperRef} position={[-7, 2.18, -2]} rotation={[0, -0.45, 0]}>
          <DeveloperHelicopterMesh scale={1.35} idleSpin />
        </group>
        {/* Twin Architectural Spire Beacon rising to ~46m */}
        <mesh position={[0, 5.1, -18]} castShadow>
          <cylinderGeometry args={[0.25, 0.7, 10.2, 8]} />
          <meshStandardMaterial color="#e2e8f0" metalness={0.85} roughness={0.2} />
        </mesh>
        <mesh position={[0, 10.2, -18]}>
          <sphereGeometry args={[0.55, 12, 12]} />
          <meshBasicMaterial color="#22d3ee" />
        </mesh>
      </group>

      {/* Smart Entrance Pavilion at [ex, 0, ez] = [0, 0, 44] */}
      <group position={[ex, 0, ez]} rotation={[0, facingYaw, 0]}>
        <mesh position={[0, 5.2, 2.2 - pavilionDepth * 0.36]} castShadow>
          <boxGeometry args={[14.4, 0.65, pavilionDepth + 5.2]} />
          <meshStandardMaterial color="#141c28" metalness={0.78} roughness={0.25} />
        </mesh>
        <mesh position={[0, 4.82, 1.4 - pavilionDepth * 0.25]}>
          <boxGeometry args={[12.6, 0.08, pavilionDepth + 3.4]} />
          <meshStandardMaterial color="#e0f2fe" emissive="#22d3ee" emissiveIntensity={0.85} />
        </mesh>

        {[-6.4, -3.2, 3.2, 6.4].map((cx) => (
          <mesh key={cx} position={[cx, 2.6, 0.1]} castShadow>
            <boxGeometry args={[0.32, 5.2, 0.38]} />
            <meshStandardMaterial color="#273140" metalness={0.8} roughness={0.24} />
          </mesh>
        ))}
        {[-6.4, 6.4].map((cx) => (
          <mesh key={`front-${cx}`} position={[cx, 2.6, 4.4]} castShadow>
            <cylinderGeometry args={[0.2, 0.2, 5.2, 10]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.82} roughness={0.2} />
          </mesh>
        ))}

        {!introPlaying && (
          <>
            {[-6.4, 6.4].map((sx) => (
              <mesh key={`sideglass-${sx}`} position={[sx, 2.5, doorBackWallZ * 0.5]}>
                <boxGeometry args={[0.14, 4.9, Math.abs(doorBackWallZ)]} />
                <meshStandardMaterial color="#8cc2e8" transparent opacity={0.38} roughness={0.1} metalness={0.25} />
              </mesh>
            ))}

            {[-4.8, 4.8].map((fx) => (
              <mesh key={`frontglass-${fx}`} position={[fx, 2.5, 0.1]}>
                <boxGeometry args={[3.0, 4.8, 0.12]} />
                <meshStandardMaterial color="#8cc2e8" transparent opacity={0.4} roughness={0.1} metalness={0.25} />
              </mesh>
            ))}

            <mesh position={[0, 0.14, doorBackWallZ * 0.5]} receiveShadow>
              <boxGeometry args={[12.8, 0.12, Math.abs(doorBackWallZ) + 0.6]} />
              <meshStandardMaterial color="#d8cfc0" roughness={0.22} metalness={0.14} />
            </mesh>
            <mesh position={[0, 2.55, doorBackWallZ]}>
              <boxGeometry args={[13.3, 5.1, 0.55]} />
              <meshStandardMaterial color="#1f2733" roughness={0.42} metalness={0.18} />
            </mesh>

            <mesh position={[0, 4.42, 0.1]}>
              <boxGeometry args={[12.8, 0.22, 0.25]} />
              <meshStandardMaterial color="#1f2737" metalness={0.8} roughness={0.25} />
            </mesh>

            <mesh ref={doorLeftRef} position={[-1.25, 2.25, 0.1]}>
              <boxGeometry args={[2.5, 4.4, 0.12]} />
              <meshStandardMaterial color="#a8d5f2" transparent opacity={0.58} roughness={0.08} metalness={0.2} />
            </mesh>
            <mesh ref={doorRightRef} position={[1.25, 2.25, 0.1]}>
              <boxGeometry args={[2.5, 4.4, 0.12]} />
              <meshStandardMaterial color="#a8d5f2" transparent opacity={0.58} roughness={0.08} metalness={0.2} />
            </mesh>
          </>
        )}

        <mesh position={[0, 6.6, 4.7]}>
          <boxGeometry args={[13.2, 2.2, 0.35]} />
          <meshStandardMaterial color="#0b1018" roughness={0.4} metalness={0.5} />
        </mesh>
        <SignBoard
          text="SAGNIK'S DREAM HOUSE"
          subtext="Developer Skill Residence · Enter Smart Portal"
          position={[0, 6.6, 4.9]}
          width={12.8}
          height={2.0}
          color="#22d3ee"
          emissiveIntensity={0.95}
        />

        {!introPlaying && (
          <mesh ref={ringRef} position={[0, 0.16, 4.4]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[2.1, 2.45, 32]} />
            <meshBasicMaterial color="#22d3ee" transparent opacity={0.75} side={THREE.DoubleSide} />
          </mesh>
        )}
      </group>
    </group>
  );
}
