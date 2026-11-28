import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { BUILDING_DESTINATIONS, type BuildingDestination } from '../config/destinations';
import { SIDEWALK_HEIGHT } from '../config/cityLayout';
import { useGameStore } from '../store/useGameStore';
import { clampDelta } from '../utils/frameDelta';
import { createArchitecturalBoxGeometry } from './architectureGeo';
import { getCityTextures } from './textures';
import { SignBoard } from './SignBoard';
import { DreamHouseExterior } from './DreamHouseExterior';

function createLedTickerTexture(text: string, accent: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#070b14';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 6, c.width - 4, c.height - 12);
  ctx.fillStyle = accent;
  ctx.font = '800 54px system-ui, -apple-system, "Segoe UI", sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 28, c.height / 2);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function LandmarkModel({ dest, introPlaying }: { dest: BuildingDestination; introPlaying: boolean }) {
  const textures = useMemo(() => getCityTextures(), []);
  const doorLeftRef = useRef<THREE.Mesh>(null);
  const doorRightRef = useRef<THREE.Mesh>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const doorOpenAmount = useRef(0);

  const [w, h, d] = dest.size;
  const [ex, ez] = dest.entranceOffset;
  const facingYaw = Math.atan2(ex, ez);
  const isPersonalHQ = dest.id === 'personal-hq';
  const isMedia =
    dest.exteriorStyle === 'media-tower' ||
    dest.exteriorStyle === 'art-deco-cinema' ||
    dest.exteriorStyle === 'esports-arena';

  const podiumH = Math.min(18, Math.max(10, h * 0.14));
  const shaftW = w * 0.88;
  const shaftD = d * 0.88;
  const setbackH = Math.max(12, h * 0.14);

  const geos = useMemo(() => {
    if (isPersonalHQ) return null;
    const podiumGeo = createArchitecturalBoxGeometry(w, podiumH, d, 30, 38);
    const shaftGeo = createArchitecturalBoxGeometry(shaftW, h, shaftD, 32, 64);
    const crownGeo = createArchitecturalBoxGeometry(w * 0.62, setbackH, d * 0.62, 28, 48);
    return { podiumGeo, shaftGeo, crownGeo };
  }, [isPersonalHQ, w, h, d, podiumH, shaftW, shaftD, setbackH]);

  const tickerTex = useMemo(
    () =>
      isMedia
        ? createLedTickerTexture(
            `${dest.signText}   //   OPEN CITY LIVE   //   NEON MILE BROADCAST   //   `,
            dest.accentColor,
          )
        : null,
    [isMedia, dest.signText, dest.accentColor],
  );

  useEffect(() => {
    return () => {
      geos?.podiumGeo.dispose();
      geos?.shaftGeo.dispose();
      geos?.crownGeo.dispose();
      tickerTex?.dispose();
    };
  }, [geos, tickerTex]);

  const entranceDist = Math.hypot(ex, ez);
  const halfSpan = Math.abs(ex) > Math.abs(ez) ? w * 0.5 : d * 0.5;
  const pavilionDepth = Math.max(3.6, entranceDist - halfSpan);
  const backWallZ = -pavilionDepth + 0.35;

  useFrame((_, rawDelta) => {
    const store = useGameStore.getState();
    if (store.introPlaying) return;
    const dt = clampDelta(rawDelta);
    const { playerPos, activeVehicleId, timeOfDay } = store;
    const worldEx = dest.position[0] + ex;
    const worldEz = dest.position[2] + ez;
    const dist = Math.hypot(playerPos[0] - worldEx, playerPos[2] - worldEz);

    const shouldOpen = !activeVehicleId && dist < 8.5;
    const targetOpen = shouldOpen ? 1.85 : 0;
    doorOpenAmount.current += (targetOpen - doorOpenAmount.current) * Math.min(1, dt * 7);

    if (doorLeftRef.current) doorLeftRef.current.position.x = -1.25 - doorOpenAmount.current;
    if (doorRightRef.current) doorRightRef.current.position.x = 1.25 + doorOpenAmount.current;

    if (ringRef.current) {
      const mat = ringRef.current.material as THREE.MeshBasicMaterial;
      const pulse = 0.45 + 0.25 * Math.sin(performance.now() * 0.004);
      const isNight = timeOfDay >= 18 || timeOfDay <= 6;
      mat.opacity = shouldOpen ? 0.92 : isNight ? pulse : pulse * 0.65;
    }

    if (tickerTex) {
      tickerTex.offset.x = (tickerTex.offset.x + dt * 0.14) % 1;
    }
  });

  if (isPersonalHQ || !geos) {
    return (
      <DreamHouseExterior
        dest={dest}
        introPlaying={introPlaying}
        doorLeftRef={doorLeftRef}
        doorRightRef={doorRightRef}
        ringRef={ringRef}
        doorBackWallZ={backWallZ}
        pavilionDepth={pavilionDepth}
      />
    );
  }

  return (
    <group position={[dest.position[0], SIDEWALK_HEIGHT, dest.position[2]]}>

      <mesh position={[0, 0.06, 0]} receiveShadow>
        <boxGeometry args={[w + 18, 0.12, d + 18]} />
        <meshStandardMaterial color="#424a56" roughness={0.62} />
      </mesh>

      <mesh position={[0, podiumH * 0.5, 0]} geometry={geos.podiumGeo} castShadow receiveShadow>
        <meshStandardMaterial
          map={textures.travertineMap}
          normalMap={textures.travertineNormalMap}
          normalScale={[0.75, 0.75] as unknown as THREE.Vector2}
          emissiveMap={textures.travertineEmissive}
          emissive="#ffdca8"
          emissiveIntensity={0.28}
          color="#a8b2bf"
          roughness={0.44}
          metalness={0.18}
        />
      </mesh>

      <mesh position={[0, podiumH + 0.35, 0]} castShadow>
        <boxGeometry args={[w + 1.2, 0.7, d + 1.2]} />
        <meshStandardMaterial color="#1f2937" metalness={0.65} roughness={0.3} />
      </mesh>

      <mesh position={[0, h * 0.5, 0]} geometry={geos.shaftGeo} castShadow receiveShadow>
        <meshStandardMaterial
          map={textures.glassTowerMap}
          normalMap={textures.glassTowerNormalMap}
          normalScale={[0.45, 0.45] as unknown as THREE.Vector2}
          emissiveMap={textures.glassTowerEmissive}
          roughnessMap={textures.glassTowerRoughness}
          emissive="#ffdfa8"
          emissiveIntensity={0.62}
          color={isPersonalHQ ? '#7fa2c2' : dest.accentColor}
          roughness={0.18}
          metalness={0.58}
          envMapIntensity={1.25}
        />
      </mesh>

      {[
        [-shaftW * 0.51, -shaftD * 0.51],
        [shaftW * 0.51, -shaftD * 0.51],
        [-shaftW * 0.51, shaftD * 0.51],
        [shaftW * 0.51, shaftD * 0.51],
      ].map(([fx, fz], idx) => (
        <mesh key={idx} position={[fx, h * 0.52, fz]} castShadow>
          <boxGeometry args={[2.2, h * 1.02, 2.2]} />
          <meshStandardMaterial color="#1c2430" metalness={0.78} roughness={0.28} />
        </mesh>
      ))}

      <mesh position={[0, h + setbackH * 0.5, 0]} geometry={geos.crownGeo} castShadow>
        <meshStandardMaterial
          map={textures.glassTowerMap}
          normalMap={textures.glassTowerNormalMap}
          normalScale={[0.45, 0.45] as unknown as THREE.Vector2}
          emissiveMap={textures.glassTowerEmissive}
          emissive="#ffdfa8"
          emissiveIntensity={0.45}
          color="#465970"
          metalness={0.55}
          roughness={0.25}
        />
      </mesh>
      <mesh position={[0, h + setbackH - 0.8, 0]}>
        <boxGeometry args={[w * 0.64, 1.2, d * 0.64]} />
        <meshStandardMaterial
          color={dest.accentColor}
          emissive={dest.accentColor}
          emissiveIntensity={1.6}
        />
      </mesh>

      {isPersonalHQ && (
        <group>
          <mesh position={[0, h + setbackH + 0.12, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[28, 28]} />
            <meshStandardMaterial map={textures.helipadMap} roughness={0.6} />
          </mesh>
          <mesh position={[0, h + setbackH + 18, 0]} castShadow>
            <cylinderGeometry args={[0.35, 1.4, 36, 8]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.8} roughness={0.2} />
          </mesh>
          <mesh position={[0, h + setbackH + 36, 0]}>
            <sphereGeometry args={[0.9, 12, 12]} />
            <meshBasicMaterial color="#ffc23a" />
          </mesh>
        </group>
      )}

      {dest.exteriorStyle === 'innovation-campus' && (
        <group position={[0, h + setbackH, 0]}>
          <mesh position={[0, 1.2, 0]} castShadow>
            <cylinderGeometry args={[w * 0.31, w * 0.33, 2.4, 28]} />
            <meshStandardMaterial color="#334155" metalness={0.5} roughness={0.35} />
          </mesh>
          <mesh position={[0, 2.0, 0]} castShadow>
            <sphereGeometry args={[w * 0.29, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.54]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.35} roughness={0.28} envMapIntensity={1.2} />
          </mesh>
        </group>
      )}

      {dest.exteriorStyle === 'acoustic-hall' && (
        <group position={[0, h + setbackH, 0]}>
          <mesh position={[0, 1.4, 0]} castShadow>
            <cylinderGeometry args={[w * 0.34, w * 0.37, 2.8, 32]} />
            <meshStandardMaterial color="#1f2937" metalness={0.55} roughness={0.35} />
          </mesh>
          <mesh position={[0, 2.2, 0]} castShadow>
            <sphereGeometry args={[w * 0.33, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.48]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.62} roughness={0.22} envMapIntensity={1.25} />
          </mesh>
        </group>
      )}

      {dest.district === 'entertainment' && (
        <mesh position={[0, podiumH + 0.85, 0]}>
          <boxGeometry args={[w + 1.8, 0.55, d + 1.8]} />
          <meshStandardMaterial color={dest.accentColor} emissive={dest.accentColor} emissiveIntensity={1.9} />
        </mesh>
      )}

      {isMedia && tickerTex && (
        <mesh position={[0, h + setbackH * 0.55, facingYaw >= 0 ? d * 0.32 : -d * 0.32]} rotation={[0, facingYaw, 0]}>
          <boxGeometry args={[w * 0.64, 5.2, 0.85]} />
          <meshStandardMaterial
            map={tickerTex}
            emissiveMap={tickerTex}
            emissive="#ffffff"
            emissiveIntensity={1.1}
          />
        </mesh>
      )}

      <group position={[ex, 0, ez]} rotation={[0, facingYaw, 0]}>

        <mesh position={[0, 5.2, 2.2 - pavilionDepth * 0.36]} castShadow>
          <boxGeometry args={[14.4, 0.65, pavilionDepth + 5.2]} />
          <meshStandardMaterial color="#161d27" metalness={0.72} roughness={0.28} />
        </mesh>

        <mesh position={[0, 4.82, 1.4 - pavilionDepth * 0.25]}>
          <boxGeometry args={[12.6, 0.08, pavilionDepth + 3.4]} />
          <meshStandardMaterial color="#fff3dc" emissive="#ffd99c" emissiveIntensity={0.85} />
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
              <mesh key={`sideglass-${sx}`} position={[sx, 2.5, backWallZ * 0.5]}>
                <boxGeometry args={[0.14, 4.9, Math.abs(backWallZ)]} />
                <meshStandardMaterial color="#8cc2e8" transparent opacity={0.38} roughness={0.1} metalness={0.25} />
              </mesh>
            ))}

            {[-4.8, 4.8].map((fx) => (
              <mesh key={`frontglass-${fx}`} position={[fx, 2.5, 0.1]}>
                <boxGeometry args={[3.0, 4.8, 0.12]} />
                <meshStandardMaterial color="#8cc2e8" transparent opacity={0.4} roughness={0.1} metalness={0.25} />
              </mesh>
            ))}

            <mesh position={[0, 0.14, backWallZ * 0.5]} receiveShadow>
              <boxGeometry args={[12.8, 0.12, Math.abs(backWallZ) + 0.6]} />
              <meshStandardMaterial color="#d8cfc0" roughness={0.22} metalness={0.14} />
            </mesh>
            <mesh position={[0, 2.55, backWallZ]}>
              <boxGeometry args={[13.3, 5.1, 0.55]} />
              <meshStandardMaterial color="#1f2733" roughness={0.42} metalness={0.18} />
            </mesh>

            {[-4.2, -1.4, 1.4, 4.2].map((fx) => (
              <mesh key={`fin-${fx}`} position={[fx, 2.55, backWallZ + 0.3]}>
                <boxGeometry args={[0.16, 4.8, 0.12]} />
                <meshStandardMaterial color="#c99b3b" metalness={0.78} roughness={0.25} />
              </mesh>
            ))}
            <mesh position={[0, 0.65, backWallZ + 1.35]}>
              <boxGeometry args={[5.8, 1.15, 0.95]} />
              <meshStandardMaterial color="#3d2b1f" roughness={0.38} />
            </mesh>
            <mesh position={[0, 2.75, backWallZ + 0.34]}>
              <boxGeometry args={[6.4, 1.4, 0.08]} />
              <meshStandardMaterial color={dest.accentColor} emissive={dest.accentColor} emissiveIntensity={0.65} />
            </mesh>

            <mesh position={[0, 4.42, 0.1]}>
              <boxGeometry args={[12.8, 0.22, 0.25]} />
              <meshStandardMaterial color="#1f2937" metalness={0.8} roughness={0.25} />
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
          <boxGeometry args={[12.8, 2.2, 0.35]} />
          <meshStandardMaterial color="#0b1018" roughness={0.4} metalness={0.5} />
        </mesh>
        <SignBoard
          text={dest.signText}
          position={[0, 6.6, 4.9]}
          width={12.4}
          height={2.0}
          color={dest.accentColor}
          emissiveIntensity={0.95}
        />

        {dest.exteriorStyle === 'art-deco-cinema' && (
          <group>
            
            {[-5.6, -4.2, -2.8, -1.4, 0, 1.4, 2.8, 4.2, 5.6].map((bx) => (
              <mesh key={`bulb-${bx}`} position={[bx, 5.38, 4.75]}>
                <sphereGeometry args={[0.14, 8, 8]} />
                <meshBasicMaterial color="#fde68a" />
              </mesh>
            ))}
            <mesh position={[0, 0.21, 2.6]} receiveShadow>
              <boxGeometry args={[3.4, 0.03, 5.2]} />
              <meshStandardMaterial color="#881337" roughness={0.88} />
            </mesh>
            {[-1.72, 1.72].map((rx) => (
              <mesh key={`rc-${rx}`} position={[rx, 0.22, 2.6]}>
                <boxGeometry args={[0.08, 0.04, 5.2]} />
                <meshStandardMaterial color="#d4af37" metalness={0.85} roughness={0.25} />
              </mesh>
            ))}
          </group>
        )}

        {!introPlaying && (
          <mesh ref={ringRef} position={[0, 0.16, 4.4]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[2.1, 2.45, 32]} />
            <meshBasicMaterial color={dest.accentColor} transparent opacity={0.75} side={THREE.DoubleSide} />
          </mesh>
        )}
      </group>
    </group>
  );
}

export function LandmarkBuildings() {
  const introPlaying = useGameStore((s) => s.introPlaying);
  return (
    <group>
      {BUILDING_DESTINATIONS.map((dest) => (
        <LandmarkModel key={dest.id} dest={dest} introPlaying={introPlaying} />
      ))}
    </group>
  );
}
