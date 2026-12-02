import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { CityPlace } from '../config/cityPlaces';
import { SignBoard } from '../world/SignBoard';
import { KitchenChef } from '../world/PlazaFoodCourtScene';
import { Blocker, DOOR_WIDTH, RoundedBox, ROOM_HALF, RoomShell, type Opening, type WallSpec, } from './architecture';
import { CeilingPanel, LedWall, Pendant, Plant } from './furniture';
import { artTexture, cinemaAcousticWallTexture, rugTexture, screenTexture } from './surfaces';

const H = ROOM_HALF;
const ROOM_HEIGHT = 7.2;
const DOOR: Opening = {
    from: H - DOOR_WIDTH / 2,
    to: H + DOOR_WIDTH / 2,
    bottom: 0,
    top: 4.0,
    kind: 'door',
};
const SOUTH: WallSpec = {
    openings: [
        DOOR,
        { from: 2.2, to: 4.4, bottom: 1.1, top: 3.2, kind: 'window' },
        { from: H * 2 - 4.4, to: H * 2 - 2.2, bottom: 1.1, top: 3.2, kind: 'window' },
    ],
};

const GOLD = '#e6bd7a';
const BRASS = '#b3894f';
const VELVET = '#5c1630';
const PINK = '#ff2d95';
const CYAN = '#38bdf8';
const PURPLE = '#8b5cf6';

const DANCE = { x: 0, z: -4.6, tiles: 4, size: 1.72, gap: 0.12 };
const DANCE_SPAN = DANCE.tiles * (DANCE.size + DANCE.gap);

const FLOOR_Y = 0.018;

function slatMap(base = '#160f1e', rib = '#2b1a36') {
    return cinemaAcousticWallTexture(base, rib);
}

function NeonBar({ position, length, color, axis = 'x', thickness = 0.07, intensity = 2.4, }: {
    position: [number, number, number];
    length: number;
    color: string;
    axis?: 'x' | 'y' | 'z';
    thickness?: number;
    intensity?: number;
}) {
    const size: [number, number, number] = axis === 'y'
        ? [thickness, length, thickness]
        : axis === 'x'
            ? [length, thickness, thickness]
            : [thickness, thickness, length];
    const channel: [number, number, number] = axis === 'y'
        ? [thickness * 2.4, length + 0.1, thickness * 2.4]
        : axis === 'x'
            ? [length + 0.1, thickness * 2.4, thickness * 2.4]
            : [thickness * 2.4, thickness * 2.4, length + 0.1];
    return (<group position={position}>
      <mesh>
        <boxGeometry args={channel}/>
        <meshStandardMaterial color="#0a0810" roughness={0.55} metalness={0.35}/>
      </mesh>
      <mesh position={axis === 'x' ? [0, 0, thickness * 1.05] : axis === 'z' ? [thickness * 1.05, 0, 0] : [0, 0, 0]}>
        <boxGeometry args={size}/>
        <meshStandardMaterial color="#050308" emissive={color} emissiveIntensity={intensity} roughness={0.4}/>
      </mesh>
    </group>);
}

function Cove({ position, length, rotation = [0, 0, 0], color = GOLD, intensity = 2.2 }: {
    position: [number, number, number];
    length: number;
    rotation?: [number, number, number];
    color?: string;
    intensity?: number;
}) {
    return (<group position={position} rotation={rotation}>
      <mesh castShadow>
        <boxGeometry args={[length, 0.34, 0.3]}/>
        <meshStandardMaterial color="#0b0912" roughness={0.62} metalness={0.2}/>
      </mesh>
      <mesh position={[0, -0.19, 0.1]}>
        <boxGeometry args={[length - 0.2, 0.04, 0.06]}/>
        <meshStandardMaterial color="#050308" emissive={color} emissiveIntensity={intensity}/>
      </mesh>
      <mesh position={[0, 0.19, 0.02]}>
        <boxGeometry args={[length, 0.05, 0.34]}/>
        <meshStandardMaterial color={BRASS} metalness={0.85} roughness={0.28}/>
      </mesh>
    </group>);
}

function Sconce({ position, rotation = [0, 0, 0] }: {
    position: [number, number, number];
    rotation?: [number, number, number];
}) {
    return (<group position={position} rotation={rotation}>
      <mesh position={[0, 0, 0.02]} castShadow>
        <boxGeometry args={[0.34, 0.62, 0.08]}/>
        <meshStandardMaterial color="#241a14" metalness={0.7} roughness={0.32}/>
      </mesh>
      <mesh position={[0, 0.42, 0.14]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.09, 0.17, 0.34, 18, 1, true]}/>
        <meshStandardMaterial color="#f0d6a8" side={THREE.DoubleSide} emissive="#ffc987" emissiveIntensity={1.1} roughness={0.5}/>
      </mesh>
      <mesh position={[0, 0.34, 0.14]}>
        <sphereGeometry args={[0.07, 12, 10]}/>
        <meshStandardMaterial color="#000000" emissive="#ffd79a" emissiveIntensity={3.2}/>
      </mesh>
      <mesh position={[0, 0.22, 0.12]}>
        <cylinderGeometry args={[0.024, 0.024, 0.26, 8]}/>
        <meshStandardMaterial color={BRASS} metalness={0.9} roughness={0.22}/>
      </mesh>
    </group>);
}

function TableLamp({ position, color = '#ffcf92', light = true }: {
    position: [number, number, number];
    color?: string;
    light?: boolean;
}) {
    return (<group position={position}>
      <mesh position={[0, 0.02, 0]}>
        <cylinderGeometry args={[0.17, 0.2, 0.05, 20]}/>
        <meshStandardMaterial color={BRASS} metalness={0.9} roughness={0.25}/>
      </mesh>
      <mesh position={[0, 0.3, 0]} castShadow>
        <cylinderGeometry args={[0.022, 0.028, 0.6, 10]}/>
        <meshStandardMaterial color={BRASS} metalness={0.9} roughness={0.24}/>
      </mesh>
      <mesh position={[0, 0.66, 0]} rotation={[Math.PI, 0, 0]}>
        <cylinderGeometry args={[0.2, 0.28, 0.24, 22, 1, true]}/>
        <meshStandardMaterial color="#2a1018" side={THREE.DoubleSide} emissive={color} emissiveIntensity={0.5} roughness={0.6}/>
      </mesh>
      <mesh position={[0, 0.6, 0]}>
        <sphereGeometry args={[0.07, 12, 10]}/>
        <meshStandardMaterial color="#000000" emissive={color} emissiveIntensity={3}/>
      </mesh>
      {light && (<pointLight position={[0, 0.62, 0]} color={color} intensity={2.4} distance={4.6} decay={2}/>)}
    </group>);
}

function MountedSign({ text, subtext, position, rotation = [0, 0, 0], width, height, color = GOLD, bgColor = '#0c0912', depth = 0.14, emissiveIntensity = 0.9, }: {
    text: string;
    subtext?: string;
    position: [number, number, number];
    rotation?: [number, number, number];
    width: number;
    height: number;
    color?: string;
    bgColor?: string;
    depth?: number;
    emissiveIntensity?: number;
}) {
    const frame = 0.09;
    return (<group position={position} rotation={rotation}>
      <mesh position={[0, 0, -depth / 2]} castShadow receiveShadow>
        <boxGeometry args={[width + frame * 2, height + frame * 2, depth]}/>
        <meshStandardMaterial color="#1a121c" roughness={0.44} metalness={0.3}/>
      </mesh>
      {[
            [0, height / 2 + frame, 0, width + frame * 2, frame * 2],
            [0, -height / 2 - frame, 0, width + frame * 2, frame * 2],
            [-width / 2 - frame, 0, 0, frame * 2, height],
            [width / 2 + frame, 0, 0, frame * 2, height],
        ].map(([x, y, z, w, h], i) => (<mesh key={i} position={[x, y, z]} castShadow>
          <boxGeometry args={[w === 0 ? frame : w, h === 0 ? frame : h, depth + 0.03]}/>
          <meshStandardMaterial color={BRASS} metalness={0.88} roughness={0.26}/>
        </mesh>))}
      <mesh position={[0, height / 2 + frame * 1.6, depth * 0.28]}>
        <boxGeometry args={[width, 0.045, 0.05]}/>
        <meshStandardMaterial color="#050308" emissive={color} emissiveIntensity={2.4}/>
      </mesh>
      <SignBoard text={text} subtext={subtext} position={[0, 0, 0.012]} width={width} height={height} color={color} bgColor={bgColor} emissiveIntensity={emissiveIntensity}/>
    </group>);
}

function Stanchion({ x, z }: {
    x: number;
    z: number;
}) {
    return (<group position={[x, 0, z]}>
      <mesh position={[0, 0.03, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.19, 0.22, 0.06, 20]}/>
        <meshStandardMaterial color={BRASS} metalness={0.9} roughness={0.28}/>
      </mesh>
      <mesh position={[0, 0.5, 0]} castShadow>
        <cylinderGeometry args={[0.032, 0.04, 0.94, 12]}/>
        <meshStandardMaterial color={BRASS} metalness={0.92} roughness={0.22}/>
      </mesh>
      <mesh position={[0, 0.99, 0]}>
        <sphereGeometry args={[0.07, 14, 10]}/>
        <meshStandardMaterial color={BRASS} metalness={0.95} roughness={0.16}/>
      </mesh>
    </group>);
}

