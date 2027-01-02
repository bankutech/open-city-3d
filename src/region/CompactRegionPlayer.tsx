import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { regionHeight, type RegionPlan, type RegionService, type ServiceId } from './compactRegion';
import {
  buildWalkability,
  canBoardAtStop,
  getCenteredTrainArc,
  getConsistFrames,
  getJourneyCameraPose,
  getPlatformTransform,
  getServiceTelemetry,
  getStationRamp,
  isPointOnPlatform,
  PLAYER_EYE_HEIGHT,
  PLAYER_SPRINT_SPEED,
  PLAYER_WALK_SPEED,
  sampleStationRamp,
} from './regionRuntime';
import { querySiteCollision, toLocalXZ, type CompiledSiteCollision } from './siteMetadata';
import {
  LIFT_BUILDINGS,
  findNearestLiftBuilding,
  floorLocalY,
  type LiftBuildingId,
} from './elevatorBank';
import { useCompactRegionStore } from './useCompactRegionStore';

function clampAngle(v: number): number {
  return Math.max(-1.1, Math.min(1.1, v));
}

export function CompactRegionPlayer({
  plan,
  services,
  collidersRef,
}: {
  plan: RegionPlan;
  services: readonly [RegionService, RegionService];
  collidersRef: React.MutableRefObject<Map<string, CompiledSiteCollision>>;
}) {
  const { camera, gl } = useThree();
  const canWalkBase = useMemo(() => buildWalkability(plan), [plan]);
  const keysRef = useRef<Set<string>>(new Set());
  const draggingRef = useRef(false);
  const lastMouseRef = useRef<[number, number]>([0, 0]);
  const camPosRef = useRef(new THREE.Vector3(-1100, 5, -110));
  const camLookRef = useRef(new THREE.Vector3(-1120, 4, -128));
  const targetPosRef = useRef(new THREE.Vector3());
  const targetLookRef = useRef(new THREE.Vector3());
  const simTimeRef = useRef(0);
  const lastHudSyncRef = useRef(0);

  const serviceById = useMemo<Record<ServiceId, RegionService>>(
    () => ({ T1: services[0], T2: services[1] }),
    [services],
  );

  const allRamps = useMemo(() => {
    const out: ReturnType<typeof getStationRamp>[] = [];
    for (const svc of services) {
      for (let i = 0; i < svc.stops.length; i++) {
        out.push(getStationRamp(svc, i));
      }
    }
    return out;
  }, [services]);

  useEffect(() => {
    const store = useCompactRegionStore.getState();
    const svc = serviceById.T2;
    store.moveToStationPlatform(svc, 0);
  }, [serviceById]);

  useEffect(() => {
    const dom = gl.domElement;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
      const code = e.code;
      keysRef.current.add(code);
      const store = useCompactRegionStore.getState();

      if (code === 'KeyC') {
        store.cycleView();
      } else if (code === 'KeyM') {
        store.toggleReducedMotion();
      } else if (code === 'Tab') {
        e.preventDefault();
        store.setStationDrawerOpen(!store.stationDrawerOpen);
      } else if (code === 'KeyE') {
        if (store.journey) {
          store.disembarkTrain(serviceById[store.journey.serviceId]);
        } else if (store.insideLift) {
          store.exitLift();
        } else if (store.playerLevel !== 'surface' && store.activeStopIndex !== null) {
          const svc = serviceById[store.playerLevel];
          const t = simTimeRef.current + store.timeOffset;
          const check = canBoardAtStop(svc, t, store.activeStopIndex, store.playerPos[0], store.playerPos[2]);
          if (check.ok) {
            store.boardTrain(svc, store.activeStopIndex);
          } else if (store.nearbyNpc) {
            store.greetNearbyNpc();
          } else {
            store.setToast(check.reason);
          }
        } else if (store.nearbyNpc) {
          store.greetNearbyNpc();
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
    };

    const onPointerDown = (e: PointerEvent) => {
      draggingRef.current = true;
      lastMouseRef.current = [e.clientX, e.clientY];
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!draggingRef.current) return;
      const store = useCompactRegionStore.getState();
      if (store.journey) return;
      const dx = e.clientX - lastMouseRef.current[0];
      const dy = e.clientY - lastMouseRef.current[1];
      lastMouseRef.current = [e.clientX, e.clientY];
      store.setPlayerPose(store.playerPos, store.playerYaw - dx * 0.005, clampAngle(store.playerPitch - dy * 0.004));
    };

    const onPointerUp = () => {
      draggingRef.current = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };
  }, [gl.domElement, serviceById]);

  useEffect(() => {
    if (!import.meta.env.DEV || typeof window === 'undefined') return;
    const api = {
      getState: () => {
        const s = useCompactRegionStore.getState();
        return {
          playerPos: s.playerPos,
          playerYaw: s.playerYaw,
          playerLevel: s.playerLevel,
          activeStopIndex: s.activeStopIndex,
          journey: s.journey,
          reducedMotion: s.reducedMotion,
          lowGraphics: s.lowGraphics,
          telemetry: s.telemetry,
          doorOpenRatio: s.doorOpenRatio,
          loadedSiteCount: s.loadedSiteCount,
          loadedSiteBytes: s.loadedSiteBytes,
          compiledColliderCount: collidersRef.current.size,
          activeInteriorLights: s.activeInteriorLights,
          navTarget: s.navTarget,
          lifts: s.lifts,
          liftBanks: s.liftBanks,
          activeLiftBuilding: s.activeLiftBuilding,
          insideLift: s.insideLift,
          activeBuildingFloor: s.activeBuildingFloor,
        };
      },
      getServices: () => ({
        T1: {
          id: serviceById.T1.id,
          name: serviceById.T1.name,
          length: serviceById.T1.length,
          stops: serviceById.T1.stops.map((st) => ({ id: st.id, name: st.name, s: st.s })),
        },
        T2: {
          id: serviceById.T2.id,
          name: serviceById.T2.name,
          length: serviceById.T2.length,
          stops: serviceById.T2.stops.map((st) => ({ id: st.id, name: st.name, s: st.s })),
        },
      }),
      canWalk: (x: number, z: number) => canWalkBase(x, z),
      queryLoadedColliders: (x: number, y: number, z: number) => {
        for (const c of collidersRef.current.values()) {
          const res = querySiteCollision(c, x, y, z, 0.45);
          if (res.insideLot) return { siteId: c.id, ...res };
        }
        return null;
      },
      setTimeOffset: (offset: number) => {
        useCompactRegionStore.setState({ timeOffset: offset });
      },
      nudgeTime: (delta: number) => useCompactRegionStore.getState().nudgeTimeOffset(delta),
      setTimeScale: (scale: number) => useCompactRegionStore.getState().setTimeScale(scale),
      moveToPlatform: (serviceId: ServiceId, stopIndex: number) =>
        useCompactRegionStore.getState().moveToStationPlatform(serviceById[serviceId], stopIndex),
      exitToSurface: (serviceId: ServiceId, stopIndex: number) =>
        useCompactRegionStore.getState().exitPlatformToSurface(serviceById[serviceId], stopIndex),
      board: (serviceId: ServiceId, stopIndex: number, destination?: number, seat?: 'left' | 'right') =>
        useCompactRegionStore.getState().boardTrain(serviceById[serviceId], stopIndex, destination, seat),
      disembark: () => {
        const j = useCompactRegionStore.getState().journey;
        if (!j) return false;
        return useCompactRegionStore.getState().disembarkTrain(serviceById[j.serviceId]);
      },
      setView: (view: 'window' | 'interior' | 'cinematic') => useCompactRegionStore.getState().setView(view),
      setSeat: (seat: 'left' | 'right') => useCompactRegionStore.getState().setSeat(seat),
      setDestination: (dest: number) => useCompactRegionStore.getState().setDestination(dest),
      toggleReducedMotion: () => useCompactRegionStore.getState().toggleReducedMotion(),
      visitPersonalHqLifts: () => useCompactRegionStore.getState().visitPersonalHqLifts(),
      visitLiftBuilding: (id: LiftBuildingId) => useCompactRegionStore.getState().visitLiftBuilding(id),
      callLift: (id: 'A' | 'B', floor?: number, bId?: LiftBuildingId) => useCompactRegionStore.getState().callLift(id, floor, bId),
      enterLift: (id: 'A' | 'B', bId?: LiftBuildingId) => useCompactRegionStore.getState().enterLift(id, bId),
      selectLiftFloor: (floor: number) => useCompactRegionStore.getState().selectLiftFloor(floor),
      exitLift: () => useCompactRegionStore.getState().exitLift(),
    };
    (window as unknown as { __compactRegion?: typeof api }).__compactRegion = api;
    return () => {
      delete (window as unknown as { __compactRegion?: typeof api }).__compactRegion;
    };
  }, [canWalkBase, collidersRef, serviceById]);

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.1);
    const store = useCompactRegionStore.getState();
    simTimeRef.current += delta * store.timeScale;
    const t = simTimeRef.current + store.timeOffset;

    if (store.journey) {
      const svc = serviceById[store.journey.serviceId];
      const tel = getServiceTelemetry(svc, t, store.journey.destination);
      const centeredArc = getCenteredTrainArc(svc, tel.arc);
      const frames = getConsistFrames(svc, centeredArc, tel.direction);
      const centerCar = frames[Math.floor(frames.length / 2)] ?? frames[0];

      const pose = getJourneyCameraPose(
        svc.id,
        centerCar,
        t,
        tel.stopped,
        store.journey.view,
        store.journey.seat,
        store.reducedMotion,
        tel.inTunnel,
      );

      targetPosRef.current.set(...pose.position);
      targetLookRef.current.set(...pose.lookAt);

      const blend = store.reducedMotion ? 1 : 1 - Math.exp(-6.5 * delta);
      camPosRef.current.lerp(targetPosRef.current, blend);
      camLookRef.current.lerp(targetLookRef.current, blend);

      camera.position.copy(camPosRef.current);
      camera.lookAt(camLookRef.current);

      if (performance.now() - lastHudSyncRef.current > 120) {
        lastHudSyncRef.current = performance.now();
        store.setPlayerPose([centerCar.x, centerCar.y + 1.2, centerCar.z], centerCar.yaw, 0);
      }
      return;
    }

    const keys = keysRef.current;
    let forward = 0;
    let strafe = 0;
    let yaw = store.playerYaw;
    const pitch = store.playerPitch;

    if (keys.has('KeyW') || keys.has('ArrowUp')) forward += 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) forward -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) strafe += 1;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) strafe -= 1;
    if (keys.has('KeyQ')) yaw += 1.65 * delta;

    let [px, py, pz] = store.playerPos;
    let level = store.playerLevel;
    let stopIdx = store.activeStopIndex;

    if (forward !== 0 || strafe !== 0) {
      const speed = keys.has('ShiftLeft') || keys.has('ShiftRight') ? PLAYER_SPRINT_SPEED : PLAYER_WALK_SPEED;
      const fx = Math.cos(yaw);
      const fz = -Math.sin(yaw);
      const rx = -fz;
      const rz = fx;
      const len = Math.hypot(forward, strafe) || 1;
      const stepX = ((fx * forward + rx * strafe) / len) * speed * delta;
      const stepZ = ((fz * forward + rz * strafe) / len) * speed * delta;

      const tryX = px + stepX;
      const tryZ = pz + stepZ;

      const resolveSurfaceMove = (nx: number, nz: number): { ok: boolean; y: number } => {
        for (const c of collidersRef.current.values()) {
          const res = querySiteCollision(c, nx, py, nz, 0.45);
          if (res.insideLot) {
            if (res.blocked) return { ok: false, y: py };
            return { ok: true, y: res.floorY ?? regionHeight(nx, nz) };
          }
        }
        return { ok: canWalkBase(nx, nz), y: regionHeight(nx, nz) };
      };

      const checkRamp = (nx: number, nz: number) => {
        for (const ramp of allRamps) {
          const hit = sampleStationRamp(ramp, nx, nz, 0.35);
          if (hit.onRamp) return { ramp, ...hit };
        }
        return null;
      };

      const rampHit = checkRamp(tryX, tryZ);
      if (rampHit) {
        px = tryX;
        pz = tryZ;
        py = rampHit.y;
        if (rampHit.t <= 0.08) {
          level = rampHit.ramp.serviceId;
          stopIdx = rampHit.ramp.stopIndex;
        } else if (rampHit.t >= 0.92) {
          level = 'surface';
          stopIdx = rampHit.ramp.stopIndex;
        }
      } else if (level === 'surface') {
        const nearestB = findNearestLiftBuilding(px, pz, 48);
        if (store.activeBuildingFloor > 1 && nearestB) {
          const spec = LIFT_BUILDINGS[nearestB];
          const groundY = regionHeight(spec.position[0], spec.position[1]);
          const bSite = {
            worldX: spec.position[0],
            worldZ: spec.position[1],
            cosNegYaw: Math.cos(-spec.yaw),
            sinNegYaw: Math.sin(-spec.yaw),
          };
          const [lx1, lz1] = toLocalXZ(bSite, tryX, pz);
          if (lx1 >= -5.2 && lx1 <= 5.2 && lz1 >= spec.shaftLocalZ + 1.4 && lz1 <= spec.shaftLocalZ + 4.2) px = tryX;
          const [lx2, lz2] = toLocalXZ(bSite, px, tryZ);
          if (lx2 >= -5.2 && lx2 <= 5.2 && lz2 >= spec.shaftLocalZ + 1.4 && lz2 <= spec.shaftLocalZ + 4.2) pz = tryZ;
          py = groundY + floorLocalY(store.activeBuildingFloor, nearestB);
        } else {
          const mx = resolveSurfaceMove(tryX, pz);
          if (mx.ok) {
            px = tryX;
            py = mx.y;
          }
          const mz = resolveSurfaceMove(px, tryZ);
          if (mz.ok) {
            pz = tryZ;
            py = mz.y;
          }
        }
      } else if (stopIdx !== null) {
        const plat = getPlatformTransform(serviceById[level], stopIdx, 'right');
        if (isPointOnPlatform(tryX, pz, plat, 0.42)) px = tryX;
        if (isPointOnPlatform(px, tryZ, plat, 0.42)) pz = tryZ;
        py = plat.cy;
      }
    } else if (store.insideLift) {
      // Player height is driven directly by CompactElevatorBank inside the moving car
    } else if (level === 'surface') {
      const nearestB = findNearestLiftBuilding(px, pz, 48);
      if (store.activeBuildingFloor > 1 && nearestB) {
        const spec = LIFT_BUILDINGS[nearestB];
        py = regionHeight(spec.position[0], spec.position[1]) + floorLocalY(store.activeBuildingFloor, nearestB);
      } else {
        let floorOverride: number | null = null;
        for (const c of collidersRef.current.values()) {
          const res = querySiteCollision(c, px, py, pz, 0.45);
          if (res.insideLot && res.floorY !== null) {
            floorOverride = res.floorY;
            break;
          }
        }
        py = floorOverride ?? regionHeight(px, pz);
      }
    }

    if (level !== store.playerLevel || stopIdx !== store.activeStopIndex) {
      store.setPlayerLevel(level, stopIdx);
    }
    if (forward !== 0 || strafe !== 0 || yaw !== store.playerYaw) {
      store.setPlayerPose([px, py, pz], yaw, pitch);
    }

    const eyeY = py + PLAYER_EYE_HEIGHT;
    const lookX = px + Math.cos(yaw) * Math.cos(pitch) * 18;
    const lookY = eyeY + Math.sin(pitch) * 18;
    const lookZ = pz - Math.sin(yaw) * Math.cos(pitch) * 18;

    camPosRef.current.set(px, eyeY, pz);
    camLookRef.current.set(lookX, lookY, lookZ);
    camera.position.copy(camPosRef.current);
    camera.lookAt(camLookRef.current);
  });

  return null;
}
