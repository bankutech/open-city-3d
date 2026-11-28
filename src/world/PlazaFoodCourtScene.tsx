import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { CityFacilitySpec } from '../config/cityPlacesData';
import { SIDEWALK_HEIGHT } from '../config/cityLayout';
import { livePlayer } from '../vehicles/liveMotion';
import { useGameStore } from '../store/useGameStore';

function makeCanvasTexture(
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

interface StaffRefs {
  leftArm: THREE.Group | null;
  rightArm: THREE.Group | null;
  head: THREE.Group | null;
  body: THREE.Group | null;
}

export function KitchenChef({
  position,
  shirtColor = '#f8fafc',
  apronColor = '#ea580c',
  phaseOffset = 0,
  mode,
}: {
  position: [number, number, number];
  shirtColor?: string;
  apronColor?: string;
  phaseOffset?: number;
  mode: 'knead' | 'grill';
}) {
  const refs = useRef<StaffRefs>({ leftArm: null, rightArm: null, head: null, body: null });

  useFrame((state) => {
    const t = state.clock.elapsedTime + phaseOffset;
    const { leftArm, rightArm, head, body } = refs.current;
    if (mode === 'knead') {
      if (leftArm) {
        leftArm.rotation.x = -0.85 + Math.sin(t * 4.2) * 0.28;
        leftArm.rotation.z = 0.08;
      }
      if (rightArm) {
        rightArm.rotation.x = -0.85 + Math.sin(t * 4.2 + 0.6) * 0.28;
        rightArm.rotation.z = -0.08;
      }
      if (head) head.rotation.x = 0.18 + Math.sin(t * 2.1) * 0.08;
      if (body) body.position.y = Math.sin(t * 4.2) * 0.025;
    } else {
      if (leftArm) {
        leftArm.rotation.x = -0.45 + Math.sin(t * 2.4) * 0.14;
      }
      if (rightArm) {
        rightArm.rotation.x = -0.95 + Math.sin(t * 5.0) * 0.34;
        rightArm.rotation.y = Math.cos(t * 2.5) * 0.15;
      }
      if (head) {
        head.rotation.y = Math.sin(t * 1.4) * 0.25;
        head.rotation.x = 0.12;
      }
      if (body) body.position.y = Math.sin(t * 2.5) * 0.02;
    }
  });

  return (
    <group position={position}>
      <group ref={(el) => { refs.current.body = el; }}>
        {/* Legs behind counter */}
        <mesh position={[-0.14, 0.42, 0]} castShadow>
          <boxGeometry args={[0.18, 0.84, 0.2]} />
          <meshStandardMaterial color="#1f2937" roughness={0.8} />
        </mesh>
        <mesh position={[0.14, 0.42, 0]} castShadow>
          <boxGeometry args={[0.18, 0.84, 0.2]} />
          <meshStandardMaterial color="#1f2937" roughness={0.8} />
        </mesh>

        {/* Chef jacket + apron */}
        <mesh position={[0, 1.18, 0]} castShadow>
          <boxGeometry args={[0.52, 0.68, 0.28]} />
          <meshStandardMaterial color={shirtColor} roughness={0.68} />
        </mesh>
        <mesh position={[0, 1.06, 0.145]}>
          <boxGeometry args={[0.42, 0.62, 0.04]} />
          <meshStandardMaterial color={apronColor} roughness={0.75} />
        </mesh>

        {/* Left Arm */}
        <group position={[-0.34, 1.42, 0]} ref={(el) => { refs.current.leftArm = el; }}>
          <mesh position={[0, -0.24, 0]} castShadow>
            <boxGeometry args={[0.14, 0.56, 0.14]} />
            <meshStandardMaterial color={shirtColor} roughness={0.68} />
          </mesh>
          <mesh position={[0, -0.54, 0]}>
            <boxGeometry args={[0.12, 0.12, 0.12]} />
            <meshStandardMaterial color="#eab38f" roughness={0.6} />
          </mesh>
        </group>

        {/* Right Arm (+ utensil in grill mode) */}
        <group position={[0.34, 1.42, 0]} ref={(el) => { refs.current.rightArm = el; }}>
          <mesh position={[0, -0.24, 0]} castShadow>
            <boxGeometry args={[0.14, 0.56, 0.14]} />
            <meshStandardMaterial color={shirtColor} roughness={0.68} />
          </mesh>
          <mesh position={[0, -0.54, 0]}>
            <boxGeometry args={[0.12, 0.12, 0.12]} />
            <meshStandardMaterial color="#eab38f" roughness={0.6} />
          </mesh>
          {mode === 'grill' && (
            <mesh position={[0, -0.56, 0.22]} rotation={[Math.PI * 0.45, 0, 0]}>
              <boxGeometry args={[0.06, 0.42, 0.02]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.22} />
            </mesh>
          )}
        </group>

        {/* Head + Chef Hat (Toque) */}
        <group position={[0, 1.68, 0]} ref={(el) => { refs.current.head = el; }}>
          <mesh castShadow>
            <boxGeometry args={[0.28, 0.3, 0.28]} />
            <meshStandardMaterial color="#eab38f" roughness={0.62} />
          </mesh>
          <mesh position={[-0.06, 0.04, 0.145]}>
            <boxGeometry args={[0.045, 0.045, 0.015]} />
            <meshStandardMaterial color="#111827" />
          </mesh>
          <mesh position={[0.06, 0.04, 0.145]}>
            <boxGeometry args={[0.045, 0.045, 0.015]} />
            <meshStandardMaterial color="#111827" />
          </mesh>
          {/* Toque hat */}
          <mesh position={[0, 0.2, 0]} castShadow>
            <cylinderGeometry args={[0.16, 0.15, 0.18, 12]} />
            <meshStandardMaterial color="#ffffff" roughness={0.55} />
          </mesh>
          <mesh position={[0, 0.34, 0]} castShadow>
            <cylinderGeometry args={[0.2, 0.16, 0.2, 12]} />
            <meshStandardMaterial color="#ffffff" roughness={0.55} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

export const WAITER_CALLOUT_TEXT = 'Want food to buy? Come on PLAZA!';

function WelcomingWaiter({ position }: { position: [number, number, number] }) {
  const waveArmRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const bubbleRef = useRef<THREE.Sprite>(null);

  const bubbleTex = useMemo(
    () =>
      makeCanvasTexture(640, 220, (ctx, w, h) => {
        ctx.clearRect(0, 0, w, h);

        // Speech bubble rounded body
        const bx = 14;
        const by = 14;
        const bw = w - 28;
        const bh = h - 54;
        ctx.fillStyle = 'rgba(11, 16, 24, 0.94)';
        ctx.strokeStyle = '#ffc23a';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.roundRect(bx, by, bw, bh, 22);
        ctx.fill();
        ctx.stroke();

        // Pointer triangle
        ctx.fillStyle = 'rgba(11, 16, 24, 0.94)';
        ctx.beginPath();
        ctx.moveTo(w * 0.5 - 18, by + bh - 2);
        ctx.lineTo(w * 0.5, h - 10);
        ctx.lineTo(w * 0.5 + 18, by + bh - 2);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#ffc23a';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(w * 0.5 - 18, by + bh);
        ctx.lineTo(w * 0.5, h - 10);
        ctx.lineTo(w * 0.5 + 18, by + bh);
        ctx.stroke();

        // Header tag
        ctx.fillStyle = '#ffc23a';
        ctx.font = '800 26px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('PLAZA WAITER · PRESS [E] TO ORDER', w / 2, 54);

        // Callout line
        ctx.fillStyle = '#f8fafc';
        ctx.font = '700 32px system-ui, -apple-system, "Segoe UI", sans-serif';
        ctx.fillText(WAITER_CALLOUT_TEXT, w / 2, 118);
      }),
    [],
  );

  useEffect(() => () => bubbleTex.dispose(), [bubbleTex]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (waveArmRef.current) {
      waveArmRef.current.rotation.z = -2.35 + Math.sin(t * 4.4) * 0.34;
      waveArmRef.current.rotation.x = -0.2;
    }
    if (headRef.current) {
      headRef.current.rotation.y = Math.sin(t * 1.3) * 0.22;
    }
    if (bubbleRef.current) {
      const store = useGameStore.getState();
      const hidden = store.introPlaying || Boolean(store.activeInteriorId);
      const dist = Math.hypot(livePlayer.position.x - -24.2, livePlayer.position.z - 83.3);
      const visible = !hidden && dist < 58;
      bubbleRef.current.visible = visible;
      if (visible) {
        bubbleRef.current.position.y = 2.72 + Math.sin(t * 2.4) * 0.05;
      }
    }
  });

  return (
    <group position={position}>
      {/* Legs */}
      <mesh position={[-0.14, 0.42, 0]} castShadow>
        <boxGeometry args={[0.18, 0.84, 0.2]} />
        <meshStandardMaterial color="#0f172a" roughness={0.75} />
      </mesh>
      <mesh position={[0.14, 0.42, 0]} castShadow>
        <boxGeometry args={[0.18, 0.84, 0.2]} />
        <meshStandardMaterial color="#0f172a" roughness={0.75} />
      </mesh>

      {/* Crisp waiter shirt + dark vest + bow tie */}
      <mesh position={[0, 1.18, 0]} castShadow>
        <boxGeometry args={[0.5, 0.68, 0.26]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.55} />
      </mesh>
      <mesh position={[0, 1.14, 0.01]}>
        <boxGeometry args={[0.42, 0.56, 0.275]} />
        <meshStandardMaterial color="#1e293b" roughness={0.6} />
      </mesh>
      <mesh position={[0, 1.44, 0.145]}>
        <boxGeometry args={[0.16, 0.08, 0.03]} />
        <meshStandardMaterial color="#f97316" roughness={0.4} />
      </mesh>

      {/* Left arm holding serving tray with burger & drink */}
      <group position={[-0.34, 1.38, 0]} rotation={[-1.05, 0, 0]}>
        <mesh position={[0, -0.22, 0]} castShadow>
          <boxGeometry args={[0.13, 0.52, 0.13]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.55} />
        </mesh>
        {/* Tray */}
        <mesh position={[0.04, -0.5, 0.1]} rotation={[Math.PI * 0.5, 0, 0]} castShadow>
          <cylinderGeometry args={[0.32, 0.28, 0.04, 16]} />
          <meshStandardMaterial color="#e2e8f0" metalness={0.85} roughness={0.2} />
        </mesh>
        {/* Cup & burger on tray */}
        <mesh position={[-0.08, -0.45, 0.18]} rotation={[Math.PI * 0.5, 0, 0]}>
          <cylinderGeometry args={[0.055, 0.045, 0.16, 10]} />
          <meshStandardMaterial color="#dc2626" roughness={0.35} />
        </mesh>
        <mesh position={[0.1, -0.45, 0.14]}>
          <sphereGeometry args={[0.09, 10, 8]} />
          <meshStandardMaterial color="#d97706" roughness={0.7} />
        </mesh>
      </group>

      {/* Waving Right Arm */}
      <group position={[0.34, 1.42, 0]} ref={waveArmRef}>
        <mesh position={[0, -0.24, 0]} castShadow>
          <boxGeometry args={[0.13, 0.54, 0.13]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.55} />
        </mesh>
        <mesh position={[0, -0.54, 0]}>
          <boxGeometry args={[0.12, 0.12, 0.12]} />
          <meshStandardMaterial color="#eab38f" roughness={0.6} />
        </mesh>
      </group>

      {/* Head */}
      <group position={[0, 1.68, 0]} ref={headRef}>
        <mesh castShadow>
          <boxGeometry args={[0.28, 0.3, 0.28]} />
          <meshStandardMaterial color="#eab38f" roughness={0.62} />
        </mesh>
        <mesh position={[0, 0.14, -0.02]}>
          <boxGeometry args={[0.29, 0.1, 0.29]} />
          <meshStandardMaterial color="#1f2937" roughness={0.85} />
        </mesh>
        <mesh position={[-0.06, 0.04, 0.145]}>
          <boxGeometry args={[0.045, 0.045, 0.015]} />
          <meshStandardMaterial color="#111827" />
        </mesh>
        <mesh position={[0.06, 0.04, 0.145]}>
          <boxGeometry args={[0.045, 0.045, 0.015]} />
          <meshStandardMaterial color="#111827" />
        </mesh>
      </group>

      {/* Floating Speech Bubble */}
      <sprite ref={bubbleRef} position={[0, 2.75, 0]} scale={[3.8, 1.32, 1]}>
        <spriteMaterial map={bubbleTex} transparent depthWrite={false} />
      </sprite>
    </group>
  );
}

/**
 * Custom open-front kitchen showcase + 2 animated baking/cooking chefs + welcoming waiter
 * for Plaza Grand Food Court (`fac-plaza-food-court`).
 */
export function PlazaFoodCourtScene({ fac }: { fac: CityFacilitySpec }) {
  const localW = fac.w;
  const localD = fac.d;
  const h = fac.h;
  const wallColor = fac.color ?? '#e8d8c4';
  const accent = fac.trimColor ?? '#f97316';
  const frontZ = localD * 0.5;

  const signTex = useMemo(
    () =>
      makeCanvasTexture(1024, 192, (ctx, w, ch) => {
        ctx.fillStyle = '#090d16';
        ctx.fillRect(0, 0, w, ch);
        ctx.strokeStyle = accent;
        ctx.lineWidth = 4;
        ctx.strokeRect(4, 4, w - 8, ch - 8);
        ctx.fillStyle = accent;
        ctx.font = '700 44px "Oswald", "Arial Narrow", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(fac.name.toUpperCase(), w / 2, ch / 2 + 2, w - 32);
      }),
    [fac.name, accent],
  );

  const menuTex = useMemo(
    () =>
      makeCanvasTexture(1024, 192, (ctx, w, ch) => {
        ctx.fillStyle = '#111827';
        ctx.fillRect(0, 0, w, ch);
        ctx.strokeStyle = '#fb923c';
        ctx.lineWidth = 4;
        ctx.strokeRect(6, 6, w - 12, ch - 12);
        ctx.fillStyle = '#ffc23a';
        ctx.font = '700 36px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('FRESH BAKED BREAD · PIZZA · BURGERS · CHAI · BIRYANI', w / 2, ch / 2);
      }),
    [],
  );

  useEffect(() => {
    return () => {
      signTex.dispose();
      menuTex.dispose();
    };
  }, [signTex, menuTex]);

  return (
    <group position={[fac.x, SIDEWALK_HEIGHT, fac.z]} rotation={[0, Math.PI, 0]}>
      {/* Main rear building volume behind showcase bay (z_local = -15 .. +10.2) */}
      <mesh position={[0, h * 0.5, -2.4]} castShadow receiveShadow>
        <boxGeometry args={[localW - 2, h, localD - 6.8]} />
        <meshStandardMaterial color={wallColor} roughness={0.78} />
      </mesh>

      {/* Upper facade above open kitchen showcase (y = 4.6 .. 14, z = 10.2 .. 15.0) */}
      <mesh position={[0, 9.3, 12.6]} castShadow receiveShadow>
        <boxGeometry args={[localW - 2, h - 4.6, 4.8]} />
        <meshStandardMaterial color={wallColor} roughness={0.78} />
      </mesh>

      {/* Side framing columns of the showcase bay */}
      {[-13.7, 13.7].map((cx) => (
        <mesh key={cx} position={[cx, 2.3, 12.6]} castShadow receiveShadow>
          <boxGeometry args={[2.6, 4.6, 4.8]} />
          <meshStandardMaterial color={wallColor} roughness={0.78} />
        </mesh>
      ))}

      {/* Rooftop glass skylight atrium */}
      <mesh position={[0, h + 0.9, 0]} castShadow>
        <boxGeometry args={[localW * 0.65, 1.8, localD * 0.55]} />
        <meshStandardMaterial color="#1d2d3e" roughness={0.1} metalness={0.45} transparent opacity={0.86} />
      </mesh>

      {/* Bright Orange Awning Canopy over front */}
      <mesh position={[0, 4.75, frontZ - 0.15]} castShadow>
        <boxGeometry args={[localW - 3.6, 0.95, 2.9]} />
        <meshStandardMaterial color={accent} roughness={0.45} metalness={0.22} />
      </mesh>

      {/* Main Facade Sign */}
      <mesh position={[0, Math.min(h - 2, 10.5), frontZ - 0.85]}>
        <planeGeometry args={[18, 2.6]} />
        <meshStandardMaterial map={signTex} emissive={accent} emissiveMap={signTex} emissiveIntensity={0.38} />
      </mesh>

      {/* === Illuminated Showcase Kitchen Interior (z_local = 10.3 .. 14.9) === */}
      {/* Kitchen checkered/tile floor */}
      <mesh position={[0, 0.04, 12.6]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[25.0, 4.8]} />
        <meshStandardMaterial color="#f1ede4" roughness={0.7} />
      </mesh>

      {/* Warm cream tiled backsplash wall & glowing interior ceiling */}
      <mesh position={[0, 2.3, 10.3]} receiveShadow>
        <planeGeometry args={[25.0, 4.6]} />
        <meshStandardMaterial color="#f5e9d6" roughness={0.75} />
      </mesh>
      <mesh position={[0, 4.55, 12.6]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[25.0, 4.8]} />
        <meshStandardMaterial color="#fff7ed" emissive="#fef3c7" emissiveIntensity={0.65} />
      </mesh>
      <pointLight position={[-6, 3.6, 13.0]} color="#ffedd5" intensity={9} distance={14} decay={2} />
      <pointLight position={[6, 3.6, 13.0]} color="#ffedd5" intensity={9} distance={14} decay={2} />

      {/* Kitchen Menu Signboard inside kitchen */}
      <mesh position={[0, 3.55, 10.42]}>
        <planeGeometry args={[12.5, 1.3]} />
        <meshStandardMaterial map={menuTex} emissive="#ffffff" emissiveMap={menuTex} emissiveIntensity={0.55} />
      </mesh>

      {/* Left Kitchen Section: Brick Bakery Oven + Dough/Pastry Counter */}
      <group position={[-6.8, 0, 0]}>
        {/* Warm Bakery Oven on back wall */}
        <mesh position={[0, 1.3, 10.85]} castShadow>
          <boxGeometry args={[3.4, 2.6, 1.1]} />
          <meshStandardMaterial color="#9a3412" roughness={0.78} />
        </mesh>
        <mesh position={[0, 1.25, 11.42]}>
          <planeGeometry args={[1.6, 0.9]} />
          <meshStandardMaterial color="#fb923c" emissive="#f97316" emissiveIntensity={1.6} />
        </mesh>
        <mesh position={[0, 3.3, 10.85]}>
          <boxGeometry args={[1.2, 1.6, 0.9]} />
          <meshStandardMaterial color="#475569" metalness={0.5} roughness={0.45} />
        </mesh>

        {/* Front Bakery Prep Counter */}
        <mesh position={[0, 0.52, 13.1]} castShadow receiveShadow>
          <boxGeometry args={[7.2, 1.04, 1.15]} />
          <meshStandardMaterial color="#334155" roughness={0.55} metalness={0.3} />
        </mesh>
        <mesh position={[0, 1.07, 13.1]} receiveShadow>
          <boxGeometry args={[7.4, 0.08, 1.3]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.3} metalness={0.15} />
        </mesh>

        {/* Trays of baked loaves & dough */}
        {[-1.8, -0.5, 0.9, 2.2].map((bx, idx) => (
          <group key={bx} position={[bx, 1.16, 13.1]}>
            <mesh>
              <boxGeometry args={[0.9, 0.06, 0.65]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.75} roughness={0.25} />
            </mesh>
            <mesh position={[0, 0.1, 0]}>
              <boxGeometry args={[0.62, 0.14, 0.4]} />
              <meshStandardMaterial color={idx % 2 === 0 ? '#d97706' : '#fef3c7'} roughness={0.75} />
            </mesh>
          </group>
        ))}

        {/* Baker 1 kneading/baking behind counter */}
        <KitchenChef position={[0, 0, 12.35]} apronColor="#ea580c" mode="knead" phaseOffset={0.2} />
      </group>

      {/* Right Kitchen Section: Stainless Grill + Exhaust Hood + Hot Service Counter */}
      <group position={[6.8, 0, 0]}>
        {/* Grill stove & sizzling cooktop */}
        <mesh position={[0, 0.9, 10.85]} castShadow>
          <boxGeometry args={[3.6, 1.8, 1.1]} />
          <meshStandardMaterial color="#475569" metalness={0.7} roughness={0.3} />
        </mesh>
        <mesh position={[0, 1.05, 11.42]}>
          <planeGeometry args={[2.8, 0.18]} />
          <meshStandardMaterial color="#f97316" emissive="#ef4444" emissiveIntensity={1.2} />
        </mesh>
        {/* Exhaust hood */}
        <mesh position={[0, 3.25, 11.0]} castShadow>
          <boxGeometry args={[4.0, 1.2, 1.4]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.8} roughness={0.25} />
        </mesh>

        {/* Front Hot Meals & Service Counter */}
        <mesh position={[0, 0.52, 13.1]} castShadow receiveShadow>
          <boxGeometry args={[7.2, 1.04, 1.15]} />
          <meshStandardMaterial color="#1e293b" roughness={0.5} metalness={0.35} />
        </mesh>
        <mesh position={[0, 1.07, 13.1]} receiveShadow>
          <boxGeometry args={[7.4, 0.08, 1.3]} />
          <meshStandardMaterial color="#e2e8f0" metalness={0.6} roughness={0.28} />
        </mesh>
        {/* Display pizza & meal plates */}
        {[-1.6, 0, 1.6].map((px, idx) => (
          <mesh key={px} position={[px, 1.15, 13.1]} rotation={[-Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.42, 0.42, 0.06, 14]} />
            <meshStandardMaterial color={idx === 1 ? '#f59e0b' : '#ef4444'} roughness={0.6} />
          </mesh>
        ))}

        {/* Chef 2 cooking/grilling behind counter */}
        <KitchenChef position={[0, 0, 12.35]} apronColor="#dc2626" mode="grill" phaseOffset={1.7} />
      </group>

      {/* Clear left & right showcase glass panes + mullions (open doorway gap in center) */}
      {[-7.35, 7.35].map((wx) => (
        <mesh key={wx} position={[wx, 2.25, frontZ - 1.05]}>
          <planeGeometry args={[10.1, 4.4]} />
          <meshStandardMaterial color="#bae6fd" roughness={0.08} metalness={0.25} transparent opacity={0.18} depthWrite={false} />
        </mesh>
      ))}
      {[-12.4, -7.4, -2.3, 2.3, 7.4, 12.4].map((mx) => (
        <mesh key={mx} position={[mx, 2.25, frontZ - 1.02]}>
          <boxGeometry args={[0.16, 4.45, 0.16]} />
          <meshStandardMaterial color="#2c3542" metalness={0.6} roughness={0.35} />
        </mesh>
      ))}

      {/* Glowing open doorway threshold */}
      <mesh position={[0, 2.1, frontZ - 1.04]}>
        <planeGeometry args={[4.4, 4.1]} />
        <meshStandardMaterial color="#fef08a" emissive="#f59e0b" emissiveIntensity={0.25} transparent opacity={0.14} depthWrite={false} />
      </mesh>

      {/* Welcoming Waiter right outside the front doorway */}
      <WelcomingWaiter position={[3.2, 0, frontZ - 0.3]} />
    </group>
  );
}