function VelvetRope({ a, b, sag = 0.34 }: {
    a: [number, number];
    b: [number, number];
    sag?: number;
}) {
    const geometry = useMemo(() => {
        const p0 = new THREE.Vector3(a[0], 0.92, a[1]);
        const p1 = new THREE.Vector3(b[0], 0.92, b[1]);
        const mid = p0.clone().add(p1).multiplyScalar(0.5);
        mid.y -= sag;
        return new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(p0, mid, p1), 20, 0.042, 8, false);
    }, [a, b, sag]);
    useEffect(() => () => geometry.dispose(), [geometry]);
    return (<mesh geometry={geometry} castShadow>
      <meshStandardMaterial color={VELVET} roughness={0.95}/>
    </mesh>);
}

function FramedArt({ position, rotation = [0, 0, 0], w = 1.5, h = 1.9, a = '#3b1230', b = '#0d1220', seed = 5, }: {
    position: [number, number, number];
    rotation?: [number, number, number];
    w?: number;
    h?: number;
    a?: string;
    b?: string;
    seed?: number;
}) {
    const art = useMemo(() => artTexture(a, b, seed), [a, b, seed]);
    return (<group position={position} rotation={rotation}>
      <mesh position={[0, 0, -0.035]} castShadow>
        <boxGeometry args={[w + 0.12, h + 0.12, 0.07]}/>
        <meshStandardMaterial color="#1b1510" metalness={0.5} roughness={0.4}/>
      </mesh>
      <mesh>
        <planeGeometry args={[w, h]}/>
        <meshStandardMaterial map={art} roughness={0.55} emissive="#ffffff" emissiveMap={art} emissiveIntensity={0.16}/>
      </mesh>
      <mesh position={[0, -h / 2 - 0.1, 0.02]}>
        <boxGeometry args={[w * 0.7, 0.03, 0.02]}/>
        <meshStandardMaterial color={BRASS} metalness={0.85} roughness={0.3}/>
      </mesh>
    </group>);
}

function VinylDisplay({ position, rotation = [0, 0, 0] }: {
    position: [number, number, number];
    rotation?: [number, number, number];
}) {
    return (<group position={position} rotation={rotation}>
      <mesh position={[0, 0, -0.03]} castShadow>
        <boxGeometry args={[2.5, 1.2, 0.08]}/>
        <meshStandardMaterial color="#171018" metalness={0.4} roughness={0.42}/>
      </mesh>
      {[-0.78, 0, 0.78].map((x, i) => (<group key={x} position={[x, 0, 0.02]}>
          <mesh rotation={[0, 0, 0]}>
            <cylinderGeometry args={[0.32, 0.32, 0.03, 28]}/>
            <meshStandardMaterial color="#0a0a0d" metalness={0.6} roughness={0.25}/>
          </mesh>
          <mesh position={[0, 0, 0.018]}>
            <cylinderGeometry args={[0.12, 0.12, 0.012, 20]}/>
            <meshStandardMaterial color={[PINK, CYAN, GOLD][i]} emissive={[PINK, CYAN, GOLD][i]} emissiveIntensity={0.35} roughness={0.5}/>
          </mesh>
          <mesh position={[0, 0, 0.035]}>
            <cylinderGeometry args={[0.012, 0.012, 0.02, 8]}/>
            <meshStandardMaterial color="#d7d7d7" metalness={0.9} roughness={0.2}/>
          </mesh>
        </group>))}
      <mesh position={[0, -0.55, 0.02]}>
        <boxGeometry args={[1.7, 0.03, 0.02]}/>
        <meshStandardMaterial color={BRASS} metalness={0.85} roughness={0.3}/>
      </mesh>
    </group>);
}

function Drapery({ position, rotation = [0, 0, 0], width = 3.4, height = 5.6, color = VELVET }: {
    position: [number, number, number];
    rotation?: [number, number, number];
    width?: number;
    height?: number;
    color?: string;
}) {
    const folds = Math.max(4, Math.round(width / 0.42));
    return (<group position={position} rotation={rotation}>
      <mesh position={[0, height / 2 + 0.08, 0]} castShadow>
        <boxGeometry args={[width + 0.3, 0.06, 0.1]}/>
        <meshStandardMaterial color={BRASS} metalness={0.9} roughness={0.25}/>
      </mesh>
      <mesh position={[0, height / 2, 0]}>
        <planeGeometry args={[width, height]}/>
        <meshStandardMaterial color={color} roughness={0.95} side={THREE.DoubleSide}/>
      </mesh>
      {Array.from({ length: folds }).map((_, i) => (<mesh key={i} position={[-width / 2 + 0.22 + (i * (width - 0.44)) / Math.max(1, folds - 1), height / 2, 0.07]} castShadow>
          <cylinderGeometry args={[0.1, 0.1, height, 10, 1, false]}/>
          <meshStandardMaterial color={i % 2 === 0 ? VELVET : '#4a1024'} roughness={0.98}/>
        </mesh>))}
      <mesh position={[0, height - 0.22, 0.1]} castShadow>
        <boxGeometry args={[width + 0.16, 0.3, 0.14]}/>
        <meshStandardMaterial color="#3a0d1d" roughness={0.95}/>
      </mesh>
      <mesh position={[0, 0.04, 0]}>
        <boxGeometry args={[width + 0.2, 0.08, 0.22]}/>
        <meshStandardMaterial color="#0c0910" roughness={0.7}/>
      </mesh>
    </group>);
}

function Planter({ x, z, scale = 1 }: {
    x: number;
    z: number;
    scale?: number;
}) {
    return (<group position={[x, 0, z]}>
      <mesh position={[0, 0.3 * scale, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.78 * scale, 0.6 * scale, 0.78 * scale]}/>
        <meshStandardMaterial color="#231a14" roughness={0.5} metalness={0.25}/>
      </mesh>
      <mesh position={[0, 0.6 * scale + 0.015, 0]}>
        <boxGeometry args={[0.84 * scale, 0.05 * scale, 0.84 * scale]}/>
        <meshStandardMaterial color={BRASS} metalness={0.85} roughness={0.3}/>
      </mesh>
      <Plant position={[0, 0.55 * scale, 0]} scale={0.8 * scale}/>
      <Blocker x={x} z={z} w={0.9 * scale} d={0.9 * scale}/>
    </group>);
}

function TuftedSofa({ w = 3.2, d = 1.06, color = VELVET, position = [0, 0, 0] as [number, number, number], rotation = [0, 0, 0] as [number, number, number], seam = GOLD, }: {
    w?: number;
    d?: number;
    color?: string;
    position?: [number, number, number];
    rotation?: [number, number, number];
    seam?: string;
}) {
    const tufts = useMemo(() => {
        const cols = Math.max(2, Math.round((w - 0.5) / 0.6));
        const rows = 2;
        const out: { x: number; y: number }[] = [];
        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
                out.push({ x: -w / 2 + 0.45 + (c * (w - 0.9)) / Math.max(1, cols - 1), y: 0.55 + r * 0.28 });
            }
        }
        return out;
    }, [w]);
    return (<group position={position} rotation={rotation}>
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[w * 1.08, d * 1.1]}/>
        <meshStandardMaterial color="#0a0710" roughness={0.9} transparent opacity={0.55}/>
      </mesh>
      <RoundedBox args={[w, 0.34, d]} radius={0.07} smoothness={4} position={[0, 0.31, 0]} castShadow receiveShadow>
        <meshStandardMaterial color={color} roughness={0.92}/>
      </RoundedBox>
      <RoundedBox args={[w, 0.78, 0.26]} radius={0.09} smoothness={4} position={[0, 0.72, -d / 2 + 0.13]} castShadow>
        <meshStandardMaterial color={color} roughness={0.95}/>
      </RoundedBox>
      <mesh position={[0, 0.34, -d / 2 + 0.27]}>
        <boxGeometry args={[w - 0.1, 0.03, 0.03]}/>
        <meshStandardMaterial color={seam} metalness={0.8} roughness={0.35}/>
      </mesh>
      {tufts.map((t, i) => (<mesh key={i} position={[t.x, t.y, -d / 2 + 0.27]}>
          <sphereGeometry args={[0.055, 10, 8]}/>
          <meshStandardMaterial color={seam} metalness={0.75} roughness={0.3}/>
        </mesh>))}
      {[-1, 0, 1].map((i) => (<RoundedBox key={`cush${i}`} args={[(w - 0.5) / 3 - 0.06, 0.46, 0.12]} radius={0.05} smoothness={4} position={[(i * (w - 0.5)) / 3, 0.72, -d / 2 + 0.34]} castShadow>
          <meshStandardMaterial color={color} roughness={0.96}/>
        </RoundedBox>))}
      {[-1, 1].map((s) => (<RoundedBox key={s} args={[0.26, 0.56, d]} radius={0.08} smoothness={4} position={[s * (w / 2 - 0.13), 0.5, 0]} castShadow>
          <meshStandardMaterial color={color} roughness={0.95}/>
        </RoundedBox>))}
      {[-1, 1].map((s) => (<mesh key={`pillow${s}`} position={[s * (w / 2 - 0.62), 0.6, -0.08]} rotation={[0.2, s * 0.3, 0]} castShadow>
          <boxGeometry args={[0.44, 0.42, 0.16]}/>
          <meshStandardMaterial color="#8a2340" roughness={0.95}/>
        </mesh>))}
      {[-1, 1].map((s) => (<mesh key={`leg${s}`} position={[s * (w / 2 - 0.22), 0.07, d / 2 - 0.18]}>
          <boxGeometry args={[0.07, 0.14, 0.07]}/>
          <meshStandardMaterial color={BRASS} metalness={0.9} roughness={0.25}/>
        </mesh>))}
      <Blocker x={position[0]} z={position[2]} w={rotation[1] === 0 ? w : d} d={rotation[1] === 0 ? d : w}/>
    </group>);
}

