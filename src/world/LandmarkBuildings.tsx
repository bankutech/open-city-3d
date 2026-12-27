import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { BUILDING_DESTINATIONS, type BuildingDestination } from '../config/destinations';
import { SIDEWALK_HEIGHT } from '../config/cityLayout';
import { useGameStore } from '../store/useGameStore';
import { clampDelta } from '../utils/frameDelta';
import { createArchitecturalBoxGeometry } from './architectureGeo';
import { applySurfaceDetail, classifySurface } from './pbrDetail';
import { getCityTextures } from './textures';
import { SignBoard } from './SignBoard';
import { DreamHouseExterior } from './DreamHouseExterior';
import { useIsBlenderReplaced } from './blenderCityStore';
function createLedTickerTexture(text: string, accent: string): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 128;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#070b14';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 6, c.width - 4, c.height - 12);
    ctx.fillStyle = accent;
    ctx.font = '800 54px system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 28, c.height / 2);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
}
function SocialHubEntrance({ accent, pavilionDepth }: {
    accent: string;
    pavilionDepth: number;
}) {
    const backZ = -pavilionDepth + 1.6;
    return (<group>
      
      <mesh position={[0, 0.015, 3.2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[6.4, 6.6]}/>
        <meshStandardMaterial color="#2b3038" roughness={0.8}/>
      </mesh>
      <mesh position={[0, 0.02, 5.9]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[6.2, 0.42]}/>
        <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={1.2}/>
      </mesh>
      {[7.1, 8.7, 10.3, 11.9].map((pz, i) => (<group key={pz}>
          <mesh position={[-2.7, 0.05, pz]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.24, 16]}/>
            <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={i % 2 === 0 ? 1.6 : 0.9}/>
          </mesh>
          <mesh position={[2.7, 0.05, pz]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.24, 16]}/>
            <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={i % 2 === 0 ? 0.9 : 1.6}/>
          </mesh>
        </group>))}

      
      <mesh position={[-5.4, 0.07, 4.4]} rotation={[-0.16, 0, 0]} receiveShadow>
        <boxGeometry args={[2.6, 0.14, 6.6]}/>
        <meshStandardMaterial color="#3c434d" roughness={0.75}/>
      </mesh>
      {[-6.6, -4.2].map((rx) => (<mesh key={rx} position={[rx, 0.62, 4.4]} rotation={[-0.16, 0, 0]} castShadow>
          <boxGeometry args={[0.06, 0.06, 6.6]}/>
          <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.2}/>
        </mesh>))}
      <SignBoard text="ACCESSIBLE RAMP" subtext="STEP-FREE · ENTRANCE 6 M" width={1.9} height={0.4} color="#7dd3fc" position={[-6.4, 1.15, 7.6]}/>

      
      {[-3.05, 3.05].map((px) => (<mesh key={px} position={[px, 2.25, 0.35]} castShadow>
          <boxGeometry args={[0.42, 4.5, 0.5]}/>
          <meshStandardMaterial color="#c9a24a" metalness={0.85} roughness={0.25}/>
        </mesh>))}
      <mesh position={[0, 4.6, 0.35]} castShadow>
        <boxGeometry args={[6.7, 0.42, 0.5]}/>
        <meshStandardMaterial color="#c9a24a" metalness={0.85} roughness={0.25}/>
      </mesh>
      <mesh position={[0, 0.05, 0.85]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[5.6, 1.5]}/>
        <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.9} transparent opacity={0.5}/>
      </mesh>
      <mesh position={[0, 4.32, 0.62]}>
        <boxGeometry args={[5.8, 0.1, 0.12]}/>
        <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={1.8}/>
      </mesh>
      <SignBoard text="MAIN ENTRANCE" subtext="AUTOMATIC DOORS · ALL VISITORS WELCOME" width={5.6} height={0.78} color={accent} position={[0, 3.85, 0.62]}/>

      
      <mesh position={[0, 5.28, 2.4]} castShadow>
        <boxGeometry args={[16.4, 0.5, 8.2]}/>
        <meshStandardMaterial color="#0e141c" metalness={0.6} roughness={0.35}/>
      </mesh>
      <mesh position={[0, 5.0, 6.35]}>
        <boxGeometry args={[16.4, 0.12, 0.3]}/>
        <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={1.9}/>
      </mesh>
      <SignBoard text="SOCIAL MEDIA HUB" subtext="CREATOR STUDIOS · RECEPTION · ROOFTOP LOUNGE" width={13.6} height={1.5} color={accent} position={[0, 4.45, 5.7]}/>
      {[-6.6, -3.3, 3.3, 6.6].map((lx) => (<mesh key={lx} position={[lx, 4.95, 4.6]} rotation={[Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.2, 12]}/>
          <meshStandardMaterial color="#fff3d6" emissive="#ffdfa8" emissiveIntensity={2.2}/>
        </mesh>))}

      
      <group position={[9.2, 0, 8.4]}>
        <mesh position={[0, 0.5, 0]} castShadow>
          <cylinderGeometry args={[0.16, 0.22, 1.0, 10]}/>
          <meshStandardMaterial color="#1f2937" metalness={0.7} roughness={0.3}/>
        </mesh>
        <mesh position={[0, 2.55, 0]} castShadow>
          <boxGeometry args={[3.5, 3.0, 0.28]}/>
          <meshStandardMaterial color="#0b1018" metalness={0.5} roughness={0.35}/>
        </mesh>
        <mesh position={[0, 2.7, 0.16]}>
          <planeGeometry args={[3.2, 2.4]}/>
          <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.35} transparent opacity={0.35}/>
        </mesh>
        <SignBoard text="SOCIAL MEDIA HUB" subtext="MAIN ENTRANCE → LIFTS L2–L4" width={3.3} height={1.4} color={accent} position={[0, 2.7, 0.24]}/>
      </group>

      
      <group position={[0, 0, backZ]}>
        <mesh position={[0, 0.55, 0]} castShadow>
          <boxGeometry args={[5.4, 1.1, 0.9]}/>
          <meshStandardMaterial color="#26303c" roughness={0.4} metalness={0.2}/>
        </mesh>
        <mesh position={[0, 1.14, 0]}>
          <boxGeometry args={[5.6, 0.08, 1.0]}/>
          <meshStandardMaterial color="#d8b26a" metalness={0.7} roughness={0.3}/>
        </mesh>
        <mesh position={[0, 1.5, 0.2]}>
          <boxGeometry args={[1.1, 0.32, 0.04]}/>
          <meshStandardMaterial color="#000000" emissive={accent} emissiveIntensity={1.1}/>
        </mesh>
        <mesh position={[-1.35, 1.15, 0.35]} rotation={[-0.4, 0, 0]}>
          <boxGeometry args={[0.62, 0.38, 0.03]}/>
          <meshStandardMaterial color="#0b1018" emissive="#7dd3fc" emissiveIntensity={0.8}/>
        </mesh>
        <mesh position={[0, 1.98, -0.4]}>
          <capsuleGeometry args={[0.16, 0.22, 4, 8]}/>
          <meshStandardMaterial color="#e8eef5" roughness={0.8}/>
        </mesh>
        <mesh position={[0, 2.38, -0.4]}>
          <sphereGeometry args={[0.17, 14, 12]}/>
          <meshStandardMaterial color="#c68642" roughness={0.7}/>
        </mesh>
        <mesh position={[2.6, 0.95, -0.1]}> 
          <cylinderGeometry args={[0.32, 0.24, 1.9, 12]}/>
          <meshStandardMaterial color="#12352a" roughness={0.85}/>
        </mesh>
        <mesh position={[-2.9, 0.85, -0.2]}>
          <boxGeometry args={[0.5, 1.7, 0.5]}/>
          <meshStandardMaterial color="#0f172a" roughness={0.6}/>
        </mesh>
      </group>

      
      <group position={[2.9, 0, -2.4]} rotation={[0, -0.5, 0]}>
        <mesh position={[0, 0.45, 0]}>
          <capsuleGeometry args={[0.17, 0.55, 4, 8]}/>
          <meshStandardMaterial color="#111827" roughness={0.85}/>
        </mesh>
        <mesh position={[0, 1.14, 0]}>
          <capsuleGeometry args={[0.24, 0.5, 4, 10]}/>
          <meshStandardMaterial color="#1e293b" roughness={0.7}/>
        </mesh>
        <mesh position={[0, 1.53, 0]}>
          <sphereGeometry args={[0.17, 14, 12]}/>
          <meshStandardMaterial color="#8d5524" roughness={0.7}/>
        </mesh>
      </group>
    </group>);
}
function LandmarkModel({ dest, introPlaying }: {
    dest: BuildingDestination;
    introPlaying: boolean;
}) {
    const textures = useMemo(() => getCityTextures(), []);
    const doorLeftRef = useRef<THREE.Mesh>(null);
    const doorRightRef = useRef<THREE.Mesh>(null);
    const ringRef = useRef<THREE.Mesh>(null);
    const doorOpenAmount = useRef(0);
    const [w, h, d] = dest.size;
    const [ex, ez] = dest.entranceOffset;
    const facingYaw = Math.atan2(ex, ez);
    const isPersonalHQ = dest.id === 'personal-hq';
    const isMedia = dest.exteriorStyle === 'media-tower' ||
        dest.exteriorStyle === 'art-deco-cinema' ||
        dest.exteriorStyle === 'esports-arena';
    const isSocialHub = dest.id === 'social-hub';
    const podiumH = Math.min(18, Math.max(10, h * 0.14));
    const shaftW = w * 0.88;
    const shaftD = d * 0.88;
    const setbackH = Math.max(12, h * 0.14);
    const geos = useMemo(() => {
        if (isPersonalHQ)
            return null;
        const podiumGeo = createArchitecturalBoxGeometry(w, podiumH, d, 30, 38);
        const shaftGeo = createArchitecturalBoxGeometry(shaftW, h, shaftD, 32, 64);
        const crownGeo = createArchitecturalBoxGeometry(w * 0.62, setbackH, d * 0.62, 28, 48);
        return { podiumGeo, shaftGeo, crownGeo };
    }, [isPersonalHQ, w, h, d, podiumH, shaftW, shaftD, setbackH]);
    const tickerTex = useMemo(() => isMedia
        ? createLedTickerTexture(`${dest.signText}   FREECITY LIVE   NEON MILE BROADCAST   `, dest.accentColor)
        : null, [isMedia, dest.signText, dest.accentColor]);
    useEffect(() => {
        return () => {
            geos?.podiumGeo.dispose();
            geos?.shaftGeo.dispose();
            geos?.crownGeo.dispose();
            tickerTex?.dispose();
        };
    }, [geos, tickerTex]);
    const entranceDist = Math.hypot(ex, ez);
    const halfSpan = Math.abs(ex) > Math.abs(ez) ? w * 0.5 : d * 0.5;
    const pavilionDepth = Math.max(3.6, entranceDist - halfSpan);
    const backWallZ = -pavilionDepth + 0.35;
    useFrame((_, rawDelta) => {
        const store = useGameStore.getState();
        if (store.introPlaying)
            return;
        const dt = clampDelta(rawDelta);
        const { playerPos, activeVehicleId, timeOfDay } = store;
        const worldEx = dest.position[0] + ex;
        const worldEz = dest.position[2] + ez;
        const dist = Math.hypot(playerPos[0] - worldEx, playerPos[2] - worldEz);
        const shouldOpen = !activeVehicleId && dist < 8.5;
        const targetOpen = shouldOpen ? 1.85 : 0;
        doorOpenAmount.current += (targetOpen - doorOpenAmount.current) * Math.min(1, dt * 7);
        if (doorLeftRef.current)
            doorLeftRef.current.position.x = -1.25 - doorOpenAmount.current;
        if (doorRightRef.current)
            doorRightRef.current.position.x = 1.25 + doorOpenAmount.current;
        if (ringRef.current) {
            const mat = ringRef.current.material as THREE.MeshBasicMaterial;
            const pulse = 0.45 + 0.25 * Math.sin(performance.now() * 0.004);
            const isNight = timeOfDay >= 18 || timeOfDay <= 6;
            mat.opacity = shouldOpen ? 0.92 : isNight ? pulse : pulse * 0.65;
        }
        if (tickerTex) {
            tickerTex.offset.x = (tickerTex.offset.x + dt * 0.14) % 1;
        }
    });
    if (isPersonalHQ || !geos) {
        return (<DreamHouseExterior dest={dest} introPlaying={introPlaying} doorLeftRef={doorLeftRef} doorRightRef={doorRightRef} ringRef={ringRef} doorBackWallZ={backWallZ} pavilionDepth={pavilionDepth}/>);
    }
    return (<group position={[dest.position[0], SIDEWALK_HEIGHT, dest.position[2]]}>

      <mesh position={[0, 0.06, 0]} receiveShadow>
        <boxGeometry args={[w - 0.2, 0.12, d - 0.2]}/>
        <meshStandardMaterial color="#424a56" roughness={0.62}/>
      </mesh>

      <mesh position={[0, podiumH * 0.5, 0]} geometry={geos.podiumGeo} castShadow receiveShadow>
        <meshStandardMaterial map={textures.travertineMap} normalMap={textures.travertineNormalMap} normalScale={[0.75, 0.75] as unknown as THREE.Vector2} emissiveMap={textures.travertineEmissive} emissive="#ffdca8" emissiveIntensity={0.28} color="#a8b2bf" roughness={0.44} metalness={0.18}/>
      </mesh>

      <mesh position={[0, podiumH + 0.35, 0]} castShadow>
        <boxGeometry args={[w - 0.1, 0.7, d - 0.1]}/>
        <meshStandardMaterial color="#1f2937" metalness={0.65} roughness={0.3}/>
      </mesh>

      <mesh position={[0, h * 0.5, 0]} geometry={geos.shaftGeo} castShadow receiveShadow>
        <meshStandardMaterial map={textures.glassTowerMap} normalMap={textures.glassTowerNormalMap} normalScale={[0.45, 0.45] as unknown as THREE.Vector2} emissiveMap={textures.glassTowerEmissive} roughnessMap={textures.glassTowerRoughness} emissive="#ffdfa8" emissiveIntensity={0.62} color={isPersonalHQ ? '#7fa2c2' : dest.accentColor} roughness={0.18} metalness={0.58} envMapIntensity={1.25}/>
      </mesh>

      {[
            [-shaftW * 0.51, -shaftD * 0.51],
            [shaftW * 0.51, -shaftD * 0.51],
            [-shaftW * 0.51, shaftD * 0.51],
            [shaftW * 0.51, shaftD * 0.51],
        ].map(([fx, fz], idx) => (<mesh key={idx} position={[fx, h * 0.52, fz]} castShadow>
          <boxGeometry args={[2.2, h * 1.02, 2.2]}/>
          <meshStandardMaterial color="#1c2430" metalness={0.78} roughness={0.28}/>
        </mesh>))}

      <mesh position={[0, h + setbackH * 0.5, 0]} geometry={geos.crownGeo} castShadow>
        <meshStandardMaterial map={textures.glassTowerMap} normalMap={textures.glassTowerNormalMap} normalScale={[0.45, 0.45] as unknown as THREE.Vector2} emissiveMap={textures.glassTowerEmissive} emissive="#ffdfa8" emissiveIntensity={0.45} color="#465970" metalness={0.55} roughness={0.25}/>
      </mesh>
      <mesh position={[0, h + setbackH - 0.8, 0]}>
        <boxGeometry args={[w * 0.64, 1.2, d * 0.64]}/>
        <meshStandardMaterial color={dest.accentColor} emissive={dest.accentColor} emissiveIntensity={1.6}/>
      </mesh>

      {isPersonalHQ && (<group>
          <mesh position={[0, h + setbackH + 0.12, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[28, 28]}/>
            <meshStandardMaterial map={textures.helipadMap} roughness={0.6}/>
          </mesh>
          <mesh position={[0, h + setbackH + 18, 0]} castShadow>
            <cylinderGeometry args={[0.35, 1.4, 36, 8]}/>
            <meshStandardMaterial color="#e2e8f0" metalness={0.8} roughness={0.2}/>
          </mesh>
          <mesh position={[0, h + setbackH + 36, 0]}>
            <sphereGeometry args={[0.9, 12, 12]}/>
            <meshBasicMaterial color="#ffc23a"/>
          </mesh>
        </group>)}

      {dest.exteriorStyle === 'innovation-campus' && (<group position={[0, h + setbackH, 0]}>
          <mesh position={[0, 1.2, 0]} castShadow>
            <cylinderGeometry args={[w * 0.31, w * 0.33, 2.4, 28]}/>
            <meshStandardMaterial color="#334155" metalness={0.5} roughness={0.35}/>
          </mesh>
          <mesh position={[0, 2.0, 0]} castShadow>
            <sphereGeometry args={[w * 0.29, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.54]}/>
            <meshStandardMaterial color="#e2e8f0" metalness={0.35} roughness={0.28} envMapIntensity={1.2}/>
          </mesh>
        </group>)}

      {dest.exteriorStyle === 'acoustic-hall' && (<group position={[0, h + setbackH, 0]}>
          <mesh position={[0, 1.4, 0]} castShadow>
            <cylinderGeometry args={[w * 0.34, w * 0.37, 2.8, 32]}/>
            <meshStandardMaterial color="#1f2937" metalness={0.55} roughness={0.35}/>
          </mesh>
          <mesh position={[0, 2.2, 0]} castShadow>
            <sphereGeometry args={[w * 0.33, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.48]}/>
            <meshStandardMaterial color="#cbd5e1" metalness={0.62} roughness={0.22} envMapIntensity={1.25}/>
          </mesh>
        </group>)}

      {dest.id === 'youtube-studio' && (<group position={[0, h + setbackH, 0]}>
          <mesh position={[-w * 0.16, 3.2, 0]} castShadow>
            <cylinderGeometry args={[0.18, 0.35, 6.4, 10]}/>
            <meshStandardMaterial color="#ef4444" metalness={0.65} roughness={0.3}/>
          </mesh>
          <mesh position={[w * 0.16, 2.1, 0]} rotation={[0.45, 0, -0.3]} castShadow>
            <cylinderGeometry args={[2.2, 0.3, 1.1, 16]}/>
            <meshStandardMaterial color="#f8fafc" metalness={0.4} roughness={0.35}/>
          </mesh>
        </group>)}

      {dest.id === 'ai-research-center' && (<group position={[0, h + setbackH, 0]}>
          {[-w * 0.14, w * 0.14].map((dx) => (<group key={dx} position={[dx, 0, 0]}>
              <mesh position={[0, 1.8, 0]} castShadow>
                <cylinderGeometry args={[0.25, 0.45, 3.6, 10]}/>
                <meshStandardMaterial color="#0f172a" metalness={0.7} roughness={0.3}/>
              </mesh>
              <mesh position={[0, 3.5, 0]} rotation={[0.4, dx > 0 ? 0.5 : -0.5, 0]}>
                <cylinderGeometry args={[1.9, 0.2, 0.9, 14]}/>
                <meshStandardMaterial color="#22d3ee" emissive="#0891b2" emissiveIntensity={0.4} metalness={0.5} roughness={0.25}/>
              </mesh>
            </group>))}
        </group>)}

      {dest.id === 'project-lab' && (<group position={[0, h + setbackH, 0]}>
          <mesh position={[0, 1.4, 0]} castShadow>
            <boxGeometry args={[w * 0.48, 2.8, d * 0.48]}/>
            <meshStandardMaterial color="#1d4ed8" metalness={0.55} roughness={0.28}/>
          </mesh>
          {[-w * 0.38, w * 0.38].map((bx) => (<mesh key={bx} position={[bx, -h * 0.42, 0]} rotation={[0, 0, bx < 0 ? -0.14 : 0.14]} castShadow>
              <boxGeometry args={[0.6, h * 0.85, 0.6]}/>
              <meshStandardMaterial color="#3b82f6" metalness={0.7} roughness={0.25}/>
            </mesh>))}
        </group>)}

      {dest.id === 'gaming-center' && (<group position={[0, h + setbackH, 0]}>
          <mesh position={[0, 2.6, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <torusGeometry args={[w * 0.22, 0.45, 8, 6]}/>
            <meshStandardMaterial color="#a855f7" emissive="#9333ea" emissiveIntensity={1.4}/>
          </mesh>
        </group>)}

      {dest.id === 'open-university' && (<group position={[0, h + setbackH, 0]}>
          <mesh position={[0, 3.4, 0]} castShadow>
            <boxGeometry args={[5.4, 6.8, 5.4]}/>
            <meshStandardMaterial color="#d6c8b0" roughness={0.6}/>
          </mesh>
          <mesh position={[0, 8.6, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
            <coneGeometry args={[4.4, 4.2, 4]}/>
            <meshStandardMaterial color="#2f6b5a" metalness={0.35} roughness={0.4}/>
          </mesh>
          <mesh position={[0, 4.2, 2.78]}>
            <circleGeometry args={[1.3, 20]}/>
            <meshStandardMaterial color="#fef3c7" emissive="#fbbf24" emissiveIntensity={0.6}/>
          </mesh>
        </group>)}

      {dest.id === 'harbor-commerce' && (<group position={[0, h + setbackH, 0]}>
          <mesh position={[0, 2.4, 0]} castShadow>
            <boxGeometry args={[w * 0.58, 0.7, 2.2]}/>
            <meshStandardMaterial color="#d97706" metalness={0.55} roughness={0.38}/>
          </mesh>
          {[-w * 0.24, w * 0.24].map((gx) => (<mesh key={gx} position={[gx, 1.2, 0]} castShadow>
              <boxGeometry args={[0.7, 2.4, 1.8]}/>
              <meshStandardMaterial color="#334155" metalness={0.6} roughness={0.35}/>
            </mesh>))}
        </group>)}

      {dest.district === 'entertainment' && (<mesh position={[0, podiumH + 0.85, 0]}>
          <boxGeometry args={[w + 1.8, 0.55, d + 1.8]}/>
          <meshStandardMaterial color={dest.accentColor} emissive={dest.accentColor} emissiveIntensity={1.9}/>
        </mesh>)}

      {isMedia && tickerTex && (<mesh position={[0, h + setbackH * 0.55, facingYaw >= 0 ? d * 0.32 : -d * 0.32]} rotation={[0, facingYaw, 0]}>
          <boxGeometry args={[w * 0.64, 5.2, 0.85]}/>
          <meshStandardMaterial map={tickerTex} emissiveMap={tickerTex} emissive="#ffffff" emissiveIntensity={1.1}/>
        </mesh>)}

      <group position={[ex, 0, ez]} rotation={[0, facingYaw, 0]}>

        {!isSocialHub && (<>
            <mesh position={[0, 5.2, 2.2 - pavilionDepth * 0.36]} castShadow>
              <boxGeometry args={[14.4, 0.65, pavilionDepth + 5.2]}/>
              <meshStandardMaterial color="#161d27" metalness={0.72} roughness={0.28}/>
            </mesh>

            <mesh position={[0, 4.82, 1.4 - pavilionDepth * 0.25]}>
              <boxGeometry args={[12.6, 0.08, pavilionDepth + 3.4]}/>
              <meshStandardMaterial color="#fff3dc" emissive="#ffd99c" emissiveIntensity={0.85}/>
            </mesh>
          </>)}

        {[-6.4, -3.2, 3.2, 6.4].map((cx) => (<mesh key={cx} position={[cx, 2.6, 0.1]} castShadow>
            <boxGeometry args={[0.32, 5.2, 0.38]}/>
            <meshStandardMaterial color="#273140" metalness={0.8} roughness={0.24}/>
          </mesh>))}
        {[-6.4, 6.4].map((cx) => (<mesh key={`front-${cx}`} position={[cx, 2.6, 4.4]} castShadow>
            <cylinderGeometry args={[0.2, 0.2, 5.2, 10]}/>
            <meshStandardMaterial color="#cbd5e1" metalness={0.82} roughness={0.2}/>
          </mesh>))}

        {!introPlaying && (<>
            {[-6.4, 6.4].map((sx) => (<mesh key={`sideglass-${sx}`} position={[sx, 2.5, backWallZ * 0.5]}>
                <boxGeometry args={[0.14, 4.9, Math.abs(backWallZ)]}/>
                <meshStandardMaterial color="#8cc2e8" transparent opacity={0.38} roughness={0.1} metalness={0.25}/>
              </mesh>))}

            {[-4.8, 4.8].map((fx) => (<mesh key={`frontglass-${fx}`} position={[fx, 2.5, 0.1]}>
                <boxGeometry args={[3.0, 4.8, 0.12]}/>
                <meshStandardMaterial color="#8cc2e8" transparent opacity={0.4} roughness={0.1} metalness={0.25}/>
              </mesh>))}

            <mesh position={[0, 0.14, backWallZ * 0.5]} receiveShadow>
              <boxGeometry args={[12.8, 0.12, Math.abs(backWallZ) + 0.6]}/>
              <meshStandardMaterial color="#d8cfc0" roughness={0.22} metalness={0.14}/>
            </mesh>
            <mesh position={[0, 2.55, backWallZ]}>
              <boxGeometry args={[13.3, 5.1, 0.55]}/>
              <meshStandardMaterial color="#1f2733" roughness={0.42} metalness={0.18}/>
            </mesh>

            {!isSocialHub &&
                [-4.2, -1.4, 1.4, 4.2].map((fx) => (<mesh key={`fin-${fx}`} position={[fx, 2.55, backWallZ + 0.3]}>
                  <boxGeometry args={[0.16, 4.8, 0.12]}/>
                  <meshStandardMaterial color="#c99b3b" metalness={0.78} roughness={0.25}/>
                </mesh>))}
            {!isSocialHub && (<>
                <mesh position={[0, 0.65, backWallZ + 1.35]}>
                  <boxGeometry args={[5.8, 1.15, 0.95]}/>
                  <meshStandardMaterial color="#3d2b1f" roughness={0.38}/>
                </mesh>
                <mesh position={[0, 2.75, backWallZ + 0.34]}>
                  <boxGeometry args={[6.4, 1.4, 0.08]}/>
                  <meshStandardMaterial color={dest.accentColor} emissive={dest.accentColor} emissiveIntensity={0.65}/>
                </mesh>
              </>)}

            <mesh position={[0, 4.42, 0.1]}>
              <boxGeometry args={[12.8, 0.22, 0.25]}/>
              <meshStandardMaterial color="#1f2937" metalness={0.8} roughness={0.25}/>
            </mesh>

            <mesh ref={doorLeftRef} position={[-1.25, 2.25, 0.1]}>
              <boxGeometry args={[2.5, 4.4, 0.12]}/>
              <meshStandardMaterial color="#a8d5f2" transparent opacity={0.58} roughness={0.08} metalness={0.2}/>
            </mesh>
            <mesh ref={doorRightRef} position={[1.25, 2.25, 0.1]}>
              <boxGeometry args={[2.5, 4.4, 0.12]}/>
              <meshStandardMaterial color="#a8d5f2" transparent opacity={0.58} roughness={0.08} metalness={0.2}/>
            </mesh>
          </>)}

        {!isSocialHub && (<>
            <mesh position={[0, 6.6, 4.7]}>
              <boxGeometry args={[12.8, 2.2, 0.35]}/>
              <meshStandardMaterial color="#0b1018" roughness={0.4} metalness={0.5}/>
            </mesh>
            <SignBoard text={dest.signText} position={[0, 6.6, 4.9]} width={12.4} height={2.0} color={dest.accentColor} emissiveIntensity={0.95}/>
          </>)}

        {isSocialHub && <SocialHubEntrance accent={dest.accentColor} pavilionDepth={pavilionDepth}/>}

        {dest.exteriorStyle === 'art-deco-cinema' && (<group>
            
            {[-5.6, -4.2, -2.8, -1.4, 0, 1.4, 2.8, 4.2, 5.6].map((bx) => (<mesh key={`bulb-${bx}`} position={[bx, 5.38, 4.75]}>
                <sphereGeometry args={[0.14, 8, 8]}/>
                <meshBasicMaterial color="#fde68a"/>
              </mesh>))}
            <mesh position={[0, 0.21, 2.6]} receiveShadow>
              <boxGeometry args={[3.4, 0.03, 5.2]}/>
              <meshStandardMaterial color="#881337" roughness={0.88}/>
            </mesh>
            {[-1.72, 1.72].map((rx) => (<mesh key={`rc-${rx}`} position={[rx, 0.22, 2.6]}>
                <boxGeometry args={[0.08, 0.04, 5.2]}/>
                <meshStandardMaterial color="#d4af37" metalness={0.85} roughness={0.25}/>
              </mesh>))}
          </group>)}

        {!introPlaying && (<mesh ref={ringRef} position={[0, 0.16, 4.4]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[2.1, 2.45, 32]}/>
            <meshBasicMaterial color={dest.accentColor} transparent opacity={0.75} side={THREE.DoubleSide}/>
          </mesh>)}
      </group>
    </group>);
}
function LandmarkSlot({ dest, introPlaying }: { dest: BuildingDestination; introPlaying: boolean }) {
    const replaced = useIsBlenderReplaced(dest.id);
    if (replaced) return null;
    return <LandmarkModel dest={dest} introPlaying={introPlaying} />;
}

export function LandmarkBuildings() {
    const introPlaying = useGameStore((s) => s.introPlaying);
    const rootRef = useRef<THREE.Group>(null);

    // Landmark models author their surfaces as inline materials. Apply the shared
    // PBR detail set to every one of them in a single pass so the hero buildings
    // carry the same surface relief and reflection response as the facilities.
    useEffect(() => {
        const g = rootRef.current;
        if (!g)
            return;
        const seen = new Set<THREE.Material>();
        g.traverse((obj) => {
            const material = (obj as THREE.Mesh).material;
            if (!material)
                return;
            for (const m of Array.isArray(material) ? material : [material]) {
                if (seen.has(m) || !(m instanceof THREE.MeshStandardMaterial))
                    continue;
                seen.add(m);
                if (m.normalMap || m.emissiveIntensity > 0.8)
                    continue;
                applySurfaceDetail(m, classifySurface(`#${m.color.getHexString()}`, m.roughness, m.metalness));
            }
        });
    }, [introPlaying]);

    return (<group ref={rootRef}>
      {BUILDING_DESTINATIONS.map((dest) => (<LandmarkSlot key={dest.id} dest={dest} introPlaying={introPlaying}/>))}
    </group>);
}
