import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { createConfiguredGltfLoader } from './configuredGltfLoader';
import type { DropInAssetEntry } from './dropInManifest';
import { validateLoadedModel, type AssetValidationReport } from './assetValidator';

export interface CharacterGltfRigProps {
    entry: DropInAssetEntry;
    speedRef: React.MutableRefObject<number>;
    yawRef: React.MutableRefObject<number>;
    posRef: React.MutableRefObject<THREE.Vector3>;
    groundedRef?: React.MutableRefObject<boolean>;
    visible?: boolean;
    onValidated?: (report: AssetValidationReport) => void;
    /** Rendered whenever the GLB is absent, loading, or fails validation. */
    fallback: ReactNode;
}

interface CachedCharacter {
    scene: THREE.Group;
    clips: THREE.AnimationClip[];
    scale: number;
    yOffset: number;
    report: AssetValidationReport;
}

const characterCache = new Map<string, Promise<CachedCharacter | null>>();

function loadCharacterTemplate(entry: DropInAssetEntry, renderer: THREE.WebGLRenderer): Promise<CachedCharacter | null> {
    const existing = characterCache.get(entry.url);
    if (existing) return existing;

    const loader = createConfiguredGltfLoader(renderer);
    const promise = new Promise<CachedCharacter | null>((resolve) => {
        loader.load(
            entry.url,
            (gltf) => {
                gltf.scene.updateMatrixWorld(true);
                const clipNames = gltf.animations.map((a) => a.name);
                const report = validateLoadedModel(entry, gltf.scene, clipNames);
                if (!report.valid) {
                    console.warn('[CharacterGltfRig] Validation rejected model:', entry.url, report.errors);
                    resolve(null);
                    return;
                }
                const box = new THREE.Box3().setFromObject(gltf.scene);
                const size = new THREE.Vector3();
                box.getSize(size);
                const scale = size.y > 0.01 ? entry.expectedHeightMeters / size.y : 1;
                const yOffset = Number.isFinite(box.min.y) ? -box.min.y * scale : 0;
                gltf.scene.traverse((obj) => {
                    if (obj instanceof THREE.Mesh) {
                        obj.castShadow = true;
                        obj.receiveShadow = true;
                        obj.frustumCulled = false;
                    }
                });
                resolve({ scene: gltf.scene, clips: gltf.animations, scale, yOffset, report });
            },
            undefined,
            () => resolve(null),
        );
    });
    characterCache.set(entry.url, promise);
    return promise;
}

function pickPreferredClip(clips: readonly THREE.AnimationClip[], keywords: readonly string[]): THREE.AnimationClip | undefined {
    for (const kw of keywords) {
        const lower = kw.toLowerCase();
        const exact = clips.find((c) => c.name.toLowerCase() === lower);
        if (exact) return exact;
    }
    for (const kw of keywords) {
        const lower = kw.toLowerCase();
        const partial = clips.find((c) => c.name.toLowerCase().includes(lower));
        if (partial) return partial;
    }
    return undefined;
}

/**
 * Production drop-in rigged humanoid GLB component with THREE.AnimationMixer,
 * Idle/Walk/Run cross-fade blending, movement-speed timeScale matching,
 * validation, cleanup, and automatic fallback to the existing procedural avatar.
 */
export function CharacterGltfRig({
    entry,
    speedRef,
    yawRef,
    posRef,
    groundedRef,
    visible = true,
    onValidated,
    fallback,
}: CharacterGltfRigProps) {
    const gl = useThree((s) => s.gl);
    const [loaded, setLoaded] = useState<CachedCharacter | null>(null);
    const rootRef = useRef<THREE.Group>(null);
    const mixerRef = useRef<THREE.AnimationMixer | null>(null);
    const actionsRef = useRef<{
        idle?: THREE.AnimationAction;
        walk?: THREE.AnimationAction;
        run?: THREE.AnimationAction;
        jump?: THREE.AnimationAction;
    }>({});
    const activeStateRef = useRef<'idle' | 'walk' | 'run' | 'jump'>('idle');

    useEffect(() => {
        let cancelled = false;
        void loadCharacterTemplate(entry, gl).then((tpl) => {
            if (cancelled || !tpl) return;
            onValidated?.(tpl.report);
            setLoaded(tpl);
        });
        return () => {
            cancelled = true;
        };
    }, [entry, gl, onValidated]);

    useEffect(() => {
        if (!loaded || !rootRef.current) return;
        const clone = SkeletonUtils.clone(loaded.scene) as THREE.Group;
        clone.scale.setScalar(loaded.scale);
        clone.position.set(0, loaded.yOffset, 0);
        clone.traverse((obj) => {
            if (obj instanceof THREE.Mesh) {
                obj.castShadow = true;
                obj.receiveShadow = true;
                obj.frustumCulled = false;
            }
        });
        rootRef.current.add(clone);

        const mixer = new THREE.AnimationMixer(clone);
        mixerRef.current = mixer;
        const idleClip = pickPreferredClip(loaded.clips, ['breathing_idle', 'standing_idle', 'neutral_idle', 'idle']) ?? loaded.clips[0];
        const walkClip = pickPreferredClip(loaded.clips, ['standard_walk', 'happy_walk', 'walk']);
        const runClip = pickPreferredClip(loaded.clips, ['standard_run', 'jogging', 'sprint', 'run']);
        const jumpClip = pickPreferredClip(loaded.clips, ['running_jump', 'jump']);

        const idle = idleClip ? mixer.clipAction(idleClip) : undefined;
        const walk = walkClip ? mixer.clipAction(walkClip) : undefined;
        const run = runClip ? mixer.clipAction(runClip) : undefined;
        const jump = jumpClip ? mixer.clipAction(jumpClip) : undefined;
        actionsRef.current = { idle, walk, run, jump };
        idle?.play();
        activeStateRef.current = 'idle';

        return () => {
            mixer.stopAllAction();
            mixer.uncacheRoot(clone);
            mixerRef.current = null;
            actionsRef.current = {};
            rootRef.current?.remove(clone);
        };
    }, [loaded]);

    useFrame((_, delta) => {
        if (!rootRef.current || !loaded) return;
        rootRef.current.visible = visible;
        if (!visible) return;
        rootRef.current.position.copy(posRef.current);
        rootRef.current.rotation.y = yawRef.current;

        const mixer = mixerRef.current;
        if (!mixer) return;
        const speed = Math.abs(speedRef.current);
        const grounded = groundedRef ? groundedRef.current : true;
        const nextState: 'idle' | 'walk' | 'run' | 'jump' =
            !grounded && actionsRef.current.jump
                ? 'jump'
                : speed > 5.2
                    ? 'run'
                    : speed > 0.35
                        ? 'walk'
                        : 'idle';
        const { idle, walk, run } = actionsRef.current;

        if (nextState !== activeStateRef.current) {
            const prev = actionsRef.current[activeStateRef.current];
            const next = actionsRef.current[nextState] ?? idle;
            if (next && next !== prev) {
                next.reset().fadeIn(0.18).play();
                prev?.fadeOut(0.18);
            }
            activeStateRef.current = nextState;
        }
        if (nextState === 'walk' && walk) {
            walk.timeScale = Math.max(0.6, Math.min(1.8, speed / 3.2));
        }
        else if (nextState === 'run' && run) {
            run.timeScale = Math.max(0.7, Math.min(1.6, speed / 7.5));
        }
        mixer.update(Math.min(0.05, delta));
    });

    if (!loaded) return <>{fallback}</>;
    return <group ref={rootRef} name={`freecity.character-rig.${entry.id}`} />;
}
