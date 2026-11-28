import { useEffect, useMemo, type ReactNode } from 'react';
import * as THREE from 'three';
import { RoundedBox } from '@react-three/drei';
import { audioEngine } from '../audio/AudioEngine';
import { isCityAudioMutedForVideo, useGameStore } from '../store/useGameStore';
import { SignBoard } from '../world/SignBoard';
import { Blocker, DOOR_WIDTH, RoomShell, type WallSpec } from './architecture';
import { CINEMA_STEP_TRIM_LAYER } from './cinemaCamera';
import { CinemaLighting } from './CinemaLighting';
import { CinemaScreen } from './CinemaScreen';
import { CinemaSeats } from './CinemaSeats';
import { getCinemaQualityConfig } from './cinemaQuality';
import {
  CINEMA_BOWL_HALF_W,
  CINEMA_BOWL_Z_MAX,
  CINEMA_BOWL_Z_MIN,
  CINEMA_FOOTPRINT,
  CINEMA_ROWS,
  CINEMA_TOP_TIER_Y,
} from './cinemaLayout';
import { CinemaSnackCombo, Rug, Sofa, TerminalKiosk } from './furniture';
import { cinemaCarpetTexture, cinemaPosterTexture, screenTexture } from './surfaces';

const CINEMA_SOUTH: WallSpec = {
  openings: [
    {
      from: CINEMA_FOOTPRINT.halfW - DOOR_WIDTH / 2,
      to: CINEMA_FOOTPRINT.halfW + DOOR_WIDTH / 2,
      bottom: 0,
      top: 3.9,
      kind: 'door',
    },
  ],
};

