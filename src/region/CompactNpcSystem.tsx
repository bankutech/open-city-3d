import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { createConfiguredGltfLoader } from '../assets/configuredGltfLoader';
import type { RegionPlan, RegionService } from './compactRegion';
import {
  NPC_MAX_ANIMATED_LOW,
  NPC_MAX_ANIMATED_NORMAL,
  NPC_MAX_VISIBLE_DIST,
  NPC_MODEL_URLS,
  buildCompactNpcRoster,
  findNearestNpc,
  isRocketboxModel,
  matchClipActionKey,
  stepCompactNpc,
  type CompactNpcAgent,
  type NpcAnimState,
  type NpcModelId,
} from './compactNpcs';
import { yawForHeading } from './regionRuntime';
import { useCompactRegionStore } from './useCompactRegionStore';

interface LoadedTemplate {
  scene: THREE.Object3D;
  clips: THREE.AnimationClip[];
  baseHeight: number;
  baseMinY: number;
}

interface NpcInstanceHandle {
  agent: CompactNpcAgent;
  root: THREE.Group;
  mixer: THREE.AnimationMixer;
  actions: Partial<Record<NpcAnimState, THREE.AnimationAction>>;
  activeAnim: NpcAnimState | null;
}

export function CompactNpcSystem({
  plan,
  services,
}: {
  plan: RegionPlan;
  services: readonly [RegionService, RegionService];
}) {
  const { gl } = useThree();
  const groupRef = useRef<THREE.Group>(null);
  const lowGraphics = useCompactRegionStore((s) => s.lowGraphics);
  const [templates, setTemplates] = useState<Partial<Record<NpcModelId, LoadedTemplate>>>({});
  const handlesRef = useRef<NpcInstanceHandle[]>([]);
  const lastSyncRef = useRef(0);
  const roster = useMemo(() => buildCompactNpcRoster(plan, services), [plan, services]);

  useEffect(() => {
    let active = true;
    const loader = createConfiguredGltfLoader(gl);
    const baseIds: NpcModelId[] = ['civilian_a', 'road_worker', 'dog_walker'];
    const ids: NpcModelId[] = lowGraphics
      ? baseIds
      : [...baseIds, 'arjun_smart', 'priya_casual'];

    ids.forEach((id) => {
      if (templates[id]) return;
      loader.load(
        NPC_MODEL_URLS[id],
        (gltf) => {
          if (!active) return;
          gltf.scene.updateMatrixWorld(true);
          const box = new THREE.Box3().setFromObject(gltf.scene);
          const size = new THREE.Vector3();
          box.getSize(size);
          const baseHeight = size.y > 0.2 ? size.y : 1.75;
          const baseMinY = Number.isFinite(box.min.y) ? box.min.y : 0;
          setTemplates((prev) => ({
            ...prev,
            [id]: { scene: gltf.scene, clips: gltf.animations ?? [], baseHeight, baseMinY },
          }));
        },
        undefined,
        () => {
          // Skip missing/failed character cleanly without breaking world
        },
      );
    });

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gl, lowGraphics]);

  useEffect(() => {
    const parent = groupRef.current;
    if (!parent) return;

    const existingIds = new Set(handlesRef.current.map((h) => h.agent.id));
    for (const agent of roster) {
      const desiredId: NpcModelId = !lowGraphics && templates[agent.modelId] ? agent.modelId : agent.fallbackModelId;
      const tpl = templates[desiredId];
      if (!tpl) continue;

      const existingIdx = handlesRef.current.findIndex((h) => h.agent.id === agent.id);
      if (existingIdx >= 0) {
        const cur = handlesRef.current[existingIdx];
        if (cur.root.userData.loadedModelId === desiredId) continue;
        cur.mixer.stopAllAction();
        cur.mixer.uncacheRoot(cur.root);
        parent.remove(cur.root);
        handlesRef.current.splice(existingIdx, 1);
      } else if (existingIds.has(agent.id)) {
        continue;
      }

      const root = new THREE.Group();
      root.name = agent.id;
      root.userData.loadedModelId = desiredId;
      const model = cloneSkinned(tpl.scene);
      const scale = agent.heightM / tpl.baseHeight;
      model.scale.setScalar(scale);
      model.position.y = -tpl.baseMinY * scale;

      const skipTint = isRocketboxModel(desiredId) || agent.tintHex === '#ffffff';
      const hiddenMaterials =
        desiredId === 'arjun_smart'
          ? new Set(['m025_body', 'Top_shirt', 'Top_tee', 'Trousers', 'Skin_shirt', 'Skin_tee'])
          : desiredId === 'priya_casual'
            ? new Set(['f008_body', 'Outfit_formal', 'Skin_formal', 'Top_tee', 'Skin_tee'])
            : null;
      const tint = new THREE.Color(agent.tintHex);
      model.traverse((node) => {
        if (node instanceof THREE.Mesh && node.material && !Array.isArray(node.material)) {
          if (hiddenMaterials && hiddenMaterials.has(node.material.name)) {
            node.visible = false;
            return;
          }
          if (!skipTint && 'color' in node.material) {
            const clonedMat = node.material.clone();
            (clonedMat as THREE.MeshStandardMaterial).color.multiply(tint);
            node.material = clonedMat;
          }
          node.castShadow = false;
          node.receiveShadow = true;
        }
      });

      root.add(model);
      root.position.set(agent.x, agent.y, agent.z);
      root.rotation.set(0, agent.yaw, 0);
      parent.add(root);

      const mixer = new THREE.AnimationMixer(model);
      const actions: Partial<Record<NpcAnimState, THREE.AnimationAction>> = {};
      for (const clip of tpl.clips) {
        const key = matchClipActionKey(clip.name);
        if (key && !actions[key]) {
          actions[key] = mixer.clipAction(clip);
        }
      }

      const startAction = actions[agent.anim] ?? actions.idle ?? actions.talk ?? actions.walk;
      if (startAction) startAction.play();

      handlesRef.current.push({
        agent,
        root,
        mixer,
        actions,
        activeAnim: startAction ? agent.anim : null,
      });
    }
  }, [roster, templates, lowGraphics]);

  useEffect(() => {
    const parent = groupRef.current;
    return () => {
      for (const h of handlesRef.current) {
        h.mixer.stopAllAction();
        h.mixer.uncacheRoot(h.root);
        parent?.remove(h.root);
      }
      handlesRef.current = [];
    };
  }, []);

  useEffect(() => {
    if (!import.meta.env.DEV || typeof window === 'undefined') return;
    const api = {
      getRoster: () =>
        roster.map((a) => ({
          id: a.id,
          name: a.name,
          role: a.role,
          modelId: a.modelId,
          city: a.city,
          level: a.level,
          x: a.x,
          y: a.y,
          z: a.z,
          anim: a.anim,
          heightM: a.heightM,
        })),
      getCounts: () => {
        const handles = handlesRef.current;
        const modelIdsLoaded = Object.keys(templates);
        const rocketboxActive = handles.filter(
          (h) => h.root.userData.loadedModelId === 'arjun_smart' || h.root.userData.loadedModelId === 'priya_casual',
        ).length;
        return {
          rosterTotal: roster.length,
          spawned: handles.length,
          visible: handles.filter((h) => h.root.visible).length,
          modelsLoaded: modelIdsLoaded.length,
          modelIdsLoaded,
          rocketboxActive,
        };
      },
      interactNearest: () => {
        const s = useCompactRegionStore.getState();
        const hit = findNearestNpc(roster, s.playerPos[0], s.playerPos[1], s.playerPos[2], s.playerLevel, 8);
        if (!hit) return false;
        hit.waveTimer = 2.6;
        hit.targetYaw = yawForHeading(s.playerPos[0] - hit.x, s.playerPos[2] - hit.z);
        const line = hit.lines[hit.lineIndex % hit.lines.length];
        hit.lineIndex += 1;
        s.setToast(`${hit.name} (${hit.role}): "${line}"`);
        return true;
      },
    };
    (window as unknown as { __compactNpcs?: typeof api }).__compactNpcs = api;
    return () => {
      delete (window as unknown as { __compactNpcs?: typeof api }).__compactNpcs;
    };
  }, [roster, templates]);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.08);
    const store = useCompactRegionStore.getState();
    const camX = state.camera.position.x;
    const camZ = state.camera.position.z;
    const maxAnimated = store.lowGraphics ? NPC_MAX_ANIMATED_LOW : NPC_MAX_ANIMATED_NORMAL;
    const handles = handlesRef.current;

    const ranked = handles
      .map((h) => ({ h, dist: Math.hypot(h.agent.x - camX, h.agent.z - camZ) }))
      .sort((a, b) => a.dist - b.dist);

    let visibleCount = 0;
    let animatedCount = 0;

    for (const { h, dist } of ranked) {
      const a = h.agent;
      const inRange = dist <= NPC_MAX_VISIBLE_DIST;
      h.root.visible = inRange;
      if (!inRange) continue;
      visibleCount += 1;

      stepCompactNpc(a, dt, roster);
      h.root.position.set(a.x, a.y, a.z);
      h.root.rotation.set(0, a.yaw, 0);

      if (animatedCount < maxAnimated) {
        animatedCount += 1;
        if (h.activeAnim !== a.anim) {
          const next = h.actions[a.anim] ?? h.actions.idle ?? h.actions.walk;
          const prev = h.activeAnim ? h.actions[h.activeAnim] : null;
          if (next) {
            next.reset().setEffectiveTimeScale(a.anim === 'walk' ? a.currentSpeed / 1.32 : 1).fadeIn(0.22).play();
            if (prev && prev !== next) prev.fadeOut(0.22);
            h.activeAnim = a.anim;
          }
        } else if (a.anim === 'walk' && h.actions.walk) {
          h.actions.walk.setEffectiveTimeScale(Math.max(0.45, a.currentSpeed / 1.32));
        }
        h.mixer.update(dt);
      }
    }

    if (performance.now() - lastSyncRef.current > 220) {
      lastSyncRef.current = performance.now();
      const nearest =
        !store.journey && !store.insideLift
          ? findNearestNpc(roster, store.playerPos[0], store.playerPos[1], store.playerPos[2], store.playerLevel)
          : null;
      store.setNearbyNpc(
        nearest
          ? {
              id: nearest.id,
              name: nearest.name,
              role: nearest.role,
              line: nearest.lines[nearest.lineIndex % nearest.lines.length],
            }
          : null,
      );
      store.setNpcStats({
        total: roster.length,
        visible: visibleCount,
        animated: animatedCount,
        modelsLoaded: Object.keys(templates).length,
      });

      if (store.npcGreetNonce > 0 && nearest) {
        nearest.waveTimer = 2.6;
        nearest.targetYaw = yawForHeading(store.playerPos[0] - nearest.x, store.playerPos[2] - nearest.z);
        nearest.lineIndex += 1;
        store.clearNpcGreet();
      }
    }
  });

  return <group ref={groupRef} name="compact-region-npcs" />;
}
