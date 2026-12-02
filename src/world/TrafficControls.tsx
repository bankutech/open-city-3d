import { useFrame } from '@react-three/fiber';
import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { SIDEWALK_HEIGHT } from '../config/cityLayout';
import { STREET_NAME_HEIGHT } from './trafficControlLayout';
import { getTrafficSignalPhase, type SignalColor } from '../cityLife/trafficSignals';
import { buildTrafficControlLayout, type HeadAxis } from './trafficControlLayout';

const POLE_HEIGHT = 4.8;
const SIGN_POLE_HEIGHT = 2.6;
const HEAD_Y = 4.6;
const LAMP_Y: Record<SignalColor, number> = { red: 4.95, yellow: 4.6, green: 4.25 };
const LAMP_COLORS: Record<SignalColor, { off: string; on: string }> = {
    red: { off: '#3f0d0d', on: '#ff3b30' },
    yellow: { off: '#3d3210', on: '#ffc400' },
    green: { off: '#0c2e1a', on: '#34d399' },
};
const AXES: readonly HeadAxis[] = ['x', 'z'];
const COLORS: readonly SignalColor[] = ['red', 'yellow', 'green'];

type PlateKind = 'stop' | 'speed' | 'pedestrian' | 'street' | 'parking' | 'direction' | 'school';

function drawPlate(kind: PlateKind): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    if (ctx) {
        ctx.clearRect(0, 0, 256, 256);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        if (kind === 'stop') {
            ctx.beginPath();
            for (let i = 0; i < 8; i++) {
                const a = Math.PI / 8 + (i * Math.PI) / 4;
                const x = 128 + Math.cos(a) * 124;
                const y = 128 + Math.sin(a) * 124;
                if (i === 0)
                    ctx.moveTo(x, y);
                else
                    ctx.lineTo(x, y);
            }
            ctx.closePath();
            ctx.fillStyle = '#ffffff';
            ctx.fill();
            ctx.beginPath();
            for (let i = 0; i < 8; i++) {
                const a = Math.PI / 8 + (i * Math.PI) / 4;
                const x = 128 + Math.cos(a) * 110;
                const y = 128 + Math.sin(a) * 110;
                if (i === 0)
                    ctx.moveTo(x, y);
                else
                    ctx.lineTo(x, y);
            }
            ctx.closePath();
            ctx.fillStyle = '#c1121f';
            ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.font = '700 64px Arial, sans-serif';
            ctx.fillText('STOP', 128, 132);
        }
        else if (kind === 'speed') {
            ctx.beginPath();
            ctx.arc(128, 128, 124, 0, Math.PI * 2);
            ctx.fillStyle = '#ffffff';
            ctx.fill();
            ctx.lineWidth = 18;
            ctx.strokeStyle = '#c1121f';
            ctx.stroke();
            ctx.fillStyle = '#111111';
            ctx.font = '700 110px Arial, sans-serif';
            ctx.fillText('40', 128, 134);
        }
        else if (kind === 'street') {
            ctx.fillStyle = '#1e3a8a';
            ctx.fillRect(0, 0, 256, 256);
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 8;
            ctx.strokeRect(10, 10, 236, 236);
            ctx.fillStyle = '#ffffff';
            ctx.font = '700 84px Arial, sans-serif';
            ctx.fillText('AVE', 128, 128);
        }
        else if (kind === 'direction') {
            ctx.fillStyle = '#166534';
            ctx.fillRect(0, 0, 256, 256);
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 8;
            ctx.strokeRect(10, 10, 236, 236);
            ctx.fillStyle = '#ffffff';
            ctx.font = '700 58px Arial, sans-serif';
            ctx.fillText('AVE 1', 128, 98);
            ctx.fillText('ST 1', 128, 168);
        }
        else if (kind === 'school') {
            ctx.fillStyle = '#d9f99d';
            ctx.fillRect(0, 0, 256, 256);
            ctx.strokeStyle = '#111111';
            ctx.lineWidth = 10;
            ctx.strokeRect(14, 14, 228, 228);
            ctx.fillStyle = '#111111';
            ctx.font = '700 46px Arial, sans-serif';
            ctx.fillText('SCHOOL', 128, 104);
            ctx.fillText('ZONE', 128, 158);
        }
        else if (kind === 'parking') {
            ctx.fillStyle = '#1d4ed8';
            ctx.fillRect(0, 0, 256, 256);
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 10;
            ctx.strokeRect(14, 14, 228, 228);
            ctx.fillStyle = '#ffffff';
            ctx.font = '700 170px Arial, sans-serif';
            ctx.fillText('P', 128, 138);
        }
        else {
            ctx.fillStyle = '#facc15';
            ctx.fillRect(4, 4, 248, 248);
            ctx.strokeStyle = '#111111';
            ctx.lineWidth = 10;
            ctx.strokeRect(14, 14, 228, 228);
            ctx.fillStyle = '#111111';
            ctx.font = '700 72px Arial, sans-serif';
            ctx.fillText('PED', 128, 128);
        }
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
}