function CocktailTable({ x, z, r = 0.6, height = 0.46, top = '#1c1320', bottle = false, }: {
    x: number;
    z: number;
    r?: number;
    height?: number;
    top?: string;
    bottle?: boolean;
}) {
    return (<group position={[x, 0, z]}>
      <mesh position={[0, 0.03, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[r * 0.55, r * 0.62, 0.06, 24]}/>
        <meshStandardMaterial color={BRASS} metalness={0.9} roughness={0.28}/>
      </mesh>
      <mesh position={[0, height / 2, 0]} castShadow>
        <cylinderGeometry args={[0.06, 0.08, height, 14]}/>
        <meshStandardMaterial color={BRASS} metalness={0.9} roughness={0.22}/>
      </mesh>
      <mesh position={[0, height + 0.03, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[r, r, 0.06, 28]}/>
        <meshStandardMaterial color={top} roughness={0.28} metalness={0.25}/>
      </mesh>
      <mesh position={[0, height + 0.065, 0]}>
        <cylinderGeometry args={[r * 0.95, r * 0.95, 0.012, 28]}/>
        <meshStandardMaterial color={BRASS} metalness={0.85} roughness={0.3}/>
      </mesh>
      <mesh position={[0.16, height + 0.1, 0.1]} rotation={[-Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.07, 0.07, 0.01, 16]}/>
        <meshStandardMaterial color="#c1a37a" roughness={0.85}/>
      </mesh>
      <mesh position={[-0.14, height + 0.11, -0.08]}>
        <cylinderGeometry args={[0.035, 0.028, 0.12, 10]}/>
        <meshStandardMaterial color="#f6e8c8" transparent opacity={0.7} roughness={0.2} metalness={0.1}/>
      </mesh>
      {bottle && (<IceBucket position={[0.02, height + 0.06, 0]}/>)}
      <Blocker x={x} z={z} w={r * 1.7} d={r * 1.7}/>
    </group>);
}

function IceBucket({ position }: {
    position: [number, number, number];
}) {
    return (<group position={position}>
      <mesh position={[0, 0.14, 0]} castShadow>
        <cylinderGeometry args={[0.19, 0.15, 0.28, 20, 1, true]}/>
        <meshStandardMaterial color="#b9c2cc" metalness={0.92} roughness={0.18} side={THREE.DoubleSide}/>
      </mesh>
      <mesh position={[0, 0.29, 0]}>
        <cylinderGeometry args={[0.19, 0.19, 0.02, 20]}/>
        <meshStandardMaterial color={BRASS} metalness={0.9} roughness={0.22}/>
      </mesh>
      {[-0.06, 0.07].map((x, i) => (<mesh key={x} position={[x, 0.28, i === 0 ? -0.04 : 0.05]} castShadow>
          <cylinderGeometry args={[0.045, 0.05, 0.22, 10]}/>
          <meshStandardMaterial color="#0d3b2e" roughness={0.2} metalness={0.4} emissive="#0f5138" emissiveIntensity={0.25}/>
        </mesh>))}
    </group>);
}

function SpeakerStack({ x, z, color = CYAN }: {
    x: number;
    z: number;
    color?: string;
}) {
    const grille = useMemo(() => slatMap('#0a0a0f', '#17171f'), []);
    return (<group position={[x, 0, z]}>
      <mesh position={[0, 0.6, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.08, 1.2, 1.0]}/>
        <meshStandardMaterial color="#0d0d13" roughness={0.55} metalness={0.25}/>
      </mesh>
      <mesh position={[0, 1.55, 0]} castShadow>
        <boxGeometry args={[0.98, 0.82, 0.92]}/>
        <meshStandardMaterial color="#101018" roughness={0.5} metalness={0.3}/>
      </mesh>
      <mesh position={[0, 2.06, 0]} castShadow>
        <boxGeometry args={[0.72, 0.26, 0.62]}/>
        <meshStandardMaterial color="#14141c" roughness={0.45} metalness={0.4}/>
      </mesh>
      <mesh position={[0, 0.6, 0.505]}>
        <planeGeometry args={[0.94, 1.0]}/>
        <meshStandardMaterial map={grille} roughness={0.85}/>
      </mesh>
      <mesh position={[0, 1.55, 0.465]}>
        <planeGeometry args={[0.84, 0.68]}/>
        <meshStandardMaterial map={grille} roughness={0.85}/>
      </mesh>
      <mesh position={[0, 0.02, 0.52]}>
        <boxGeometry args={[1.0, 0.04, 0.05]}/>
        <meshStandardMaterial color="#050308" emissive={color} emissiveIntensity={2.2}/>
      </mesh>
      <mesh position={[0, 1.12, 0.52]}>
        <boxGeometry args={[0.8, 0.03, 0.03]}/>
        <meshStandardMaterial color="#050308" emissive={color} emissiveIntensity={1.4}/>
      </mesh>
      <Blocker x={x} z={z} w={1.3} d={1.25}/>
    </group>);
}

function DanceFloor() {
    const mats = useMemo(() => [
        new THREE.MeshStandardMaterial({ color: '#0d0812', emissive: PINK, emissiveIntensity: 0.3, roughness: 0.16, metalness: 0.55 }),
        new THREE.MeshStandardMaterial({ color: '#0d0812', emissive: CYAN, emissiveIntensity: 0.24, roughness: 0.16, metalness: 0.55 }),
        new THREE.MeshStandardMaterial({ color: '#0d0812', emissive: PURPLE, emissiveIntensity: 0.3, roughness: 0.16, metalness: 0.55 }),
    ], []);
    useEffect(() => () => mats.forEach((m) => m.dispose()), [mats]);
    useFrame((state) => {
        const t = state.clock.elapsedTime;
        mats[0].emissiveIntensity = 0.26 + Math.sin(t * 2.1) * 0.14;
        mats[1].emissiveIntensity = 0.2 + Math.sin(t * 1.6 + 2.1) * 0.12;
        mats[2].emissiveIntensity = 0.24 + Math.sin(t * 2.6 + 4.2) * 0.13;
    });
    const pitch = DANCE.size + DANCE.gap;
    const tiles: { x: number; z: number; mat: number }[] = [];
    for (let row = 0; row < DANCE.tiles; row++) {
        for (let col = 0; col < DANCE.tiles; col++) {
            tiles.push({
                x: DANCE.x - ((DANCE.tiles - 1) * pitch) / 2 + col * pitch,
                z: DANCE.z - ((DANCE.tiles - 1) * pitch) / 2 + row * pitch,
                mat: (row * 2 + col * 3) % 3,
            });
        }
    }
    const half = DANCE_SPAN / 2;
    return (<group>
      <mesh position={[DANCE.x, FLOOR_Y, DANCE.z]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[DANCE_SPAN + 1.0, DANCE_SPAN + 1.0]}/>
        <meshStandardMaterial color="#08060d" roughness={0.3} metalness={0.45}/>
      </mesh>
      {[[DANCE.x, DANCE.z - half - 0.52], [DANCE.x, DANCE.z + half + 0.52]].map(([x, z], i) => (<mesh key={`edge-z${i}`} position={[x, FLOOR_Y + 0.006, z]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[DANCE_SPAN + 1.2, 0.12]}/>
          <meshStandardMaterial color={BRASS} metalness={0.9} roughness={0.24}/>
        </mesh>))}
      {[[DANCE.x - half - 0.52, DANCE.z], [DANCE.x + half + 0.52, DANCE.z]].map(([x, z], i) => (<mesh key={`edge-x${i}`} position={[x, FLOOR_Y + 0.006, z]} rotation={[-Math.PI / 2, 0, Math.PI / 2]}>
          <planeGeometry args={[DANCE_SPAN + 1.2, 0.12]}/>
          <meshStandardMaterial color={BRASS} metalness={0.9} roughness={0.24}/>
        </mesh>))}
      {tiles.map((tile, i) => (<mesh key={i} position={[tile.x, FLOOR_Y + 0.012, tile.z]} rotation={[-Math.PI / 2, 0, 0]} material={mats[tile.mat]} receiveShadow>
          <planeGeometry args={[DANCE.size, DANCE.size]}/>
        </mesh>))}
      <NeonBar position={[DANCE.x, 0.05, DANCE.z - half - 0.1]} length={DANCE_SPAN + 0.6} color={PINK} axis="x" intensity={1.2}/>
      <NeonBar position={[DANCE.x, 0.05, DANCE.z + half + 0.1]} length={DANCE_SPAN + 0.6} color={PINK} axis="x" intensity={1.2}/>
      <NeonBar position={[DANCE.x - half - 0.1, 0.05, DANCE.z]} length={DANCE_SPAN + 0.6} color={CYAN} axis="z" intensity={1.2}/>
      <NeonBar position={[DANCE.x + half + 0.1, 0.05, DANCE.z]} length={DANCE_SPAN + 0.6} color={CYAN} axis="z" intensity={1.2}/>
    </group>);
}

function DiscoBall({ position }: {
    position: [number, number, number];
}) {
    const ballRef = useRef<THREE.Mesh>(null);
    useFrame((state) => {
        if (ballRef.current) {
            ballRef.current.rotation.y = state.clock.elapsedTime * 0.5;
            ballRef.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.22) * 0.12;
        }
    });
    return (<group position={position}>
      <mesh position={[0, 0.42, 0]}>
        <cylinderGeometry args={[0.012, 0.012, 0.84, 6]}/>
        <meshStandardMaterial color="#b8c0c8" metalness={0.9} roughness={0.3}/>
      </mesh>
      <mesh position={[0, 0.86, 0]}>
        <cylinderGeometry args={[0.14, 0.14, 0.1, 14]}/>
        <meshStandardMaterial color="#15151b" metalness={0.7} roughness={0.4}/>
      </mesh>
      <mesh ref={ballRef} castShadow>
        <icosahedronGeometry args={[0.46, 2]}/>
        <meshStandardMaterial color="#dbe6f2" metalness={1} roughness={0.06} envMapIntensity={2.2} flatShading/>
      </mesh>
      <mesh position={[0, -0.48, 0]}>
        <sphereGeometry args={[0.05, 10, 8]}/>
        <meshStandardMaterial color={GOLD} metalness={0.9} roughness={0.2}/>
      </mesh>
      <pointLight position={[0, 0, 0]} color="#f7e7ff" intensity={5.5} distance={10} decay={2}/>
    </group>);
}

function MovingHead({ x, z, y, color, phase = 0 }: {
    x: number;
    z: number;
    y: number;
    color: string;
    phase?: number;
}) {
    const group = useRef<THREE.Group>(null);
    useFrame((state) => {
        const t = state.clock.elapsedTime;
        if (group.current) {
            group.current.rotation.z = Math.sin(t * 0.6 + phase) * 0.22;
            group.current.rotation.x = Math.cos(t * 0.48 + phase) * 0.18;
        }
    });
    return (<group position={[x, y, z]}>
      <mesh position={[0, -0.06, 0]}>
        <boxGeometry args={[0.3, 0.06, 0.3]}/>
        <meshStandardMaterial color="#20222a" metalness={0.8} roughness={0.35}/>
      </mesh>
      <group ref={group} position={[0, -0.22, 0]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.12, 0.12, 0.2, 14]}/>
          <meshStandardMaterial color="#1b1b22" metalness={0.75} roughness={0.32}/>
        </mesh>
        <mesh position={[0, -0.11, 0]}>
          <cylinderGeometry args={[0.085, 0.085, 0.03, 16]}/>
          <meshStandardMaterial color="#050308" emissive={color} emissiveIntensity={3}/>
        </mesh>
        <mesh position={[0, -2.55, 0]} rotation={[Math.PI, 0, 0]}>
          <coneGeometry args={[1.5, 5.0, 16, 1, true]}/>
          <meshBasicMaterial color={color} transparent opacity={0.032} depthWrite={false} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} fog={false}/>
        </mesh>
      </group>
    </group>);
}

