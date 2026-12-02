import { useMemo } from 'react';
import * as THREE from 'three';
import type { CivicLot } from '../config/civicLots';
import { IlluminatedDoorway } from './facilityDoorways';
import { CompoundWallRun } from './ExteriorDetails';
import { POLICE_COMPOUND_WALL as WALL, POLICE_GROUND_OBJECTS } from './policeStationSite';

const site = (id: string) => {
    const o = POLICE_GROUND_OBJECTS.find((g) => g.id === id);
    if (!o)
        throw new Error(`missing site object ${id}`);
    return o;
};


interface PoliceMaterials {
    wall: THREE.MeshStandardMaterial;
    wallDark: THREE.MeshStandardMaterial;
    trim: THREE.MeshStandardMaterial;
    band: THREE.MeshStandardMaterial;
    glass: THREE.MeshStandardMaterial;
    column: THREE.MeshStandardMaterial;
    car: THREE.MeshStandardMaterial;
    carStripe: THREE.MeshStandardMaterial;
    garage: THREE.MeshStandardMaterial;
    green: THREE.MeshStandardMaterial;
    flag: THREE.MeshStandardMaterial;
    metal: THREE.MeshStandardMaterial;
    lampHead: THREE.MeshStandardMaterial;
}

function createMaterials(): PoliceMaterials {
    return {
        wall: new THREE.MeshStandardMaterial({ color: '#d6dbe2', roughness: 0.82 }),
        wallDark: new THREE.MeshStandardMaterial({ color: '#c3cad4', roughness: 0.85 }),
        trim: new THREE.MeshStandardMaterial({ color: '#3b4250', roughness: 0.5, metalness: 0.2 }),
        band: new THREE.MeshStandardMaterial({ color: '#1e3a6e', roughness: 0.6 }),
        glass: new THREE.MeshStandardMaterial({
            color: '#1d2a36',
            roughness: 0.1,
            metalness: 0.4,
            transparent: true,
            opacity: 0.88,
            side: THREE.DoubleSide,
        }),
        column: new THREE.MeshStandardMaterial({ color: '#eceff3', roughness: 0.7 }),
        car: new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.4, metalness: 0.2 }),
        carStripe: new THREE.MeshStandardMaterial({ color: '#1e3a6e', roughness: 0.5 }),
        garage: new THREE.MeshStandardMaterial({ color: '#2b3340', roughness: 0.6 }),
        green: new THREE.MeshStandardMaterial({ color: '#3f6b3a', roughness: 0.9 }),
        flag: new THREE.MeshStandardMaterial({ color: '#1e3a6e', roughness: 0.8, side: THREE.DoubleSide }),
        metal: new THREE.MeshStandardMaterial({ color: '#7a828e', roughness: 0.5, metalness: 0.6 }),
        lampHead: new THREE.MeshStandardMaterial({ color: '#fef3c7', emissive: '#fbbf24', emissiveIntensity: 0.6 }),
    };
}

function makeSignTexture(text: string): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    if (ctx) {
        ctx.fillStyle = '#1e3a6e';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = '#f8fafc';
        ctx.font = '700 150px "Oswald", "Arial Narrow", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 8);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
}

function Box({ cx, y, cz, w, h, d, m }: {
    cx: number;
    y: number;
    cz: number;
    w: number;
    h: number;
    d: number;
    m: THREE.Material;
}) {
    return (<mesh position={[cx, y, cz]} castShadow receiveShadow material={m}>
      <boxGeometry args={[w, h, d]}/>
    </mesh>);
}

function Column({ x, z, h, r, m }: {
    x: number;
    z: number;
    h: number;
    r: number;
    m: THREE.Material;
}) {
    return (<mesh position={[x, h / 2, z]} castShadow material={m}>
      <cylinderGeometry args={[r, r * 1.08, h, 14]}/>
    </mesh>);
}

