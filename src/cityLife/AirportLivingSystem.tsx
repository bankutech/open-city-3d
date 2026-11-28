import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { audioEngine } from '../audio/AudioEngine';
import { useGameStore } from '../store/useGameStore';
import { clampDelta } from '../utils/frameDelta';
import { livePlayer } from '../vehicles/liveMotion';
import {
  AIRPORT_GATES,
  BOARDING_ANNOUNCE_INTERVAL_SEC,
  createInitialAirportDirector,
  GATE_BY_ID,
  isPlayerNearAirport,
  stepAirportDirector,
  type AirportPassengerState,
} from './airportSimulation';

interface AgentMeshRefs {
  root: THREE.Group | null;
  body: THREE.Group | null;
  leftLeg: THREE.Group | null;
  rightLeg: THREE.Group | null;
  leftArm: THREE.Group | null;
  rightArm: THREE.Group | null;
  head: THREE.Group | null;
  bag: THREE.Group | null;
}

const badgeTextureCache = new Map<string, THREE.CanvasTexture>();

function getSpeechBadgeTexture(text: string, borderColor: string): THREE.CanvasTexture {
  const key = `${text}|${borderColor}`;
  const cached = badgeTextureCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = 'rgba(7, 15, 28, 0.92)';
    ctx.beginPath();
    ctx.roundRect(12, 14, 488, 92, 20);
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = borderColor;
    ctx.stroke();

    ctx.fillStyle = borderColor;
    ctx.beginPath();
    ctx.arc(36, 60, 8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 28px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 56, 60);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  badgeTextureCache.set(key, tex);
  return tex;
}