function Truss({ z, y = 6.15 }: {
    z: number;
    y?: number;
}) {
    const rails = [0.24, -0.24];
    const bays = 11;
    return (<group position={[0, y, z]}>
      {rails.map((dy) => (<mesh key={dy} position={[0, dy, 0]} castShadow>
          <boxGeometry args={[9.4, 0.08, 0.08]}/>
          <meshStandardMaterial color="#2b2e36" metalness={0.82} roughness={0.34}/>
        </mesh>))}
      {Array.from({ length: bays }).map((_, i) => (<mesh key={i} position={[-4.4 + (i * 8.8) / (bays - 1), 0, 0]} rotation={[0, 0, i % 2 === 0 ? 0.82 : -0.82]}>
          <boxGeometry args={[0.05, 0.05, 0.62]}/>
          <meshStandardMaterial color="#34373f" metalness={0.8} roughness={0.36}/>
        </mesh>))}
      {[-4.7, 4.7].map((x) => (<mesh key={`cap${x}`} position={[x, 0, 0]}>
          <boxGeometry args={[0.1, 0.7, 0.1]}/>
          <meshStandardMaterial color="#22242b" metalness={0.8} roughness={0.35}/>
        </mesh>))}
      {[-3.4, 0, 3.4].map((x) => (<mesh key={`hang${x}`} position={[x, (ROOM_HEIGHT - y) / 2 + 0.12, 0]}>
          <cylinderGeometry args={[0.018, 0.018, ROOM_HEIGHT - y, 6]}/>
          <meshStandardMaterial color="#8f959d" metalness={0.85} roughness={0.3}/>
        </mesh>))}
    </group>);
}

function DjStage() {
    const led = useMemo(() => screenTexture('brand', PINK, 21), []);
    const deckScreen = useMemo(() => screenTexture('chart', CYAN, 12), []);
    return (<group>
      <mesh position={[0, 0.24, -12.4]} castShadow receiveShadow>
        <boxGeometry args={[11.2, 0.48, 3.3]}/>
        <meshStandardMaterial color="#120d1c" roughness={0.55} metalness={0.3}/>
      </mesh>
      <mesh position={[0, 0.46, -10.74]}>
        <boxGeometry args={[11.2, 0.06, 0.06]}/>
        <meshStandardMaterial color="#050308" emissive={PINK} emissiveIntensity={2.2}/>
      </mesh>
      <mesh position={[0, 0.22, -10.73]}>
        <boxGeometry args={[11.2, 0.02, 0.02]}/>
        <meshStandardMaterial color={BRASS} metalness={0.9} roughness={0.3}/>
      </mesh>

      <mesh position={[0, 0.98, -12.5]} castShadow>
        <boxGeometry args={[5.2, 1.0, 1.0]}/>
        <meshStandardMaterial color="#1a1220" roughness={0.42} metalness={0.3}/>
      </mesh>
      <mesh position={[0, 1.5, -12.02]}>
        <boxGeometry args={[5.24, 0.05, 0.06]}/>
        <meshStandardMaterial color="#050308" emissive={GOLD} emissiveIntensity={1.8}/>
      </mesh>

      {[-1.35, 1.35].map((x) => (<group key={x} position={[x, 1.5, -12.4]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.4, 0.4, 0.1, 26]}/>
            <meshStandardMaterial color="#0a0a0d" metalness={0.85} roughness={0.24}/>
          </mesh>
          <mesh position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.25, 0.25, 0.02, 24]}/>
            <meshStandardMaterial color="#000000" emissive={CYAN} emissiveIntensity={1.5}/>
          </mesh>
        </group>))}

      <mesh position={[0, 1.54, -12.4]} castShadow>
        <boxGeometry args={[1.0, 0.14, 0.75]}/>
        <meshStandardMaterial color="#101017" metalness={0.7} roughness={0.32}/>
      </mesh>
      {[-0.25, -0.09, 0.09, 0.25].map((o, i) => (<mesh key={o} position={[o, 1.64, -12.5]}>
          <boxGeometry args={[0.05, 0.02, 0.3]}/>
          <meshStandardMaterial color="#000000" emissive={i % 2 === 0 ? PINK : CYAN} emissiveIntensity={2}/>
        </mesh>))}
      <mesh position={[1.05, 1.62, -12.35]} rotation={[0, -0.3, 0]}>
        <planeGeometry args={[0.62, 0.4]}/>
        <meshStandardMaterial color="#000" emissive="#fff" emissiveMap={deckScreen} emissiveIntensity={1.1}/>
      </mesh>
      <mesh position={[-1.05, 1.62, -12.35]} rotation={[0, 0.3, 0]}>
        <planeGeometry args={[0.62, 0.4]}/>
        <meshStandardMaterial color="#000" emissive="#fff" emissiveMap={led} emissiveIntensity={0.5}/>
      </mesh>

      <mesh position={[0, 3.6, -13.52]}>
        <boxGeometry args={[11.9, 4.5, 0.16]}/>
        <meshStandardMaterial color="#0a0810" roughness={0.55} metalness={0.35}/>
      </mesh>
      <LedWall w={11.4} h={4.0} texture={led} position={[0, 3.6, -13.42]} intensity={0.55}/>
      <MountedSign text="MIDNIGHT LOUNGE" position={[0, 6.0, -13.34]} width={8.4} height={0.72} color={GOLD} depth={0.1}/>
      <NeonBar position={[0, 5.95, -13.5]} length={12.0} color={CYAN} axis="x" intensity={1.6}/>

      <SpeakerStack x={-5.9} z={-11.9} color={PINK}/>
      <SpeakerStack x={5.9} z={-11.9} color={CYAN}/>

      <MountedSign text="LIVE DJ · EVERY NIGHT" position={[0, 0.68, -10.72]} width={6.2} height={0.52} color={CYAN} depth={0.1} emissiveIntensity={1.0}/>

      <mesh position={[0, 0.55, -13.0]} castShadow>
        <boxGeometry args={[6.2, 0.9, 0.5]}/>
        <meshStandardMaterial color="#0c0b12" roughness={0.5} metalness={0.35}/>
      </mesh>
      <mesh position={[0, 0.98, -12.8]}>
        <boxGeometry args={[6.2, 0.03, 0.1]}/>
        <meshStandardMaterial color="#050308" emissive={PURPLE} emissiveIntensity={1.6}/>
      </mesh>

      <Blocker x={0} z={-12.4} w={11.4} d={3.5}/>
      <Blocker x={-5.9} z={-11.9} w={1.4} d={1.3}/>
      <Blocker x={5.9} z={-11.9} w={1.4} d={1.3}/>
    </group>);
}

