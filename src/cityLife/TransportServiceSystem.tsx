import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { ALL_CITY_PLACES } from '../config/cityPlaces';
import { getSurfaceHeight } from '../config/cityLayout';
import { useGameStore } from '../store/useGameStore';
import { clampDelta } from '../utils/frameDelta';
import { VehicleBodyMesh } from '../vehicles/VehicleModels';
import { createTransportWorld, stepTransportServices, type TransportNode } from './transportServices';

const NODE_SUBTYPES: Record<string, TransportNode['kind']> = {
    'taxi-stand': 'taxi',
    'bus-stop': 'bus',
    'bus-terminal': 'bus',
    'interstate-bus-terminal': 'bus',
    'ev-charging': 'charger',
};

interface RenderVehicle {
    key: string;
    nodeId: string;
    kind: 'taxi' | 'bus' | 'charger';
    index: number;
    dx: number;
    dz: number;
    yaw: number;
}

function createRng(seed: number): () => number {
    let s = seed >>> 0;
    return () => {
        s = (s * 1664525 + 1013904223) >>> 0;
        return s / 4294967296;
    };
}

export function TransportServiceSystem() {
    const places = useMemo(
        () => ALL_CITY_PLACES.filter((p) => NODE_SUBTYPES[p.subType] !== undefined),
        [],
    );
    const nodes = useMemo<TransportNode[]>(
        () => places.map((p) => ({ id: p.id, name: p.name, kind: NODE_SUBTYPES[p.subType], x: p.entrance[0], z: p.entrance[1] })),
        [places],
    );
    const world = useMemo(() => createTransportWorld(nodes), [nodes]);
    const rng = useMemo(() => createRng(90210), []);
    const groups = useRef<(THREE.Group | null)[]>([]);

    const vehicles = useMemo<RenderVehicle[]>(() => {
        const out: RenderVehicle[] = [];
        const nodeById = new Map(nodes.map((n) => [n.id, n]));
        for (const taxi of world.taxis) {
            const node = nodeById.get(taxi.nodeId);
            if (!node) continue;
            const locals = world.taxis.filter((t) => t.nodeId === taxi.nodeId);
            const index = locals.findIndex((t) => t.id === taxi.id);
            out.push({ key: `taxi-${taxi.id}`, nodeId: taxi.nodeId, kind: 'taxi', index, dx: 0, dz: (index - (locals.length - 1) / 2) * 6.2, yaw: taxi.yaw });
        }
        for (const bus of world.buses) {
            out.push({ key: `bus-${bus.id}`, nodeId: bus.nodeId, kind: 'bus', index: 0, dx: 0, dz: 0, yaw: 0 });
        }
        for (const charger of world.chargers) {
            const locals = world.chargers.filter((c) => c.nodeId === charger.nodeId);
            const index = locals.findIndex((c) => c.id === charger.id);
            out.push({
                key: `ev-${charger.id}`,
                nodeId: charger.nodeId,
                kind: 'charger',
                index,
                dx: (index % 2 === 0 ? -1 : 1) * 3.4,
                dz: (Math.floor(index / 2) - 0.5) * 6.4,
                yaw: Math.PI / 2,
            });
        }
        return out;
    }, [nodes, world]);

    const nodeById = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);

    useFrame((_, rawDelta) => {
        const store = useGameStore.getState();
        if (store.isPaused || store.isMapOpen || store.activeInteriorId || store.introPlaying) return;
        const dt = clampDelta(rawDelta);
        stepTransportServices(world, dt, store.timeOfDay, rng);

        for (let i = 0; i < vehicles.length; i++) {
            const v = vehicles[i];
            const group = groups.current[i];
            if (!group) continue;
            const node = nodeById.get(v.nodeId);
            if (!node) {
                group.visible = false;
                continue;
            }
            let visible = false;
            if (v.kind === 'taxi') {
                const taxi = world.taxis.find((t) => `taxi-${t.id}` === v.key);
                visible = Boolean(taxi?.present);
            } else if (v.kind === 'bus') {
                const bus = world.buses.find((b) => `bus-${b.id}` === v.key);
                visible = bus?.phase === 'dwelling';
            } else {
                const charger = world.chargers.find((c) => `ev-${c.id}` === v.key);
                visible = Boolean(charger?.occupied);
            }
            group.visible = visible;
            if (!visible) continue;
            const x = node.x + v.dx;
            const z = node.z + v.dz;
            group.position.set(x, getSurfaceHeight(x, z, 0.04), z);
            group.rotation.y = v.yaw;
        }
    });

    if (!nodes.length) return null;

    return (
        <>
            {vehicles.map((v, index) => (
                <group
                    key={v.key}
                    ref={(node) => {
                        groups.current[index] = node;
                    }}
                >
                    {v.kind === 'taxi' && <VehicleBodyMesh vehicleClass="sedan" color="#f2c14e" vehicleId="service-taxi" showTaxiSign headlightsOn simplified />}
                    {v.kind === 'bus' && <VehicleBodyMesh vehicleClass="bus" color="#0ea5e9" headlightsOn simplified />}
                    {v.kind === 'charger' && <VehicleBodyMesh vehicleClass="sedan" color="#334155" vehicleId="service-ev-charger" simplified />}
                </group>
            ))}
        </>
    );
}

