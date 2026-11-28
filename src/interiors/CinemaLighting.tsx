import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '../store/useGameStore';
import { SignBoard } from '../world/SignBoard';
import { CINEMA_FOOTPRINT, CINEMA_SCREEN_CENTER_Y, CINEMA_SCREEN_Z } from './cinemaLayout';
import { cinemaScreenGlowState, getCinemaQualityConfig } from './cinemaQuality';
import { cinemaAcousticWallTexture } from './surfaces';

function ProjectionBeam({ active, color }: { active: boolean; color: string }) {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.CustomBlending,
        blendEquation: THREE.AddEquation,
        blendSrc: THREE.SrcAlphaFactor,
        blendDst: THREE.OneFactor,
        blendSrcAlpha: THREE.ZeroFactor,
        blendDstAlpha: THREE.OneFactor,
        uniforms: {
          uTime: { value: 0 },
          uColor: { value: new THREE.Color(color) },
          uOpacity: { value: active ? 1 : 0 },
        },
        vertexShader: `
          varying vec2 vUv;
          varying vec3 vNormalView;
          varying vec3 vViewPos;
          void main() {
            vUv = uv;
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            vViewPos = -mv.xyz;
            vNormalView = normalize(normalMatrix * normal);
            gl_Position = projectionMatrix * mv;
          }
        `,
        fragmentShader: `
          uniform float uTime;
          uniform vec3 uColor;
          uniform float uOpacity;
          varying vec2 vUv;
          varying vec3 vNormalView;
          varying vec3 vViewPos;
          void main() {
            float edge = abs(dot(normalize(vNormalView), normalize(vViewPos)));
            float softCone = pow(edge, 1.5);
            float lengthFade = smoothstep(0.0, 0.2, vUv.y) * mix(0.24, 1.0, smoothstep(0.0, 0.95, vUv.y));
            float dust = 0.86 + 0.14 * sin(vUv.y * 32.0 - uTime * 2.1) * cos(vUv.x * 20.0 + uTime * 0.85);
            float flicker = 0.94 + 0.06 * sin(uTime * 11.0);
            float alpha = softCone * lengthFade * dust * flicker * 0.15 * uOpacity;
            gl_FragColor = vec4(uColor, alpha);
          }
        `,
      }),
    [],
  );

  useFrame((state, delta) => {
    mat.uniforms.uTime.value = state.clock.elapsedTime;
    mat.uniforms.uColor.value.set(color);
    const target = active ? 1 : 0;
    mat.uniforms.uOpacity.value += (target - mat.uniforms.uOpacity.value) * Math.min(1, delta * 5);
  });

  useEffect(() => () => mat.dispose(), [mat]);

  const beamTransform = useMemo(() => {
    const start = new THREE.Vector3(0, 8.75, 14.3);
    const end = new THREE.Vector3(0, CINEMA_SCREEN_CENTER_Y, CINEMA_SCREEN_Z + 0.6);
    const mid = start.clone().lerp(end, 0.5);
    const len = start.distanceTo(end);
    const axisDir = start.clone().sub(end).normalize();
    const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), axisDir);
    const euler = new THREE.Euler().setFromQuaternion(quat);
    return {
      pos: [mid.x, mid.y, mid.z] as [number, number, number],
      rot: [euler.x, euler.y, euler.z] as [number, number, number],
      len,
    };
  }, []);

  return (
    <mesh position={beamTransform.pos} rotation={beamTransform.rot} material={mat} renderOrder={4}>
      <cylinderGeometry args={[0.28, 5.6, beamTransform.len, 28, 1, true]} />
    </mesh>
  );
}

/**
 * Manages cinema house lighting modes (Movie / Trailers / Intermission), fading starfield ceiling,
 * recessed ceiling coves, splayed acoustic wall sconces, surround speakers, and the projection booth.
 */