function BarShelving() {
    const SHELVES = [1.44, 2.12, 2.8, 3.48];
    const bottles = useMemo(() => {
        const palette = [PINK, CYAN, GOLD, PURPLE, '#f9a8d4', '#67e8f9', '#fca5a5'];
        const out: { z: number; y: number; h: number; color: string }[] = [];
        SHELVES.forEach((shelfY, si) => {
            const count = 13;
            for (let i = 0; i < count; i++) {
                const z = -4.6 + i * 0.84 + (si % 2) * 0.16;
                out.push({
                    z,
                    y: shelfY + 0.045,
                    h: 0.36 + ((i + si) % 4) * 0.055,
                    color: palette[(i + si * 2) % palette.length],
                });
            }
        });
        return out;
    }, []);
    const glassRows = useMemo(() => {
        const out: { z: number; y: number }[] = [];
        for (let i = 0; i < 26; i++)
            out.push({ z: -4.4 + i * 0.4, y: i % 2 === 0 ? 2.12 : 2.8 });
        return out;
    }, []);
    return (<group>
      <mesh position={[13.7, 2.9, 1.0]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[10.8, 5.0]}/>
        <meshStandardMaterial color="#0b0810" metalness={0.75} roughness={0.22} envMapIntensity={1.1}/>
      </mesh>
      {SHELVES.map((y) => (<group key={y}>
          <mesh position={[13.32, y, 1.0]} castShadow>
            <boxGeometry args={[0.5, 0.06, 10.6]}/>
            <meshStandardMaterial color="#241a12" roughness={0.5} metalness={0.22}/>
          </mesh>
          <mesh position={[13.32, y - 0.038, 0.9]}>
            <boxGeometry args={[0.34, 0.008, 9.8]}/>
            <meshStandardMaterial color="#050308" emissive="#ffb168" emissiveIntensity={2.6}/>
          </mesh>
          <mesh position={[13.1, y - 0.05, 1.0]}>
            <boxGeometry args={[0.05, 0.02, 10.2]}/>
            <meshStandardMaterial color="#050308" emissive="#ffc27a" emissiveIntensity={1.7}/>
          </mesh>
        </group>))}
      <mesh position={[13.62, 2.62, 1.0]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[10.4, 3.9]}/>
        <meshStandardMaterial color="#1d130f" emissive="#3a1c0c" emissiveIntensity={0.5} roughness={0.6} metalness={0.15}/>
      </mesh>
      {[-4.9, -2.4, 0.1, 2.6, 5.1].map((z) => (<mesh key={z} position={[13.5, 2.5, z]} castShadow>
          <boxGeometry args={[0.42, 4.4, 0.05]}/>
          <meshStandardMaterial color={BRASS} metalness={0.8} roughness={0.3}/>
        </mesh>))}
      {bottles.map((b, i) => (<group key={i} position={[13.22, b.y + b.h / 2, b.z]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.062, 0.07, b.h, 12]}/>
            <meshStandardMaterial color={b.color} transparent opacity={0.66} roughness={0.12} metalness={0.35} emissive={b.color} emissiveIntensity={0.22}/>
          </mesh>
          <mesh position={[0, b.h * 0.5 + 0.05, 0]}>
            <cylinderGeometry args={[0.018, 0.024, 0.09, 8]}/>
            <meshStandardMaterial color="#111" roughness={0.5}/>
          </mesh>
        </group>))}
      {glassRows.map((g, i) => (<mesh key={`g${i}`} position={[13.16, g.y + 0.11, g.z]} castShadow>
          <cylinderGeometry args={[0.036, 0.03, 0.14, 10, 1, true]}/>
          <meshStandardMaterial color="#dbeafe" transparent opacity={0.42} roughness={0.08} metalness={0.2} side={THREE.DoubleSide}/>
        </mesh>))}
      <mesh position={[12.95, 0.5, 1.0]} castShadow receiveShadow>
        <boxGeometry args={[0.9, 1.0, 10.4]}/>
        <meshStandardMaterial color="#191019" roughness={0.45} metalness={0.25}/>
      </mesh>
      <mesh position={[12.95, 1.03, 1.0]} castShadow>
        <boxGeometry args={[1.0, 0.05, 10.5]}/>
        <meshStandardMaterial color="#d9d2c4" roughness={0.35} metalness={0.15}/>
      </mesh>
      {[-4.2, -2.6, -1.0, 0.6, 2.2, 3.8, 5.4].map((z) => (<mesh key={`h${z}`} position={[12.48, 0.55, z]} castShadow>
          <boxGeometry args={[0.05, 0.34, 0.05]}/>
          <meshStandardMaterial color={BRASS} metalness={0.9} roughness={0.28}/>
        </mesh>))}
      <mesh position={[12.9, 1.07, 1.0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.03, 0.03, 9.6, 8]}/>
        <meshStandardMaterial color={BRASS} metalness={0.9} roughness={0.25}/>
      </mesh>
      <MountedSign text="MIDNIGHT LOUNGE" subtext="SIGNATURE COCKTAILS · BOTTLE SERVICE" position={[13.68, 5.35, 1.0]} rotation={[0, -Math.PI / 2, 0]} width={7.4} height={1.05} color={GOLD}/>
    </group>);
}

function Stool({ x, z }: {
    x: number;
    z: number;
}) {
    return (<group position={[x, 0, z]}>
      <mesh position={[0, 0.02, 0]}>
        <cylinderGeometry args={[0.22, 0.25, 0.04, 18]}/>
        <meshStandardMaterial color={BRASS} metalness={0.9} roughness={0.3}/>
      </mesh>
      <mesh position={[0, 0.42, 0]} castShadow>
        <cylinderGeometry args={[0.035, 0.045, 0.8, 10]}/>
        <meshStandardMaterial color="#2a2222" metalness={0.75} roughness={0.32}/>
      </mesh>
      <mesh position={[0, 0.28, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.18, 0.014, 8, 20]}/>
        <meshStandardMaterial color={BRASS} metalness={0.9} roughness={0.24}/>
      </mesh>
      <mesh position={[0, 0.85, 0]} castShadow>
        <cylinderGeometry args={[0.23, 0.21, 0.1, 20]}/>
        <meshStandardMaterial color="#5d1a2c" roughness={0.88}/>
      </mesh>
      <Blocker x={x} z={z} w={0.55} d={0.55}/>
    </group>);
}

