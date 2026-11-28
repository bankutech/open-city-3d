import { useSyncExternalStore } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { livePedestrians } from '../vehicles/liveMotion';
import { useGameStore } from '../store/useGameStore';
import { personaFor } from './persona';
import {
  getConversationSnapshot,
  subscribeConversations,
} from './conversationDirector';

const BUBBLE_HEIGHT = 2.75;
const COMPACT_DISTANCE = 68;
const HIDE_DISTANCE = 135;

interface BubbleRefs {
  root: HTMLDivElement | null;
  full: HTMLDivElement | null;
  compact: HTMLDivElement | null;
}

const bubbleNodes = new Map<string, BubbleRefs>();
const worldScratch = new THREE.Vector3();
const projScratch = new THREE.Vector3();

function getOrCreateRefs(key: string): BubbleRefs {
  let entry = bubbleNodes.get(key);
  if (!entry) {
    entry = { root: null, full: null, compact: null };
    bubbleNodes.set(key, entry);
  }
  return entry;
}

export function SpeechBubbles() {
  const { camera, size } = useThree();

  useFrame(() => {
    const store = useGameStore.getState();
    if (store.introPlaying || store.activeInteriorId) return;

    const views = getConversationSnapshot();
    for (const view of views) {
      const refs = bubbleNodes.get(view.key);
      if (!refs?.root) continue;

      const bx = livePedestrians.x[view.speaker];
      const bz = livePedestrians.z[view.speaker];
      if (!Number.isFinite(bx) || !Number.isFinite(bz)) {
        refs.root.style.display = 'none';
        continue;
      }

      worldScratch.set(bx, BUBBLE_HEIGHT, bz);
      const dist = camera.position.distanceTo(worldScratch);
      if (!Number.isFinite(dist) || dist >= HIDE_DISTANCE) {
        refs.root.style.display = 'none';
        continue;
      }

      projScratch.copy(worldScratch).project(camera);
      if (projScratch.z < -1 || projScratch.z > 1) {
        refs.root.style.display = 'none';
        continue;
      }

      const sx = (projScratch.x * 0.5 + 0.5) * size.width;
      const sy = (-projScratch.y * 0.5 + 0.5) * size.height;
      if (sx < -160 || sx > size.width + 160 || sy < -100 || sy > size.height + 120) {
        refs.root.style.display = 'none';
        continue;
      }

      const compact = dist >= COMPACT_DISTANCE;
      refs.root.style.display = 'block';
      refs.root.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
      if (refs.full) refs.full.style.display = compact ? 'none' : 'block';
      if (refs.compact) refs.compact.style.display = compact ? 'block' : 'none';
    }
  });

  return null;
}

export function SpeechBubblesOverlay() {
  const introPlaying = useGameStore((s) => s.introPlaying);
  const activeInteriorId = useGameStore((s) => s.activeInteriorId);
  const views = useSyncExternalStore(
    subscribeConversations,
    getConversationSnapshot,
    getConversationSnapshot,
  );

  if (introPlaying || activeInteriorId || views.length === 0) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-10 overflow-hidden" aria-hidden="true">
      {views.map((view) => {
        const persona = personaFor(view.speaker);
        const refs = getOrCreateRefs(view.key);
        return (
          <div
            key={view.key}
            ref={(el) => {
              refs.root = el;
              if (!el) bubbleNodes.delete(view.key);
            }}
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              display: 'none',
              willChange: 'transform',
            }}
          >
            <div
              ref={(el) => {
                refs.full = el;
              }}
              className="npc-bubble"
            >
              <div className="npc-bubble-name">
                {view.partnerName ? `${persona.name} → ${view.partnerName}` : persona.name}
              </div>
              <div className="npc-bubble-text">{view.text}</div>
            </div>
            <div
              ref={(el) => {
                refs.compact = el;
              }}
              className="npc-bubble-compact"
              style={{ display: 'none' }}
            >
              {persona.name}
            </div>
          </div>
        );
      })}
    </div>
  );
}