export function CinemaLighting() {
  const cinemaLightingMode = useGameStore((s) => s.cinemaLightingMode);
  const cinemaCurtainsOpen = useGameStore((s) => s.cinemaCurtainsOpen);
  const cinemaScreenMode = useGameStore((s) => s.cinemaScreenMode);
  const quality = useGameStore((s) => s.quality);
  const qualityCfg = getCinemaQualityConfig(quality);

  const wallRibTex = useMemo(() => cinemaAcousticWallTexture('#140d1a', '#261426', 55), []);
  const houseFillRef = useRef<THREE.PointLight>(null);
  const lobbyFillLRef = useRef<THREE.PointLight>(null);
  const lobbyFillRRef = useRef<THREE.PointLight>(null);
  const hemiRimRef = useRef<THREE.HemisphereLight>(null);
  const seatRimDirRef = useRef<THREE.DirectionalLight>(null);
  const starMeshRef = useRef<THREE.InstancedMesh>(null);
  const reelARef = useRef<THREE.Mesh>(null);
  const reelBRef = useRef<THREE.Mesh>(null);

  const sconceGlowMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#000000', emissive: '#fbbf24', emissiveIntensity: 0.35 }),
    [],
  );
  const coveGlowMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#000000', emissive: '#fde68a', emissiveIntensity: 0.08 }),
    [],
  );

  const starCount = qualityCfg.starCount;
  const stars = useMemo(
    () =>
      Array.from({ length: starCount }, (_, i) => ({
        x: ((i * 73) % 30) - 15,
        z: ((i * 59) % 30) - 16,
        phase: i * 0.71,
        speed: 0.75 + (i % 5) * 0.25,
        color: i % 4 === 0 ? '#93c5fd' : '#fef3c7',
      })),
    [starCount],
  );

  const starGeo = useMemo(() => new THREE.SphereGeometry(0.05, 6, 6), []);
  const starMat = useMemo(
    () => new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.85 }),
    [],
  );
  useEffect(() => {
    return () => {
      starGeo.dispose();
      starMat.dispose();
      sconceGlowMat.dispose();
      coveGlowMat.dispose();
    };
  }, [starGeo, starMat, sconceGlowMat, coveGlowMat]);

  const targetSconce = cinemaLightingMode === 'movie' ? 0.35 : cinemaLightingMode === 'trailers' ? 1.15 : 2.3;
  const targetCove = cinemaLightingMode === 'movie' ? 0.08 : cinemaLightingMode === 'trailers' ? 0.65 : 2.1;
  const targetFill = cinemaLightingMode === 'movie' ? 0.55 : cinemaLightingMode === 'trailers' ? 2.6 : 8.5;
  const targetStarVisible = cinemaLightingMode === 'intermission' ? 0.18 : 0.95;

  const dummyObj = useMemo(() => new THREE.Object3D(), []);
  const scratchColor = useMemo(() => new THREE.Color(), []);

  useFrame((state, rawDelta) => {
    const dt = Math.min(0.05, rawDelta);
    const t = state.clock.elapsedTime;

    if (houseFillRef.current) {
      houseFillRef.current.intensity += (targetFill * 1.4 - houseFillRef.current.intensity) * Math.min(1, dt * 4);
    }
    const lobbyTarget = 2.4 + targetFill * 0.6;
    if (lobbyFillLRef.current) {
      lobbyFillLRef.current.intensity += (lobbyTarget - lobbyFillLRef.current.intensity) * Math.min(1, dt * 4);
    }
    if (lobbyFillRRef.current) {
      lobbyFillRRef.current.intensity += (lobbyTarget - lobbyFillRRef.current.intensity) * Math.min(1, dt * 4);
    }
    sconceGlowMat.emissiveIntensity +=
      (targetSconce - sconceGlowMat.emissiveIntensity) * Math.min(1, dt * 4);
    coveGlowMat.emissiveIntensity +=
      (targetCove - coveGlowMat.emissiveIntensity) * Math.min(1, dt * 4);

    if (cinemaCurtainsOpen) {
      if (reelARef.current) reelARef.current.rotation.z -= dt * 1.6;
      if (reelBRef.current) reelBRef.current.rotation.z -= dt * 1.6;
    }

    if (hemiRimRef.current) {
      hemiRimRef.current.color.copy(cinemaScreenGlowState.color);
      hemiRimRef.current.intensity =
        (cinemaLightingMode === 'intermission' ? 0.52 : cinemaCurtainsOpen ? 0.34 : 0.14) *
        (0.75 + qualityCfg.glowIntensity * 0.25);
    }
    if (seatRimDirRef.current) {
      seatRimDirRef.current.color.copy(cinemaScreenGlowState.color);
      seatRimDirRef.current.intensity =
        (cinemaLightingMode === 'intermission' ? 0.48 : cinemaCurtainsOpen ? 0.36 : 0.1) *
        Math.max(0.6, qualityCfg.glowIntensity);
    }

    // Smoothly twinkle starfield canopy (fades in and out continuously)
    const mesh = starMeshRef.current;
    if (mesh) {
      starMat.opacity += (targetStarVisible - starMat.opacity) * Math.min(1, dt * 3);
      for (let i = 0; i < stars.length; i++) {
        const st = stars[i];
        const pulse = 0.45 + 0.55 * Math.sin(t * st.speed + st.phase);
        const s = 0.55 + pulse * 0.75;
        dummyObj.position.set(st.x, CINEMA_FOOTPRINT.height - 0.68, st.z);
        dummyObj.scale.setScalar(s);
        dummyObj.updateMatrix();
        mesh.setMatrixAt(i, dummyObj.matrix);
        scratchColor.set(st.color).multiplyScalar(0.55 + pulse * 0.45);
        mesh.setColorAt(i, scratchColor);
      }
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
  });

  const beamColor =
    cinemaScreenMode === 'storm-cut'
      ? '#93c5fd'
      : cinemaScreenMode === 'dusk-reel'
        ? '#fdba74'
        : '#fef3c7';

  return (
    <group>
      {/* Splayed Acoustic Side Wall Bays, Brass Pilasters, Art Deco Sconces & Surround Speakers */}
      {[-1, 1].map((side) =>
        [-15.5, -11.0, -6.5, -2.0, 2.5, 7.0, 11.5].map((z, idx) => (
          <group key={`bay-${side}-${z}`} position={[side * (CINEMA_FOOTPRINT.halfW - 0.35), 0, z]}>
            <mesh position={[0, 6.2, 0]} rotation={[0, side * -0.08, 0]} receiveShadow>
              <boxGeometry args={[0.38, 11.4, 4.1]} />
              <meshStandardMaterial map={wallRibTex} roughness={0.92} />
            </mesh>
            <mesh position={[-side * 0.25, 6.2, 2.15]}>
              <boxGeometry args={[0.18, 11.6, 0.24]} />
              <meshStandardMaterial color="#b45309" metalness={0.82} roughness={0.28} />
            </mesh>
            {/* Art Deco Sconce */}
            <group position={[-side * 0.36, 4.0, 0]}>
              <mesh>
                <boxGeometry args={[0.18, 0.62, 0.36]} />
                <meshStandardMaterial color="#d4af37" metalness={0.85} roughness={0.24} />
              </mesh>
              <mesh position={[-side * 0.06, 0.08, 0]} material={sconceGlowMat}>
                <cylinderGeometry args={[0.11, 0.065, 0.46, 8]} />
              </mesh>
            </group>
            {/* Surround Speakers on alternating bays */}
            {idx % 2 === 1 && (
              <group position={[-side * 0.4, 6.1, 0]} rotation={[0, side * (-Math.PI / 2), -0.25]}>
                <mesh>
                  <boxGeometry args={[0.56, 0.74, 0.44]} />
                  <meshStandardMaterial color="#0f1117" roughness={0.55} />
                </mesh>
                <mesh position={[0, 0.22, 0.23]}>
                  <sphereGeometry args={[0.025, 8, 8]} />
                  <meshStandardMaterial color="#000000" emissive="#10b981" emissiveIntensity={1.6} />
                </mesh>
              </group>
            )}
          </group>
        )),
      )}

      {/* Light-tight dark ceiling backing plane & perimeter soffit fascia overlapping splayed walls */}
      <mesh position={[0, CINEMA_FOOTPRINT.height - 0.04, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[CINEMA_FOOTPRINT.width + 2.4, CINEMA_FOOTPRINT.depth + 2.4]} />
        <meshStandardMaterial color="#040308" roughness={0.96} metalness={0} side={THREE.DoubleSide} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh
          key={`soffit-${side}`}
          position={[side * (CINEMA_FOOTPRINT.halfW - 2.6), CINEMA_FOOTPRINT.height - 0.72, 0]}
        >
          <boxGeometry args={[6.4, 1.55, CINEMA_FOOTPRINT.depth + 1.2]} />
          <meshStandardMaterial color="#08060e" roughness={0.92} />
        </mesh>
      ))}
      {[-CINEMA_FOOTPRINT.halfD + 0.5, CINEMA_FOOTPRINT.halfD - 0.5].map((ez) => (
        <mesh key={`end-soffit-${ez}`} position={[0, CINEMA_FOOTPRINT.height - 0.68, ez]}>
          <boxGeometry args={[CINEMA_FOOTPRINT.width + 1.2, 1.45, 1.4]} />
          <meshStandardMaterial color="#08060e" roughness={0.92} />
        </mesh>
      ))}

      {/* Full-span Coffered Ceiling Acoustic Clouds & Dolby Atmos Overhead Speakers */}
      {[-14, -7, 0, 7, 13].map((z) => (
        <group key={`cloud-${z}`} position={[0, CINEMA_FOOTPRINT.height - 0.45, z]}>
          <mesh>
            <boxGeometry args={[CINEMA_FOOTPRINT.width + 0.4, 0.24, 3.0]} />
            <meshStandardMaterial color="#0b0812" roughness={0.86} />
          </mesh>
          <mesh position={[0, -0.13, 1.4]} material={coveGlowMat}>
            <boxGeometry args={[26.2, 0.04, 0.08]} />
          </mesh>
          {[-7.5, 7.5].map((ax) => (
            <mesh key={`atmos-${ax}`} position={[ax, -0.24, 0]}>
              <boxGeometry args={[0.74, 0.26, 0.74]} />
              <meshStandardMaterial color="#111827" roughness={0.5} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Instanced Fading Starfield Ceiling */}
      <instancedMesh ref={starMeshRef} args={[starGeo, starMat, stars.length]} frustumCulled={false} />

      {/* Overhead Mezzanine Projection Booth above Lobby Portal */}
      <group position={[0, 8.85, 17.3]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[20.0, 3.8, 5.8]} />
          <meshStandardMaterial color="#100c17" roughness={0.7} />
        </mesh>
        <mesh position={[0, -1.82, -2.94]}>
          <boxGeometry args={[20.2, 0.26, 0.18]} />
          <meshStandardMaterial color="#d4af37" metalness={0.85} roughness={0.26} />
        </mesh>
        {/* Angled Anti-Reflective Glass Port Windows */}
        {[-4.0, 0, 4.0].map((px) => (
          <group key={px} position={[px, -0.1, -2.92]}>
            <mesh>
              <boxGeometry args={[2.5, 1.4, 0.14]} />
              <meshStandardMaterial color="#090a0f" metalness={0.6} roughness={0.3} />
            </mesh>
            <mesh position={[0, 0, -0.05]} rotation={[0.14, 0, 0]}>
              <planeGeometry args={[2.15, 1.1]} />
              <meshPhysicalMaterial color="#a5f3fc" transparent opacity={0.24} roughness={0.04} />
            </mesh>
          </group>
        ))}
        {/* Dual 4K Laser Optics & Spinning 35mm Reels */}
        <mesh position={[0, -0.1, -3.0]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.2, 0.24, 0.26, 16]} />
          <meshStandardMaterial
            color="#000000"
            emissive={cinemaCurtainsOpen ? '#fef08a' : '#334155'}
            emissiveIntensity={cinemaCurtainsOpen ? 3.2 : 0.2}
          />
        </mesh>
        <mesh ref={reelARef} position={[-1.1, 0.35, -2.45]} rotation={[0, Math.PI / 2, 0]}>
          <cylinderGeometry args={[0.45, 0.45, 0.09, 12]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.25} />
        </mesh>
        <mesh ref={reelBRef} position={[1.1, 0.35, -2.45]} rotation={[0, Math.PI / 2, 0]}>
          <cylinderGeometry args={[0.45, 0.45, 0.09, 12]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.25} />
        </mesh>
        {qualityCfg.maxHouseLights >= 4 && (
          <pointLight position={[0, 0.4, -2.1]} intensity={1.4 + targetFill * 0.4} distance={8} color="#fde68a" />
        )}
        <SignBoard
          text="AUDITORIUM 1 · IMAX 70MM"
          subtext="Dolby Atmos Spatial Audio · 106 Stadium Seats"
          position={[0, -2.4, -2.96]}
          rotation={[0, Math.PI, 0]}
          width={7.6}
          height={0.85}
          color="#fbbf24"
          bgColor="#0c0812"
        />
      </group>

      {/* Volumetric Projection Beam */}
      <ProjectionBeam active={cinemaCurtainsOpen} color={beamColor} />

      {/* Cheap Hemisphere & Directional Rim Bounce giving rear/standard seat backs clear silhouette contrast */}
      <hemisphereLight ref={hemiRimRef} args={['#fde68a', '#190e16', 0.34]} />
      <directionalLight
        ref={seatRimDirRef}
        position={[0, CINEMA_SCREEN_CENTER_Y + 2.2, CINEMA_SCREEN_Z + 2.0]}
        intensity={0.36}
        color="#fde68a"
      />

      {/* Quality-scaled House Fill Lights */}
      <pointLight ref={houseFillRef} position={[0, 10.6, -2]} intensity={0.8} distance={38} color="#ffd89c" />
      {qualityCfg.maxHouseLights >= 2 && (
        <pointLight ref={lobbyFillLRef} position={[-11.5, 4.8, 17.5]} intensity={2.6} distance={20} color="#fde68a" />
      )}
      {qualityCfg.maxHouseLights >= 3 && (
        <pointLight ref={lobbyFillRRef} position={[11.5, 4.8, 17.5]} intensity={2.6} distance={20} color="#fde68a" />
      )}
    </group>
  );
}
