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
                speed: 38 + Math.random() * 18,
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
        if (!isRaining)
            return;
        const dt = clampDelta(rawDelta);
        const { playerPos, activeInteriorId } = useGameStore.getState();
        if (activeInteriorId)
            return;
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
        const windTiltX = weather === 'storm' ? 0.16 : 0.06;
        if (rainRef.current) {
            for (let i = 0; i < dropCount; i++) {
                const d = drops[i];
                d.oy -= d.speed * dt;
                d.ox += windTiltX * d.speed * dt;
                if (d.oy < 0) {
                    d.oy += 44;
                    d.ox = (Math.random() - 0.5) * 90;
                    d.oz = (Math.random() - 0.5) * 90;
                }
                dummy.position.set(px + d.ox, py + d.oy, pz + d.oz);
                dummy.rotation.set(0, 0, -windTiltX);
                dummy.scale.set(1, weather === 'heavy-rain' || weather === 'storm' ? 1.35 : 1, 1);
                dummy.updateMatrix();
                rainRef.current.setMatrixAt(i, dummy.matrix);
            }
            rainRef.current.instanceMatrix.needsUpdate = true;
        }
        if (splashRef.current) {
            for (let i = 0; i < MAX_SPLASHES; i++) {
                const sp = splashes[i];
                sp.phase += dt * 2.6;
                if (sp.phase > 1) {
                    sp.phase -= 1;
                    sp.ox = (Math.random() - 0.5) * 52;
                    sp.oz = (Math.random() - 0.5) * 52;
                }
                const s = 0.25 + sp.phase * 0.9;
                dummy.position.set(px + sp.ox, 0.24, pz + sp.oz);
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
    return (<group>
      <instancedMesh ref={rainRef} args={[undefined, undefined, MAX_DROPS]} frustumCulled={false}>
        <cylinderGeometry args={[0.032, 0.032, 2.25, 4]}/>
        <meshBasicMaterial color="#dbeafe" transparent opacity={weather === 'storm' ? 0.62 : 0.48} depthWrite={false}/>
      </instancedMesh>
      <instancedMesh ref={splashRef} args={[undefined, undefined, MAX_SPLASHES]} frustumCulled={false}>
        <ringGeometry args={[0.2, 0.32, 12]}/>
        <meshBasicMaterial color="#e0f2fe" transparent opacity={0.4} depthWrite={false} side={THREE.DoubleSide}/>
      </instancedMesh>
    </group>);
}
