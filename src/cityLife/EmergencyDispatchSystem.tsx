import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { audioEngine } from '../audio/AudioEngine';
import { ALL_CITY_PLACES } from '../config/cityPlaces';
import { getSurfaceHeight } from '../config/cityLayout';
import { useGameStore } from '../store/useGameStore';
import { clampDelta } from '../utils/frameDelta';
import { liveDispatchSirens, livePlayer } from '../vehicles/liveMotion';
import { VehicleBodyMesh } from '../vehicles/VehicleModels';
import { createDispatchWorld, stepDispatch, type DispatchStation } from './emergencyDispatch';

const STATION_SUBTYPES: Record<string, 'ambulance' | 'fire'> = {
    'ambulance-station': 'ambulance',
    'fire-station': 'fire',
};

const DISPATCH_COLORS: Record<'ambulance' | 'fire', string> = {
    ambulance: '#f8fafc',
    fire: '#dc2626',
};

function readStations(): DispatchStation[] {
    const out: DispatchStation[] = [];
    for (const place of ALL_CITY_PLACES) {
        const kind = STATION_SUBTYPES[place.subType];
        if (!kind) continue;
        out.push({ id: place.id, name: place.name, kind, x: place.position[0], z: place.position[2] });
    }
    return out;
}

function createRng(seed: number): () => number {
    let s = seed >>> 0;
    return () => {
        s = (s * 1664525 + 1013904223) >>> 0;
        return s / 4294967296;
    };
}

const INCIDENT_SITES = ALL_CITY_PLACES.filter((p) => !STATION_SUBTYPES[p.subType]);

function pickIncidentPoint(rng: () => number): readonly [number, number] {
    const site = INCIDENT_SITES[Math.floor(rng() * INCIDENT_SITES.length) % INCIDENT_SITES.length];
    const jitterX = (rng() - 0.5) * 10;
    const jitterZ = (rng() - 0.5) * 10;
    return [site.position[0] + jitterX, site.position[2] + jitterZ];
}

export function EmergencyDispatchSystem() {
    const stations = useMemo(readStations, []);
    const world = useMemo(() => createDispatchWorld(stations), [stations]);
    const rng = useMemo(() => createRng(20261), []);
    const groups = useRef<(THREE.Group | null)[]>([]);
    const sirenTimer = useRef(0);

    useEffect(() => {
        liveDispatchSirens.length = 0;
        return () => {
            liveDispatchSirens.length = 0;
        };
    }, []);

    useFrame((_, rawDelta) => {
        const store = useGameStore.getState();
        if (store.isPaused || store.isMapOpen || store.activeInteriorId || store.introPlaying) {
            liveDispatchSirens.length = 0;
            return;
        }
        const dt = clampDelta(rawDelta);
        stepDispatch(world, dt, store.timeOfDay, rng, pickIncidentPoint);

        liveDispatchSirens.length = 0;
        let nearestResponding = Infinity;
        for (let i = 0; i < world.units.length; i++) {
            const unit = world.units[i];
            const surfaceY = getSurfaceHeight(unit.x, unit.z, 0.02);
            const group = groups.current[i];
            if (group) {
                group.position.set(unit.x, surfaceY, unit.z);
                group.rotation.y = unit.yaw;
                group.visible = true;
            }
            if (unit.phase === 'responding') {
                liveDispatchSirens.push({ x: unit.x, y: surfaceY + 1.0, z: unit.z });
                nearestResponding = Math.min(
                    nearestResponding,
                    Math.hypot(unit.x - livePlayer.position.x, unit.z - livePlayer.position.z),
                );
            }
        }

        sirenTimer.current = Math.max(0, sirenTimer.current - dt);
        if (nearestResponding < 90 && sirenTimer.current <= 0) {
            sirenTimer.current = 1.4;
            audioEngine.playSirenPulse();
        }
    });

    if (!stations.length) return null;

    return (
        <>
            {world.units.map((unit, index) => (
                <group
                    key={unit.id}
                    ref={(node) => {
                        groups.current[index] = node;
                    }}
                >
                    <VehicleBodyMesh
                        vehicleClass={unit.kind === 'ambulance' ? 'ambulance' : 'truck'}
                        color={DISPATCH_COLORS[unit.kind]}
                        headlightsOn
                        simplified={false}
                    />
                </group>
            ))}
        </>
    );
}