export function ArticulatedAirportPerson({
  shirtColor,
  pantsColor,
  skinColor,
  hairColor,
  bagColor,
  hasBadgeText,
  badgeColor,
  isUniformed = false,
  registerRefs,
  registerBadgeSprite,
  defaultBadgeTex,
}: {
  shirtColor: string;
  pantsColor: string;
  skinColor: string;
  hairColor: string;
  bagColor?: string;
  hasBadgeText?: string;
  badgeColor?: string;
  isUniformed?: boolean;
  registerRefs?: (refs: AgentMeshRefs) => void;
  registerBadgeSprite?: (sprite: THREE.Sprite | null) => void;
  defaultBadgeTex?: THREE.CanvasTexture;
}) {
  const refs = useRef<AgentMeshRefs>({
    root: null,
    body: null,
    leftLeg: null,
    rightLeg: null,
    leftArm: null,
    rightArm: null,
    head: null,
    bag: null,
  });

  const badgeTex = useMemo(
    () => (hasBadgeText ? getSpeechBadgeTexture(hasBadgeText, badgeColor ?? '#38bdf8') : null),
    [hasBadgeText, badgeColor],
  );

  return (
    <group
      ref={(el) => {
        refs.current.root = el;
        registerRefs?.(refs.current);
      }}
    >
      <group
        ref={(el) => {
          refs.current.body = el;
        }}
      >
        {/* Left & Right Legs pivoted at hip y = 0.78 */}
        <group
          position={[-0.1, 0.78, 0]}
          ref={(el) => {
            refs.current.leftLeg = el;
          }}
        >
          <mesh position={[0, -0.36, 0]} castShadow>
            <boxGeometry args={[0.14, 0.72, 0.16]} />
            <meshStandardMaterial color={pantsColor} roughness={0.82} />
          </mesh>
          <mesh position={[0, -0.74, 0.03]}>
            <boxGeometry args={[0.15, 0.08, 0.22]} />
            <meshStandardMaterial color="#0f172a" roughness={0.7} />
          </mesh>
        </group>

        <group
          position={[0.1, 0.78, 0]}
          ref={(el) => {
            refs.current.rightLeg = el;
          }}
        >
          <mesh position={[0, -0.36, 0]} castShadow>
            <boxGeometry args={[0.14, 0.72, 0.16]} />
            <meshStandardMaterial color={pantsColor} roughness={0.82} />
          </mesh>
          <mesh position={[0, -0.74, 0.03]}>
            <boxGeometry args={[0.15, 0.08, 0.22]} />
            <meshStandardMaterial color="#0f172a" roughness={0.7} />
          </mesh>
        </group>

        {/* Torso + Airline Badge / Shirt */}
        <mesh position={[0, 1.08, 0]} castShadow>
          <boxGeometry args={[0.4, 0.56, 0.22]} />
          <meshStandardMaterial color={shirtColor} roughness={0.68} />
        </mesh>
        {isUniformed && (
          <mesh position={[0, 1.18, 0.115]}>
            <boxGeometry args={[0.08, 0.26, 0.02]} />
            <meshStandardMaterial color="#ffc23a" roughness={0.4} />
          </mesh>
        )}

        {/* Solid Neck Bridging Torso & Head */}
        <mesh position={[0, 1.38, 0]}>
          <cylinderGeometry args={[0.065, 0.075, 0.14, 10]} />
          <meshStandardMaterial color={skinColor} roughness={0.65} />
        </mesh>

        {/* Left & Right Arms pivoted at shoulder y = 1.28 */}
        <group
          position={[-0.26, 1.28, 0]}
          ref={(el) => {
            refs.current.leftArm = el;
          }}
        >
          <mesh position={[0, -0.22, 0]} castShadow>
            <boxGeometry args={[0.11, 0.44, 0.12]} />
            <meshStandardMaterial color={shirtColor} roughness={0.68} />
          </mesh>
          <mesh position={[0, -0.46, 0]}>
            <boxGeometry args={[0.1, 0.1, 0.1]} />
            <meshStandardMaterial color={skinColor} roughness={0.65} />
          </mesh>
        </group>

        <group
          position={[0.26, 1.28, 0]}
          ref={(el) => {
            refs.current.rightArm = el;
          }}
        >
          <mesh position={[0, -0.22, 0]} castShadow>
            <boxGeometry args={[0.11, 0.44, 0.12]} />
            <meshStandardMaterial color={shirtColor} roughness={0.68} />
          </mesh>
          <mesh position={[0, -0.46, 0]}>
            <boxGeometry args={[0.1, 0.1, 0.1]} />
            <meshStandardMaterial color={skinColor} roughness={0.65} />
          </mesh>
        </group>

        {/* Head, Hair, Eyes & Mouth */}
        <group
          position={[0, 1.54, 0]}
          ref={(el) => {
            refs.current.head = el;
          }}
        >
          <mesh castShadow>
            <boxGeometry args={[0.24, 0.25, 0.24]} />
            <meshStandardMaterial color={skinColor} roughness={0.64} />
          </mesh>
          <mesh position={[0, 0.12, -0.01]}>
            <boxGeometry args={[0.255, 0.09, 0.255]} />
            <meshStandardMaterial color={isUniformed ? '#0f172a' : hairColor} roughness={0.85} />
          </mesh>
          {isUniformed && (
            <mesh position={[0, 0.09, 0.13]}>
              <boxGeometry args={[0.23, 0.03, 0.09]} />
              <meshStandardMaterial color="#0284c7" roughness={0.5} />
            </mesh>
          )}
          <mesh position={[-0.05, 0.025, 0.122]}>
            <boxGeometry args={[0.036, 0.036, 0.014]} />
            <meshStandardMaterial color="#0f172a" />
          </mesh>
          <mesh position={[0.05, 0.025, 0.122]}>
            <boxGeometry args={[0.036, 0.036, 0.014]} />
            <meshStandardMaterial color="#0f172a" />
          </mesh>
          <mesh position={[0, -0.045, 0.122]}>
            <boxGeometry args={[0.07, 0.022, 0.014]} />
            <meshStandardMaterial color="#7c2d12" />
          </mesh>
        </group>
      </group>

      {/* Rolling Carry-On Suitcase */}
      {bagColor && (
        <group
          position={[0.36, 0.28, -0.14]}
          ref={(el) => {
            refs.current.bag = el;
          }}
        >
          <mesh castShadow>
            <boxGeometry args={[0.18, 0.42, 0.3]} />
            <meshStandardMaterial color={bagColor} roughness={0.5} metalness={0.2} />
          </mesh>
          <mesh position={[0, 0.34, 0]}>
            <boxGeometry args={[0.04, 0.3, 0.12]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.75} />
          </mesh>
        </group>
      )}

      {/* Optional World Label Sprite */}
      {badgeTex && (
        <sprite position={[0, 2.38, 0]} scale={[3.4, 0.85, 1]}>
          <spriteMaterial map={badgeTex} transparent depthWrite={false} />
        </sprite>
      )}
      {registerBadgeSprite && defaultBadgeTex && (
        <sprite
          ref={registerBadgeSprite}
          position={[0, 2.38, 0]}
          scale={[3.8, 0.92, 1]}
          visible={false}
        >
          <spriteMaterial map={defaultBadgeTex} transparent depthWrite={false} />
        </sprite>
      )}
    </group>
  );
}