function BarZone() {
    const ribs = Array.from({ length: 28 });
    return (<group>
      <mesh position={[10.5, 0.56, 1.0]} castShadow receiveShadow>
        <boxGeometry args={[1.15, 1.06, 10.5]}/>
        <meshStandardMaterial color="#221421" roughness={0.45} metalness={0.2}/>
      </mesh>
      {ribs.map((_, i) => (<mesh key={i} position={[9.9, 0.56, -4.05 + i * 0.372]} castShadow>
          <boxGeometry args={[0.06, 0.9, 0.11]}/>
          <meshStandardMaterial color="#2c1a26" roughness={0.4} metalness={0.25}/>
        </mesh>))}
      <mesh position={[10.5, 1.12, 1.0]} castShadow receiveShadow>
        <boxGeometry args={[1.32, 0.09, 10.6]}/>
        <meshStandardMaterial color="#e8cfa2" roughness={0.22} metalness={0.18}/>
      </mesh>
      <mesh position={[9.86, 1.12, 1.0]}>
        <boxGeometry args={[0.05, 0.1, 10.6]}/>
        <meshStandardMaterial color={BRASS} metalness={0.9} roughness={0.22}/>
      </mesh>
      <mesh position={[9.86, 0.2, 1.0]}>
        <boxGeometry args={[0.03, 0.03, 10.2]}/>
        <meshStandardMaterial color="#050308" emissive="#ffbc72" emissiveIntensity={2.4}/>
      </mesh>
      <mesh position={[9.72, 0.18, 1.0]} castShadow>
        <cylinderGeometry args={[0.035, 0.035, 9.8, 10]}/>
        <meshStandardMaterial color={BRASS} metalness={0.92} roughness={0.2}/>
      </mesh>
      <mesh position={[10.5, 0.02, 1.0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.9, 10.8]}/>
        <meshStandardMaterial color="#0a070e" roughness={0.85} transparent opacity={0.7}/>
      </mesh>
      <Blocker x={10.5} z={1.0} w={1.4} d={10.8}/>

      <BarShelving />

      {[-3.0, -1.0, 1.0, 3.0, 5.0].map((z) => (<Stool key={z} x={9.0} z={z}/>))}

      {[-2.6, 1.0, 4.6].map((z) => (<Pendant key={z} x={10.4} z={z} y={3.45} ceiling={ROOM_HEIGHT} color="#ffd9a0" shade="#160d18"/>))}

      {[
            [10.9, 1.2, -2.2], [10.9, 1.2, -0.4], [10.9, 1.2, 2.4],
        ].map(([x, y, z], i) => (<mesh key={i} position={[x, y, z]}>
          <cylinderGeometry args={[0.045, 0.05, 0.24, 10]}/>
          <meshStandardMaterial color={i % 2 === 0 ? '#1b5c3f' : '#7a2b3a'} roughness={0.2} metalness={0.3} transparent opacity={0.8}/>
        </mesh>))}
      {[[10.72, 1.2, -1.0], [10.72, 1.2, 1.8], [10.72, 1.2, 3.4]].map(([x, y, z], i) => (<mesh key={`glass${i}`} position={[x, y, z]}>
          <cylinderGeometry args={[0.04, 0.032, 0.12, 10, 1, true]}/>
          <meshStandardMaterial color="#e2f1ff" transparent opacity={0.4} roughness={0.08} metalness={0.15} side={THREE.DoubleSide}/>
        </mesh>))}
      <mesh position={[10.85, 1.24, 0.6]} rotation={[0, 0.6, 0]}>
        <cylinderGeometry args={[0.055, 0.07, 0.24, 12]}/>
        <meshStandardMaterial color="#cbd5e1" metalness={0.9} roughness={0.22}/>
      </mesh>

      <mesh position={[12.4, 0.01, -1.9]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.0, 2.2]}/>
        <meshStandardMaterial color="#0c0a10" roughness={1}/>
      </mesh>

      <KitchenChef position={[12.45, 0.02, 3.3]} shirtColor="#141018" apronColor={BRASS} mode="knead" phaseOffset={1.2}/>

      <group position={[10.35, 3.5, 5.0]} rotation={[0, -Math.PI / 2, 0]}>
        <MountedSign text="HAPPY HOUR · 8 – 10 PM" position={[0, 0, 0]} width={3.4} height={0.56} color={PINK} depth={0.12} emissiveIntensity={1.0}/>
        {[-1.2, 1.2].map((x) => (<mesh key={x} position={[x, 1.75, -0.06]}>
            <cylinderGeometry args={[0.02, 0.02, 3.4, 8]}/>
            <meshStandardMaterial color={BRASS} metalness={0.9} roughness={0.3}/>
          </mesh>))}
      </group>

      <pointLight position={[10.4, 3.0, 1.0]} color="#ffb774" intensity={5.5} distance={12} decay={2}/>
      <pointLight position={[10.6, 3.4, 4.4]} color="#ffc98f" intensity={3.4} distance={8} decay={2}/>
    </group>);
}

function VipBooth({ x, z, offset }: {
    x: number;
    z: number;
    offset: 1 | -1;
}) {
    return (<group>
      <TuftedSofa position={[x, 0, z]} rotation={[0, Math.PI / 2, 0]} w={3.5} color={VELVET}/>
      <TuftedSofa position={[x + 1.55, 0, z - offset * 1.65]} rotation={[0, offset === 1 ? 0 : Math.PI, 0]} w={2.2} color="#511528"/>
      <CocktailTable x={x + 1.7} z={z} r={0.62} bottle/>
      <mesh position={[x + 1.7, 0.02, z]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[3.2, 3.6]}/>
        <meshStandardMaterial color="#150a18" roughness={0.92}/>
      </mesh>
      <mesh position={[x + 2.35, 0.02, z - offset * 1.65]}>
        <boxGeometry args={[0.5, 0.5, 0.5]}/>
        <meshStandardMaterial color="#1a1020" roughness={0.7}/>
      </mesh>
    </group>);
}

function VipZone() {
    const rug = useMemo(() => rugTexture('#1a0b22', '#8b5cf6', 14), []);
    const rugMat = useMemo(() => new THREE.MeshStandardMaterial({ map: rug, roughness: 0.95 }), [rug]);
    useEffect(() => () => rugMat.dispose(), [rugMat]);
    const posts: [number, number][] = [[-7.55, 1.3], [-7.55, 4.4], [-7.55, 6.0], [-7.55, 8.2], [-7.55, 11.2]];
    return (<group>
      <mesh position={[-10.6, 0.014, 6.2]} rotation={[-Math.PI / 2, 0, 0]} material={rugMat}>
        <planeGeometry args={[6.4, 9.6]}/>
      </mesh>
      <VipBooth x={-12.9} z={3.4} offset={1}/>
      <VipBooth x={-12.9} z={9.0} offset={-1}/>

      <TableLamp position={[-9.55, 0.0, 3.4]}/>
      <TableLamp position={[-9.55, 0.0, 9.0]}/>
      <Blocker x={-9.55} z={3.4} w={0.5} d={0.5}/>
      <Blocker x={-9.55} z={9.0} w={0.5} d={0.5}/>

      {posts.map(([px, pz]) => (<Stanchion key={`${px}-${pz}`} x={px} z={pz}/>))}
      <VelvetRope a={[-7.55, 1.3]} b={[-7.55, 4.4]}/>
      <VelvetRope a={[-7.55, 4.4]} b={[-7.55, 6.0]}/>
      <VelvetRope a={[-7.55, 8.2]} b={[-7.55, 11.2]}/>

      <mesh position={[-7.62, 1.1, 1.35]}>
        <boxGeometry args={[0.04, 2.2, 1.7]}/>
        <meshStandardMaterial color="#0a1418" transparent opacity={0.55} roughness={0.4} metalness={0.1} depthWrite={false}/>
      </mesh>
      <mesh position={[-7.62, 0.04, 1.35]}>
        <boxGeometry args={[0.1, 0.08, 1.8]}/>
        <meshStandardMaterial color={BRASS} metalness={0.85} roughness={0.3}/>
      </mesh>
      <mesh position={[-7.62, 2.22, 1.35]}>
        <boxGeometry args={[0.09, 0.06, 1.8]}/>
        <meshStandardMaterial color={BRASS} metalness={0.9} roughness={0.25}/>
      </mesh>
      <mesh position={[-7.62, 1.1, 11.05]}>
        <boxGeometry args={[0.04, 2.2, 1.7]}/>
        <meshStandardMaterial color="#0a1418" transparent opacity={0.62} roughness={0.38} metalness={0.12} depthWrite={false}/>
      </mesh>
      <mesh position={[-7.62, 0.04, 11.05]}>
        <boxGeometry args={[0.1, 0.08, 1.8]}/>
        <meshStandardMaterial color={BRASS} metalness={0.85} roughness={0.3}/>
      </mesh>
      <mesh position={[-7.62, 2.22, 11.05]}>
        <boxGeometry args={[0.09, 0.06, 1.8]}/>
        <meshStandardMaterial color={BRASS} metalness={0.9} roughness={0.25}/>
      </mesh>

      <MountedSign text="VIP" subtext="BOTTLE SERVICE" position={[-13.66, 4.6, 6.2]} rotation={[0, Math.PI / 2, 0]} width={2.6} height={0.78} color={GOLD} depth={0.12}/>
      <NeonBar position={[-13.62, 3.92, 6.2]} length={2.9} color={PURPLE} axis="z" intensity={1.2}/>
      <FramedArt position={[-13.72, 3.1, 0.6]} rotation={[0, Math.PI / 2, 0]} w={1.4} h={1.8} a="#3a1226" b="#0b0d1c" seed={9}/>
      <FramedArt position={[-13.72, 3.1, 11.6]} rotation={[0, Math.PI / 2, 0]} w={1.4} h={1.8} a="#181a2e" b="#3a1226" seed={11}/>
      <Drapery position={[-13.75, 0, 4.9]} rotation={[0, Math.PI / 2, 0]} width={2.2} height={5.6}/>
      <Drapery position={[-13.75, 0, 7.6]} rotation={[0, Math.PI / 2, 0]} width={2.2} height={5.6}/>

      <pointLight position={[-10.4, 3.1, 6.2]} color="#ffb27a" intensity={7.5} distance={11} decay={2}/>
    </group>);
}

function HighTop({ x, z }: {
    x: number;
    z: number;
}) {
    return (<group>
      <CocktailTable x={x} z={z} r={0.52} height={0.96} top="#1a1118"/>
      <Stool x={x - 0.95} z={z}/>
      <Stool x={x + 0.95} z={z}/>
    </group>);
}

