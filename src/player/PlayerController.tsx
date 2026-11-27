import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { BUILDING_DESTINATIONS } from '../config/destinations';
import { getDistrictAt, getStreetLabelAt, getSurfaceHeight } from '../config/cityLayout';
import { getCityBlueprint } from '../world/cityData';
import { findNearestSeat, getOutdoorSeats, type SeatSpot } from '../utils/seating';
import { computeCityRoute } from '../navigation/pathfinder';
import {
  clampCameraSpringArm,
  pushOutOfCircle,
  queryNearbyColliders,
  resolveWorldMovement,
} from '../physics/cityCollision';
import { useGameStore, type VehicleRuntimeState } from '../store/useGameStore';
import {
  liveActiveVehicle,
  liveBoatPose,
  liveFerrisWheel,
  livePedestrians,
  livePlayer,
  liveTrafficPoses,
} from '../vehicles/liveMotion';
import { audioEngine, computeStereoPan } from '../audio/AudioEngine';
import { setSpeakCueListener } from '../social/conversationDirector';
import { clampDelta } from '../utils/frameDelta';
import { PlayerAvatar } from './PlayerAvatar';

const PLAYER_RADIUS = 0.55;
const PARKED_CAR_RADIUS = 2.0;
const PEDESTRIAN_RADIUS = 0.3;
const OBSTACLE_MAX_Y_DELTA = 2.5;

const tmpVec = new THREE.Vector3();
const tmpLook = new THREE.Vector3();
const aerialForward = new THREE.Vector3();
const aerialRight = new THREE.Vector3();
const vehicleLook = new THREE.Vector3();

const INTRO_HANDOFF_SECONDS = 2.6;

function separateFromDynamicObstacles(
  x: number,
  z: number,
  y: number,
  vehicles: Record<string, VehicleRuntimeState>,
): [number, number] {
  let px = x;
  let pz = z;

  for (const id in vehicles) {
    const v = vehicles[id];
    if (v.occupied || Math.abs(v.position[1] - y) > OBSTACLE_MAX_Y_DELTA) continue;
    [px, pz] = pushOutOfCircle(px, pz, PLAYER_RADIUS, v.position[0], v.position[2], PARKED_CAR_RADIUS);
  }

  for (let i = 0; i < liveTrafficPoses.length; i++) {
    const tr = liveTrafficPoses[i];
    if (!tr.active || Math.abs(tr.y - y) > OBSTACLE_MAX_Y_DELTA) continue;
    [px, pz] = pushOutOfCircle(px, pz, PLAYER_RADIUS, tr.x, tr.z, tr.radius);
  }

  for (let i = 0; i < livePedestrians.count; i++) {
    [px, pz] = pushOutOfCircle(px, pz, PLAYER_RADIUS, livePedestrians.x[i], livePedestrians.z[i], PEDESTRIAN_RADIUS);
  }

  return [px, pz];
}