function TicketCounterAgent({
  position,
  label,
  phaseOffset = 0,
}: {
  position: [number, number, number];
  label?: string;
  phaseOffset?: number;
}) {
  const refs = useRef<AgentMeshRefs | null>(null);

  useFrame((state) => {
    const t = state.clock.elapsedTime + phaseOffset;
    const r = refs.current;
    if (!r) return;
    if (r.rightArm) {
      r.rightArm.rotation.x = -0.65 + Math.sin(t * 2.8) * 0.25;
      r.rightArm.rotation.z = -0.12;
    }
    if (r.leftArm) {
      r.leftArm.rotation.x = -0.5 + Math.cos(t * 2.2) * 0.16;
    }
    if (r.head) {
      r.head.rotation.y = Math.sin(t * 1.1) * 0.22;
    }
  });

  return (
    <group position={position} rotation={[0, Math.PI * 0.5, 0]}>
      <ArticulatedAirportPerson
        shirtColor="#0f172a"
        pantsColor="#0f172a"
        skinColor="#e2b494"
        hairColor="#1c1917"
        isUniformed
        hasBadgeText={label}
        badgeColor="#ffc23a"
        registerRefs={(r) => {
          refs.current = r;
        }}
      />
    </group>
  );
}

export function AirportLivingSystem() {
  const directorRef = useRef(createInitialAirportDirector());
  const paxRefs = useRef<(AgentMeshRefs | null)[]>([]);
  const badgeSpritesRef = useRef<(THREE.Sprite | null)[]>([]);
  const wasNearAirportRef = useRef(false);
  const lastStageBadgeRef = useRef<string[]>([]);

  const initialSnapshots = useMemo(() => {
    return directorRef.current.passengers.map((p) => ({ ...p }));
  }, []);

  const badgeTextures = useMemo(() => {
    return {
      arriving: getSpeechBadgeTexture('Heading to Ticket Desk...', '#94a3b8'),
      'buying-ticket': getSpeechBadgeTexture('Buying Flight Ticket!', '#ffc23a'),
      'walking-to-gate': getSpeechBadgeTexture('Ticket Ready -> To Gate', '#38bdf8'),
      'waiting-at-gate': getSpeechBadgeTexture('Waiting for PA Voice...', '#a78bfa'),
      'boarding-plane': getSpeechBadgeTexture('PA Called! Boarding Plane!', '#34d399'),
    };
  }, []);

  useFrame((state, rawDelta) => {
    const store = useGameStore.getState();
    if (store.isPaused) return;

    const dt = clampDelta(rawDelta);
    const director = directorRef.current;

    const px = livePlayer.position.x;
    const pz = livePlayer.position.z;
    const near = isPlayerNearAirport(px, pz, store.activeInteriorId);
    if (near && !wasNearAirportRef.current) {
      // Queue an announcement shortly after arriving at the airport so players witness the PA + boarding right away.
      if (director.nextAnnouncementAt - director.elapsed > 3.2) {
        director.nextAnnouncementAt = director.elapsed + 2.8;
      }
    }
    wasNearAirportRef.current = near;

    const event = stepAirportDirector(director, dt);
    if (event && near && !store.introPlaying) {
      if (!store.muted) {
        const vol = Math.min(1, store.masterVolume * store.sfxVolume);
        audioEngine.playAirportAnnouncement(event.message, vol);
      }
      store.setAirportAnnouncement({
        flight: event.gate.flight,
        gate: event.gate.gateLabel,
        destination: event.gate.destination,
        text: event.message,
        expiresAt: Date.now() + 9200,
      });
    }

    // Distance skip when both player & camera are far in downtown outside West Airport
    const renderActive =
      px < -460 ||
      state.camera.position.x < -460 ||
      Math.hypot(px - 240, pz + 225) < 180;

    // Pick at most one representative speech badge per stage so labels stay crisp and legible
    const shownStage = new Set<string>();

    for (let i = 0; i < director.passengers.length; i++) {
      const p: AirportPassengerState = director.passengers[i];
      const r = paxRefs.current[i];
      if (!r?.root) continue;

      if (!renderActive || !p.visible) {
        r.root.visible = false;
        continue;
      }

      r.root.visible = true;
      r.root.position.set(p.x, p.y, p.z);
      r.root.rotation.set(0, p.yaw, 0);

      const isWaitingSeated = p.stage === 'waiting-at-gate';
      const isBuying = p.stage === 'buying-ticket';
      const isBoardingWait = p.stage === 'boarding-plane' && p.stageTimer < p.boardingDelay;
      const isMoving = !isWaitingSeated && !isBuying && !isBoardingWait;

      if (r.body) {
        if (isWaitingSeated) {
          r.body.position.y = -0.3;
        } else if (isMoving) {
          r.body.position.y = Math.abs(Math.sin(p.walkPhase)) * 0.045;
        } else {
          r.body.position.y = 0;
        }
      }

      const legSwing = isMoving ? Math.sin(p.walkPhase) * 0.55 : 0;
      if (r.leftLeg) {
        r.leftLeg.rotation.x = isWaitingSeated ? -1.38 : legSwing;
      }
      if (r.rightLeg) {
        r.rightLeg.rotation.x = isWaitingSeated ? -1.38 : -legSwing;
      }
      if (r.leftArm) {
        r.leftArm.rotation.x = isWaitingSeated
          ? -0.35
          : isBuying
            ? -0.45 + Math.sin(state.clock.elapsedTime * 3 + p.id) * 0.1
            : -legSwing * 0.65;
      }
      if (r.rightArm) {
        r.rightArm.rotation.x = isWaitingSeated
          ? -0.35
          : isBuying
            ? -0.68 + Math.sin(state.clock.elapsedTime * 4 + p.id) * 0.16
            : legSwing * 0.65;
      }
      if (r.head) {
        r.head.rotation.y = isWaitingSeated
          ? Math.sin(state.clock.elapsedTime * 0.8 + p.id) * 0.25
          : isBuying
            ? Math.sin(state.clock.elapsedTime * 1.4 + p.id) * 0.12
            : 0;
      }
      if (r.bag) {
        r.bag.position.set(0.36, isWaitingSeated ? 0.22 : 0.28, isWaitingSeated ? 0.2 : -0.16);
        r.bag.rotation.x = isMoving ? 0.16 : 0;
      }

      const sprite = badgeSpritesRef.current[i];
      if (sprite) {
        const distToPlayer = Math.hypot(p.x - px, p.z - pz);
        const stageKey = `${p.gateId}:${p.stage}`;
        const allowBadge =
          distToPlayer < 78 &&
          p.stage !== 'boarded' &&
          !shownStage.has(stageKey) &&
          (p.stage === 'buying-ticket' ||
            p.stage === 'waiting-at-gate' ||
            p.stage === 'boarding-plane' ||
            p.stage === 'walking-to-gate');

        if (allowBadge) {
          shownStage.add(stageKey);
          sprite.visible = true;
          const gate = GATE_BY_ID[p.gateId];
          const texKey = p.stage;
          const desiredText =
            p.stage === 'buying-ticket'
              ? `Buying Ticket · ${gate.flight}`
              : p.stage === 'waiting-at-gate'
                ? `Waiting · ${gate.gateLabel} (Listening)`
                : p.stage === 'boarding-plane'
                  ? `PA Called! Boarding ${gate.gateLabel}`
                  : `To ${gate.gateLabel} Waiting Lounge`;
          if (lastStageBadgeRef.current[i] !== desiredText) {
            lastStageBadgeRef.current[i] = desiredText;
            const color =
              texKey === 'buying-ticket'
                ? '#ffc23a'
                : texKey === 'boarding-plane'
                  ? '#34d399'
                  : texKey === 'waiting-at-gate'
                    ? '#a78bfa'
                    : '#38bdf8';
            (sprite.material as THREE.SpriteMaterial).map = getSpeechBadgeTexture(desiredText, color);
            (sprite.material as THREE.SpriteMaterial).needsUpdate = true;
          }
          void badgeTextures;
        } else {
          sprite.visible = false;
        }
      }
    }
  });

  // Ensure interval constant stays referenced cleanly
  void BOARDING_ANNOUNCE_INTERVAL_SEC;

  return (
    <group>
      {/* 3 Uniformed Check-In Ticket Counter Agents behind airport desks */}
      <TicketCounterAgent
        position={[-697.8, 0.095, -95]}
        label="Tickets · Gate 2"
        phaseOffset={0}
      />
      <TicketCounterAgent
        position={[-697.8, 0.095, -60]}
        label="Buy Tickets Here! Gates 2–4"
        phaseOffset={1.4}
      />
      <TicketCounterAgent
        position={[-697.8, 0.095, -25]}
        label="Tickets · Gate 4"
        phaseOffset={2.7}
      />

      {/* Gate Boarding Attendants at Gates 2, 3, 4 portals */}
      {AIRPORT_GATES.map((gate, gi) => (
        <TicketCounterAgent
          key={`attendant-${gate.id}`}
          position={[-743.2, 0.095, gate.gz + 3.4]}
          label={gi === 0 ? `Jetway · ${gate.flight}` : undefined}
          phaseOffset={gi * 1.1}
        />
      ))}

      {/* 18 Articulated Airport Passengers (Arrive -> Buy Ticket -> Gate Waiting -> PA Boarding -> Enter Plane) */}
      {initialSnapshots.map((p, idx) => (
        <ArticulatedAirportPerson
          key={`ap-pax-${p.id}`}
          shirtColor={p.shirtColor}
          pantsColor={p.pantsColor}
          skinColor={p.skinColor}
          hairColor={p.hairColor}
          bagColor={p.bagColor}
          defaultBadgeTex={badgeTextures['waiting-at-gate']}
          registerBadgeSprite={(sp) => {
            badgeSpritesRef.current[idx] = sp;
          }}
          registerRefs={(r) => {
            paxRefs.current[idx] = r;
          }}
        />
      ))}
    </group>
  );
}