function LoungeZone() {
    const rug = useMemo(() => rugTexture('#22101f', '#c9a24a', 21), []);
    const rugMat = useMemo(() => new THREE.MeshStandardMaterial({ map: rug, roughness: 0.95 }), [rug]);
    useEffect(() => () => rugMat.dispose(), [rugMat]);
    return (<group>
      <mesh position={[6.5, 0.014, 11.0]} rotation={[-Math.PI / 2, 0, 0]} material={rugMat}>
        <planeGeometry args={[6.2, 4.4]}/>
      </mesh>
      <TuftedSofa position={[6.5, 0, 12.4]} rotation={[0, Math.PI, 0]} w={3.4} color="#2a1430" seam={GOLD}/>
      <TuftedSofa position={[4.5, 0, 10.1]} rotation={[0, Math.PI / 2, 0]} w={2.2} color="#24122c" seam={GOLD}/>
      <TuftedSofa position={[8.5, 0, 10.1]} rotation={[0, -Math.PI / 2, 0]} w={2.2} color="#24122c" seam={GOLD}/>
      <CocktailTable x={6.5} z={10.6} r={0.72} bottle/>
      <TableLamp position={[8.9, 0, 12.5]}/>
      <Blocker x={8.9} z={12.5} w={0.5} d={0.5}/>
      <Planter x={3.7} z={12.7} scale={0.9}/>
      <Sconce position={[13.66, 2.7, 10.4]} rotation={[0, -Math.PI / 2, 0]}/>
      <FramedArt position={[13.72, 3.2, 12.2]} rotation={[0, -Math.PI / 2, 0]} w={1.3} h={1.7} a="#0e1a24" b="#3a1a24" seed={13}/>
      <Drapery position={[13.75, 0, 8.2]} rotation={[0, -Math.PI / 2, 0]} width={2.0} height={5.4}/>
      <pointLight position={[6.5, 3.0, 10.8]} color="#ffb98a" intensity={5} distance={9} decay={2}/>
    </group>);
}

function HostPodium() {
    const screen = useMemo(() => screenTexture('dashboard', GOLD, 33), []);
    return (<group>
      <mesh position={[-5.4, 0.58, 10.1]} castShadow receiveShadow>
        <boxGeometry args={[2.4, 1.16, 1.0]}/>
        <meshStandardMaterial color="#1b1218" roughness={0.4} metalness={0.2}/>
      </mesh>
      <mesh position={[-5.4, 1.17, 10.1]} castShadow>
        <boxGeometry args={[2.6, 0.05, 1.14]}/>
        <meshStandardMaterial color={BRASS} metalness={0.9} roughness={0.24}/>
      </mesh>
      <mesh position={[-5.4, 0.06, 10.1]}>
        <boxGeometry args={[2.4, 0.1, 1.0]}/>
        <meshStandardMaterial color="#0a070d" roughness={0.7}/>
      </mesh>
      {[-1.0, 1.0].map((x) => (<mesh key={x} position={[x, 0.6, 10.62]} castShadow>
          <boxGeometry args={[0.14, 1.18, 0.06]}/>
          <meshStandardMaterial color={BRASS} metalness={0.85} roughness={0.28}/>
        </mesh>))}
      <mesh position={[-5.4, 1.52, 10.05]} rotation={[-0.25, 0, 0]}>
        <planeGeometry args={[0.7, 0.44]}/>
        <meshStandardMaterial color="#000" emissive="#fff" emissiveMap={screen} emissiveIntensity={1.1}/>
      </mesh>
      <Blocker x={-5.4} z={10.1} w={2.6} d={1.2}/>

      <group position={[-5.4, 0, 8.9]}>
        <mesh position={[0, 0.02, 0]}>
          <cylinderGeometry args={[0.3, 0.34, 0.05, 18]}/>
          <meshStandardMaterial color={BRASS} metalness={0.9} roughness={0.3}/>
        </mesh>
        <mesh position={[0, 0.95, 0]}>
          <cylinderGeometry args={[0.02, 0.02, 1.86, 8]}/>
          <meshStandardMaterial color={BRASS} metalness={0.9} roughness={0.25}/>
        </mesh>
        <group rotation={[-0.12, 0, 0]} position={[0, 1.62, 0.03]}>
          <mesh>
            <boxGeometry args={[1.5, 1.0, 0.08]}/>
            <meshStandardMaterial color="#191019" roughness={0.45} metalness={0.3}/>
          </mesh>
          <SignBoard text="RESERVATIONS" subtext="BOTTLE SERVICE" position={[0, 0, 0.05]} width={1.36} height={0.86} color={GOLD} bgColor="#0c0912"/>
        </group>
      </group>
      <Blocker x={-5.4} z={8.9} w={1.0} d={0.6}/>
      <pointLight position={[-5.4, 2.6, 10.0]} color="#ffcb92" intensity={3.4} distance={7} decay={2}/>
    </group>);
}

function EntranceZone() {
    const runner = useMemo(() => rugTexture('#2b0b18', '#c9a24a', 31), []);
    const runnerMat = useMemo(() => new THREE.MeshStandardMaterial({ map: runner, roughness: 0.98 }), [runner]);
    useEffect(() => () => runnerMat.dispose(), [runnerMat]);
    return (<group>
      <mesh position={[0, 0.012, 10.75]} rotation={[-Math.PI / 2, 0, 0]} material={runnerMat}>
        <planeGeometry args={[3.1, 3.9]}/>
      </mesh>

      <mesh position={[0, 0.02, 13.55]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[4.9, 0.4]}/>
        <meshStandardMaterial color={BRASS} metalness={0.9} roughness={0.22}/>
      </mesh>

      {[-2.72, 2.72].map((x) => (<group key={x} position={[x, 0, 13.62]}>
          <mesh position={[0, 2.2, 0]} castShadow>
            <boxGeometry args={[0.34, 4.4, 0.42]}/>
            <meshStandardMaterial color="#1a131c" roughness={0.5} metalness={0.3}/>
          </mesh>
          {[0.7, 2.2, 3.7].map((y) => (<mesh key={y} position={[0, y, 0.22]}>
              <boxGeometry args={[0.3, 0.05, 0.03]}/>
              <meshStandardMaterial color={BRASS} metalness={0.9} roughness={0.26}/>
            </mesh>))}
          <mesh position={[0, 4.36, 0]}>
            <boxGeometry args={[0.42, 0.1, 0.5]}/>
            <meshStandardMaterial color={BRASS} metalness={0.9} roughness={0.25}/>
          </mesh>
        </group>))}
      <mesh position={[0, 4.32, 13.62]} castShadow>
        <boxGeometry args={[5.9, 0.42, 0.44]}/>
        <meshStandardMaterial color="#19121b" roughness={0.5} metalness={0.3}/>
      </mesh>
      <mesh position={[0, 4.14, 13.4]}>
        <boxGeometry args={[4.6, 0.04, 0.06]}/>
        <meshStandardMaterial color="#050308" emissive={GOLD} emissiveIntensity={2.4}/>
      </mesh>
      <NeonBar position={[0, 0.06, 13.56]} length={4.8} color={PINK} axis="x" intensity={1.1}/>

      <MountedSign text="WELCOME TO THE NIGHT" position={[5.9, 3.62, 13.7]} rotation={[0, Math.PI, 0]} width={3.8} height={0.52} color={GOLD} depth={0.1}/>

      {[-1, 1].map((side) => (<group key={side} position={[side * 2.3, 0, 13.86]} rotation={[0, side * (Math.PI / 2 + 0.32), 0]}>
          <mesh position={[side * 1.0, 1.85, 0]} castShadow>
            <boxGeometry args={[2.0, 3.7, 0.08]}/>
            <meshStandardMaterial color="#0d1017" transparent opacity={0.72} roughness={0.18} metalness={0.5}/>
          </mesh>
          {[[side * 1.0, 1.0, 0.05], [side * 1.0, 2.7, 0.05]].map(([x, y, z], i) => (<mesh key={i} position={[x, y, z]}>
              <boxGeometry args={[2.0, 0.08, 0.04]}/>
              <meshStandardMaterial color={BRASS} metalness={0.9} roughness={0.26}/>
            </mesh>))}
          <mesh position={[side * 1.94, 1.85, 0.05]}>
            <boxGeometry args={[0.08, 3.7, 0.04]}/>
            <meshStandardMaterial color={BRASS} metalness={0.9} roughness={0.26}/>
          </mesh>
          <mesh position={[side * 1.75, 1.05, 0.12]}>
            <boxGeometry args={[0.05, 0.9, 0.05]}/>
            <meshStandardMaterial color={BRASS} metalness={0.9} roughness={0.22}/>
          </mesh>
        </group>))}

      <Stanchion x={-3.4} z={11.2}/>
      <Stanchion x={-3.4} z={13.2}/>
      <Stanchion x={3.4} z={11.2}/>
      <Stanchion x={3.4} z={13.2}/>
      <VelvetRope a={[-3.4, 11.2]} b={[-3.4, 13.2]} sag={0.28}/>
      <VelvetRope a={[3.4, 11.2]} b={[3.4, 13.2]} sag={0.28}/>

      <HostPodium />

      <group position={[4.5, 0, 13.1]}>
        <mesh position={[0, 1.0, 0]} castShadow>
          <boxGeometry args={[0.1, 2.0, 1.2]}/>
          <meshStandardMaterial color="#1d1418" roughness={0.5} metalness={0.25}/>
        </mesh>
        <mesh position={[0, 1.06, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.03, 0.03, 1.06, 10]}/>
          <meshStandardMaterial color={BRASS} metalness={0.9} roughness={0.25}/>
        </mesh>
        {[-0.3, 0, 0.3].map((dz) => (<mesh key={dz} position={[0, 1.62, dz]}>
            <boxGeometry args={[0.16, 0.4, 0.05]}/>
            <meshStandardMaterial color="#2a1d22" roughness={0.8}/>
          </mesh>))}
      </group>
      <Blocker x={4.5} z={13.1} w={0.6} d={1.4}/>

      <Planter x={-4.6} z={12.9} scale={0.85}/>
      <Planter x={12.9} z={12.6} scale={0.8}/>
      <Planter x={-13.0} z={-9.8} scale={0.9}/>
      <Planter x={12.9} z={-9.6} scale={0.9}/>

      <pointLight position={[0, 3.8, 12.2]} color="#ffc98c" intensity={2.4} distance={7} decay={2}/>
    </group>);
}