function drawArrowShape(): THREE.Shape {
    const s = new THREE.Shape();
    s.moveTo(0, 1.6);
    s.lineTo(0.7, 0.2);
    s.lineTo(0.3, 0.2);
    s.lineTo(0.3, -1.6);
    s.lineTo(-0.3, -1.6);
    s.lineTo(-0.3, 0.2);
    s.lineTo(-0.7, 0.2);
    s.closePath();
    return s;
}

function useInstances(ref: React.RefObject<THREE.InstancedMesh | null>, matrices: THREE.Matrix4[]) {
    useLayoutEffect(() => {
        const mesh = ref.current;
        if (!mesh)
            return;
        matrices.forEach((m, i) => mesh.setMatrixAt(i, m));
        mesh.instanceMatrix.needsUpdate = true;
    }, [ref, matrices]);
}

export function TrafficControls() {
    const layout = useMemo(() => buildTrafficControlLayout(), []);

    const poles = useMemo(() => {
        const out: THREE.Matrix4[] = [];
        for (const s of layout.signals)
            out.push(new THREE.Matrix4().makeTranslation(s.px, SIDEWALK_HEIGHT + POLE_HEIGHT / 2, s.pz));
        for (const s of layout.signs)
            out.push(new THREE.Matrix4().makeTranslation(s.x, SIDEWALK_HEIGHT + SIGN_POLE_HEIGHT / 2, s.z));
        return out;
    }, [layout]);

    const headHousings = useMemo(() => layout.signals.map((s) => {
        const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(s.facingX, 0, s.facingZ));
        return new THREE.Matrix4().compose(new THREE.Vector3(s.hx, HEAD_Y, s.hz), q, new THREE.Vector3(1, 1, 1));
    }), [layout]);

    const lampMatrices = useMemo(() => {
        const byKey: Record<string, THREE.Matrix4[]> = {};
        for (const axis of AXES)
            for (const color of COLORS)
                byKey[`${axis}-${color}`] = [];
        for (const s of layout.signals) {
            const n = new THREE.Vector3(s.facingX, 0, s.facingZ);
            const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n);
            for (const color of COLORS) {
                const p = new THREE.Vector3(s.hx + n.x * 0.19, LAMP_Y[color], s.hz + n.z * 0.19);
                byKey[`${s.axis}-${color}`].push(new THREE.Matrix4().compose(p, q, new THREE.Vector3(1, 1, 1)));
            }
        }
        return byKey;
    }, [layout]);

    const plateMatrices = useMemo(() => {
        const out: Record<PlateKind, THREE.Matrix4[]> = { stop: [], speed: [], pedestrian: [], street: [], parking: [], direction: [], school: [] };
        for (const s of layout.signs) {
            const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(s.normalX, 0, s.normalZ));
            const height = s.kind === 'street' ? STREET_NAME_HEIGHT : s.kind === 'stop' ? 2.45 : 2.25;
            const p = new THREE.Vector3(s.x + s.normalX * 0.05, SIDEWALK_HEIGHT + height, s.z + s.normalZ * 0.05);
            const scale = s.kind === 'stop' ? [0.8, 0.8] : s.kind === 'street' || s.kind === 'direction' ? [1.6, 0.45] : s.kind === 'parking' ? [0.55, 0.55] : [0.6, 0.6];
            out[s.kind].push(new THREE.Matrix4().compose(p, q, new THREE.Vector3(scale[0], scale[1], 1)));
        }
        return out;
    }, [layout]);

    const gratePlanes = useMemo(() => {
        const base = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);
        return layout.grates.map((g) => new THREE.Matrix4().compose(new THREE.Vector3(g.x, 0.06, g.z), base, new THREE.Vector3(g.sx, g.sz, 1)));
    }, [layout]);

    const arrowMatrices = useMemo(() => {
        const base = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);
        return layout.arrows.map((a) => {
            const turn = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(-a.dirX, -a.dirZ));
            const q = turn.clone().multiply(base);
            return new THREE.Matrix4().compose(new THREE.Vector3(a.x, 0.058, a.z), q, new THREE.Vector3(1, 1, 1));
        });
    }, [layout]);

    const lampMaterials = useMemo(() => {
        const out: Record<string, THREE.MeshStandardMaterial> = {};
        for (const axis of AXES)
            for (const color of COLORS)
                out[`${axis}-${color}`] = new THREE.MeshStandardMaterial({ color: LAMP_COLORS[color].off, emissive: LAMP_COLORS[color].on, emissiveIntensity: 0, roughness: 0.3 });
        return out;
    }, []);

    const textures = useMemo(() => ({
        stop: drawPlate('stop'),
        speed: drawPlate('speed'),
        pedestrian: drawPlate('pedestrian'),
        street: drawPlate('street'),
        parking: drawPlate('parking'),
        direction: drawPlate('direction'),
        school: drawPlate('school'),
    }), []);

    const poleRef = useRef<THREE.InstancedMesh>(null);
    const housingRef = useRef<THREE.InstancedMesh>(null);
    const lampRefs = useRef<Record<string, THREE.InstancedMesh | null>>({});
    const stopRef = useRef<THREE.InstancedMesh>(null);
    const speedRef = useRef<THREE.InstancedMesh>(null);
    const pedRef = useRef<THREE.InstancedMesh>(null);
    const streetRef = useRef<THREE.InstancedMesh>(null);
    const parkingRef = useRef<THREE.InstancedMesh>(null);
    const grateRef = useRef<THREE.InstancedMesh>(null);
    const directionRef = useRef<THREE.InstancedMesh>(null);
    const schoolRef = useRef<THREE.InstancedMesh>(null);
    const arrowRef = useRef<THREE.InstancedMesh>(null);

    useInstances(poleRef, poles);
    useInstances(housingRef, headHousings);
    useInstances(stopRef, plateMatrices.stop);
    useInstances(speedRef, plateMatrices.speed);
    useInstances(pedRef, plateMatrices.pedestrian);
    useInstances(streetRef, plateMatrices.street);
    useInstances(parkingRef, plateMatrices.parking);
    useInstances(grateRef, gratePlanes);
    useInstances(directionRef, plateMatrices.direction);
    useInstances(schoolRef, plateMatrices.school);
    useInstances(arrowRef, arrowMatrices);
    useLayoutEffect(() => {
        for (const key of Object.keys(lampMatrices)) {
            const mesh = lampRefs.current[key];
            if (!mesh)
                continue;
            lampMatrices[key].forEach((m, i) => mesh.setMatrixAt(i, m));
            mesh.instanceMatrix.needsUpdate = true;
        }
    }, [lampMatrices]);

    useFrame((state) => {
        const t = state.clock.elapsedTime;
        for (const axis of AXES) {
            const phase = getTrafficSignalPhase(t, axis);
            for (const color of COLORS) {
                lampMaterials[`${axis}-${color}`].emissiveIntensity = phase === color ? 2.2 : 0;
            }
        }
    });

    const arrowShape = useMemo(() => drawArrowShape(), []);
    const arrowGeometry = useMemo(() => new THREE.ShapeGeometry(arrowShape), [arrowShape]);

    return (<group>
      <instancedMesh ref={poleRef} args={[undefined, undefined, poles.length]} castShadow receiveShadow frustumCulled={false}>
        <cylinderGeometry args={[0.07, 0.09, 1, 10]}/>
        <meshStandardMaterial color="#64748b" roughness={0.6} metalness={0.5}/>
      </instancedMesh>
      <instancedMesh ref={housingRef} args={[undefined, undefined, headHousings.length]} castShadow frustumCulled={false}>
        <boxGeometry args={[0.42, 1.2, 0.3]}/>
        <meshStandardMaterial color="#111827" roughness={0.5}/>
      </instancedMesh>
      {AXES.flatMap((axis) => COLORS.map((color) => {
            const key = `${axis}-${color}`;
            const count = lampMatrices[key].length;
            return (<instancedMesh key={key} ref={(el: THREE.InstancedMesh | null) => { lampRefs.current[key] = el; }} args={[undefined, lampMaterials[key], count]} frustumCulled={false}>
            <cylinderGeometry args={[0.14, 0.14, 0.06, 14]}/>
          </instancedMesh>);
        }))}
      <instancedMesh ref={stopRef} args={[undefined, undefined, plateMatrices.stop.length]} frustumCulled={false}>
        <planeGeometry args={[1, 1]}/>
        <meshStandardMaterial map={textures.stop} transparent alphaTest={0.5} roughness={0.5}/>
      </instancedMesh>
      <instancedMesh ref={speedRef} args={[undefined, undefined, plateMatrices.speed.length]} frustumCulled={false}>
        <planeGeometry args={[1, 1]}/>
        <meshStandardMaterial map={textures.speed} transparent alphaTest={0.5} side={THREE.DoubleSide} roughness={0.5}/>
      </instancedMesh>
      <instancedMesh ref={pedRef} args={[undefined, undefined, plateMatrices.pedestrian.length]} frustumCulled={false}>
        <planeGeometry args={[1, 1]}/>
        <meshStandardMaterial map={textures.pedestrian} roughness={0.5}/>
      </instancedMesh>
      <instancedMesh ref={streetRef} args={[undefined, undefined, plateMatrices.street.length]} frustumCulled={false}>
        <planeGeometry args={[1, 1]}/>
        <meshStandardMaterial map={textures.street} roughness={0.5}/>
      </instancedMesh>
      <instancedMesh ref={parkingRef} args={[undefined, undefined, plateMatrices.parking.length]} frustumCulled={false}>
        <planeGeometry args={[1, 1]}/>
        <meshStandardMaterial map={textures.parking} roughness={0.5}/>
      </instancedMesh>
      <instancedMesh ref={directionRef} args={[undefined, undefined, plateMatrices.direction.length]} frustumCulled={false}>
        <planeGeometry args={[1, 1]}/>
        <meshStandardMaterial map={textures.direction} roughness={0.5}/>
      </instancedMesh>
      <instancedMesh ref={schoolRef} args={[undefined, undefined, plateMatrices.school.length]} frustumCulled={false}>
        <planeGeometry args={[1, 1]}/>
        <meshStandardMaterial map={textures.school} side={THREE.DoubleSide} roughness={0.5}/>
      </instancedMesh>
      <instancedMesh ref={grateRef} args={[undefined, undefined, gratePlanes.length]} frustumCulled={false}>
        <planeGeometry args={[1, 1]}/>
        <meshStandardMaterial color="#1f2328" roughness={0.7} metalness={0.4} polygonOffset polygonOffsetFactor={-4} polygonOffsetUnits={-4}/>
      </instancedMesh>
      <instancedMesh ref={arrowRef} args={[arrowGeometry, undefined, arrowMatrices.length]} frustumCulled={false}>
        <meshStandardMaterial color="#f4f4ef" roughness={0.55} polygonOffset polygonOffsetFactor={-6} polygonOffsetUnits={-6}/>
      </instancedMesh>
    </group>);
}
