import { getSurfaceHeight } from '../config/cityLayout';
import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '../store/useGameStore';
import { clampDelta } from '../utils/frameDelta';
import { audioEngine } from '../audio/AudioEngine';
const MAX_DROPS = 750;
const MAX_SPLASHES = 64;
export function WeatherSystem() {
    const weather = useGameStore((s) => s.weather);
    const quality = useGameStore((s) => s.quality);
    const inside = useGameStore(s => Boolean(s.activeInteriorId));
    const previous = useRef<THREE.Vector3 | null>(null);
    const rainRef = useRef<THREE.InstancedMesh>(null);
    const splashRef = useRef<THREE.InstancedMesh>(null);
    const thunderTimerRef = useRef(5.5);
    const isRaining = weather === 'rain' || weather === 'heavy-rain' || weather === 'storm';
    const dropCount = weather === 'storm' || weather === 'heavy-rain'
        ? quality === 'LOW'
            ? 260
            : MAX_DROPS
        : weather === 'rain'
            ? quality === 'LOW'
                ? 160
                : 420
            : 0;
    const drops = useMemo(() => {
        const arr: {
            ox: number;
            oy: number;
            oz: number;
            speed: number;
        }[] = [];
        for (let i = 0; i < MAX_DROPS; i++) {
            arr.push({
                ox: (Math.random() - 0.5) * 90,
                oy: Math.random() * 44,
                oz: (Math.random() - 0.5) * 90,
                speed: 15 + Math.random() * 9,
            });
        }
        return arr;
    }, []);
    const splashes = useMemo(() => {
        const arr: {
            ox: number;
            oz: number;
            phase: number;
        }[] = [];
        for (let i = 0; i < MAX_SPLASHES; i++) {
            arr.push({
                ox: (Math.random() - 0.5) * 52,
                oz: (Math.random() - 0.5) * 52,
                phase: Math.random(),
            });
        }
        return arr;
    }, []);
    const dummy = useMemo(() => new THREE.Object3D(), []);
    useEffect(() => {
        if (rainRef.current)
            rainRef.current.count = dropCount;
        if (splashRef.current)
            splashRef.current.count = isRaining ? MAX_SPLASHES : 0;
    }, [dropCount, isRaining]);
    useFrame((_, rawDelta) => {
        if (!isRaining) return;
        const dt = clampDelta(rawDelta);
        const { playerPos, activeInteriorId } = useGameStore.getState();
        if (activeInteriorId) return;
        if (weather === 'storm') {
            thunderTimerRef.current -= dt;
            if (thunderTimerRef.current <= 0) {
                audioEngine.playThunder();
                thunderTimerRef.current = 7 + Math.random() * 11;
            }
        }
        const px = playerPos[0];
        const py = playerPos[1];
        const pz = playerPos[2];
        // Subtract camera travel before wrapping, so nearby rain stays in world space.
        const last = previous.current;
        const dx = last ? px - last.x : 0;
        const dy = last ? py - last.y : 0;
        const dz = last ? pz - last.z : 0;
        if (last) last.set(px, py, pz);
        else previous.current = new THREE.Vector3(px, py, pz);
        const windTiltX = weather === 'storm' ? 0.16 : 0.06;
        if (rainRef.current) {
            for (let i = 0; i < dropCount; i++) {
                const d = drops[i];
                d.oy -= d.speed * dt + dy;
                d.ox += windTiltX * d.speed * dt - dx;
                d.oz -= dz;
                if (d.oy < 0 || d.oy > 44) {
                    d.oy = THREE.MathUtils.euclideanModulo(d.oy, 44);
                    d.ox = (Math.random() - 0.5) * 90;
                    d.oz = (Math.random() - 0.5) * 90;
                }
                if (Math.abs(d.ox) > 45) d.ox = THREE.MathUtils.euclideanModulo(d.ox + 45, 90) - 45;
                if (Math.abs(d.oz) > 45) d.oz = THREE.MathUtils.euclideanModulo(d.oz + 45, 90) - 45;
                dummy.position.set(px + d.ox, py + d.oy - 3, pz + d.oz);
                dummy.rotation.set(0, 0, windTiltX);
                dummy.scale.set(1, weather === 'heavy-rain' || weather === 'storm' ? 1.35 : 1, 1);
                dummy.updateMatrix();
                rainRef.current.setMatrixAt(i, dummy.matrix);
            }
            rainRef.current.instanceMatrix.needsUpdate = true;
        }
        if (splashRef.current) {
            for (let i = 0; i < MAX_SPLASHES; i++) {
                const sp = splashes[i];
                sp.ox -= dx;
                sp.oz -= dz;
                sp.phase += dt * 2.6;
                if (sp.phase > 1 || Math.abs(sp.ox) > 26 || Math.abs(sp.oz) > 26) {
                    sp.phase = Math.max(0, sp.phase - 1);
                    sp.ox = (Math.random() - 0.5) * 52;
                    sp.oz = (Math.random() - 0.5) * 52;
                }
                const s = 0.25 + sp.phase * 0.9;
                const ground = getSurfaceHeight(px + sp.ox, pz + sp.oz);
                dummy.position.set(px + sp.ox, ground + 0.025, pz + sp.oz);
                dummy.rotation.set(-Math.PI / 2, 0, 0);
                dummy.scale.set(s, s, 1);
                dummy.updateMatrix();
                splashRef.current.setMatrixAt(i, dummy.matrix);
            }
            splashRef.current.instanceMatrix.needsUpdate = true;
        }
    });
    if (!isRaining)
        return null;
    return (<group visible={!inside}>
      <instancedMesh ref={rainRef} args={[undefined, undefined, MAX_DROPS]} frustumCulled={false}>
        <cylinderGeometry args={[0.009, 0.013, 0.76, 3]}/>
        <meshBasicMaterial color="#dbeafe" transparent opacity={weather === 'storm' ? 0.62 : 0.48} depthWrite={false}/>
      </instancedMesh>
      <instancedMesh ref={splashRef} args={[undefined, undefined, MAX_SPLASHES]} frustumCulled={false}>
        <ringGeometry args={[0.115, 0.135, 16]}/>
        <meshBasicMaterial color="#e0f2fe" transparent opacity={0.4} depthWrite={false} side={THREE.DoubleSide}/>
      </instancedMesh>
    </group>);
}
