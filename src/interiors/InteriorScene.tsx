import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { BUILDING_DESTINATIONS } from '../config/destinations';
import { useGameStore, type HologramMode, type InteriorOverlayPayload } from '../store/useGameStore';
import { audioEngine } from '../audio/AudioEngine';
import { clampDelta } from '../utils/frameDelta';
import { findNearestSeat, getBuildingSeats, type SeatSpot } from '../utils/seating';
import { PlayerAvatar } from '../player/PlayerAvatar';
import { SignBoard } from '../world/SignBoard';
import { PersonalHQInterior, type InteriorStation } from './PersonalHQInterior';
import { SpecializedInteriors } from './SpecializedInteriors';
import { CityBackdrop, resolveInteriorCollision } from './architecture';
import { RoomLighting } from './furniture';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const PLAYER_RADIUS = 0.38;
const cameraScratch = new THREE.Vector3();

export function InteriorScene() {
  const activeInteriorId = useGameStore((s) => s.activeInteriorId);
  const personalHqFloor = useGameStore((s) => s.personalHqFloor);
  const hologramMode = useGameStore((s) => s.hologramMode);
  const cameraPerspective = useGameStore((s) => s.cameraPerspective);
  const quality = useGameStore((s) => s.quality);
  const { camera, gl, scene } = useThree();

  const posRef = useRef(new THREE.Vector3(0, 0, 6.4));
  const yawRef = useRef(Math.PI);
  const speedRef = useRef(0);
  const groundedRef = useRef(true);
  const camYawRef = useRef(0);
  const camPitchRef = useRef(0.1);
  const keysRef = useRef<Set<string>>(new Set());
  const draggingRef = useRef(false);
  const lastPointerRef = useRef({ x: 0, y: 0 });
  const hoverPointerRef = useRef<{ x: number; y: number } | null>(null);
  const edgePanRef = useRef(0);
  const lastActionTriggerRef = useRef(useGameStore.getState().pendingActionTrigger);
  const snapCameraRef = useRef(true);
  const isCrouching = useGameStore((s) => s.isCrouching);
  const seatedSeatRef = useRef<SeatSpot | null>(null);
  const [seatedPose, setSeatedPose] = useState<{ seated: boolean; seatHeight: number }>({
    seated: false,
    seatHeight: 0.5,
  });

  const dest = useMemo(
    () => BUILDING_DESTINATIONS.find((d) => d.id === activeInteriorId) ?? null,
    [activeInteriorId],
  );

  const buildingSeats = useMemo(
    () => (activeInteriorId ? getBuildingSeats(activeInteriorId, personalHqFloor) : []),
    [activeInteriorId, personalHqFloor],
  );

  const sitOnInteriorSpot = (spot: SeatSpot) => {
    seatedSeatRef.current = spot;
    setSeatedPose({ seated: true, seatHeight: spot.seatHeight });
    posRef.current.set(spot.x, spot.y, spot.z);
    speedRef.current = 0;
    yawRef.current = spot.yaw;
    useGameStore.getState().setCrouching(false);
    useGameStore.getState().setSeatedLabel(spot.label);
  };

  const standUpInterior = () => {
    const spot = seatedSeatRef.current;
    if (!spot) return;
    seatedSeatRef.current = null;
    setSeatedPose({ seated: false, seatHeight: 0.5 });
    const [sx, sz] = resolveInteriorCollision(spot.standX, spot.standZ, PLAYER_RADIUS);
    posRef.current.set(sx, 0, sz);
    speedRef.current = 0;
    useGameStore.getState().setSeatedLabel(null);
  };

  useEffect(() => {
    if (!activeInteriorId) {
      seatedSeatRef.current = null;
      setSeatedPose({ seated: false, seatHeight: 0.5 });
      return;
    }
    seatedSeatRef.current = null;
    setSeatedPose({ seated: false, seatHeight: 0.5 });
    useGameStore.getState().setSeatedLabel(null);
    lastActionTriggerRef.current = useGameStore.getState().pendingActionTrigger;
    keysRef.current.clear();
    snapCameraRef.current = true;
    posRef.current.set(0, 0, 6.4);
    yawRef.current = Math.PI;
    camYawRef.current = 0;
    camPitchRef.current = 0.08;
    camera.position.set(0, 1.9, 10.1);
    camera.lookAt(0, 1.6, 0);
    scene.background = new THREE.Color('#131b2b');
    scene.fog = null;
    if (useGameStore.getState().activePrompt) {
      useGameStore.getState().setActivePrompt(null);
    }
  }, [activeInteriorId, personalHqFloor, camera, scene]);

  useEffect(() => {
    if (!activeInteriorId) return;
    let env: THREE.Texture | null = null;
    try {
      const pmrem = new THREE.PMREMGenerator(gl);
      env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environment = env;
      scene.environmentIntensity = 0.7;
      pmrem.dispose();
    } catch {
      scene.environment = null;
    }
    return () => {
      scene.environment = null;
      env?.dispose();
    };
  }, [activeInteriorId, gl, scene]);

  const stations = useMemo<InteriorStation[]>(() => {
    if (!dest) return [];
    const exitStation: InteriorStation = {
      id: 'exit-door',
      position: [0, 0, 12.6],
      key: 'E',
      label: 'EXIT TO OPEN CITY',
      sublabel: 'Step back outside onto street plaza',
      onActivate: () => {
        audioEngine.playDoorTransition();
        useGameStore.getState().exitBuilding();
      },
    };

    if (dest.id === 'personal-hq') {
      if (personalHqFloor === 1) {
        return [
          exitStation,
          {
            id: 'hq-reception',
            position: [0, 0, 2.8],
            key: 'E',
            label: 'RECEPTION · PROFILE OVERVIEW',
            sublabel: 'Inspect executive summary & contact',
            onActivate: () =>
              useGameStore.getState().openWebsiteOverlay({
                title: 'Personal Headquarters · Executive Profile',
                subtitle: 'Reception Briefing',
                kind: 'portfolio-section',
                section: 'about',
                url: dest.websiteUrl,
              }),
          },
          {
            id: 'hq-elevator',
            position: [0, 0, -9.2],
            key: 'E',
            label: 'RIDE ELEVATOR TO FLOOR 25',
            sublabel: 'Executive Portfolio Suite & Project Gallery',
            onActivate: () => {
              audioEngine.playElevatorChime();
              useGameStore.getState().rideElevatorTo(25);
            },
          },
          {
            id: 'hq-hologram-lobby',
            position: [-5.2, 0, -6.2],
            key: 'E',
            label: 'SAGNIK 3D HOLOGRAM · WELCOME BRIEFING',
            sublabel: 'Preview interactive bio or ride elevator to Floor 25',
            onActivate: () =>
              useGameStore.getState().openWebsiteOverlay({
                title: 'Sagnik Mitra · Holographic Briefing',
                subtitle: 'Lobby Atrium · 3D Projector',
                kind: 'portfolio-section',
                section: 'about',
                url: dest.websiteUrl,
              }),
          },
        ];
      }

      if (personalHqFloor === 30) {
        return [
          exitStation,
          {
            id: 'hq-elevator-to-25',
            position: [-4.8, 0, 12.4],
            key: 'E',
            label: 'ELEVATOR · RETURN TO FLOOR 25',
            sublabel: 'Descend to Executive Portfolio Suite',
            onActivate: () => {
              audioEngine.playElevatorChime();
              useGameStore.getState().rideElevatorTo(25);
            },
          },
          {
            id: 'hq-elevator-to-lobby',
            position: [4.8, 0, 12.4],
            key: 'E',
            label: 'ELEVATOR · RETURN TO LOBBY FL 1',
            sublabel: 'Express descent to Ground Reception',
            onActivate: () => {
              audioEngine.playElevatorChime();
              useGameStore.getState().rideElevatorTo(1);
            },
          },
          {
            id: 'hq-skydeck-helipad',
            position: [0, 0, -2.5],
            key: 'E',
            label: 'HELIPAD · OPEN SKY ATLAS & FAST TRAVEL',
            sublabel: 'Chart district jump across Open City',
            onActivate: () => {
              audioEngine.playUiConfirm();
              useGameStore.getState().setMapOpen(true);
            },
          },
          {
            id: 'hq-skydeck-telescope',
            position: [0, 0, -11.4],
            key: 'E',
            label: 'SKYLINE VIEWPOINT · PHOTO MODE',
            sublabel: 'Toggle clean HUD postcard view (or press P)',
            onActivate: () => {
              audioEngine.playUiConfirm();
              useGameStore.getState().togglePhotoMode();
            },
          },
        ];
      }

      const hologramSection: 'about' | 'resume' | 'projects' | 'education' =
        hologramMode === 'stack'
          ? 'resume'
          : hologramMode === 'projects'
            ? 'projects'
            : hologramMode === 'honors'
              ? 'education'
              : 'about';

      return [
        {
          id: 'hq-hologram',
          position: [0, 0, -1.6],
          key: 'E',
          label: 'SAGNIK 3D HOLOGRAM · BIO PROJECTOR',
          sublabel: 'Press [1-4] for Holo Mode · [E] to open dossier',
          onActivate: () =>
            useGameStore.getState().openWebsiteOverlay({
              title: 'Sagnik Mitra · Holographic Dossier',
              subtitle: 'Floor 25 · 3D Volumetric Projector',
              kind: 'portfolio-section',
              section: hologramSection,
              url: dest.websiteUrl,
            }),
        },
        {
          id: 'hq-elevator-down',
          position: [-4.8, 0, 12.4],
          key: 'E',
          label: 'ELEVATOR · RETURN TO LOBBY',
          sublabel: 'Descend to Ground Floor Reception',
          onActivate: () => {
            audioEngine.playElevatorChime();
            useGameStore.getState().rideElevatorTo(1);
          },
        },
        {
          id: 'hq-elevator-skydeck',
          position: [4.8, 0, 12.4],
          key: 'E',
          label: 'RIDE ELEVATOR TO FLOOR 30 SKYDECK',
          sublabel: 'Open-Air Observation Helipad & Lounge',
          onActivate: () => {
            audioEngine.playElevatorChime();
            useGameStore.getState().rideElevatorTo(30);
          },
        },
        {
          id: 'hq-about',
          position: [0, 0, -7.8],
          key: 'E',
          label: 'EXECUTIVE DESK · ABOUT & CONTACT',
          sublabel: 'Bio, profile & direct portfolio site',
          onActivate: () =>
            useGameStore.getState().openWebsiteOverlay({
              title: 'Sagnik Mitra · Executive Profile',
              subtitle: 'Floor 25 · Personal HQ',
              kind: 'portfolio-section',
              section: 'about',
              url: dest.websiteUrl,
            }),
        },
        {
          id: 'hq-projects',
          position: [-8.5, 0, -1.5],
          key: 'E',
          label: 'PROJECT GALLERY WALL',
          sublabel: 'Explore featured engineering builds',
          onActivate: () =>
            useGameStore.getState().openWebsiteOverlay({
              title: 'Featured Engineering Portfolio',
              subtitle: 'Interactive Project Gallery',
              kind: 'portfolio-section',
              section: 'projects',
              url: dest.websiteUrl,
            }),
        },
        {
          id: 'hq-resume',
          position: [8.5, 0, -1.5],
          key: 'E',
          label: 'RESUME, SKILLS & CERTS KIOSK',
          sublabel: 'Career timeline, stack & credentials',
          onActivate: () =>
            useGameStore.getState().openWebsiteOverlay({
              title: 'Resume, Skills & Certifications',
              subtitle: 'Career Dossier · Floor 25',
              kind: 'portfolio-section',
              section: 'resume',
              url: dest.websiteUrl,
            }),
        },
      ];
    }

    if (dest.id === 'youtube-studio') {
      return [
        exitStation,
        {
          id: 'yt-screen',
          position: [0, 0, -8.5],
          key: 'E',
          label: 'OPEN YOUTUBE CHANNEL & PLAYLISTS',
          sublabel: 'Watch featured tech breakdowns & subscribe',
          onActivate: () =>
            useGameStore.getState().openWebsiteOverlay({
              title: 'Open City Studio · YouTube Channel',
              subtitle: 'Broadcast Screening Wall',
              kind: 'youtube',
              url: dest.websiteUrl,
            }),
        },
        {
          id: 'yt-booth',
          position: [-7.5, 0, 1.5],
          key: 'E',
          label: 'INSPECT RECORDING BOOTH',
          sublabel: 'Cinema rig, boom mic & editing bay',
          onActivate: () =>
            useGameStore.getState().openWebsiteOverlay({
              title: 'Creator Production Suite',
              subtitle: '4K Cinema Rig & DaVinci Editing Bay',
              kind: 'youtube',
              url: dest.websiteUrl,
            }),
        },
      ];
    }

    if (dest.id === 'project-lab') {
      return [
        exitStation,
        {
          id: 'lab-proj-1',
          position: [-7.5, 0, -5],
          key: 'E',
          label: 'INSPECT OPEN CITY 3D ENGINE',
          sublabel: 'TypeScript · Three.js · R3F',
          onActivate: () =>
            useGameStore.getState().openWebsiteOverlay({
              title: 'Open City 3D World Engine',
              subtitle: 'Project Workstation 01',
              kind: 'project-lab',
              projectId: 'open-city-engine',
              url: dest.websiteUrl,
            }),
        },
        {
          id: 'lab-proj-2',
          position: [7.5, 0, -5],
          key: 'E',
          label: 'INSPECT LUMINA PBR PIPELINE',
          sublabel: 'GLSL · Procedural Weather Shaders',
          onActivate: () =>
            useGameStore.getState().openWebsiteOverlay({
              title: 'Lumina PBR & Weather Pipeline',
              subtitle: 'Project Workstation 02',
              kind: 'project-lab',
              projectId: 'lumina-shader-kit',
              url: dest.websiteUrl,
            }),
        },
        {
          id: 'lab-proj-3',
          position: [0, 0, -9.2],
          key: 'E',
          label: 'OPEN ALL GITHUB REPOSITORIES',
          sublabel: 'Browse full developer catalog',
          onActivate: () =>
            useGameStore.getState().openWebsiteOverlay({
              title: 'GitHub Project Lab',
              subtitle: 'All Open-Source Repositories',
              kind: 'project-lab',
              url: dest.websiteUrl,
            }),
        },
      ];
    }

    const kindMap: Record<string, InteriorOverlayPayload['kind']> = {
      'ai-research-center': 'ai-lab',
      'gaming-center': 'gaming',
      'grand-cinema': 'cinema',
      'open-university': 'university',
      'social-hub': 'social',
      soundstage: 'soundstage',
    };

    return [
      exitStation,
      {
        id: `${dest.id}-terminal`,
        position: [0, 0, -7.2],
        key: 'E',
        label: `ACCESS ${dest.signText} TERMINAL`,
        sublabel: `Explore content or launch ${dest.websiteUrl}`,
        onActivate: () =>
          useGameStore.getState().openWebsiteOverlay({
            title: dest.name,
            subtitle: dest.category,
            kind: kindMap[dest.id] ?? 'website',
            url: dest.websiteUrl,
          }),
      },
    ];
  }, [dest, personalHqFloor, hologramMode]);

  useEffect(() => {
    if (!activeInteriorId) return;

    const modeKeys: Record<string, HologramMode> = {
      Digit1: 'overview',
      Digit2: 'stack',
      Digit3: 'projects',
      Digit4: 'honors',
    };

    const onDown = (e: KeyboardEvent) => {
      const store = useGameStore.getState();
      if (store.websiteOverlay || store.isPaused) return;
      keysRef.current.add(e.code);
      audioEngine.resume();
      if (e.code === 'KeyC') {
        audioEngine.playUiConfirm();
        if (seatedSeatRef.current) {
          standUpInterior();
          store.setCrouching(true);
        } else {
          store.toggleCrouch();
        }
      }
      if (e.code === 'KeyE') {
        if (seatedSeatRef.current) {
          audioEngine.playUiConfirm();
          standUpInterior();
        } else if (store.activePrompt?.actionType === 'sit-seat') {
          const spot = buildingSeats.find((s) => s.id === store.activePrompt?.targetId);
          if (spot) {
            audioEngine.playUiConfirm();
            sitOnInteriorSpot(spot);
          }
        } else if (store.activePrompt) {
          const hit = stations.find((s) => s.id === store.activePrompt?.targetId);
          if (hit) hit.onActivate();
        }
      }
      if (activeInteriorId === 'personal-hq' && personalHqFloor !== 30) {
        if (modeKeys[e.code]) {
          audioEngine.playUiConfirm();
          store.setHologramMode(modeKeys[e.code]);
        } else if (e.code === 'KeyH') {
          audioEngine.playUiConfirm();
          store.cycleHologramMode();
        }
      }
      if (e.code === 'KeyP') {
        store.togglePhotoMode();
      }
      if (e.code === 'KeyT') {
        audioEngine.playUiConfirm();
        const phases = [
          { label: '06:15 GOLDEN SUNRISE', hour: 6.25 },
          { label: '12:30 CLEAR DAYLIGHT', hour: 12.5 },
          { label: '18:05 CRIMSON SUNSET', hour: 18.05 },
          { label: '23:15 STARLIT NIGHT', hour: 23.25 },
        ];
        const currH = ((store.timeOfDay % 24) + 24) % 24;
        const nextIdx = currH < 6.0 ? 0 : currH < 12.0 ? 1 : currH < 17.5 ? 2 : currH < 22.8 ? 3 : 0;
        const next = phases[nextIdx];
        store.setTimeOfDay(next.hour);
        store.setRewardToast(`24H SKY: ${next.label}`);
      }
      if (e.code === 'KeyV') {
        store.setCameraPerspective(store.cameraPerspective === 'first-person' ? 'third-person' : 'first-person');
      }
      if (e.code === 'KeyR') {
        audioEngine.playUiConfirm();
        store.cycleMusicStation();
      }
    };
    const onUp = (e: KeyboardEvent) => keysRef.current.delete(e.code);

    const dom = gl.domElement;
    const onPointerDown = (e: PointerEvent) => {
      audioEngine.resume();
      draggingRef.current = true;
      lastPointerRef.current = { x: e.clientX, y: e.clientY };
      hoverPointerRef.current = { x: e.clientX, y: e.clientY };
    };
    const onPointerMove = (e: PointerEvent) => {
      const store = useGameStore.getState();
      if (store.websiteOverlay || store.isPaused) {
        hoverPointerRef.current = null;
        edgePanRef.current = 0;
        return;
      }
      const sens = 0.004 * store.cameraSensitivity;
      if (document.pointerLockElement === dom) {
        camYawRef.current -= e.movementX * sens;
        camPitchRef.current = Math.max(-0.35, Math.min(0.8, camPitchRef.current + e.movementY * sens));
        edgePanRef.current = 0;
      } else if (draggingRef.current) {
        const dx = e.clientX - lastPointerRef.current.x;
        const dy = e.clientY - lastPointerRef.current.y;
        lastPointerRef.current = { x: e.clientX, y: e.clientY };
        hoverPointerRef.current = { x: e.clientX, y: e.clientY };
        camYawRef.current -= dx * sens;
        camPitchRef.current = Math.max(-0.35, Math.min(0.8, camPitchRef.current + dy * sens));
        edgePanRef.current = 0;
      } else if (e.pointerType !== 'touch' && e.target === dom) {
        if (!hoverPointerRef.current) {
          hoverPointerRef.current = { x: e.clientX, y: e.clientY };
        } else {
          const dx = e.clientX - hoverPointerRef.current.x;
          const dy = e.clientY - hoverPointerRef.current.y;
          hoverPointerRef.current = { x: e.clientX, y: e.clientY };
          camYawRef.current -= dx * sens * 1.8;
          camPitchRef.current = Math.max(-0.35, Math.min(0.8, camPitchRef.current + dy * sens));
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

    const onBlur = () => {
      keysRef.current.clear();
      hoverPointerRef.current = null;
      edgePanRef.current = 0;
    };
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    window.addEventListener('blur', onBlur);
    dom.addEventListener('pointerdown', onPointerDown);
    dom.addEventListener('pointerleave', onPointerLeave);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
      window.removeEventListener('blur', onBlur);
      dom.removeEventListener('pointerdown', onPointerDown);
      dom.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };
  }, [activeInteriorId, gl, stations, buildingSeats, personalHqFloor]);

  useFrame((_, rawDelta) => {
    if (!activeInteriorId) return;
    const dt = clampDelta(rawDelta);
    const store = useGameStore.getState();
    if (store.websiteOverlay || store.isPaused) {
      edgePanRef.current = 0;
      hoverPointerRef.current = null;
    } else if (edgePanRef.current !== 0) {
      camYawRef.current += edgePanRef.current * dt * 2.1 * store.cameraSensitivity;
    }

    if (store.pendingActionTrigger !== lastActionTriggerRef.current) {
      lastActionTriggerRef.current = store.pendingActionTrigger;
      if (seatedSeatRef.current) {
        audioEngine.playUiConfirm();
        standUpInterior();
      } else if (store.activePrompt?.actionType === 'sit-seat') {
        const spot = buildingSeats.find((s) => s.id === store.activePrompt?.targetId);
        if (spot) {
          audioEngine.playUiConfirm();
          sitOnInteriorSpot(spot);
        }
      } else if (store.activePrompt) {
        const hit = stations.find((s) => s.id === store.activePrompt?.targetId);
        if (hit) hit.onActivate();
      }
    }

    const keys = keysRef.current;
    let mx = 0;
    let mz = 0;
    if (!store.websiteOverlay && !store.isPaused && !store.elevatorMoving) {
      if (keys.has('KeyW') || keys.has('ArrowUp')) mz -= 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) mz += 1;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) mx -= 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) mx += 1;
      mx += store.touchMove[0];
      mz += store.touchMove[1];
    }

    const fwdX = -Math.sin(camYawRef.current);
    const fwdZ = -Math.cos(camYawRef.current);
    const rightX = Math.cos(camYawRef.current);
    const rightZ = -Math.sin(camYawRef.current);

    let dx = rightX * mx - fwdX * mz;
    let dz = rightZ * mx - fwdZ * mz;
    const len = Math.hypot(dx, dz);
    if (len > 0.01) {
      dx /= len;
      dz /= len;
    }

    const sprinting = keys.has('ShiftLeft') || keys.has('ShiftRight') || store.touchSprint;

    if (seatedSeatRef.current) {
      if (len > 0.25 || keys.has('Space')) {
        standUpInterior();
      } else {
        const seat = seatedSeatRef.current;
        posRef.current.set(seat.x, seat.y, seat.z);
        speedRef.current = 0;
        yawRef.current = store.cameraPerspective === 'first-person' ? camYawRef.current + Math.PI : seat.yaw;
      }
    }

    if (!seatedSeatRef.current) {
      if (sprinting && len > 0.05 && store.isCrouching) {
        store.setCrouching(false);
      }
      const crouchingNow = useGameStore.getState().isCrouching;
      const spd = len > 0.05 ? (sprinting ? 6.5 : crouchingNow ? 2.2 : 3.8) : 0;
      speedRef.current = spd;

      const wantX = Math.max(-12.8, Math.min(12.8, posRef.current.x + dx * spd * dt));
      const wantZ = Math.max(-12.8, Math.min(13.2, posRef.current.z + dz * spd * dt));

      const [nx, nz] = resolveInteriorCollision(wantX, wantZ, PLAYER_RADIUS);
      posRef.current.set(nx, 0, nz);

      if (spd > 0.4) {
        audioEngine.playFootstep(spd > 5, true);
        const targetYaw = Math.atan2(dx, dz);
        let diff = targetYaw - yawRef.current;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        yawRef.current += diff * Math.min(1, dt * 10);
      }
    }

    const activeSeat = seatedSeatRef.current;
    const eyeHeight = activeSeat
      ? activeSeat.seatHeight + 0.78
      : useGameStore.getState().isCrouching
        ? 1.22
        : 1.65;

    if (store.cameraPerspective === 'first-person') {
      camera.position.set(posRef.current.x, eyeHeight, posRef.current.z);
      camera.lookAt(
        posRef.current.x - Math.sin(camYawRef.current) * 8,
        eyeHeight - Math.sin(camPitchRef.current) * 6,
        posRef.current.z - Math.cos(camYawRef.current) * 8,
      );
      snapCameraRef.current = false;
    } else {
      const dist = 3.8;
      const maxCy = personalHqFloor === 30 ? 7.5 : 5.2;
      const baseCamY = activeSeat || useGameStore.getState().isCrouching ? 1.18 : 1.55;
      const cx = Math.max(-12.6, Math.min(12.6, posRef.current.x + Math.sin(camYawRef.current) * Math.cos(camPitchRef.current) * dist));
      const cy = Math.max(1.1, Math.min(maxCy, baseCamY + Math.sin(camPitchRef.current) * dist));
      const cz = Math.max(-12.6, Math.min(12.6, posRef.current.z + Math.cos(camYawRef.current) * Math.cos(camPitchRef.current) * dist));
      if (snapCameraRef.current) {
        camera.position.set(cx, cy, cz);
        snapCameraRef.current = false;
      } else {
        camera.position.lerp(cameraScratch.set(cx, cy, cz), Math.min(1, dt * 12));
      }
      const lookY = activeSeat ? activeSeat.seatHeight + 0.75 : useGameStore.getState().isCrouching ? 1.25 : 1.7;
      camera.lookAt(
        posRef.current.x - Math.sin(camYawRef.current) * 1.4,
        lookY,
        posRef.current.z - Math.cos(camYawRef.current) * 1.4,
      );
    }

    if (activeSeat) {
      if (store.activePrompt?.actionType !== 'stand-up' || store.activePrompt?.targetId !== activeSeat.id) {
        store.setActivePrompt({
          key: 'E',
          label: 'STAND UP',
          sublabel: `${activeSeat.label} · Press E or WASD`,
          actionType: 'stand-up',
          targetId: activeSeat.id,
        });
      }
      return;
    }

    let nearest: InteriorStation | null = null;
    let bestD = 2.85;
    for (const st of stations) {
      const d = Math.hypot(posRef.current.x - st.position[0], posRef.current.z - st.position[2]);
      if (d < bestD) {
        bestD = d;
        nearest = st;
      }
    }

    const nearSeat = findNearestSeat(posRef.current.x, posRef.current.z, buildingSeats, 2.25);
    const dSeat = nearSeat ? Math.hypot(posRef.current.x - nearSeat.x, posRef.current.z - nearSeat.z) : Infinity;

    if (nearest && (!nearSeat || bestD <= dSeat + 0.35)) {
      if (store.activePrompt?.targetId !== nearest.id) {
        store.setActivePrompt({
          key: nearest.key,
          label: nearest.label,
          sublabel: nearest.sublabel,
          actionType: nearest.id === 'exit-door' ? 'exit-building' : 'interior-station',
          targetId: nearest.id,
        });
      }
    } else if (nearSeat) {
      if (store.activePrompt?.targetId !== nearSeat.id || store.activePrompt?.actionType !== 'sit-seat') {
        store.setActivePrompt({
          key: 'E',
          label: `SIT · ${nearSeat.label}`,
          sublabel: 'Press E to sit · C to crouch',
          actionType: 'sit-seat',
          targetId: nearSeat.id,
        });
      }
    } else if (store.activePrompt) {
      store.setActivePrompt(null);
    }
  });

  if (!activeInteriorId || !dest) return null;

  return (
    <group>
      <CityBackdrop />
      <RoomLighting
        shadowMapSize={quality === 'LOW' ? 512 : quality === 'MEDIUM' ? 1024 : 2048}
        accent={dest.accentColor}
        ambient={dest.id === 'personal-hq' && personalHqFloor === 30 ? 0.65 : 0.35}
        ceilingHeight={dest.id === 'personal-hq' && personalHqFloor === 25 ? 4.6 : 6}
      />

      <group position={[0, 0, 13.9]}>
        <mesh position={[0, 1.85, 0]}>
          <boxGeometry args={[4.6, 3.7, 0.08]} />
          <meshPhysicalMaterial color="#93c5fd" transparent opacity={0.3} roughness={0.05} depthWrite={false} />
        </mesh>
        <SignBoard
          text="EXIT TO OPEN CITY"
          position={[0, 4.3, -0.2]}
          rotation={[0, Math.PI, 0]}
          width={4.6}
          height={0.9}
          color="#ffc23a"
        />
      </group>

      {stations.map((st) => (
        <mesh key={st.id} position={[st.position[0], 0.03, st.position[2]]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[1.05, 1.32, 24]} />
          <meshBasicMaterial
            color={st.id === 'exit-door' ? '#94a3b8' : dest.accentColor}
            transparent
            opacity={0.75}
            side={THREE.DoubleSide}
          />
        </mesh>
      ))}

      {dest.id === 'personal-hq' ? (
        <PersonalHQInterior floor={personalHqFloor} hologramMode={hologramMode} />
      ) : (
        <SpecializedInteriors dest={dest} />
      )}

      <PlayerAvatar
        visible={cameraPerspective !== 'first-person'}
        speedRef={speedRef}
        groundedRef={groundedRef}
        yawRef={yawRef}
        posRef={posRef}
        crouching={isCrouching}
        seated={seatedPose.seated}
        seatHeight={seatedPose.seatHeight}
      />
    </group>
  );
}
