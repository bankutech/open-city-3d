import { useRef, useSyncExternalStore } from 'react';
import { Html } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import type * as THREE from 'three';
import { livePedestrians } from '../vehicles/liveMotion';
import { useGameStore } from '../store/useGameStore';
import { personaFor } from './persona';
import {
  getConversationSnapshot,
  subscribeConversations,
  type BubbleView,
} from './conversationDirector';

const BUBBLE_HEIGHT = 2.75;
const COMPACT_DISTANCE = 45;
const HIDE_DISTANCE = 120;

function Bubble({ view }: { view: BubbleView }) {
  const group = useRef<THREE.Group>(null);
  const fullRef = useRef<HTMLDivElement>(null);
  const compactRef = useRef<HTMLDivElement>(null);
  const camera = useThree((s) => s.camera);
  const persona = personaFor(view.speaker);

  useFrame(() => {
    const g = group.current;
    if (!g) return;
    const bx = livePedestrians.x[view.speaker];
    const bz = livePedestrians.z[view.speaker];
    if (!Number.isFinite(bx) || !Number.isFinite(bz)) {
      g.visible = false;
      if (fullRef.current) fullRef.current.style.display = 'none';
      if (compactRef.current) compactRef.current.style.display = 'none';
      return;
    }
    g.position.set(bx, BUBBLE_HEIGHT, bz);
    const d = camera.position.distanceTo(g.position);
    const visible = Number.isFinite(d) && d < HIDE_DISTANCE;
    g.visible = visible;
    const compact = d >= COMPACT_DISTANCE;
    if (fullRef.current) fullRef.current.style.display = visible && !compact ? 'block' : 'none';
    if (compactRef.current) compactRef.current.style.display = visible && compact ? 'block' : 'none';
  });

  return (
    <group ref={group}>
      <Html center zIndexRange={[20, 0]} style={{ pointerEvents: 'none' }}>
        <div ref={fullRef} key={view.key} className="npc-bubble">
          <div className="npc-bubble-name">{persona.name}</div>
          <div className="npc-bubble-text">{view.text}</div>
        </div>
        <div ref={compactRef} className="npc-bubble-compact" style={{ display: 'none' }}>
          {persona.name}
        </div>
      </Html>
    </group>
  );
}

export function SpeechBubbles() {
  const introPlaying = useGameStore((s) => s.introPlaying);
  const views = useSyncExternalStore(subscribeConversations, getConversationSnapshot, getConversationSnapshot);
  if (introPlaying) return null;
  return (
    <group>
      {views.map((view) => (
        <Bubble key={view.key} view={view} />
      ))}
    </group>
  );
}