function normalizeAngleDiff(target: number, current: number) {
  let diff = target - current;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

export function PlayerController() {
  const { camera, gl } = useThree();
  const introPlaying = useGameStore((s) => s.introPlaying);
  const activeInteriorId = useGameStore((s) => s.activeInteriorId);
  const activeVehicleId = useGameStore((s) => s.activeVehicleId);
  const cameraPerspective = useGameStore((s) => s.cameraPerspective);

  const posRef = useRef(new THREE.Vector3(0, 0.2, 56));
  const velRef = useRef(new THREE.Vector3());
  const yawRef = useRef(Math.PI);
  const speedRef = useRef(0);
  const groundedRef = useRef(true);

  const camYawRef = useRef(0);
  const camPitchRef = useRef(0.06);
  const camZoomRef = useRef(7.2);
  const camSmoothPos = useRef(new THREE.Vector3(0, 2.5, 63.2));
  const camLookSmooth = useRef(new THREE.Vector3(0, 1.5, 56));
  const aerialTarget = useRef(new THREE.Vector3(0, 12, 56));
  const prevPerspectiveRef = useRef(cameraPerspective);
  const prevVehicleIdRef = useRef<string | null>(activeVehicleId);

  const keysRef = useRef<Set<string>>(new Set());
  const draggingRef = useRef(false);
  const lastPointerRef = useRef({ x: 0, y: 0 });
  const hoverPointerRef = useRef<{ x: number; y: number } | null>(null);
  const edgePanRef = useRef(0);
  const gpsTimerRef = useRef(0);
  const storeSyncRef = useRef(0);
  const lastActionTriggerRef = useRef(0);
  const lastVehicleTriggerRef = useRef(0);
  const introWasPlayingRef = useRef(introPlaying);
  const introHandoffRef = useRef(0);
  const isCrouching = useGameStore((s) => s.isCrouching);
  const seatedSeatRef = useRef<SeatSpot | null>(null);
  const [seatedPose, setSeatedPose] = useState<{ seated: boolean; seatHeight: number }>({
    seated: false,
    seatHeight: 0.5,
  });
  const outdoorSeats = useMemo(() => getOutdoorSeats(getCityBlueprint().props), []);

  const sitOnSpot = (spot: SeatSpot) => {
    seatedSeatRef.current = spot;
    setSeatedPose({ seated: true, seatHeight: spot.seatHeight });
    posRef.current.set(spot.x, spot.y, spot.z);
    velRef.current.set(0, 0, 0);
    speedRef.current = 0;
    groundedRef.current = true;
    yawRef.current = spot.yaw;
    useGameStore.getState().setCrouching(false);
    useGameStore.getState().setSeatedLabel(spot.label);
  };

  const standUpFromSeat = () => {
    const spot = seatedSeatRef.current;
    if (!spot) return;
    seatedSeatRef.current = null;
    setSeatedPose({ seated: false, seatHeight: 0.5 });
    const [sx, sz] = resolveWorldMovement(spot.standX, spot.standZ, PLAYER_RADIUS, spot.y);
    posRef.current.set(sx, getSurfaceHeight(sx, sz, spot.y), sz);
    velRef.current.set(0, 0, 0);
    speedRef.current = 0;
    useGameStore.getState().setSeatedLabel(null);
  };

  useEffect(() => {
    setSpeakCueListener((_speakerIndex, sx, sz, isResident) => {
      const store = useGameStore.getState();
      if (store.introPlaying || store.activeInteriorId) return;
      const pan = computeStereoPan(
        sx - posRef.current.x,
        sz - posRef.current.z,
        camYawRef.current,
      );
      audioEngine.playConversationBlip(pan, isResident);
    });
    return () => setSpeakCueListener(null);
  }, []);

  useEffect(() => {
    return useGameStore.subscribe((state) => {
      if (state.teleportTarget) {
        const [tx, ty, tz] = state.teleportTarget.pos;
        posRef.current.set(tx, ty, tz);
        velRef.current.set(0, 0, 0);
        aerialTarget.current.set(tx, Math.max(8, ty + 6), tz);
        if (state.teleportTarget.playerYaw !== undefined) {
          yawRef.current = state.teleportTarget.playerYaw;
        }
        if (state.teleportTarget.cameraYaw !== undefined) {
          camYawRef.current = state.teleportTarget.cameraYaw;
        }
        camSmoothPos.current.set(
          tx + Math.sin(camYawRef.current) * camZoomRef.current,
          ty + 3.0,
          tz + Math.cos(camYawRef.current) * camZoomRef.current,
        );
        camera.position.copy(camSmoothPos.current);
        camLookSmooth.current.set(tx, ty + 1.4, tz);
        camera.lookAt(camLookSmooth.current);
        keysRef.current.clear();
        seatedSeatRef.current = null;
        setSeatedPose({ seated: false, seatHeight: 0.5 });
        state.clearTeleport();
      }
    });
  }, [camera]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (e.key !== 'Escape' && (tag === 'INPUT' || tag === 'TEXTAREA')) return;

      const store = useGameStore.getState();
      if (e.key === 'Escape') {
        if (store.websiteOverlay) {
          store.openWebsiteOverlay(null);
          return;
        }
        if (store.isMapOpen) {
          store.setMapOpen(false);
          return;
        }
        if (store.activeInteriorId) {
          store.exitBuilding();
          return;
        }
        if (store.ridingFerris) {
          audioEngine.playUiConfirm();
          store.setRidingFerris(false);
          posRef.current.set(14, 0.45, 536);
          livePlayer.position.copy(posRef.current);
          return;
        }
        if (store.boatingActive) {
          audioEngine.playDoorTransition();
          store.setBoatingActive(false);
          const nearPier = Math.hypot(liveBoatPose.x - 180, liveBoatPose.z - 655) < 42;
          const dx = nearPier ? 180 : Math.max(-420, Math.min(420, liveBoatPose.x));
          const dz = nearPier ? 648 : 520;
          const dy = nearPier ? 0.72 : 0.42;
          posRef.current.set(dx, dy, dz);
          livePlayer.position.copy(posRef.current);
          return;
        }
        if (!store.introPlaying) {
          store.setPaused(!store.isPaused);
        }
        return;
      }

      if (!store.introPlaying && !store.isPaused && !store.websiteOverlay && e.code === 'KeyP') {
        audioEngine.playUiConfirm();
        store.togglePhotoMode();
        return;
      }

      if (!store.introPlaying && !store.isPaused && !store.websiteOverlay && e.code === 'KeyM') {
        store.setMapOpen(!store.isMapOpen);
        return;
      }

      if (store.introPlaying || store.isPaused || store.isMapOpen || store.websiteOverlay || store.activeInteriorId || store.transitionLabel) return;

      const code = e.code;
      keysRef.current.add(code);
      audioEngine.resume();

      if (code === 'KeyV') {
        const next = store.cameraPerspective === 'first-person' ? 'third-person' : 'first-person';
        store.setCameraPerspective(next);
      }

      if (code === 'KeyR') {
        audioEngine.playUiConfirm();
        store.cycleMusicStation();
      }

      if (code === 'KeyT') {
        audioEngine.playUiConfirm();
        const phases = [
          { label: '06:15 GOLDEN SUNRISE', hour: 6.25 },
          { label: '12:30 CLEAR DAYLIGHT', hour: 12.5 },
          { label: '18:05 CRIMSON SUNSET', hour: 18.05 },
          { label: '23:15 STARLIT NIGHT', hour: 23.25 },
        ];
        const currH = ((store.timeOfDay % 24) + 24) % 24;
        const nextIdx =
          currH < 6.0
            ? 0
            : currH < 12.0
              ? 1
              : currH < 17.5
                ? 2
                : currH < 22.8
                  ? 3
                  : 0;
        const next = phases[nextIdx];
        store.setTimeOfDay(next.hour);
        store.setRewardToast(`24H SKY: ${next.label}`);
      }

      if (code === 'KeyC' && !store.activeVehicleId && !store.ridingFerris && !store.boatingActive) {
        audioEngine.playUiConfirm();
        if (seatedSeatRef.current) {
          standUpFromSeat();
          store.setCrouching(true);
        } else {
          store.toggleCrouch();
        }
      }

      if (code === 'KeyE' && !store.activeInteriorId && !store.activeVehicleId && !store.boatingActive) {
        if (seatedSeatRef.current) {
          audioEngine.playUiConfirm();
          standUpFromSeat();
          return;
        }
        if (store.ridingFerris) {
          audioEngine.playUiConfirm();
          store.setRidingFerris(false);
          posRef.current.set(14, 0.45, 536);
          livePlayer.position.copy(posRef.current);
          return;
        }
        const prompt = store.activePrompt;
        if (prompt?.actionType === 'enter-building') {
          audioEngine.playDoorTransition();
          store.enterBuilding(prompt.targetId);
        } else if (prompt?.actionType === 'sit-seat') {
          const spot = outdoorSeats.find((s) => s.id === prompt.targetId);
          if (spot) {
            audioEngine.playUiConfirm();
            sitOnSpot(spot);
          }
        } else if (prompt?.actionType === 'ride-attraction' && prompt.targetId === 'ferris-wheel') {
          audioEngine.playUiConfirm();
          store.setRidingFerris(true);
        }
      }

      if (code === 'KeyF' && !store.activeInteriorId && !store.ridingFerris) {
        if (store.boatingActive) {
          audioEngine.playDoorTransition();
          store.setBoatingActive(false);
          const nearPier = Math.hypot(liveBoatPose.x - 180, liveBoatPose.z - 655) < 42;
          const dx = nearPier ? 180 : Math.max(-420, Math.min(420, liveBoatPose.x));
          const dz = nearPier ? 648 : 520;
          const dy = nearPier ? 0.72 : 0.42;
          posRef.current.set(dx, dy, dz);
          livePlayer.position.copy(posRef.current);
        } else if (store.activeVehicleId) {
          audioEngine.playDoorTransition();
          store.exitVehicle();
        } else if (store.activePrompt?.actionType === 'ride-attraction' && store.activePrompt.targetId === 'harbor-boat') {
          audioEngine.playDoorTransition();
          store.setBoatingActive(true);
        } else if (store.activePrompt?.actionType === 'enter-vehicle') {
          audioEngine.playDoorTransition();
          store.enterVehicle(store.activePrompt.targetId);
        } else {

          const [px, , pz] = store.playerPos;
          let bestId: string | null = null;
          let bestD = 6.5;
          for (const v of Object.values(store.vehicles)) {
            const d = Math.hypot(v.position[0] - px, v.position[2] - pz);
            if (d < bestD) {
              bestD = d;
              bestId = v.id;
            }
          }
          if (bestId) {
            audioEngine.playDoorTransition();
            store.enterVehicle(bestId);
          }
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
    };

    const dom = gl.domElement;
    const onPointerDown = (e: PointerEvent) => {
      audioEngine.resume();
      draggingRef.current = true;
      lastPointerRef.current = { x: e.clientX, y: e.clientY };
      hoverPointerRef.current = { x: e.clientX, y: e.clientY };
    };
    const onPointerMove = (e: PointerEvent) => {
      const store = useGameStore.getState();
      if (store.introPlaying || store.isPaused || store.isMapOpen || store.websiteOverlay || store.activeInteriorId || store.transitionLabel) {
        hoverPointerRef.current = null;
        edgePanRef.current = 0;
        return;
      }

      const sens = 0.0038 * store.cameraSensitivity;
      if (document.pointerLockElement === dom) {
        camYawRef.current -= e.movementX * sens;
        camPitchRef.current = Math.max(-0.42, Math.min(1.18, camPitchRef.current + e.movementY * sens));
        edgePanRef.current = 0;
      } else if (draggingRef.current) {
        const dx = e.clientX - lastPointerRef.current.x;
        const dy = e.clientY - lastPointerRef.current.y;
        lastPointerRef.current = { x: e.clientX, y: e.clientY };
        hoverPointerRef.current = { x: e.clientX, y: e.clientY };
        camYawRef.current -= dx * sens * 1.15;
        camPitchRef.current = Math.max(-0.42, Math.min(1.18, camPitchRef.current + dy * sens * 1.15));
        edgePanRef.current = 0;
      } else if (e.pointerType !== 'touch' && e.target === dom) {
        if (!hoverPointerRef.current) {
          hoverPointerRef.current = { x: e.clientX, y: e.clientY };
        } else {
          const dx = e.clientX - hoverPointerRef.current.x;
          const dy = e.clientY - hoverPointerRef.current.y;
          hoverPointerRef.current = { x: e.clientX, y: e.clientY };
          camYawRef.current -= dx * sens * 1.85;
          camPitchRef.current = Math.max(-0.42, Math.min(1.18, camPitchRef.current + dy * sens * 1.15));
        }
        const edgeMargin = 44;
        const vw = window.innerWidth || 1280;
        if (e.clientX < edgeMargin) {
          edgePanRef.current = (edgeMargin - e.clientX) / edgeMargin;
        } else if (e.clientX > vw - edgeMargin) {
          edgePanRef.current = -((e.clientX - (vw - edgeMargin)) / edgeMargin);
        } else {
          edgePanRef.current = 0;
        }
      } else {
        hoverPointerRef.current = null;
        edgePanRef.current = 0;
      }
    };
    const onPointerUp = () => {
      draggingRef.current = false;
    };
    const onPointerLeave = () => {
      draggingRef.current = false;
      hoverPointerRef.current = null;
      edgePanRef.current = 0;
    };
    const onWheel = (e: WheelEvent) => {
      const store = useGameStore.getState();
      if (store.introPlaying || store.isPaused || store.isMapOpen || store.websiteOverlay || store.activeInteriorId || store.transitionLabel) return;
      e.preventDefault();
      const maxZoom = store.cameraPerspective === 'aerial' || store.cameraPerspective === 'cinematic' ? 480 : 14;
      const minZoom = store.cameraPerspective === 'aerial' || store.cameraPerspective === 'cinematic' ? 30 : 2.4;
      camZoomRef.current = Math.max(minZoom, Math.min(maxZoom, camZoomRef.current * (1 + Math.sign(e.deltaY) * 0.09)));
    };

    const onBlur = () => {
      keysRef.current.clear();
      hoverPointerRef.current = null;
      edgePanRef.current = 0;
    };
    const onVisibility = () => {
      if (document.hidden) {
        keysRef.current.clear();
        hoverPointerRef.current = null;
        edgePanRef.current = 0;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    document.addEventListener('visibilitychange', onVisibility);
    dom.addEventListener('pointerdown', onPointerDown);
    dom.addEventListener('pointerleave', onPointerLeave);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    dom.addEventListener('wheel', onWheel, { passive: false });

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('visibilitychange', onVisibility);
      dom.removeEventListener('pointerdown', onPointerDown);
      dom.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('wheel', onWheel);
    };
  }, [gl]);

  useFrame((state, rawDelta) => {
    const dt = clampDelta(rawDelta);
    const store = useGameStore.getState();

    const activeV = store.activeVehicleId ? store.vehicles[store.activeVehicleId] : null;
    const liveSpeed =
      store.activeVehicleId && liveActiveVehicle.activeId === store.activeVehicleId
        ? liveActiveVehicle.speed
        : activeV
          ? activeV.speed
          : 0;
    audioEngine.updateFrame({
      muted: store.muted,
      masterVolume: store.masterVolume,
      musicVolume: store.musicVolume,
      musicStation: store.musicStation,
      ambienceVolume: store.ambienceVolume,
      sfxVolume: store.sfxVolume,
      playerZ: store.introPlaying ? state.camera.position.z : posRef.current.z,
      playerYaw: store.introPlaying ? state.camera.rotation.y : camYawRef.current,
      inInterior: Boolean(store.activeInteriorId),
      activeInteriorId: store.activeInteriorId,
      weather: store.weather,
      driving: Boolean(activeV),
      vehicleSpeed: liveSpeed,
      timeSec: state.clock.elapsedTime,
    });

    if (store.introPlaying) {
      introWasPlayingRef.current = true;
    } else if (introWasPlayingRef.current) {
      introWasPlayingRef.current = false;
      introHandoffRef.current = INTRO_HANDOFF_SECONDS;
      camSmoothPos.current.copy(camera.position);
      camera.getWorldDirection(tmpVec);
      camLookSmooth.current.copy(camera.position).addScaledVector(tmpVec, 12);
    }
    introHandoffRef.current = Math.max(0, introHandoffRef.current - dt);

    if (store.isPaused || store.isMapOpen || store.websiteOverlay) {
      edgePanRef.current = 0;
      hoverPointerRef.current = null;
    } else if (edgePanRef.current !== 0) {
      camYawRef.current += edgePanRef.current * dt * 2.1 * store.cameraSensitivity;
    }

    if (store.introPlaying || store.activeInteriorId || store.transitionLabel) {
      if (seatedSeatRef.current) {
        seatedSeatRef.current = null;
        setSeatedPose({ seated: false, seatHeight: 0.5 });
      }
      if (store.activeInteriorId && camera instanceof THREE.PerspectiveCamera && camera.near !== 0.25) {
        camera.near = 0.25;
        camera.updateProjectionMatrix();
      }
      keysRef.current.clear();
      return;
    }

    if (camera instanceof THREE.PerspectiveCamera) {
      const targetNear =
        store.cameraPerspective === 'aerial' || store.cameraPerspective === 'cinematic' ? 2.0 : 0.25;
      if (camera.near !== targetNear) {
        camera.near = targetNear;
        camera.updateProjectionMatrix();
      }
    }

    if (prevPerspectiveRef.current !== store.cameraPerspective) {
      prevPerspectiveRef.current = store.cameraPerspective;
      if (store.cameraPerspective === 'aerial' || store.cameraPerspective === 'cinematic') {
        aerialTarget.current.set(posRef.current.x, Math.max(8, posRef.current.y + 6), posRef.current.z);
        camPitchRef.current = 0.25;
      } else {
        camZoomRef.current = Math.min(12, Math.max(4.5, camZoomRef.current));
      }
    }
    if (prevVehicleIdRef.current !== store.activeVehicleId) {
      prevVehicleIdRef.current = store.activeVehicleId;
      if (store.activeVehicleId && activeV) {
        camYawRef.current = activeV.yaw + Math.PI;
        camPitchRef.current = 0.08;
        camLookSmooth.current.set(activeV.position[0], activeV.position[1] + 1.4, activeV.position[2]);
      }
    }

    if (store.pendingActionTrigger !== lastActionTriggerRef.current) {
      lastActionTriggerRef.current = store.pendingActionTrigger;
      if (seatedSeatRef.current) {
        audioEngine.playUiConfirm();
        standUpFromSeat();
        return;
      }
      if (store.ridingFerris) {
        audioEngine.playUiConfirm();
        store.setRidingFerris(false);
        posRef.current.set(14, 0.45, 536);
        livePlayer.position.copy(posRef.current);
        return;
      }
      if (store.activePrompt?.actionType === 'enter-building') {
        audioEngine.playDoorTransition();
        store.enterBuilding(store.activePrompt.targetId);
        return;
      }
      if (store.activePrompt?.actionType === 'sit-seat') {
        const spot = outdoorSeats.find((s) => s.id === store.activePrompt?.targetId);
        if (spot) {
          audioEngine.playUiConfirm();
          sitOnSpot(spot);
        }
        return;
      }
      if (store.activePrompt?.actionType === 'ride-attraction' && store.activePrompt.targetId === 'ferris-wheel') {
        audioEngine.playUiConfirm();
        store.setRidingFerris(true);
        return;
      }
      if (store.activePrompt?.actionType === 'ride-attraction' && store.activePrompt.targetId === 'harbor-boat') {
        audioEngine.playDoorTransition();
        store.setBoatingActive(true);
        return;
      }
    }
    if (store.pendingVehicleToggle !== lastVehicleTriggerRef.current) {
      lastVehicleTriggerRef.current = store.pendingVehicleToggle;
      if (store.boatingActive) {
        audioEngine.playDoorTransition();
        store.setBoatingActive(false);
        const nearPier = Math.hypot(liveBoatPose.x - 180, liveBoatPose.z - 655) < 42;
        posRef.current.set(nearPier ? 180 : Math.max(-420, Math.min(420, liveBoatPose.x)), nearPier ? 0.72 : 0.42, nearPier ? 648 : 520);
        livePlayer.position.copy(posRef.current);
      } else if (store.activeVehicleId) {
        audioEngine.playDoorTransition();
        store.exitVehicle();
      } else if (store.activePrompt?.actionType === 'ride-attraction' && store.activePrompt.targetId === 'harbor-boat') {
        audioEngine.playDoorTransition();
        store.setBoatingActive(true);
      } else if (store.activePrompt?.actionType === 'enter-vehicle') {
        audioEngine.playDoorTransition();
        store.enterVehicle(store.activePrompt.targetId);
      }
    }

    const keys = keysRef.current;

    if (store.ridingFerris) {
      const ang = liveFerrisWheel.angle;
      const gx = 14 + Math.cos(ang) * 16.5;
      const gy = 20.85 + Math.sin(ang) * 16.5;
      const gz = 552;
      posRef.current.set(gx, gy, gz);
      livePlayer.position.copy(posRef.current);
      camera.position.set(gx, gy + 0.4, gz);
      camera.lookAt(
        gx - Math.sin(camYawRef.current) * 32,
        gy - Math.sin(camPitchRef.current) * 18 - 1.5,
        gz - Math.cos(camYawRef.current) * 32,
      );
      if (store.activePrompt?.targetId !== 'ferris-exit') {
        store.setActivePrompt({
          key: 'E',
          label: 'EXIT FERRIS GONDOLA',
          sublabel: 'Drag mouse to enjoy 360° skyline view',
          actionType: 'ride-attraction',
          targetId: 'ferris-exit',
        });
      }
      return;
    }

    if (store.boatingActive) {
      posRef.current.set(liveBoatPose.x, 1.4, liveBoatPose.z);
      yawRef.current = liveBoatPose.yaw;
      livePlayer.position.copy(posRef.current);
      if (!draggingRef.current && document.pointerLockElement !== gl.domElement) {
        const diff = normalizeAngleDiff(liveBoatPose.yaw + Math.PI, camYawRef.current);
        camYawRef.current += diff * (1 - Math.exp(-3.4 * dt));
      }
      const dist = 12.5;
      const camX = liveBoatPose.x + Math.sin(camYawRef.current) * Math.cos(camPitchRef.current) * dist;
      const camY = Math.max(2.6, 3.2 + Math.sin(camPitchRef.current) * dist);
      const camZ = liveBoatPose.z + Math.cos(camYawRef.current) * Math.cos(camPitchRef.current) * dist;
      camSmoothPos.current.lerp(tmpVec.set(camX, camY, camZ), 1 - Math.exp(-10 * dt));
      camera.position.copy(camSmoothPos.current);
      camera.lookAt(
        liveBoatPose.x + Math.sin(liveBoatPose.yaw) * 4,
        1.6,
        liveBoatPose.z + Math.cos(liveBoatPose.yaw) * 4,
      );
      if (store.activePrompt?.targetId !== 'boat-exit') {
        store.setActivePrompt({
          key: 'F',
          label: 'DOCK / EXIT HARBOR SPEEDBOAT',
          sublabel: 'WASD Steer · Shift Turbo · F Return to Pier',
          actionType: 'enter-vehicle',
          targetId: 'boat-exit',
        });
      }
      return;
    }

    if (store.activeVehicleId && activeV) {
      const hasLive = liveActiveVehicle.activeId === store.activeVehicleId;
      const vx = hasLive ? liveActiveVehicle.position.x : activeV.position[0];
      const vy = hasLive ? liveActiveVehicle.position.y : activeV.position[1];
      const vz = hasLive ? liveActiveVehicle.position.z : activeV.position[2];
      const vyaw = hasLive ? liveActiveVehicle.yaw : activeV.yaw;
      const vspeed = hasLive ? liveActiveVehicle.speed : activeV.speed;

      posRef.current.set(vx, vy, vz);
      yawRef.current = vyaw;
      speedRef.current = Math.abs(vspeed);
      livePlayer.position.copy(posRef.current);
      livePlayer.velocity.set(Math.sin(vyaw) * vspeed, 0, Math.cos(vyaw) * vspeed);
      livePlayer.inVehicle = true;

      if (!draggingRef.current && document.pointerLockElement !== gl.domElement) {
        const diff = normalizeAngleDiff(vyaw + Math.PI, camYawRef.current);
        camYawRef.current += diff * (1 - Math.exp(-3.6 * dt));
      }

      const targetFov = 60 + Math.min(9.5, Math.abs(vspeed) * 0.22);
      if (camera instanceof THREE.PerspectiveCamera && Math.abs(camera.fov - targetFov) > 0.05) {
        camera.fov += (targetFov - camera.fov) * (1 - Math.exp(-6 * dt));
        camera.updateProjectionMatrix();
      }

      const lookAhead = Math.min(2.2, Math.abs(vspeed) * 0.055);
      vehicleLook.set(vx + Math.sin(vyaw) * lookAhead, vy + 1.45, vz + Math.cos(vyaw) * lookAhead);
      camLookSmooth.current.lerp(vehicleLook, 1 - Math.exp(-18 * dt));

      const dist = Math.max(5.8, Math.min(12.5, camZoomRef.current + 2.0));
      const desiredX = camLookSmooth.current.x + Math.sin(camYawRef.current) * Math.cos(camPitchRef.current) * dist;
      const desiredY = camLookSmooth.current.y + Math.sin(camPitchRef.current) * dist + 0.95;
      const desiredZ = camLookSmooth.current.z + Math.cos(camYawRef.current) * Math.cos(camPitchRef.current) * dist;

      const [cx, cy, cz] = clampCameraSpringArm(
        vx,
        vy + 1.5,
        vz,
        desiredX,
        desiredY,
        desiredZ,
      );
      camSmoothPos.current.lerp(tmpVec.set(cx, cy, cz), 1 - Math.exp(-16 * dt));
      camera.position.copy(camSmoothPos.current);
      camera.lookAt(camLookSmooth.current);
    } else {
      if (camera instanceof THREE.PerspectiveCamera && Math.abs(camera.fov - 60) > 0.05) {
        camera.fov += (60 - camera.fov) * (1 - Math.exp(-8 * dt));
        camera.updateProjectionMatrix();
      }

      let moveX = 0;
      let moveZ = 0;
      if (!store.isPaused && !store.isMapOpen && !store.websiteOverlay) {
        if (keys.has('KeyW') || keys.has('ArrowUp')) moveZ -= 1;
        if (keys.has('KeyS') || keys.has('ArrowDown')) moveZ += 1;
        if (keys.has('KeyA') || keys.has('ArrowLeft')) moveX -= 1;
        if (keys.has('KeyD') || keys.has('ArrowRight')) moveX += 1;

        if (Math.abs(store.touchMove[0]) > 0.08 || Math.abs(store.touchMove[1]) > 0.08) {
          moveX += store.touchMove[0];
          moveZ += store.touchMove[1];
        }
      }

      const isAerial = store.cameraPerspective === 'aerial' || store.cameraPerspective === 'cinematic';

      if (isAerial) {
        if (store.cameraPerspective === 'cinematic') {
          camYawRef.current += dt * 0.14;
        }
        const panSpeed = 68;
        aerialForward.set(-Math.sin(camYawRef.current), 0, -Math.cos(camYawRef.current));
        aerialRight.set(Math.cos(camYawRef.current), 0, -Math.sin(camYawRef.current));
        aerialTarget.current.addScaledVector(aerialForward, -moveZ * panSpeed * dt);
        aerialTarget.current.addScaledVector(aerialRight, moveX * panSpeed * dt);
        aerialTarget.current.x = Math.max(-550, Math.min(550, aerialTarget.current.x));
        aerialTarget.current.z = Math.max(-550, Math.min(780, aerialTarget.current.z));

        const isCinematic = store.cameraPerspective === 'cinematic';
        const r = isCinematic ? 150 : Math.max(85, camZoomRef.current * 24);
        const phi = isCinematic ? Math.max(0.42, Math.min(0.85, camPitchRef.current + 0.32)) : Math.max(0.18, Math.min(0.65, camPitchRef.current * 0.6 + 0.18));
        const camX = aerialTarget.current.x + Math.sin(camYawRef.current) * Math.sin(phi) * r;
        let camY = aerialTarget.current.y + Math.cos(phi) * r;
        const camZ = aerialTarget.current.z + Math.cos(camYawRef.current) * Math.sin(phi) * r;

        // Elevate smoothly above the tallest nearby skyline rooftops across the orbit sweep
        const nearbyTowers = queryNearbyColliders(aerialTarget.current.x, aerialTarget.current.z, r + 42);
        let skylinePeak = 0;
        for (const b of nearbyTowers) {
          if (b.blocksCamera === false) continue;
          skylinePeak = Math.max(skylinePeak, b.maxY);
        }
        camY = Math.max(camY, skylinePeak > 0 ? skylinePeak + 34 : 95, isCinematic ? 160 : 185);

        const [safeX, safeY, safeZ] = clampCameraSpringArm(
          aerialTarget.current.x,
          camY,
          aerialTarget.current.z,
          camX,
          camY,
          camZ,
        );
        camSmoothPos.current.lerp(tmpVec.set(safeX, Math.max(camY, safeY), safeZ), 1 - Math.exp(-10 * dt));
        camera.position.copy(camSmoothPos.current);
        camera.lookAt(aerialTarget.current.x, Math.max(4, aerialTarget.current.y), aerialTarget.current.z);
      } else {

        const forwardX = -Math.sin(camYawRef.current);
        const forwardZ = -Math.cos(camYawRef.current);
        const rightX = Math.cos(camYawRef.current);
        const rightZ = -Math.sin(camYawRef.current);

        let dirX = rightX * moveX - forwardX * moveZ;
        let dirZ = rightZ * moveX - forwardZ * moveZ;
        const dirLen = Math.hypot(dirX, dirZ);
        if (dirLen > 0.01) {
          dirX /= dirLen;
          dirZ /= dirLen;
        }

        const sprinting = keys.has('ShiftLeft') || keys.has('ShiftRight') || store.touchSprint;
        const movingInput = Math.hypot(moveX, moveZ);

        if (seatedSeatRef.current) {
          if (movingInput > 0.25 || keys.has('Space')) {
            standUpFromSeat();
          } else {
            const seat = seatedSeatRef.current;
            posRef.current.set(seat.x, seat.y, seat.z);
            velRef.current.set(0, 0, 0);
            speedRef.current = 0;
            groundedRef.current = true;
            if (store.cameraPerspective === 'first-person') {
              yawRef.current = camYawRef.current + Math.PI;
            } else {
              yawRef.current = seat.yaw;
            }
          }
        }

        if (!seatedSeatRef.current) {
          if (sprinting && dirLen > 0.01 && store.isCrouching) {
            store.setCrouching(false);
          }
          const crouchingNow = useGameStore.getState().isCrouching;
          const targetSpeed =
            dirLen > 0.01 ? (sprinting ? 9.4 : crouchingNow ? 2.6 : 4.5) : 0;

          const targetVx = dirX * targetSpeed;
          const targetVz = dirZ * targetSpeed;
          const accel = dirLen > 0.01 ? 11.0 : 14.0;
          velRef.current.x += (targetVx - velRef.current.x) * Math.min(1, dt * accel);
        velRef.current.z += (targetVz - velRef.current.z) * Math.min(1, dt * accel);

        if (keys.has('Space') && groundedRef.current && !store.isPaused && !store.isMapOpen) {
          velRef.current.y = 6.6;
          groundedRef.current = false;
        }
        velRef.current.y -= 18.5 * dt;

        const nextX = posRef.current.x + velRef.current.x * dt;
        const nextZ = posRef.current.z + velRef.current.z * dt;
        const [wallX, wallZ] = resolveWorldMovement(nextX, nextZ, PLAYER_RADIUS, posRef.current.y);
        const [sepX, sepZ] = separateFromDynamicObstacles(wallX, wallZ, posRef.current.y, store.vehicles);
        const [resolvedX, resolvedZ] =
          sepX === wallX && sepZ === wallZ
            ? [wallX, wallZ]
            : resolveWorldMovement(sepX, sepZ, PLAYER_RADIUS, posRef.current.y);

        const groundY = getSurfaceHeight(resolvedX, resolvedZ, posRef.current.y);
        let nextY = posRef.current.y + velRef.current.y * dt;
        if (nextY <= groundY) {
          nextY = groundY;
          velRef.current.y = 0;
          groundedRef.current = true;
        } else if (nextY > groundY + 0.25) {
          groundedRef.current = false;
        }

        if (Number.isFinite(resolvedX) && Number.isFinite(nextY) && Number.isFinite(resolvedZ)) {
          posRef.current.set(resolvedX, nextY, resolvedZ);
        }
        livePlayer.position.copy(posRef.current);
        livePlayer.velocity.copy(velRef.current);
        livePlayer.grounded = groundedRef.current;
        livePlayer.inVehicle = false;
        const horizSpeed = Math.hypot(velRef.current.x, velRef.current.z);
        speedRef.current = horizSpeed;

        if (store.cameraPerspective === 'first-person') {
          yawRef.current = camYawRef.current + Math.PI;
        } else if (horizSpeed > 0.45) {
          const moveYaw = Math.atan2(velRef.current.x, velRef.current.z);
          yawRef.current += normalizeAngleDiff(moveYaw, yawRef.current) * Math.min(1, dt * 11);
        }

          if (horizSpeed > 0.8 && groundedRef.current) {
            audioEngine.playFootstep(sprinting, false);
          }
        }

        if (store.cameraPerspective === 'first-person') {
          const eyeOffset = seatedSeatRef.current ? 1.28 : store.isCrouching ? 1.22 : 1.66;
          camera.position.set(posRef.current.x, posRef.current.y + eyeOffset, posRef.current.z);
          const lookDist = 10;
          camera.lookAt(
            posRef.current.x - Math.sin(camYawRef.current) * Math.cos(camPitchRef.current) * lookDist,
            posRef.current.y + eyeOffset - Math.sin(camPitchRef.current) * lookDist,
            posRef.current.z - Math.cos(camYawRef.current) * Math.cos(camPitchRef.current) * lookDist,
          );
        } else {
          const shoulderY =
            posRef.current.y + (seatedSeatRef.current || store.isCrouching ? 1.12 : 1.48);
          const dist = Math.max(2.6, Math.min(12, camZoomRef.current));
          const rawCamX = posRef.current.x + Math.sin(camYawRef.current) * Math.cos(camPitchRef.current) * dist;
          const rawCamY = shoulderY + Math.sin(camPitchRef.current) * dist + 0.35;
          const rawCamZ = posRef.current.z + Math.cos(camYawRef.current) * Math.cos(camPitchRef.current) * dist;

          const [cx, cy, cz] = clampCameraSpringArm(
            posRef.current.x,
            shoulderY,
            posRef.current.z,
            rawCamX,
            rawCamY,
            rawCamZ,
          );
          const handoff = introHandoffRef.current > 0;
          camSmoothPos.current.lerp(tmpVec.set(cx, cy, cz), Math.min(1, dt * (handoff ? 2.2 : 14)));
          camera.position.copy(camSmoothPos.current);
          tmpLook.set(posRef.current.x, shoulderY + 0.85, posRef.current.z);
          if (handoff) {
            camLookSmooth.current.lerp(tmpLook, 1 - Math.exp(-2.2 * dt));
            camera.lookAt(camLookSmooth.current);
          } else {
            camera.lookAt(tmpLook);
          }
        }
      }
    }

    if (!store.activeVehicleId) {
      let promptFound = null;
      let bestDist = Infinity;
      const px = posRef.current.x;
      const pz = posRef.current.z;

      if (seatedSeatRef.current) {
        promptFound = {
          key: 'E',
          label: 'STAND UP',
          sublabel: `${seatedSeatRef.current.label} · Press E or WASD`,
          actionType: 'stand-up' as const,
          targetId: seatedSeatRef.current.id,
        };
      } else {
        for (const dest of BUILDING_DESTINATIONS) {
        const ex = dest.position[0] + dest.entranceOffset[0];
        const ez = dest.position[2] + dest.entranceOffset[1];
        const d = Math.hypot(px - ex, pz - ez);
        if (d < 7.8 && d < bestDist) {
          bestDist = d;
          promptFound = {
            key: 'E',
            label: `ENTER ${dest.signText}`,
            sublabel: dest.category,
            actionType: 'enter-building' as const,
            targetId: dest.id,
          };
        }
      }

      for (const id in store.vehicles) {
        const v = store.vehicles[id];
        const d = Math.hypot(px - v.position[0], pz - v.position[2]);
        if (d < 6.6 && d < bestDist) {
          bestDist = d;
          promptFound = {
            key: 'F',
            label: `DRIVE ${v.name.toUpperCase()}`,
            sublabel: `${v.vehicleClass.toUpperCase()} · Press F to enter`,
            actionType: 'enter-vehicle' as const,
            targetId: v.id,
          };
        }
      }

      const dFerris = Math.hypot(px - 14, pz - 536);
      if (dFerris < 5.2 && dFerris < bestDist) {
        bestDist = dFerris;
        promptFound = {
          key: 'E',
          label: 'RIDE BAYVIEW FERRIS WHEEL',
          sublabel: 'Scenic oceanfront skyline observation cabin',
          actionType: 'ride-attraction' as const,
          targetId: 'ferris-wheel',
        };
      }

        const dBoat = Math.min(
          Math.hypot(px - liveBoatPose.x, pz - liveBoatPose.z),
          Math.hypot(px - 180, pz - 650),
        );
        if (dBoat < 9.5 && dBoat < bestDist) {
          bestDist = dBoat;
          promptFound = {
            key: 'F',
            label: 'BOARD BAYVIEW CRUISER',
            sublabel: 'Oceanfront Harbor Speedboat · WASD + Shift Turbo',
            actionType: 'ride-attraction' as const,
            targetId: 'harbor-boat',
          };
        }

        const nearSeat = findNearestSeat(px, pz, outdoorSeats, 2.2);
        if (nearSeat) {
          const dSeat = Math.hypot(px - nearSeat.x, pz - nearSeat.z);
          if (dSeat < bestDist || dSeat < 1.95) {
            promptFound = {
              key: 'E',
              label: `SIT · ${nearSeat.label}`,
              sublabel: 'Press E to sit · C to crouch',
              actionType: 'sit-seat' as const,
              targetId: nearSeat.id,
            };
          }
        }
      }

      if (
        promptFound?.targetId !== store.activePrompt?.targetId ||
        promptFound?.actionType !== store.activePrompt?.actionType
      ) {
        store.setActivePrompt(promptFound);
      }
    } else if (store.activePrompt !== null) {
      store.setActivePrompt(null);
    }

    storeSyncRef.current += dt;
    if (storeSyncRef.current > 0.1) {
      storeSyncRef.current = 0;
      const district = getDistrictAt(posRef.current.x, posRef.current.z);
      const street = getStreetLabelAt(posRef.current.x, posRef.current.z);
      store.setPlayerPose(
        [posRef.current.x, posRef.current.y, posRef.current.z],
        yawRef.current,
        speedRef.current,
        groundedRef.current,
        district,
        street,
      );
      store.setCameraAngles(camYawRef.current, camPitchRef.current, camZoomRef.current);
    }

    gpsTimerRef.current += dt;
    if (gpsTimerRef.current > 0.45 && store.gpsDestinationId) {
      gpsTimerRef.current = 0;
      const target = BUILDING_DESTINATIONS.find((d) => d.id === store.gpsDestinationId);
      if (target) {
        const route = computeCityRoute(
          posRef.current.x,
          posRef.current.z,
          target,
          Boolean(store.activeVehicleId),
        );
        if (route.distanceMeters <= 12) {
          store.setGpsDestination(null);
        } else {
          store.setGpsRoute(route.points, route.distanceMeters, route.etaSeconds);
        }
      }
    }
  });

  const ridingFerris = useGameStore((s) => s.ridingFerris);
  const boatingActive = useGameStore((s) => s.boatingActive);
  const showAvatar =
    !introPlaying &&
    !activeInteriorId &&
    !activeVehicleId &&
    !ridingFerris &&
    !boatingActive &&
    cameraPerspective !== 'first-person';

  return (
    <PlayerAvatar
      visible={showAvatar}
      speedRef={speedRef}
      groundedRef={groundedRef}
      yawRef={yawRef}
      posRef={posRef}
      crouching={isCrouching}
      seated={seatedPose.seated}
      seatHeight={seatedPose.seatHeight}
    />
  );
}