function CeilingScheme() {
    const beams = [-9.6, -4.9, -0.2, 4.5, 9.2];
    return (<group>
      {beams.map((z) => (<group key={z}>
          <mesh position={[0, 6.95, z]} castShadow receiveShadow>
            <boxGeometry args={[28.2, 0.3, 0.42]}/>
            <meshStandardMaterial color="#221623" roughness={0.6} metalness={0.18}/>
          </mesh>
          <mesh position={[0, 6.78, z]}>
            <boxGeometry args={[28.0, 0.03, 0.06]}/>
            <meshStandardMaterial color="#050308" emissive="#ffb066" emissiveIntensity={0.9}/>
          </mesh>
        </group>))}

      <Cove position={[0, 6.36, -13.72]} length={27.6} color="#ffb877" intensity={1.9}/>
      <Cove position={[0, 6.36, 13.66]} length={27.6} rotation={[0, Math.PI, 0]} color="#ffb877" intensity={1.9}/>
      <Cove position={[-13.72, 6.36, 0]} length={27.6} rotation={[0, Math.PI / 2, 0]} color="#ffb877" intensity={1.6}/>
      <Cove position={[13.72, 6.36, 0]} length={27.6} rotation={[0, -Math.PI / 2, 0]} color="#ffb877" intensity={1.6}/>

      {[
            [-6.4, 1.2], [-6.4, -8.4], [6.4, -8.4], [6.4, 2.2],
            [-9.6, 11.0], [10.4, 8.0], [-1.2, 7.0], [5.4, 5.6],
        ].map(([x, z]) => (<CeilingPanel key={`${x}-${z}`} x={x} z={z} y={6.3} w={0.44} d={0.44} color="#ffd6a4" intensity={1.6}/>))}
    </group>);
}

function Architecture() {
    return (<group>
      <mesh position={[-8.2, 3.1, -13.77]}>
        <planeGeometry args={[10.6, 5.6]}/>
        <meshStandardMaterial map={slatMap('#140d1c', '#2c1a38')} roughness={0.78} metalness={0.1}/>
      </mesh>
      <mesh position={[8.2, 3.1, -13.77]}>
        <planeGeometry args={[10.6, 5.6]}/>
        <meshStandardMaterial map={slatMap('#140d1c', '#2c1a38')} roughness={0.78} metalness={0.1}/>
      </mesh>
      <mesh position={[0, 5.62, -13.76]}>
        <boxGeometry args={[27.4, 0.1, 0.06]}/>
        <meshStandardMaterial color={BRASS} metalness={0.88} roughness={0.28}/>
      </mesh>

      <mesh position={[13.77, 3.2, -9.0]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[9.2, 5.8]}/>
        <meshStandardMaterial map={slatMap('#120c16', '#291830')} roughness={0.8} metalness={0.1}/>
      </mesh>
      <VinylDisplay position={[13.7, 3.3, -9.6]} rotation={[0, -Math.PI / 2, 0]}/>
      <Sconce position={[13.66, 2.7, -12.6]} rotation={[0, -Math.PI / 2, 0]}/>

      <mesh position={[13.77, 3.4, 10.6]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[6.2, 6.4]}/>
        <meshStandardMaterial map={slatMap('#191019', '#2f1a26')} roughness={0.8} metalness={0.12}/>
      </mesh>
      <Drapery position={[13.75, 0, 7.2]} rotation={[0, -Math.PI / 2, 0]} width={2.2} height={5.4}/>

      <mesh position={[-13.77, 3.2, -8.4]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[10.4, 5.8]}/>
        <meshStandardMaterial map={slatMap('#120c16', '#291830')} roughness={0.8} metalness={0.1}/>
      </mesh>
      <FramedArt position={[-13.72, 3.2, -11.4]} rotation={[0, Math.PI / 2, 0]} w={1.6} h={2.0} a="#1a1024" b="#3b1a2c" seed={17}/>
      <Sconce position={[-13.66, 2.7, -6.2]} rotation={[0, Math.PI / 2, 0]}/>

      <mesh position={[-6.6, 3.0, 13.77]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[5.2, 5.6]}/>
        <meshStandardMaterial map={slatMap('#140d1c', '#2c1a38')} roughness={0.8} metalness={0.1}/>
      </mesh>
      <mesh position={[6.6, 3.0, 13.77]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[5.2, 5.6]}/>
        <meshStandardMaterial map={slatMap('#140d1c', '#2c1a38')} roughness={0.8} metalness={0.1}/>
      </mesh>
      <FramedArt position={[-6.6, 3.2, 13.72]} rotation={[0, Math.PI, 0]} w={1.5} h={1.9} a="#241026" b="#0e1622" seed={19}/>
      <FramedArt position={[6.6, 3.2, 13.72]} rotation={[0, Math.PI, 0]} w={1.5} h={1.9} a="#0f1a26" b="#2c1024" seed={23}/>
      <Drapery position={[-3.25, 0, 13.74]} rotation={[0, Math.PI, 0]} width={1.7} height={4.8}/>
      <Drapery position={[3.25, 0, 13.74]} rotation={[0, Math.PI, 0]} width={1.7} height={4.8}/>

      <mesh position={[0, 0.06, -13.72]}>
        <boxGeometry args={[27.4, 0.12, 0.08]}/>
        <meshStandardMaterial color={BRASS} metalness={0.85} roughness={0.3}/>
      </mesh>
      <mesh position={[0, 0.06, 13.72]}>
        <boxGeometry args={[27.4, 0.12, 0.08]}/>
        <meshStandardMaterial color={BRASS} metalness={0.85} roughness={0.3}/>
      </mesh>
      <mesh position={[-13.72, 0.06, 0]} rotation={[0, Math.PI / 2, 0]}>
        <boxGeometry args={[27.4, 0.12, 0.08]}/>
        <meshStandardMaterial color={BRASS} metalness={0.85} roughness={0.3}/>
      </mesh>
      <mesh position={[13.72, 0.06, 0]} rotation={[0, -Math.PI / 2, 0]}>
        <boxGeometry args={[27.4, 0.12, 0.08]}/>
        <meshStandardMaterial color={BRASS} metalness={0.85} roughness={0.3}/>
      </mesh>
    </group>);
}

function NightClubRig() {
    return (<group>
      <Truss z={-8.3}/>
      <Truss z={-1.2}/>
      {[
            { x: -2.6, z: -8.3, color: PINK, phase: 0 },
            { x: 0, z: -8.3, color: CYAN, phase: 1.4 },
            { x: 2.6, z: -8.3, color: PURPLE, phase: 2.6 },
            { x: -2.6, z: -1.2, color: CYAN, phase: 0.8 },
            { x: 0, z: -1.2, color: GOLD, phase: 2.0 },
            { x: 2.6, z: -1.2, color: PINK, phase: 3.1 },
        ].map((h) => (<MovingHead key={`${h.x}-${h.z}`} x={h.x} z={h.z} y={6.15} color={h.color} phase={h.phase}/>))}
      <DiscoBall position={[0, 6.0, -4.6]}/>
      <pointLight position={[0, 4.8, -4.6]} color={PINK} intensity={11} distance={17} decay={2}/>
      <pointLight position={[0, 2.8, -11.6]} color={CYAN} intensity={5} distance={10} decay={2}/>
    </group>);
}

export function NightLoungeInterior({ place }: {
    place: CityPlace;
}) {
    const accent = place.accentColor || PINK;
    return (<group>
      <RoomShell height={ROOM_HEIGHT} floor="walnut" floorTile={2.4} wallColor="#0d0a14" ceilingColor="#07050b" walls={{ south: SOUTH, north: { color: '#0c0912' }, east: { color: '#0b0811' }, west: { color: '#100a18' } }}>
        <Architecture />
        <CeilingScheme />
        <NightClubRig />
        <DanceFloor />
        <DjStage />
        <BarZone />
        <VipZone />
        <LoungeZone />
        <EntranceZone />
        <HighTop x={6.3} z={-1.6}/>
        <HighTop x={6.3} z={1.8}/>
        <HighTop x={6.3} z={5.2}/>

        <mesh position={[0, 0.012, 4.3]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[6.4, 11.0]}/>
          <meshStandardMaterial color="#120d16" roughness={0.22} metalness={0.4}/>
        </mesh>
        <NeonBar position={[0, 0.05, 0.1]} length={6.6} color={accent} axis="x" intensity={1.4}/>
      </RoomShell>
    </group>);
}
