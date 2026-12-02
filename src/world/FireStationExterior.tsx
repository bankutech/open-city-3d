import { useMemo } from 'react';
import * as THREE from 'three';
import type { CivicLot } from '../config/civicLots';
import { IlluminatedDoorway } from './facilityDoorways';
import { FIRE_CLEAR_OBJECTS } from './fireStationSite';


interface Mats {
    brick: THREE.MeshStandardMaterial;
    trim: THREE.MeshStandardMaterial;
    dark: THREE.MeshStandardMaterial;
    glass: THREE.MeshStandardMaterial;
    red: THREE.MeshStandardMaterial;
    metal: THREE.MeshStandardMaterial;
    light: THREE.MeshStandardMaterial;
}

function makeMats(): Mats {
    return {
        brick: new THREE.MeshStandardMaterial({ color: '#b13a2b', roughness: 0.8 }),
        trim: new THREE.MeshStandardMaterial({ color: '#e5e7eb', roughness: 0.55 }),
        dark: new THREE.MeshStandardMaterial({ color: '#2a2f36', roughness: 0.6 }),
        glass: new THREE.MeshStandardMaterial({ color: '#1f2937', roughness: 0.1, metalness: 0.4, transparent: true, opacity: 0.88, side: THREE.DoubleSide }),
        red: new THREE.MeshStandardMaterial({ color: '#c81e1e', roughness: 0.5 }),
        metal: new THREE.MeshStandardMaterial({ color: '#7a828e', roughness: 0.5, metalness: 0.6 }),
        light: new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.7 }),
    };
}

function Box({ x, y, z, w, h, d, m }: {
    x: number;
    y: number;
    z: number;
    w: number;
    h: number;
    d: number;
    m: THREE.Material;
}) {
    return (<mesh position={[x, y, z]} castShadow receiveShadow material={m}>
      <boxGeometry args={[w, h, d]}/>
    </mesh>);
}

function signTexture(text: string): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 160;
    const ctx = c.getContext('2d');
    if (ctx) {
        ctx.fillStyle = '#fbe3d6';
        ctx.fillRect(0, 0, c.width, c.height);
        ctx.fillStyle = '#b13a2b';
        ctx.font = '700 110px "Oswald", "Arial Narrow", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(text, c.width / 2, c.height / 2 + 6);
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
}

function bayDoor(x: number, m: Mats) {
    return (<group key={`bay-${x}`}>
      <Box x={x} y={2.1} z={-17.12} w={9} h={4.2} d={0.18} m={m.dark}/>
      {[1.0, 2.0, 3.0].map((y) => (<Box key={y} x={x} y={y} z={-17.24} w={8.6} h={0.06} d={0.05} m={m.light}/>))}
      <Box x={x} y={4.35} z={-17.12} w={9.4} h={0.25} d={0.3} m={m.trim}/>
    </group>);
}

export function FireStationExterior({ lot }: {
    lot: CivicLot;
}) {
    const m = useMemo(() => makeMats(), []);
    const signTex = useMemo(() => signTexture('FIRE STATION'), []);
    return (<group position={[lot.blockX, 0, lot.blockZ]}>
      <Box x={0} y={3.1} z={-12} w={52} h={6.2} d={10} m={m.brick}/>
      <Box x={0} y={6.35} z={-12} w={52.4} h={0.3} d={10.4} m={m.trim}/>
      {bayDoor(-14, m)}
      {bayDoor(14, m)}
      <IlluminatedDoorway width={4.4} height={3.2} x={0} z={-17.1} accent="#dc2626" withCanopy={false} rotationY={Math.PI}/>
      <Box x={0} y={3.9} z={-18.3} w={6.2} h={0.3} d={2.6} m={m.trim}/>
      <Box x={-2.9} y={1.95} z={-19.1} w={0.3} h={3.9} d={0.3} m={m.metal}/>
      <Box x={2.9} y={1.95} z={-19.1} w={0.3} h={3.9} d={0.3} m={m.metal}/>
      <mesh position={[0, 5.3, -17.13]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[14, 1.4]}/>
        <meshStandardMaterial map={signTex} emissive="#fbe3d6" emissiveMap={signTex} emissiveIntensity={0.25}/>
      </mesh>

      <Box x={-3} y={6} z={2} w={34} h={12} d={18} m={m.brick}/>
      <Box x={-3} y={12.25} z={2} w={34.4} h={0.5} d={18.4} m={m.trim}/>
      {[-16, -11, -6, -1, 4, 9].map((x) => (<mesh key={`win-${x}`} position={[x, 4.5, -7.05]} rotation={[0, Math.PI, 0]} material={m.glass}>
          <planeGeometry args={[2.4, 2]}/>
        </mesh>))}
      {[-16, -11, -6, -1, 4, 9].map((x) => (<mesh key={`win2-${x}`} position={[x, 8.5, -7.05]} rotation={[0, Math.PI, 0]} material={m.glass}>
          <planeGeometry args={[2.4, 2]}/>
        </mesh>))}

      <Box x={21} y={9} z={4} w={7} h={18} d={7} m={m.brick}/>
      <Box x={21} y={18.25} z={4} w={7.4} h={0.5} d={7.4} m={m.trim}/>
      <Box x={21} y={9} z={0.45} w={1.4} h={16} d={0.12} m={m.red}/>

      {FIRE_CLEAR_OBJECTS.filter((o) => o.id === 'hydrant').map((o) => (<group key={o.id} position={[o.x, 0, o.z]}>
          <mesh position={[0, 0.45, 0]} castShadow material={m.red}>
            <cylinderGeometry args={[0.2, 0.22, 0.9, 12]}/>
          </mesh>
          <mesh position={[0, 0.95, 0]} material={m.red}>
            <sphereGeometry args={[0.22, 10, 8]}/>
          </mesh>
        </group>))}
      {FIRE_CLEAR_OBJECTS.filter((o) => o.id.startsWith('lamp')).map((o) => (<group key={o.id}>
          <Box x={o.x} y={2.6} z={o.z} w={0.16} h={5.2} d={0.16} m={m.metal}/>
        </group>))}
    </group>);
}
