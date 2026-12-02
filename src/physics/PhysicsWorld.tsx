import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Body } from 'cannon-es';
import { useGameStore } from '../store/useGameStore';
import { clampDelta } from '../utils/frameDelta';
import { liveActiveVehicle, livePlayer } from '../vehicles/liveMotion';
import { createPropSim, type DynamicProp } from './propSim';
const FIXED_STEP = 1 / 60;
const MAX_SUBSTEPS = 2;
const PLAYER_PUSHER_Y = 0.85;
export function PhysicsWorld() {
    const activeInteriorId = useGameStore((s) => s.activeInteriorId);
    const introPlaying = useGameStore((s) => s.introPlaying);
    const coneRef = useRef<THREE.InstancedMesh>(null);
    const crateRef = useRef<THREE.InstancedMesh>(null);
    const barrierRef = useRef<THREE.InstancedMesh>(null);
    const ballRef = useRef<THREE.InstancedMesh>(null);
    const sim = useMemo(() => createPropSim(), []);
    const dummy = useMemo(() => new THREE.Object3D(), []);
    const syncAll = useMemo(() => (force = false) => {
        const syncList = (mesh: THREE.InstancedMesh | null, list: DynamicProp[]) => {
            if (!mesh)
                return;
            if (!force && !list.some((item) => item.body.sleepState !== Body.SLEEPING))
                return;
            list.forEach((item, i) => {
                const bp = item.body.position;
                const bq = item.body.quaternion;
                dummy.position.set(bp.x, bp.y, bp.z);
                dummy.quaternion.set(bq.x, bq.y, bq.z, bq.w);
                dummy.scale.set(1, 1, 1);
                dummy.updateMatrix();
                mesh.setMatrixAt(i, dummy.matrix);
            });
            mesh.instanceMatrix.needsUpdate = true;
        };
        syncList(coneRef.current, sim.cones);
        syncList(crateRef.current, sim.crates);
        syncList(barrierRef.current, sim.barriers);
        syncList(ballRef.current, sim.balls);
    }, [sim, dummy]);
    useEffect(() => {
        const col = new THREE.Color();
        if (ballRef.current) {
            sim.balls.forEach((b, i) => {
                col.set(b.color);
                ballRef.current!.setColorAt(i, col);
            });
            if (ballRef.current.instanceColor)
                ballRef.current.instanceColor.needsUpdate = true;
        }
        syncAll(true);
    }, [sim, syncAll]);
    useFrame((_, rawDelta) => {
        if (activeInteriorId)
            return;
        const store = useGameStore.getState();
        if (store.isPaused || store.introPlaying)
            return;
        const dt = clampDelta(rawDelta);
        const pp = livePlayer.position;
        const pv = livePlayer.velocity;
        if (!livePlayer.inVehicle) {
            sim.playerPusher.position.set(pp.x, pp.y + PLAYER_PUSHER_Y, pp.z);
            sim.playerPusher.velocity.set(pv.x, 0, pv.z);
        }
        else {
            sim.playerPusher.position.set(0, -40, 0);
            sim.playerPusher.velocity.set(0, 0, 0);
        }
        sim.playerPusher.aabbNeedsUpdate = true;
        const activeId = store.activeVehicleId;
        if (activeId && liveActiveVehicle.activeId === activeId) {
            const vp = liveActiveVehicle.position;
            const yaw = liveActiveVehicle.yaw;
            const sp = liveActiveVehicle.speed;
            sim.vehiclePusher.position.set(vp.x, vp.y + PLAYER_PUSHER_Y, vp.z);
            sim.vehiclePusher.quaternion.setFromEuler(0, yaw, 0);
            sim.vehiclePusher.velocity.set(Math.sin(yaw) * sp, 0, Math.cos(yaw) * sp);
            sim.vehiclePusher.aabbNeedsUpdate = true;
            const wakeRadiusSq = 14 * 14;
            for (const list of [sim.cones, sim.crates, sim.barriers, sim.balls]) {
                for (const item of list) {
                    const dx = item.body.position.x - vp.x;
                    const dz = item.body.position.z - vp.z;
                    if (dx * dx + dz * dz < wakeRadiusSq)
                        item.body.wakeUp();
                }
            }
        }
        else {
            sim.vehiclePusher.position.set(0, -40, 0);
            sim.vehiclePusher.velocity.set(0, 0, 0);
            sim.vehiclePusher.aabbNeedsUpdate = true;
        }
        const pWakeSq = 4.5 * 4.5;
        for (const list of [sim.cones, sim.crates, sim.barriers, sim.balls]) {
            for (const item of list) {
                const dx = item.body.position.x - pp.x;
                const dz = item.body.position.z - pp.z;
                if (dx * dx + dz * dz < pWakeSq)
                    item.body.wakeUp();
            }
        }
        sim.world.step(FIXED_STEP, dt, MAX_SUBSTEPS);
        syncAll();
    });
    if (activeInteriorId)
        return null;
    return (<group visible={!introPlaying}>

      <instancedMesh ref={coneRef} args={[undefined, undefined, sim.cones.length]} castShadow={!introPlaying} frustumCulled={false}>
        <coneGeometry args={[0.32, 0.85, 10]}/>
        <meshStandardMaterial color="#f97316" roughness={0.55}/>
      </instancedMesh>

      <instancedMesh ref={crateRef} args={[undefined, undefined, sim.crates.length]} castShadow={!introPlaying} receiveShadow frustumCulled={false}>
        <boxGeometry args={[1.2, 1.2, 1.2]}/>
        <meshStandardMaterial color="#b4834c" roughness={0.85}/>
      </instancedMesh>

      <instancedMesh ref={barrierRef} args={[undefined, undefined, sim.barriers.length]} castShadow={!introPlaying} receiveShadow frustumCulled={false}>
        <boxGeometry args={[2.8, 1.0, 0.76]}/>
        <meshStandardMaterial color="#ea580c" roughness={0.7}/>
      </instancedMesh>

      <instancedMesh ref={ballRef} args={[undefined, undefined, sim.balls.length]} castShadow={!introPlaying} frustumCulled={false}>
        <sphereGeometry args={[0.55, 16, 12]}/>
        <meshStandardMaterial roughness={0.28} metalness={0.05}/>
      </instancedMesh>
    </group>);
}