function Glass({ x, y, z, w, h, facing, m }: {
    x: number;
    y: number;
    z: number;
    w: number;
    h: number;
    facing: 'street' | 'east';
    m: THREE.Material;
}) {
    const rotY = facing === 'street' ? Math.PI : Math.PI / 2;
    return (<mesh position={[x, y, z]} rotation={[0, rotY, 0]} material={m}>
      <planeGeometry args={[w, h]}/>
    </mesh>);
}

function StreetSign({ text, x, y, z, w, h }: {
    text: string;
    x: number;
    y: number;
    z: number;
    w: number;
    h: number;
}) {
    const tex = useMemo(() => makeSignTexture(text), [text]);
    return (<mesh position={[x, y, z]} rotation={[0, Math.PI, 0]}>
      <planeGeometry args={[w, h]}/>
      <meshStandardMaterial map={tex} emissive="#f8fafc" emissiveMap={tex} emissiveIntensity={0.35}/>
    </mesh>);
}

function PoliceCar({ x, z, m }: {
    x: number;
    z: number;
    m: PoliceMaterials;
}) {
    return (<group>
      <Box cx={x} y={0.55} cz={z} w={1.9} h={0.9} d={4.4} m={m.car}/>
      <Box cx={x} y={1.28} cz={z - 0.2} w={1.7} h={0.7} d={2.2} m={m.wallDark}/>
      <Box cx={x} y={0.9} cz={z} w={1.92} h={0.12} d={4.42} m={m.carStripe}/>
    </group>);
}

