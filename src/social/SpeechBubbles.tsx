import { useLayoutEffect, useRef, useSyncExternalStore } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { livePedestrians } from '../vehicles/liveMotion';
import { useGameStore } from '../store/useGameStore';
import { personaFor } from './persona';
import { getConversationSnapshot, subscribeConversations } from './conversationDirector';
import { getIndoorSpeechSnapshot, subscribeIndoorSpeech } from './indoorSpeech';

const OUTDOOR_BUBBLE_HEIGHT = 2.18;
const INDOOR_BUBBLE_HEIGHT = 2.02;
const COMPACT_DISTANCE = 85;
const HIDE_DISTANCE = 140;

interface BubbleRefs {
    root: HTMLDivElement | null;
    full: HTMLDivElement | null;
    compact: HTMLDivElement | null;
}

const bubbleNodes = new Map<string, BubbleRefs>();
const worldScratch = new THREE.Vector3();
const projScratch = new THREE.Vector3();

function projectToBubbleDom(
    refs: BubbleRefs,
    camera: THREE.Camera,
    width: number,
    height: number,
    wx: number,
    wy: number,
    wz: number,
) {
    if (!refs.root) return;
    if (!Number.isFinite(wx) || !Number.isFinite(wz)) {
        refs.root.style.visibility = 'hidden';
        return;
    }
    worldScratch.set(wx, wy, wz);
    const dist = camera.position.distanceTo(worldScratch);
    if (!Number.isFinite(dist) || dist >= HIDE_DISTANCE) {
        refs.root.style.visibility = 'hidden';
        return;
    }
    projScratch.copy(worldScratch).project(camera);
    if (projScratch.z < -1 || projScratch.z > 1) {
        refs.root.style.visibility = 'hidden';
        return;
    }
    const sx = (projScratch.x * 0.5 + 0.5) * width;
    const sy = (-projScratch.y * 0.5 + 0.5) * height;
    if (sx < -180 || sx > width + 180 || sy < -80 || sy > height + 100) {
        refs.root.style.visibility = 'hidden';
        return;
    }
    const compact = dist >= COMPACT_DISTANCE;
    refs.root.style.visibility = 'visible';
    refs.root.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
    if (refs.full) refs.full.style.display = compact ? 'none' : 'block';
    if (refs.compact) refs.compact.style.display = compact ? 'block' : 'none';
}

export function syncOutdoorSpeechBubbles(camera: THREE.Camera, width: number, height: number) {
    camera.updateMatrixWorld();
    const views = getConversationSnapshot();
    for (const view of views) {
        const refs = bubbleNodes.get(view.key);
        if (refs?.root) {
            const bx = livePedestrians.x[view.speaker];
            const bz = livePedestrians.z[view.speaker];
            projectToBubbleDom(refs, camera, width, height, bx, OUTDOOR_BUBBLE_HEIGHT, bz);
        }
        if (view.listener !== undefined) {
            const lRefs = bubbleNodes.get(`listen-${view.key}`);
            if (lRefs?.root) {
                const lx = livePedestrians.x[view.listener];
                const lz = livePedestrians.z[view.listener];
                projectToBubbleDom(lRefs, camera, width, height, lx, OUTDOOR_BUBBLE_HEIGHT - 0.12, lz);
            }
        }
    }
}

export function SpeechBubbles() {
    const { camera, size } = useThree();
    useFrame(() => {
        const store = useGameStore.getState();
        if (store.introPlaying || store.activeInteriorId) return;
        syncOutdoorSpeechBubbles(camera, size.width, size.height);
    });
    return null;
}

export function InteriorSpeechBubbles() {
    const { camera, size } = useThree();
    useFrame(() => {
        const store = useGameStore.getState();
        if (!store.activeInteriorId) return;
        camera.updateMatrixWorld();
        const items = getIndoorSpeechSnapshot();
        for (const item of items) {
            const refs = bubbleNodes.get(item.key);
            if (!refs?.root) continue;
            projectToBubbleDom(refs, camera, size.width, size.height, item.x, item.y + INDOOR_BUBBLE_HEIGHT, item.z);
        }
    });
    return null;
}

interface BubbleDisplayItem {
    nodeKey: string;
    header: string;
    compactName: string;
    text: string;
    listenerOnly?: boolean;
}

function SpeechBubbleItem({ item }: { item: BubbleDisplayItem }) {
    const rootRef = useRef<HTMLDivElement | null>(null);
    const fullRef = useRef<HTMLDivElement | null>(null);
    const compactRef = useRef<HTMLDivElement | null>(null);

    useLayoutEffect(() => {
        const entry: BubbleRefs = {
            root: rootRef.current,
            full: fullRef.current,
            compact: compactRef.current,
        };
        if (entry.root && !entry.root.dataset.init) {
            entry.root.dataset.init = '1';
            entry.root.style.visibility = 'hidden';
            entry.root.style.transform = 'translate3d(-9999px, -9999px, 0)';
        }
        bubbleNodes.set(item.nodeKey, entry);
        return () => {
            if (bubbleNodes.get(item.nodeKey) === entry) {
                bubbleNodes.delete(item.nodeKey);
            }
        };
    }, [item.nodeKey]);

    if (item.listenerOnly) {
        return (
            <div
                ref={rootRef}
                style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    willChange: 'transform',
                }}
            >
                <div ref={fullRef} className="npc-bubble-compact">
                    {item.compactName}
                </div>
            </div>
        );
    }

    return (
        <div
            ref={rootRef}
            style={{
                position: 'absolute',
                top: 0,
                left: 0,
                willChange: 'transform',
            }}
        >
            <div ref={fullRef} className="npc-bubble">
                <div className="npc-bubble-name">{item.header}</div>
                <div className="npc-bubble-text">{item.text}</div>
            </div>
            <div ref={compactRef} className="npc-bubble-compact" style={{ display: 'none' }}>
                {item.compactName}
            </div>
        </div>
    );
}

export function SpeechBubblesOverlay() {
    const introPlaying = useGameStore((s) => s.introPlaying);
    const activeInteriorId = useGameStore((s) => s.activeInteriorId);
    const views = useSyncExternalStore(subscribeConversations, getConversationSnapshot, getConversationSnapshot);
    const indoorViews = useSyncExternalStore(subscribeIndoorSpeech, getIndoorSpeechSnapshot, getIndoorSpeechSnapshot);

    if (introPlaying) return null;

    const activeList: BubbleDisplayItem[] = activeInteriorId
        ? indoorViews.map((v) => ({
            nodeKey: v.key,
            header: `${v.speakerName} · ${v.role}`,
            compactName: v.speakerName,
            text: v.text,
        }))
        : views.flatMap((v) => {
            const persona = personaFor(v.speaker);
            const items: BubbleDisplayItem[] = [
                {
                    nodeKey: v.key,
                    header: v.partnerName ? `${persona.name} → ${v.partnerName}` : persona.name,
                    compactName: persona.name,
                    text: v.text,
                },
            ];
            if (v.listener !== undefined) {
                const listenerPersona = personaFor(v.listener);
                items.push({
                    nodeKey: `listen-${v.key}`,
                    header: listenerPersona.name,
                    compactName: `${listenerPersona.name} · · ·`,
                    text: '',
                    listenerOnly: true,
                });
            }
            return items;
        });

    if (activeList.length === 0) return null;

    return (
        <div className="pointer-events-none fixed inset-0 z-[18] overflow-hidden" aria-hidden="true">
            {activeList.map((item) => (
                <SpeechBubbleItem key={item.nodeKey} item={item} />
            ))}
        </div>
    );
}