/**
 * Compact interior ticket-buying, concourse waiting, and PA-triggered boarding crew
 * rendered inside airport terminal interiors (`FreeCity International Airport`).
 */
export function AirportInteriorConcourseLife() {
  const directorRef = useRef({ elapsed: 0, announced: false, nextAnnounce: 3.5 });
  const waitingRefs = useRef<(AgentMeshRefs | null)[]>([]);
  const buyerRef = useRef<AgentMeshRefs | null>(null);

  useFrame((state, rawDelta) => {
    const store = useGameStore.getState();
    if (store.isPaused) return;
    const dt = clampDelta(rawDelta);
    const dir = directorRef.current;
    dir.elapsed += dt;

    if (dir.elapsed >= dir.nextAnnounce) {
      dir.announced = true;
      dir.nextAnnounce = dir.elapsed + 22;
      const msg =
        'Attention FreeCity International Airport passengers, FreeCity Airlines Flight FC-118 is now boarding at the North Gate. Please proceed to the aircraft.';
      if (!store.muted) {
        audioEngine.playAirportAnnouncement(msg, Math.min(1, store.masterVolume * store.sfxVolume));
      }
      store.setAirportAnnouncement({
        flight: 'FC-118',
        gate: 'NORTH GATE',
        destination: 'Mega Airport Hub',
        text: msg,
        expiresAt: Date.now() + 9000,
      });
    }

    // Animate passenger at ticket desk buying ticket then walking toward waiting bench / gate
    const b = buyerRef.current;
    if (b?.root) {
      const cycle = (dir.elapsed * 0.085) % 1;
      if (cycle < 0.35) {
        b.root.position.set(1.4, 0, -6.2);
        b.root.rotation.set(0, Math.PI, 0);
        if (b.leftLeg) b.leftLeg.rotation.x = 0;
        if (b.rightLeg) b.rightLeg.rotation.x = 0;
        if (b.rightArm) b.rightArm.rotation.x = -0.7 + Math.sin(state.clock.elapsedTime * 3.2) * 0.2;
      } else {
        const walkT = (cycle - 0.35) / 0.65;
        b.root.position.set(1.4 * (1 - walkT), 0, -6.2 - walkT * 6.4);
        b.root.rotation.set(0, Math.PI, 0);
        const swing = Math.sin(dir.elapsed * 7.5) * 0.55;
        if (b.leftLeg) b.leftLeg.rotation.x = swing;
        if (b.rightLeg) b.rightLeg.rotation.x = -swing;
        if (b.rightArm) b.rightArm.rotation.x = swing * 0.6;
        if (b.leftArm) b.leftArm.rotation.x = -swing * 0.6;
      }
    }

    // Seated / boarding waiting passengers at concourse benches (-8.2, 2.5) and (8.2, 2.5)
    const cyclePhase = (dir.elapsed - 3.5 + 22) % 22;
    const isBoardingNow = dir.announced && cyclePhase < 9.5;
    const baseCoords: [number, number, number][] = [
      [-8.2, 1.8, Math.PI / 2],
      [-8.2, 3.2, Math.PI / 2],
      [8.2, 2.5, -Math.PI / 2],
    ];
    for (let i = 0; i < baseCoords.length; i++) {
      const r = waitingRefs.current[i];
      if (!r?.root) continue;
      const [sx, sz, syaw] = baseCoords[i];
      if (!isBoardingNow) {
        r.root.visible = true;
        r.root.position.set(sx, 0, sz);
        r.root.rotation.set(0, syaw, 0);
        if (r.body) r.body.position.y = -0.3;
        if (r.leftLeg) r.leftLeg.rotation.x = -1.35;
        if (r.rightLeg) r.rightLeg.rotation.x = -1.35;
        if (r.rightArm) r.rightArm.rotation.x = -0.35;
        if (r.leftArm) r.leftArm.rotation.x = -0.35;
      } else {
        const tWalk = Math.max(0, (cyclePhase - i * 0.6) / 6.5);
        if (tWalk >= 1) {
          r.root.visible = false;
        } else {
          r.root.visible = true;
          const x = sx * (1 - tWalk);
          const z = sz + (-12.8 - sz) * tWalk;
          r.root.position.set(x, 0, z);
          r.root.rotation.set(0, Math.atan2(-x, -12.8 - sz), 0);
          if (r.body) r.body.position.y = Math.abs(Math.sin(dir.elapsed * 7.5 + i)) * 0.04;
          const swing = Math.sin(dir.elapsed * 7.8 + i) * 0.55;
          if (r.leftLeg) r.leftLeg.rotation.x = swing;
          if (r.rightLeg) r.rightLeg.rotation.x = -swing;
          if (r.rightArm) r.rightArm.rotation.x = swing * 0.65;
          if (r.leftArm) r.leftArm.rotation.x = -swing * 0.65;
        }
      }
    }
  });

  return (
    <group>
      {/* Check-in Agent behind Terminal Reception Desk */}
      <TicketCounterAgent position={[0, 0, -9.8]} label="Check-In & Boarding" />

      {/* Ticket-buying passenger */}
      <ArticulatedAirportPerson
        shirtColor="#0284c7"
        pantsColor="#1e293b"
        skinColor="#e2b494"
        hairColor="#1c1917"
        bagColor="#0369a1"
        hasBadgeText="Buying Ticket..."
        badgeColor="#ffc23a"
        registerRefs={(r) => {
          buyerRef.current = r;
        }}
      />

      {/* 3 Concourse Waiting Passengers who stand and board on PA call */}
      {[
        { shirt: '#e11d48', bag: '#991b1b', label: 'Waiting for PA Call' },
        { shirt: '#10b981', bag: '#374151', label: undefined },
        { shirt: '#f59e0b', bag: '#0f172a', label: undefined },
      ].map((cfg, idx) => (
        <ArticulatedAirportPerson
          key={`int-pax-${idx}`}
          shirtColor={cfg.shirt}
          pantsColor="#334155"
          skinColor="#c68b6e"
          hairColor="#3b2416"
          bagColor={cfg.bag}
          hasBadgeText={cfg.label}
          badgeColor="#34d399"
          registerRefs={(r) => {
            waitingRefs.current[idx] = r;
          }}
        />
      ))}
    </group>
  );
}