export function PoliceStationExterior({ lot }: {
    lot: CivicLot;
}) {
    const m = useMemo(() => createMaterials(), []);
    const X = lot.blockX;
    const Z = lot.blockZ;

    return (<group position={[X, 0, Z]}>
      <Box cx={0} y={6} cz={-1} w={34} h={12} d={16} m={m.wall}/>
      <Box cx={0} y={12.25} cz={-1} w={34.4} h={0.5} d={16.4} m={m.trim}/>
      <Box cx={0} y={6.4} cz={-9.08} w={34} h={0.35} d={0.12} m={m.band}/>

      <Box cx={21} y={3.7} cz={0} w={8} h={7.4} d={12} m={m.wall}/>
      <Box cx={21} y={7.6} cz={0} w={8.4} h={0.4} d={12.4} m={m.trim}/>

      <Box cx={-21} y={2.6} cz={2} w={8} h={5.2} d={12} m={m.wallDark}/>
      <Box cx={-21} y={5.3} cz={2} w={8.3} h={0.3} d={12.3} m={m.trim}/>
      <Box cx={-21} y={1.5} cz={-4.05} w={5.6} h={3} d={0.1} m={m.garage}/>

      <Box cx={0} y={6} cz={-12.5} w={12} h={12} d={7} m={m.wall}/>
      <Box cx={0} y={12.25} cz={-12.5} w={12.4} h={0.5} d={7.4} m={m.trim}/>
      <Box cx={0} y={8.2} cz={-16.06} w={12.2} h={0.4} d={0.1} m={m.band}/>
      <StreetSign text="POLICE" x={0} y={9.8} z={-16.12} w={9.6} h={2.3}/>


      {[{ x0: -28, x1: -WALL.gateHalfWidth }, { x0: WALL.gateHalfWidth, x1: 28 }].map((seg) => (<Box key={`wall-${seg.x0}`} cx={(seg.x0 + seg.x1) / 2} y={WALL.height / 2} cz={WALL.frontZ} w={seg.x1 - seg.x0} h={WALL.height} d={WALL.thickness} m={m.wall}/>))}
      <CompoundWallRun x0={-28} z0={WALL.frontZ} x1={-28} z1={17} height={WALL.height} thickness={WALL.thickness} color="#d6dbe2" capColor="#3b4250"/>
      <CompoundWallRun x0={28} z0={WALL.frontZ} x1={28} z1={17} height={WALL.height} thickness={WALL.thickness} color="#d6dbe2" capColor="#3b4250"/>
      <CompoundWallRun x0={-28} z0={17} x1={28} z1={17} height={WALL.height} thickness={WALL.thickness} color="#d6dbe2" capColor="#3b4250"/>
      {[[-28, 17], [28, 17]].map(([px, pz], ci) => (<Box key={`cpost-${ci}`} cx={px} y={WALL.height / 2 + 0.35} cz={pz} w={0.55} h={WALL.height + 0.7} d={0.55} m={m.trim}/>))}
      {[-WALL.gateHalfWidth, WALL.gateHalfWidth].map((x) => (<Box key={`gatepost-${x}`} cx={x} y={WALL.height / 2 + 0.3} cz={WALL.frontZ} w={0.5} h={WALL.height + 0.6} d={0.5} m={m.trim}/>))}
      <Box cx={site('security-booth').x} y={1.2} cz={site('security-booth').z} w={1.8} h={2.4} d={1.8} m={m.wallDark}/>
      <Box cx={site('security-booth').x} y={2.5} cz={site('security-booth').z} w={2.0} h={0.2} d={2.0} m={m.trim}/>
      {[-5.2, 5.2].map((x) => (<Box key={`cctv-${x}`} cx={x} y={3.0} cz={-17.8} w={0.3} h={0.25} d={0.3} m={m.garage}/>))}

      <IlluminatedDoorway width={4.4} height={3.4} x={0} z={-16.1} accent="#2563eb" withCanopy={false} rotationY={Math.PI}/>
      <Glass x={-4.2} y={2.2} z={-16.04} w={2.8} h={2.8} facing="street" m={m.glass}/>
      <Glass x={4.2} y={2.2} z={-16.04} w={2.8} h={2.8} facing="street" m={m.glass}/>

      <Box cx={0} y={4.2} cz={-17} w={11} h={0.4} d={2} m={m.trim}/>
      {[-5, -3.2, 3.2, 5].map((x) => (<Column key={x} x={x} z={-17.2} h={4.2} r={0.22} m={m.column}/>))}

      {[-14, -10.5, -7.5, 7.5, 10.5, 14].map((x) => (<Glass key={`lo-${x}`} x={x} y={3} z={-9.06} w={2.4} h={1.6} facing="street" m={m.glass}/>))}
      {[-14, -10.5, -7.5, 7.5, 10.5, 14].map((x) => (<Glass key={`hi-${x}`} x={x} y={6.4} z={-9.06} w={2.4} h={1.2} facing="street" m={m.glass}/>))}

      <Glass x={25.06} y={3.4} z={0} w={8} h={2.6} facing="east" m={m.glass}/>

      <Box cx={site('flagpole').x} y={6} cz={site('flagpole').z} w={0.12} h={12} d={0.12} m={m.metal}/>
      <mesh position={[10.2, 10.6, -19]} material={m.flag}>
        <planeGeometry args={[2.4, 1.5]}/>
      </mesh>

      {[site('lamp-west'), site('lamp-east')].map((o) => (<group key={o.id}>
          <Box cx={o.x} y={2.6} cz={o.z} w={0.16} h={5.2} d={0.16} m={m.metal}/>
          <mesh position={[o.x, 5.3, o.z]} material={m.lampHead}>
            <sphereGeometry args={[0.28, 12, 8]}/>
          </mesh>
        </group>))}

      {[site('planter-west'), site('planter-east')].map((o) => (<Box key={o.id} cx={o.x} y={0.4} cz={o.z} w={3} h={0.8} d={1.8} m={m.green}/>))}

      <PoliceCar x={site('police-car-a').x} z={site('police-car-a').z} m={m}/>
      <PoliceCar x={site('police-car-b').x} z={site('police-car-b').z} m={m}/>
    </group>);
}