function ConcessionsCounter({ showLight }: { showLight: boolean }) {
  return (
    <group position={[-13.8, 0, 17.6]} rotation={[0, Math.PI / 2, 0]}>
      <Blocker x={-13.8} z={17.6} w={2.1} d={6.2} />
      {/* Walnut & Brass Art Deco Counter */}
      <RoundedBox args={[6.0, 1.06, 1.4]} radius={0.04} smoothness={3} position={[0, 0.53, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#2a1612" roughness={0.42} />
      </RoundedBox>
      <RoundedBox args={[6.2, 0.07, 1.56]} radius={0.02} smoothness={2} position={[0, 1.09, 0]} castShadow>
        <meshStandardMaterial color="#1b191d" roughness={0.22} metalness={0.35} />
      </RoundedBox>
      <mesh position={[0, 0.08, 0.71]}>
        <boxGeometry args={[5.9, 0.14, 0.02]} />
        <meshStandardMaterial color="#d4af37" metalness={0.85} roughness={0.25} />
      </mesh>
      {/* Glass Popcorn Popper Machine */}
      <group position={[-1.7, 1.13, 0.05]}>
        <mesh position={[0, 0.48, 0]}>
          <boxGeometry args={[0.92, 0.96, 0.72]} />
          <meshPhysicalMaterial color="#fef3c7" transparent opacity={0.34} roughness={0.08} />
        </mesh>
        <mesh position={[0, 1.02, 0]}>
          <boxGeometry args={[0.98, 0.16, 0.78]} />
          <meshStandardMaterial color="#991b1b" roughness={0.35} metalness={0.25} />
        </mesh>
        <mesh position={[0, 0.65, 0]}>
          <cylinderGeometry args={[0.18, 0.14, 0.24, 14]} />
          <meshStandardMaterial color="#e2e8f0" metalness={0.85} roughness={0.2} />
        </mesh>
        <mesh position={[0, 0.18, 0]}>
          <boxGeometry args={[0.8, 0.32, 0.6]} />
          <meshStandardMaterial color="#fde047" emissive="#f59e0b" emissiveIntensity={0.45} roughness={0.8} />
        </mesh>
        {showLight && (
          <pointLight position={[0, 0.75, 0.1]} intensity={1.8} distance={5} color="#fde68a" />
        )}
      </group>
      {/* Stacked Popcorn Buckets */}
      {[-0.5, -0.12, 0.26].map((bx, idx) => (
        <CinemaSnackCombo key={idx} position={[bx, 1.13, 0.2]} />
      ))}
      {/* Soda Fountain Tower */}
      <group position={[1.55, 1.13, -0.05]}>
        <RoundedBox args={[1.05, 0.85, 0.64]} radius={0.03} smoothness={2} position={[0, 0.42, 0]}>
          <meshStandardMaterial color="#1f2937" metalness={0.55} roughness={0.35} />
        </RoundedBox>
        <mesh position={[0, 0.68, 0.33]}>
          <planeGeometry args={[0.86, 0.24]} />
          <meshStandardMaterial color="#000000" emissive="#38bdf8" emissiveIntensity={1.25} />
        </mesh>
        {[-0.28, 0, 0.28].map((nx) => (
          <mesh key={nx} position={[nx, 0.36, 0.34]}>
            <cylinderGeometry args={[0.03, 0.03, 0.14, 8]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.8} roughness={0.2} />
          </mesh>
        ))}
      </group>
      <SignBoard
        text="CONCESSIONS · POPCORN & SODA"
        subtext="Press [E] to Grab Combo · Hot Buttered Popcorn"
        position={[0, 3.3, -0.45]}
        width={5.6}
        height={0.95}
        color="#fbbf24"
        bgColor="#160a10"
      />
    </group>
  );
}

/**
 * Grand Cinema Palace Interior (36m x 44m x 13.2m):
 * - 106-seat stadium-raked auditorium with center aisle and twin side stepped aisles
 * - Curved 19.2m x 10.8m 16:9 IMAX screen with bloom edge & live YouTube/reel playback
 * - Instanced seats & audience patrons, Art Deco concessions lobby, posters & volumetric projection booth
 */
export function GrandCinema({ accent }: { accent: string }) {
  const kioskTex = useMemo(() => screenTexture('dashboard', accent, 13), [accent]);
  const carpetTex = useMemo(() => cinemaCarpetTexture([9, 11], 42), []);

  const posters = useMemo(
    () => [
      cinemaPosterTexture('Open City', 'Horizon of Light', '#fbbf24', '#1e3a8a', '#7c2d12', 71),
      cinemaPosterTexture('Meridian', 'Midnight Harbour', '#38bdf8', '#0f172a', '#1e1b4b', 72),
      cinemaPosterTexture('Neon Mile', 'Drift Chronicles', '#f43f5e', '#4c0519', '#0f172a', 73),
      cinemaPosterTexture('Skyline', 'The Glass Tower', '#34d399', '#064e3b', '#1e293b', 74),
    ],
    [],
  );

  const websiteOverlay = useGameStore((s) => s.websiteOverlay);
  const isPaused = useGameStore((s) => s.isPaused);
  const isMapOpen = useGameStore((s) => s.isMapOpen);
  const activeExhibit = useGameStore((s) => s.activeExhibit);
  const quality = useGameStore((s) => s.quality);
  const qualityCfg = getCinemaQualityConfig(quality);
  const shadowsEnabled = useGameStore((s) => s.shadowsEnabled);
  const hide3dScreen = isPaused || isMapOpen || Boolean(websiteOverlay) || Boolean(activeExhibit);

  const cinemaMats = useMemo(
    () => ({
      carpetTier: new THREE.MeshStandardMaterial({ map: carpetTex, roughness: 0.9 }),
      darkRiser: new THREE.MeshStandardMaterial({ color: '#17151c', roughness: 0.72, metalness: 0.12 }),
      nosingBody: new THREE.MeshStandardMaterial({ color: '#272730', roughness: 0.42, metalness: 0.65 }),
      stepLedStrip: new THREE.MeshStandardMaterial({
        color: '#b45309',
        emissive: '#f59e0b',
        emissiveIntensity: 0.38,
      }),
      brassRail: new THREE.MeshStandardMaterial({ color: '#d4af37', metalness: 0.85, roughness: 0.24 }),
    }),
    [carpetTex],
  );

  useEffect(() => {
    return () => {
      Object.values(cinemaMats).forEach((m) => m.dispose());
    };
  }, [cinemaMats]);

  useEffect(() => {
    audioEngine.setVideoSilenced(true);
    return () => {
      audioEngine.setVideoSilenced(isCityAudioMutedForVideo(useGameStore.getState()));
    };
  }, []);

  // Build stepped tiers with dark vertical risers, rounded brushed-aluminum nosings & subtle guide trim
  const tierStructures: ReactNode[] = [];
  for (const row of CINEMA_ROWS) {
    const tierDepth = row.zMax - row.zMin;
    const tierCenterZ = (row.zMin + row.zMax) / 2;

    if (row.y > 0) {
      tierStructures.push(
        <mesh
          key={`tier-${row.index}`}
          position={[0, row.y / 2, tierCenterZ]}
          material={cinemaMats.carpetTier}
          receiveShadow
        >
          <boxGeometry args={[CINEMA_BOWL_HALF_W * 2, row.y, tierDepth]} />
        </mesh>,
      );
      // Dark riser fascia + rounded brushed nosing trim per seating bank (no raw yellow block)
      for (const [lx, lw] of [
        [-10.9, 2.2],
        [-4.35, 4.7],
        [4.35, 4.7],
        [10.9, 2.2],
      ] as const) {
        tierStructures.push(
          <group key={`lip-${row.index}-${lx}`}>
            <mesh position={[lx, row.y - 0.16, row.zMin + 0.015]} material={cinemaMats.darkRiser}>
              <boxGeometry args={[lw, 0.3, 0.03]} />
            </mesh>
            <mesh
              position={[lx, row.y - 0.008, row.zMin + 0.012]}
              rotation={[0, 0, Math.PI / 2]}
              material={cinemaMats.nosingBody}
            >
              <cylinderGeometry args={[0.02, 0.02, lw, 10]} />
            </mesh>
            <mesh
              position={[lx, row.y - 0.022, row.zMin + 0.004]}
              material={cinemaMats.stepLedStrip}
              ref={(m) => {
                m?.layers.set(CINEMA_STEP_TRIM_LAYER);
              }}
            >
              <boxGeometry args={[lw - 0.14, 0.01, 0.016]} />
            </mesh>
          </group>,
        );
      }
    }

    // Seat bank blockers leaving center & twin side aisles + row walkways unobstructed
    const bankDepth = row.vip ? 0.86 : 0.72;
    const banks: readonly [number, number][] = row.vip
      ? [
          [-10.6, 2.55],
          [-4.2, 4.6],
          [4.2, 4.6],
          [10.6, 2.55],
        ]
      : [
          [-10.9, 2.15],
          [-4.35, 4.65],
          [4.35, 4.65],
          [10.9, 2.15],
        ];
    banks.forEach(([bx, bw], idx) => {
      tierStructures.push(
        <Blocker key={`bl-${row.index}-${idx}`} x={bx} z={row.seatZ} w={bw} d={bankDepth} />,
      );
    });
  }

  // Stepped center & twin side aisles inside bowl: dark risers + rounded nosings + excluded trim layer
  const aisleSteps: ReactNode[] = [];
  const bowlSpan = CINEMA_BOWL_Z_MAX - CINEMA_BOWL_Z_MIN;
  const bowlStepCount = 16;
  const bowlStepH = CINEMA_TOP_TIER_Y / bowlStepCount;
  for (let s = 0; s < bowlStepCount; s++) {
    const stepH = ((s + 1) / bowlStepCount) * CINEMA_TOP_TIER_Y;
    const zCenter = CINEMA_BOWL_Z_MIN + (s + 0.5) * (bowlSpan / bowlStepCount);
    const zFront = CINEMA_BOWL_Z_MIN + s * (bowlSpan / bowlStepCount);
    for (const [ax, aw] of [
      [0, 3.1],
      [-8.2, 2.0],
      [8.2, 2.0],
    ] as const) {
      aisleSteps.push(
        <group key={`aisle-${ax}-${s}`}>
          <mesh position={[ax, stepH / 2, zCenter]} material={cinemaMats.carpetTier} receiveShadow>
            <boxGeometry args={[aw, stepH, bowlSpan / bowlStepCount]} />
          </mesh>
          <mesh position={[ax, stepH - bowlStepH * 0.5, zFront + 0.015]} material={cinemaMats.darkRiser}>
            <boxGeometry args={[aw, bowlStepH * 0.92, 0.03]} />
          </mesh>
          <mesh
            position={[ax, stepH - 0.006, zFront + 0.012]}
            rotation={[0, 0, Math.PI / 2]}
            material={cinemaMats.nosingBody}
          >
            <cylinderGeometry args={[0.018, 0.018, aw - 0.04, 10]} />
          </mesh>
          <mesh
            position={[ax, stepH - 0.022, zFront + 0.002]}
            material={cinemaMats.stepLedStrip}
            ref={(m) => {
              m?.layers.set(CINEMA_STEP_TRIM_LAYER);
            }}
          >
            <boxGeometry args={[aw - 0.24, 0.01, 0.014]} />
          </mesh>
        </group>,
      );
    }
  }

  // Grand Rear Entry Staircases (z = 9.4..13.6 climbing 0 -> 2.56m)
  const rearSpan = 13.6 - 9.4;
  const rearStepCount = 12;
  const rearStepH = CINEMA_TOP_TIER_Y / rearStepCount;
  for (let s = 0; s < rearStepCount; s++) {
    const stepH = ((s + 1) / rearStepCount) * CINEMA_TOP_TIER_Y;
    const zCenter = 13.6 - (s + 0.5) * (rearSpan / rearStepCount);
    const zFront = 13.6 - s * (rearSpan / rearStepCount);
    for (const [ax, aw] of [
      [0, 3.2],
      [-8.2, 2.1],
      [8.2, 2.1],
    ] as const) {
      aisleSteps.push(
        <group key={`rear-${ax}-${s}`}>
          <mesh position={[ax, stepH / 2, zCenter]} material={cinemaMats.carpetTier} receiveShadow>
            <boxGeometry args={[aw, stepH, rearSpan / rearStepCount]} />
          </mesh>
          <mesh position={[ax, stepH - rearStepH * 0.5, zFront - 0.015]} material={cinemaMats.darkRiser}>
            <boxGeometry args={[aw, rearStepH * 0.92, 0.03]} />
          </mesh>
          <mesh
            position={[ax, stepH - 0.006, zFront - 0.012]}
            rotation={[0, 0, Math.PI / 2]}
            material={cinemaMats.nosingBody}
          >
            <cylinderGeometry args={[0.018, 0.018, aw - 0.04, 10]} />
          </mesh>
          <mesh
            position={[ax, stepH - 0.022, zFront - 0.002]}
            material={cinemaMats.stepLedStrip}
            ref={(m) => {
              m?.layers.set(CINEMA_STEP_TRIM_LAYER);
            }}
          >
            <boxGeometry args={[aw - 0.24, 0.01, 0.014]} />
          </mesh>
        </group>,
      );
    }
  }

  return (
    <RoomShell
      width={CINEMA_FOOTPRINT.width}
      depth={CINEMA_FOOTPRINT.depth}
      height={CINEMA_FOOTPRINT.height}
      floor="carpet"
      floorTile={4}
      wallColor="#120c18"
      ceilingColor="#07050c"
      walls={{ south: CINEMA_SOUTH }}
    >
      {/* Royal Crimson & Gold Patterned Carpet across Auditorium & Foyer */}
      <Rug texture={carpetTex} w={35.5} d={43.5} position={[0, 0.01, 0]} />

      {/* Lobby Red Carpet Runner & Gold Brass Trim */}
      <mesh position={[0, 0.022, 17.8]} receiveShadow>
        <boxGeometry args={[3.6, 0.015, 8.4]} />
        <meshStandardMaterial color="#7f1d1d" roughness={0.92} />
      </mesh>
      {[-1.82, 1.82].map((rx) => (
        <mesh key={rx} position={[rx, 0.03, 17.8]}>
          <boxGeometry args={[0.08, 0.02, 8.4]} />
          <meshStandardMaterial color="#d4af37" metalness={0.82} roughness={0.26} />
        </mesh>
      ))}

      {/* Raised Proscenium Stage & Apron Steps */}
      <mesh position={[0, 0.28, -20.3]} receiveShadow castShadow>
        <boxGeometry args={[27.2, 0.56, 3.0]} />
        <meshStandardMaterial color="#1f1113" roughness={0.48} />
      </mesh>
      <mesh position={[0, 0.14, -18.3]} receiveShadow>
        <boxGeometry args={[26.8, 0.28, 1.0]} />
        <meshStandardMaterial color="#2a1618" roughness={0.55} />
      </mesh>
      {Array.from({ length: 15 }).map((_, i) => (
        <mesh key={`foot-${i}`} position={[-10.5 + i * 1.5, 0.57, -18.76]}>
          <sphereGeometry args={[0.06, 8, 8]} />
          <meshStandardMaterial color="#000000" emissive="#fde68a" emissiveIntensity={1.6} />
        </mesh>
      ))}

      {/* Curved IMAX Screen, Curtains & Light Falloff */}
      <CinemaScreen hideHtml={hide3dScreen} />

      {/* Stage Director's Control Lectern */}
      <group position={[9.6, 0, -15.8]}>
        <TerminalKiosk position={[0, 0, 0]} rotation={[0, 0.35, 0]} screen={kioskTex} accent="#fbbf24" />
        <Blocker x={9.6} z={-15.8} w={1.2} d={0.9} />
      </group>

      {/* Top Cross-Aisle Landing & Rear Smoked-Glass Balcony Parapet with Balustrade Posts */}
      <mesh position={[0, CINEMA_TOP_TIER_Y * 0.5, 9.2]} material={cinemaMats.carpetTier} receiveShadow>
        <boxGeometry args={[CINEMA_BOWL_HALF_W * 2, CINEMA_TOP_TIER_Y, 0.44]} />
      </mesh>
      {[
        [-10.95, 3.25],
        [-4.38, 5.5],
        [4.38, 5.5],
        [10.95, 3.25],
      ].map(([bx, bw]) => (
        <group key={`parapet-${bx}`} position={[bx, CINEMA_TOP_TIER_Y + 0.52, 9.4]}>
          <Blocker x={bx} z={9.42} w={bw} d={0.4} />
          <mesh position={[0, -0.46, 0]} material={cinemaMats.darkRiser}>
            <boxGeometry args={[bw, 0.1, 0.14]} />
          </mesh>
          <mesh>
            <boxGeometry args={[bw - 0.14, 0.88, 0.06]} />
            <meshPhysicalMaterial color="#93c5fd" transparent opacity={0.2} roughness={0.08} />
          </mesh>
          <mesh position={[0, 0.48, 0]} rotation={[0, 0, Math.PI / 2]} material={cinemaMats.brassRail}>
            <cylinderGeometry args={[0.038, 0.038, bw, 10]} />
          </mesh>
          {[-bw * 0.46, 0, bw * 0.46].map((px) => (
            <mesh key={px} position={[px, -0.02, 0]} material={cinemaMats.brassRail}>
              <cylinderGeometry args={[0.028, 0.032, 0.98, 8]} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Side Bowl Balustrades separating stepped stadium aisles from flat outer poster galleries */}
      {[-12.7, 12.7].map((bx) => (
        <group key={`side-rail-${bx}`} position={[bx, 0, 1.1]}>
          <Blocker x={bx} z={1.1} w={0.36} d={25.0} />
          <mesh position={[0, 0.95, 0]} material={cinemaMats.darkRiser}>
            <boxGeometry args={[0.16, 1.9, 25.0]} />
          </mesh>
          <mesh position={[0, 1.94, 0]} rotation={[Math.PI / 2, 0, 0]} material={cinemaMats.brassRail}>
            <cylinderGeometry args={[0.045, 0.045, 25.1, 10]} />
          </mesh>
        </group>
      ))}

      {/* Stadium Tiers, Stepped LED Aisles & Instanced 106-Seat Auditorium */}
      {tierStructures}
      {aisleSteps}
      <CinemaSeats castShadows={shadowsEnabled && qualityCfg.castSeatShadows} />

      {/* Atmospheric Lighting, Acoustic Walls, Starfield Ceiling & Volumetric Booth */}
      <CinemaLighting />

      {/* Illuminated Green Emergency EXIT Signs on Side Fire Alcoves */}
      {[-17.65, 17.65].map((ex) => (
        <group
          key={`exit-side-${ex}`}
          position={[ex, 0, -16.8]}
          rotation={[0, ex < 0 ? Math.PI / 2 : -Math.PI / 2, 0]}
        >
          <mesh position={[0, 1.5, 0.05]}>
            <boxGeometry args={[1.6, 3.0, 0.14]} />
            <meshStandardMaterial color="#0f1117" roughness={0.45} metalness={0.5} />
          </mesh>
          <SignBoard
            text="EXIT"
            position={[0, 3.35, 0.14]}
            width={1.2}
            height={0.42}
            color="#34d399"
            bgColor="#052e16"
            emissiveIntensity={1.4}
          />
        </group>
      ))}

      {/* Backlit Art Deco Movie Poster Lightboxes in Lobby & Side Galleries */}
      {[
        { x: -17.68, z: 16.0, rotY: Math.PI / 2, tex: posters[0] },
        { x: -17.68, z: 19.4, rotY: Math.PI / 2, tex: posters[1] },
        { x: 17.68, z: 16.0, rotY: -Math.PI / 2, tex: posters[2] },
        { x: 17.68, z: 19.4, rotY: -Math.PI / 2, tex: posters[3] },
        { x: -17.68, z: -4.2, rotY: Math.PI / 2, tex: posters[2] },
        { x: 17.68, z: -4.2, rotY: -Math.PI / 2, tex: posters[0] },
      ].map((p, idx) => (
        <group key={`poster-${idx}`} position={[p.x, 2.55, p.z]} rotation={[0, p.rotY, 0]}>
          <RoundedBox args={[1.64, 2.34, 0.14]} radius={0.02} smoothness={2}>
            <meshStandardMaterial color="#b45309" metalness={0.85} roughness={0.28} />
          </RoundedBox>
          <mesh position={[0, 0, 0.08]}>
            <planeGeometry args={[1.44, 2.14]} />
            <meshStandardMaterial
              color="#000000"
              emissive="#ffffff"
              emissiveMap={p.tex}
              emissiveIntensity={0.88}
              roughness={0.35}
            />
          </mesh>
        </group>
      ))}

      {/* West Foyer Concessions & Popcorn Counter */}
      <ConcessionsCounter showLight={qualityCfg.maxHouseLights >= 3} />

      {/* East Foyer Box Office Showreel Terminal & Waiting Lounge */}
      <group position={[12.0, 0, 16.4]}>
        <TerminalKiosk position={[0, 0, 0]} rotation={[0, -0.5, 0]} screen={kioskTex} accent="#fbbf24" />
        <Blocker x={12.0} z={16.4} w={1.2} d={0.9} />
        <SignBoard
          text="BOX OFFICE · SHOWREELS"
          subtext="Press [E] for Feature Film & Reels"
          position={[0.8, 2.8, 0.4]}
          rotation={[0, -0.5, 0]}
          width={3.6}
          height={0.72}
          color="#fbbf24"
          bgColor="#120b18"
        />
      </group>
      <Sofa w={2.6} position={[15.4, 0, 18.8]} rotation={[0, -Math.PI / 2, 0]} color="#6b1426" />
      <Blocker x={15.4} z={18.8} w={1.0} d={2.7} />

      {/* Brass Stanchions & Velvet Ropes framing Lobby Red Carpet with cross-walkway gap */}
      {[-2.8, 2.8].map((sx) =>
        [14.4, 15.8, 19.6, 20.8].map((sz, idx) => (
          <group key={`stan-${sx}-${sz}`} position={[sx, 0, sz]}>
            <mesh position={[0, 0.46, 0]}>
              <cylinderGeometry args={[0.035, 0.045, 0.92, 10]} />
              <meshStandardMaterial color="#d4af37" metalness={0.85} roughness={0.22} />
            </mesh>
            <mesh position={[0, 0.94, 0]}>
              <sphereGeometry args={[0.065, 10, 10]} />
              <meshStandardMaterial color="#d4af37" metalness={0.85} roughness={0.22} />
            </mesh>
            <mesh position={[0, 0.03, 0]}>
              <cylinderGeometry args={[0.18, 0.2, 0.06, 14]} />
              <meshStandardMaterial color="#d4af37" metalness={0.85} roughness={0.25} />
            </mesh>
            {(idx === 0 || idx === 2) && (
              <mesh position={[0, 0.78, idx === 0 ? 0.7 : 0.6]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.025, 0.025, idx === 0 ? 1.4 : 1.2, 8]} />
                <meshStandardMaterial color="#991b1b" roughness={0.88} />
              </mesh>
            )}
          </group>
        )),
      )}
    </RoomShell>
  );
}
