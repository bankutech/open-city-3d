import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';
import { useGameStore, type WeatherType } from '../store/useGameStore';
import { clampDelta } from '../utils/frameDelta';
import { syncAllBuildingGltfAtmosphere } from './CityGltfModels';
export interface TimePalette {
    zenith: THREE.Color;
    midSky: THREE.Color;
    horizon: THREE.Color;
    fog: THREE.Color;
    sunColor: THREE.Color;
    sunIntensity: number;
    hemiSky: THREE.Color;
    hemiGround: THREE.Color;
    hemiIntensity: number;
    nightFactor: number;
    warmthFactor: number;
}
interface SkyKeyframe {
    hour: number;
    zenith: string;
    midSky: string;
    horizon: string;
    sunColor: string;
    sunIntensity: number;
    nightFactor: number;
    warmthFactor: number;
}
const SKY_KEYFRAMES: readonly SkyKeyframe[] = [
    { hour: 0.0, zenith: '#030712', midSky: '#09142b', horizon: '#162646', sunColor: '#7c9bd6', sunIntensity: 0.34, nightFactor: 1.0, warmthFactor: 0.0 },
    { hour: 4.5, zenith: '#081026', midSky: '#161b42', horizon: '#3c2e59', sunColor: '#9c7eb8', sunIntensity: 0.36, nightFactor: 0.85, warmthFactor: 0.25 },
    { hour: 5.4, zenith: '#12224d', midSky: '#523469', horizon: '#df6b5d', sunColor: '#ff8e66', sunIntensity: 0.72, nightFactor: 0.42, warmthFactor: 0.82 },
    { hour: 6.25, zenith: '#1c3f7a', midSky: '#8c5d87', horizon: '#ff9d5c', sunColor: '#ffd480', sunIntensity: 1.55, nightFactor: 0.08, warmthFactor: 1.0 },
    { hour: 7.5, zenith: '#22589c', midSky: '#6397c9', horizon: '#ffd2a3', sunColor: '#ffe9c4', sunIntensity: 2.05, nightFactor: 0.0, warmthFactor: 0.55 },
    { hour: 10.5, zenith: '#1c5ea3', midSky: '#4e91cc', horizon: '#a4d4eb', sunColor: '#fff6e3', sunIntensity: 2.45, nightFactor: 0.0, warmthFactor: 0.05 },
    { hour: 14.5, zenith: '#1d5da1', midSky: '#5290c9', horizon: '#aad2e6', sunColor: '#fff5e0', sunIntensity: 2.42, nightFactor: 0.0, warmthFactor: 0.08 },
    { hour: 16.8, zenith: '#1d569b', midSky: '#5d92c4', horizon: '#f3cb97', sunColor: '#ffe3ab', sunIntensity: 2.25, nightFactor: 0.02, warmthFactor: 0.45 },
    { hour: 18.05, zenith: '#193166', midSky: '#7d4a75', horizon: '#f28a56', sunColor: '#ffc86b', sunIntensity: 1.65, nightFactor: 0.16, warmthFactor: 1.0 },
    { hour: 19.05, zenith: '#0c1538', midSky: '#3b285c', horizon: '#b84963', sunColor: '#ff7354', sunIntensity: 0.72, nightFactor: 0.62, warmthFactor: 0.78 },
    { hour: 20.2, zenith: '#050a18', midSky: '#0e1936', horizon: '#1f2e52', sunColor: '#84a2db', sunIntensity: 0.36, nightFactor: 0.94, warmthFactor: 0.12 },
    { hour: 24.0, zenith: '#030712', midSky: '#09142b', horizon: '#162646', sunColor: '#7c9bd6', sunIntensity: 0.34, nightFactor: 1.0, warmthFactor: 0.0 },
];
export function computeSunDirection(hour: number, target = new THREE.Vector3()): THREE.Vector3 {
    const h = ((hour % 24) + 24) % 24;
    const span = (h - 5.5) / 13.5;
    if (span >= -0.08 && span <= 1.08) {
        const theta = span * Math.PI;
        const x = Math.cos(theta);
        const y = Math.sin(theta) * 0.86;
        const z = 0.36 + Math.sin(theta) * 0.14;
        return target.set(x, y, z).normalize();
    }
    const nightSpan = h < 5.5 ? (h + 5.0) / 10.5 : (h - 19.0) / 10.5;
    const moonTheta = Math.max(0.15, Math.min(Math.PI - 0.15, nightSpan * Math.PI));
    return target.set(-Math.cos(moonTheta) * 0.65, Math.sin(moonTheta) * 0.58 + 0.14, 0.45).normalize();
}
export function getAtmospherePalette(hour: number, weather: WeatherType): TimePalette {
    const h = ((hour % 24) + 24) % 24;
    let k0 = SKY_KEYFRAMES[0];
    let k1 = SKY_KEYFRAMES[SKY_KEYFRAMES.length - 1];
    for (let i = 0; i < SKY_KEYFRAMES.length - 1; i++) {
        if (h >= SKY_KEYFRAMES[i].hour && h <= SKY_KEYFRAMES[i + 1].hour) {
            k0 = SKY_KEYFRAMES[i];
            k1 = SKY_KEYFRAMES[i + 1];
            break;
        }
    }
    const denom = Math.max(0.0001, k1.hour - k0.hour);
    const t = Math.max(0, Math.min(1, (h - k0.hour) / denom));
    const zenith = new THREE.Color(k0.zenith).lerp(new THREE.Color(k1.zenith), t);
    const midSky = new THREE.Color(k0.midSky).lerp(new THREE.Color(k1.midSky), t);
    const horizon = new THREE.Color(k0.horizon).lerp(new THREE.Color(k1.horizon), t);
    const sunColor = new THREE.Color(k0.sunColor).lerp(new THREE.Color(k1.sunColor), t);
    let sunIntensity = k0.sunIntensity + (k1.sunIntensity - k0.sunIntensity) * t;
    const nightFactor = k0.nightFactor + (k1.nightFactor - k0.nightFactor) * t;
    const warmthFactor = k0.warmthFactor + (k1.warmthFactor - k0.warmthFactor) * t;
    if (weather === 'cloudy' || weather === 'rain' || weather === 'heavy-rain' || weather === 'storm' || weather === 'fog') {
        const overcastColor = nightFactor > 0.5 ? new THREE.Color('#141a24') : new THREE.Color('#63707f');
        const strength = weather === 'storm'
            ? 0.78
            : weather === 'heavy-rain'
                ? 0.68
                : weather === 'rain'
                    ? 0.56
                    : weather === 'fog'
                        ? 0.62
                        : 0.42;
        zenith.lerp(overcastColor, strength);
        midSky.lerp(overcastColor.clone().multiplyScalar(1.08), strength);
        horizon.lerp(overcastColor.clone().multiplyScalar(1.16), strength);
        sunIntensity *= weather === 'storm' ? 0.32 : weather === 'cloudy' ? 0.58 : 0.42;
    }
    const fog = horizon.clone().lerp(midSky, 0.16);
    const hemiSky = horizon.clone().lerp(new THREE.Color('#ffffff'), nightFactor > 0.5 ? 0.22 : 0.36);
    const hemiGround = nightFactor > 0.5
        ? new THREE.Color('#2a3750')
        : warmthFactor > 0.4
            ? new THREE.Color('#736358')
            : new THREE.Color('#5f6864');
    const hemiIntensity = nightFactor > 0.5 ? 0.84 : 1.25;
    return {
        zenith,
        midSky,
        horizon,
        fog,
        sunColor,
        sunIntensity,
        hemiSky,
        hemiGround,
        hemiIntensity,
        nightFactor,
        warmthFactor,
    };
}
export const liveAtmosphere = {
    sunDir: new THREE.Vector3(-0.92, 0.16, 0.36).normalize(),
    horizon: new THREE.Color('#ff6a45'),
    sunColor: new THREE.Color('#ffbe55'),
    nightFactor: 0.2,
};
const SHADOW_FRUSTUM_SIZE = 128;
const PALETTE_HOUR_EPSILON = 0.01;
const LIGHTNING_TINT = new THREE.Color('#c8dcff');
const SUN_DIR = new THREE.Vector3();
const LIGHT_DIR = new THREE.Vector3();
const CAM_DIR = new THREE.Vector3();
export function AtmosphereSystem() {
    const dayPhase = useGameStore((s) => {
        const h = ((s.timeOfDay % 24) + 24) % 24;
        return h < 5.5 || h > 19.5 ? 'night' : h < 8 || h > 17.5 ? 'dusk' : 'day';
    });
    const autoTimeCycle = useGameStore((s) => s.autoTimeCycle);
    const syncRealTime = useGameStore((s) => s.syncRealTime);
    const weather = useGameStore((s) => s.weather);
    const shadowsEnabled = useGameStore((s) => s.shadowsEnabled);
    const quality = useGameStore((s) => s.quality);
    const renderDistance = useGameStore((s) => s.renderDistance);
    const setTimeOfDay = useGameStore((s) => s.setTimeOfDay);
    const setWetness = useGameStore((s) => s.setWetness);
    const scene = useThree((s) => s.scene);
    const camera = useThree((s) => s.camera);
    const sunRef = useRef<THREE.DirectionalLight>(null);
    const hemiRef = useRef<THREE.HemisphereLight>(null);
    const ambientRef = useRef<THREE.AmbientLight>(null);
    const skyMatRef = useRef<THREE.ShaderMaterial>(null);
    const lightningFlashRef = useRef(0);
    const timeAccRef = useRef(0);
    const nextLightningRef = useRef(6);
    const paletteCacheRef = useRef<{
        hour: number;
        weather: WeatherType;
        palette: TimePalette;
    } | null>(null);
    const lastSnapRef = useRef({ px: Number.NaN, pz: Number.NaN });
    const fogScratch = useRef(new THREE.Color());
    const backgroundColor = useRef(new THREE.Color());
    const palette = useMemo(() => getAtmospherePalette(useGameStore.getState().timeOfDay, weather), [dayPhase, weather]);
    const skyShader = useMemo(() => ({
        uniforms: {
            uZenith: { value: palette.zenith.clone() },
            uMidSky: { value: palette.midSky.clone() },
            uHorizon: { value: palette.horizon.clone() },
            uSunDir: { value: computeSunDirection(useGameStore.getState().timeOfDay).clone() },
            uSunColor: { value: palette.sunColor.clone() },
            uNight: { value: palette.nightFactor },
            uWarmth: { value: palette.warmthFactor },
            uCloudCover: { value: 0.35 },
            uTime: { value: 0 },
        },
        vertexShader: `
        varying vec3 vWorldDir;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldDir = normalize(position);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
        fragmentShader: `
        uniform vec3 uZenith;
        uniform vec3 uMidSky;
        uniform vec3 uHorizon;
        uniform vec3 uSunDir;
        uniform vec3 uSunColor;
        uniform float uNight;
        uniform float uWarmth;
        uniform float uCloudCover;
        uniform float uTime;
        varying vec3 vWorldDir;

        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
        }
        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          float a = hash(i);
          float b = hash(i + vec2(1.0, 0.0));
          float c = hash(i + vec2(0.0, 1.0));
          float d = hash(i + vec2(1.0, 1.0));
          return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
        }
        float fbm(vec2 p) {
          float v = 0.0;
          float a = 0.52;
          for (int i = 0; i < 3; i++) {
            v += a * noise(p);
            p *= 2.04;
            a *= 0.48;
          }
          return v;
        }

        void main() {
          vec3 dir = normalize(vWorldDir);
          float h = clamp(dir.y, 0.0, 1.0);

          vec3 lowerMix = mix(uHorizon, uMidSky, smoothstep(0.0, 0.24, h));
          vec3 sky = mix(lowerMix, uZenith, smoothstep(0.18, 0.85, h));

          vec3 sDir = normalize(uSunDir);
          float sunDot = max(dot(dir, sDir), 0.0);

          vec2 dirHoriz = normalize(dir.xz + vec2(1e-5));
          vec2 sunHoriz = normalize(sDir.xz + vec2(1e-5));
          float azMatch = max(dot(dirHoriz, sunHoriz), 0.0);
          float horizonBand = pow(azMatch, 2.2) * exp(-h * 7.0) * (0.28 + 0.72 * uWarmth);
          sky += uSunColor * horizonBand * (1.0 - uNight * 0.75) * 0.65;

          float corona = pow(sunDot, 7.0) * (0.36 + 0.34 * uWarmth) * (1.0 - uNight * 0.72);
          float aureole = pow(sunDot, 42.0) * (0.55 + 0.45 * uWarmth) * (1.0 - uNight * 0.7);
          float disc = smoothstep(0.9985, 0.99945, sunDot) * smoothstep(-0.08, 0.04, sDir.y);
          vec3 orbTint = mix(uSunColor, vec3(0.86, 0.92, 1.0), uNight);
          sky += orbTint * (corona + aureole + disc * (2.6 - uNight * 1.4));

          if (dir.y > 0.025) {
            vec2 uv = dir.xz / (dir.y + 0.17) * 0.88 + vec2(uTime * 0.007, uTime * 0.003);
            float n = fbm(uv * 1.35);
            float n2 = noise(uv * 2.4 - vec2(uTime * 0.004, 0.0));
            float cloudDensity = n * 0.74 + n2 * 0.26;
            float cloudMask = smoothstep(0.56 - uCloudCover * 0.30, 0.84, cloudDensity) * smoothstep(0.025, 0.22, dir.y);
            vec3 litRim = mix(uHorizon * 1.15, uSunColor * 1.25, pow(sunDot, 2.6) * (0.45 + 0.55 * uWarmth));
            vec3 cloudShade = mix(uMidSky * 0.92, litRim, smoothstep(0.45, 0.78, cloudDensity) * 0.85);
            cloudShade = mix(cloudShade, vec3(0.11, 0.14, 0.22), uNight * 0.84);
            sky = mix(sky, cloudShade, cloudMask * 0.74);
          }

          if (uNight > 0.25 && dir.y > 0.1) {
            vec2 starCell = floor(dir.xz / (dir.y + 0.2) * 155.0);
            float st = hash(starCell);
            if (st > 0.992) {
              float twinkle = 0.72 + 0.28 * sin(uTime * 2.5 + st * 400.0);
              sky += vec3(0.86, 0.91, 1.0) * (st - 0.992) * 155.0 * uNight * twinkle * smoothstep(0.1, 0.42, dir.y);
            }
          }

          gl_FragColor = vec4(sky, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
    }), []);
    const envKey = `${dayPhase}-${weather === 'storm' || weather === 'heavy-rain' ? 'storm' : 'clear'}`;
    const shadowMapSize = quality === 'ULTRA' ? 1536 : quality === 'HIGH' ? 1024 : 512;
    useFrame((state, rawDelta) => {
        const dt = clampDelta(rawDelta);
        const store = useGameStore.getState();
        if (syncRealTime) {
            timeAccRef.current += dt;
            if (timeAccRef.current >= 0.45) {
                const now = new Date();
                const realHours = now.getHours() + now.getMinutes() / 60 + now.getSeconds() / 3600;
                if (Math.abs(realHours - store.timeOfDay) > 0.0005) {
                    useGameStore.setState({ timeOfDay: realHours });
                }
                timeAccRef.current = 0;
            }
        }
        else if (autoTimeCycle && !store.isPaused) {
            timeAccRef.current += dt;
            if (timeAccRef.current >= 1.0) {
                useGameStore.setState({
                    timeOfDay: (((store.timeOfDay + timeAccRef.current * 0.012) % 24) + 24) % 24,
                });
                timeAccRef.current = 0;
            }
        }
        const targetWetness = weather === 'storm'
            ? 1.0
            : weather === 'heavy-rain'
                ? 0.92
                : weather === 'rain'
                    ? 0.72
                    : weather === 'cloudy'
                        ? 0.18
                        : 0.05;
        const nextWet = store.wetness + (targetWetness - store.wetness) * Math.min(1, dt * 0.35);
        if (Math.abs(nextWet - store.wetness) > 0.01) {
            setWetness(nextWet);
        }
        if (weather === 'storm') {
            nextLightningRef.current -= dt;
            if (nextLightningRef.current <= 0) {
                lightningFlashRef.current = 1.0;
                nextLightningRef.current = 6 + Math.random() * 10;
            }
            lightningFlashRef.current = Math.max(0, lightningFlashRef.current - dt * 5.5);
        }
        else {
            lightningFlashRef.current = 0;
        }
        computeSunDirection(store.timeOfDay, SUN_DIR);
        LIGHT_DIR.copy(SUN_DIR);
        if (LIGHT_DIR.y < 0.14) {
            LIGHT_DIR.y = 0.14;
            LIGHT_DIR.normalize();
        }
        const cache = paletteCacheRef.current;
        if (!cache || cache.weather !== weather || Math.abs(cache.hour - store.timeOfDay) > PALETTE_HOUR_EPSILON) {
            paletteCacheRef.current = {
                hour: store.timeOfDay,
                weather,
                palette: getAtmospherePalette(store.timeOfDay, weather),
            };
        }
        const p = paletteCacheRef.current!.palette;
        liveAtmosphere.sunDir.copy(SUN_DIR);
        liveAtmosphere.horizon.copy(p.horizon);
        liveAtmosphere.sunColor.copy(p.sunColor);
        liveAtmosphere.nightFactor = p.nightFactor;
        syncAllBuildingGltfAtmosphere(state.clock.elapsedTime);
        const texel = SHADOW_FRUSTUM_SIZE / shadowMapSize;
        let focusX = store.playerPos[0];
        let focusZ = store.playerPos[2];
        if (store.introPlaying) {
            camera.getWorldDirection(CAM_DIR);
            focusX = camera.position.x + CAM_DIR.x * 140;
            focusZ = camera.position.z + CAM_DIR.z * 140;
        }
        const px = Math.round(focusX / texel) * texel;
        const pz = Math.round(focusZ / texel) * texel;
        if (sunRef.current) {
            sunRef.current.position.set(px + LIGHT_DIR.x * 260, LIGHT_DIR.y * 260, pz + LIGHT_DIR.z * 260);
            if (lastSnapRef.current.px !== px || lastSnapRef.current.pz !== pz) {
                lastSnapRef.current.px = px;
                lastSnapRef.current.pz = pz;
                sunRef.current.target.position.set(px, 0, pz);
                sunRef.current.target.updateMatrixWorld();
            }
            sunRef.current.color.copy(p.sunColor);
            sunRef.current.intensity = p.sunIntensity + lightningFlashRef.current * 4.5;
        }
        if (hemiRef.current) {
            hemiRef.current.color.copy(p.hemiSky);
            hemiRef.current.groundColor.copy(p.hemiGround);
            hemiRef.current.intensity = p.hemiIntensity * 1.18 + lightningFlashRef.current * 1.4;
        }
        if (ambientRef.current) {
            ambientRef.current.intensity = 0.44 - p.nightFactor * 0.05;
            ambientRef.current.color.copy(p.hemiSky);
        }
        if (skyMatRef.current) {
            skyMatRef.current.uniforms.uZenith.value.copy(p.zenith);
            skyMatRef.current.uniforms.uMidSky.value.copy(p.midSky);
            skyMatRef.current.uniforms.uHorizon.value.copy(p.horizon);
            skyMatRef.current.uniforms.uSunDir.value.copy(SUN_DIR);
            skyMatRef.current.uniforms.uSunColor.value.copy(p.sunColor);
            skyMatRef.current.uniforms.uNight.value = p.nightFactor;
            skyMatRef.current.uniforms.uWarmth.value = p.warmthFactor;
            skyMatRef.current.uniforms.uCloudCover.value =
                weather === 'clear' ? 0.30 : weather === 'cloudy' ? 0.68 : 0.92;
            skyMatRef.current.uniforms.uTime.value = state.clock.elapsedTime;
        }
        const fogDensityBase = weather === 'fog' ? 0.0026 : weather === 'storm' || weather === 'heavy-rain' ? 0.00145 : 0.00072;
        const distFactor = 950 / Math.max(450, renderDistance);
        const fogColor = fogScratch.current.copy(p.fog);
        if (lightningFlashRef.current > 0.05) {
            fogColor.lerp(LIGHTNING_TINT, lightningFlashRef.current * 0.5);
        }
        scene.background = backgroundColor.current.copy(fogColor);
        if (scene.fog instanceof THREE.FogExp2) {
            scene.fog.color.copy(fogColor);
            scene.fog.density = fogDensityBase * distFactor;
        }
        void setTimeOfDay;
    });
    return (<>
      <fogExp2 attach="fog" args={['#b89578', 0.00072]}/>

      <mesh scale={1900} frustumCulled={false}>
        <sphereGeometry args={[1, 32, 20]}/>
        <shaderMaterial ref={skyMatRef} args={[skyShader]} side={THREE.BackSide} depthWrite={false} fog={false}/>
      </mesh>

      <directionalLight ref={sunRef} castShadow={shadowsEnabled} intensity={palette.sunIntensity} color={palette.sunColor} shadow-mapSize-width={shadowMapSize} shadow-mapSize-height={shadowMapSize} shadow-camera-left={-SHADOW_FRUSTUM_SIZE / 2} shadow-camera-right={SHADOW_FRUSTUM_SIZE / 2} shadow-camera-top={SHADOW_FRUSTUM_SIZE / 2} shadow-camera-bottom={-SHADOW_FRUSTUM_SIZE / 2} shadow-camera-near={5} shadow-camera-far={380} shadow-bias={-0.0004} shadow-normalBias={0.04}/>

      <ambientLight ref={ambientRef} intensity={0.44 - palette.nightFactor * 0.05} color={palette.hemiSky}/>

      <hemisphereLight ref={hemiRef} args={[palette.hemiSky, palette.hemiGround, palette.hemiIntensity * 1.18]}/>

      <Environment key={envKey} frames={1} resolution={64}>
        <Lightformer form="rect" intensity={palette.nightFactor > 0.6 ? 0.95 : 2.2} color={palette.horizon} scale={[40, 12, 1]} position={[0, 8, -30]}/>
        <Lightformer form="rect" intensity={palette.nightFactor > 0.6 ? 0.72 : 1.5} color={palette.zenith} scale={[40, 40, 1]} rotation={[Math.PI / 2, 0, 0]} position={[0, 30, 0]}/>
        <Lightformer form="rect" intensity={palette.nightFactor > 0.6 ? 2.1 : 0.8} color={palette.nightFactor > 0.6 ? '#ffc23a' : palette.sunColor} scale={[24, 6, 1]} position={[25, 4, 25]}/>
      </Environment>
    </>);
}
