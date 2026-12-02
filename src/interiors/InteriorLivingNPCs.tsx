import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { CityPlace } from '../config/cityPlaces';
import { shopForSubType } from '../economy/shopStock';
import { npcGroceryTrip } from '../economy/npcShopping';
import { useGameStore } from '../store/useGameStore';
import { useGroceryStore } from '../store/useGroceryStore';
import { clampDelta } from '../utils/frameDelta';
import { HandCarryProp, ShoppingTrolleyMesh } from '../world/CarryProps';
import { setIndoorSpeechEntries, clearIndoorSpeech, type IndoorSpeechEntry } from '../social/indoorSpeech';
import {
    buildInteriorLivingRoster,
    getGrocerySim,
    getMuseumSim,
    stepGrocerySimulation,
    stepMuseumSimulation,
    type CarryItemKind,
    type GroceryNpcAgent,
    type GrocerySimulationState,
    type MuseumNpcAgent,
    type MuseumSimulationState,
} from '../cityLife/worldSimulation';

interface ArticulatedIndoorHumanProps {
    shirtColor: string;
    pantsColor: string;
    skinColor: string;
    hairColor: string;
    carryItem?: CarryItemKind;
    trolley?: boolean;
    registerRef: (el: HumanAnimRig | null) => void;
}

interface HumanAnimRig {
    root: THREE.Group | null;
    leftLeg: THREE.Group | null;
    rightLeg: THREE.Group | null;
    leftArm: THREE.Group | null;
    rightArm: THREE.Group | null;
    rightForearm: THREE.Group | null;
    torso: THREE.Group | null;
}

function ArticulatedIndoorHuman({
    shirtColor,
    pantsColor,
    skinColor,
    hairColor,
    carryItem = 'none',
    trolley = false,
    registerRef,
}: ArticulatedIndoorHumanProps) {
    const rigRef = useRef<HumanAnimRig>({
        root: null,
        leftLeg: null,
        rightLeg: null,
        leftArm: null,
        rightArm: null,
        rightForearm: null,
        torso: null,
    });

    const syncRef = () => registerRef(rigRef.current);

    return (
        <group
            ref={(el) => {
                rigRef.current.root = el;
                syncRef();
            }}
        >
            {trolley && (
                <group position={[0, 0, 0.42]}>
                    <ShoppingTrolleyMesh />
                </group>
            )}
            <group
                ref={(el) => {
                    rigRef.current.torso = el;
                    syncRef();
                }}
                position={[0, 0.94, 0]}
            >
                <mesh position={[0, 0.23, 0]} castShadow>
                    <boxGeometry args={[0.36, 0.44, 0.21]} />
                    <meshStandardMaterial color={shirtColor} roughness={0.65} />
                </mesh>
                <group position={[0, 0.56, 0]}>
                    <mesh castShadow>
                        <boxGeometry args={[0.21, 0.23, 0.21]} />
                        <meshStandardMaterial color={skinColor} roughness={0.62} />
                    </mesh>
                    <mesh position={[0, 0.1, -0.01]} castShadow>
                        <boxGeometry args={[0.23, 0.09, 0.23]} />
                        <meshStandardMaterial color={hairColor} roughness={0.8} />
                    </mesh>
                </group>
                <group
                    ref={(el) => {
                        rigRef.current.leftArm = el;
                        syncRef();
                    }}
                    position={[-0.24, 0.38, 0]}
                >
                    <mesh position={[0, -0.22, 0]} castShadow>
                        <boxGeometry args={[0.095, 0.44, 0.1]} />
                        <meshStandardMaterial color={shirtColor} roughness={0.65} />
                    </mesh>
                    <mesh position={[0, -0.47, 0]}>
                        <boxGeometry args={[0.075, 0.08, 0.08]} />
                        <meshStandardMaterial color={skinColor} roughness={0.65} />
                    </mesh>
                </group>
                <group
                    ref={(el) => {
                        rigRef.current.rightArm = el;
                        syncRef();
                    }}
                    position={[0.24, 0.38, 0]}
                >
                    <mesh position={[0, -0.13, 0]} castShadow>
                        <boxGeometry args={[0.095, 0.26, 0.1]} />
                        <meshStandardMaterial color={shirtColor} roughness={0.65} />
                    </mesh>
                    <group
                        ref={(el) => {
                            rigRef.current.rightForearm = el;
                            syncRef();
                        }}
                        position={[0, -0.26, 0]}
                    >
                        <mesh position={[0, -0.12, 0]} castShadow>
                            <boxGeometry args={[0.085, 0.24, 0.09]} />
                            <meshStandardMaterial color={shirtColor} roughness={0.65} />
                        </mesh>
                        <mesh position={[0, -0.25, 0]}>
                            <boxGeometry args={[0.075, 0.08, 0.08]} />
                            <meshStandardMaterial color={skinColor} roughness={0.65} />
                        </mesh>
                        <group position={[0, -0.28, 0.03]}>
                            <HandCarryProp kind={carryItem} />
                        </group>
                    </group>
                </group>
            </group>
            <group
                ref={(el) => {
                    rigRef.current.leftLeg = el;
                    syncRef();
                }}
                position={[-0.095, 0.88, 0]}
            >
                <mesh position={[0, -0.41, 0]} castShadow>
                    <boxGeometry args={[0.12, 0.82, 0.13]} />
                    <meshStandardMaterial color={pantsColor} roughness={0.78} />
                </mesh>
            </group>
            <group
                ref={(el) => {
                    rigRef.current.rightLeg = el;
                    syncRef();
                }}
                position={[0.095, 0.88, 0]}
            >
                <mesh position={[0, -0.41, 0]} castShadow>
                    <boxGeometry args={[0.12, 0.82, 0.13]} />
                    <meshStandardMaterial color={pantsColor} roughness={0.78} />
                </mesh>
            </group>
        </group>
    );
}

function applyRigMotion(
    rig: HumanAnimRig | null | undefined,
    x: number,
    y: number,
    z: number,
    yaw: number,
    phase: number,
    moving: boolean,
    seated: boolean,
    armReach: number,
    hasTrolley: boolean,
    hasBagOrBasket: boolean,
) {
    if (!rig || !rig.root) return;
    rig.root.position.set(x, y, z);
    rig.root.rotation.y = yaw;
    if (seated) {
        if (rig.torso) rig.torso.position.y = 0.62;
        if (rig.leftLeg) {
            rig.leftLeg.position.y = 0.52;
            rig.leftLeg.rotation.x = -Math.PI / 2 + 0.12;
        }
        if (rig.rightLeg) {
            rig.rightLeg.position.y = 0.52;
            rig.rightLeg.rotation.x = -Math.PI / 2 + 0.12;
        }
        if (rig.leftArm) rig.leftArm.rotation.x = -0.35;
        if (rig.rightArm) rig.rightArm.rotation.x = -0.45;
        return;
    }
    if (rig.torso) rig.torso.position.y = moving ? 0.94 + Math.abs(Math.sin(phase)) * 0.03 : 0.94;
    const legSwing = moving ? Math.sin(phase) * 0.5 : 0;
    if (rig.leftLeg) {
        rig.leftLeg.position.y = 0.88;
        rig.leftLeg.rotation.x = legSwing;
    }
    if (rig.rightLeg) {
        rig.rightLeg.position.y = 0.88;
        rig.rightLeg.rotation.x = -legSwing;
    }
    if (rig.leftArm) {
        rig.leftArm.rotation.x = hasTrolley ? -0.68 : -legSwing * 0.72;
    }
    if (rig.rightArm) {
        rig.rightArm.rotation.x = armReach > 0.05
            ? -1.1 * armReach
            : hasTrolley
                ? -0.68
                : hasBagOrBasket
                    ? -0.25 + legSwing * 0.2
                    : legSwing * 0.72;
    }
    if (rig.rightForearm) {
        rig.rightForearm.rotation.x = armReach > 0.05
            ? -0.35
            : hasTrolley
                ? -0.4
                : hasBagOrBasket
                    ? -0.75
                    : -0.2;
    }
}

function groceryLineForStage(stage: GroceryNpcAgent['stage']): string {
    switch (stage) {
        case 'approaching-door':
        case 'entering':
        case 'taking-carrier':
            return 'Grabbing a basket before browsing the aisles.';
        case 'browsing-aisle':
            return 'Looking for fresh produce and pantry staples.';
        case 'picking-item':
            return 'Picking items right off the shelf.';
        case 'moving-to-queue':
        case 'waiting-in-queue':
            return 'Joining the shortest checkout queue.';
        case 'placing-items':
        case 'cashier-scanning':
        case 'paying':
            return 'Unloading items onto the checkout belt.';
        case 'packing-bags':
        case 'picking-bags':
            return 'Packing my groceries into carry bags.';
        case 'exiting':
        case 'walking-to-car':
        case 'loading-vehicle':
            return 'Heading outside with my groceries.';
        default:
            return 'Browsing the market aisles.';
    }
}

export function GroceryStoreLivingActors({
    placeId,
    simRef,
}: {
    placeId: string;
    simRef: React.MutableRefObject<GrocerySimulationState>;
}) {
    const [, setVersion] = useState(0);
    const cashierRigs = useRef<(HumanAnimRig | null)[]>([]);
    const shopperRigs = useRef<Map<string, HumanAnimRig | null>>(new Map());
    const knownSnapshotRef = useRef('');
    const prevPosRef = useRef<Map<string, [number, number]>>(new Map());
    const liveSpeechRef = useRef<IndoorSpeechEntry[]>([]);
    const lastSpeechSigRef = useRef('');
    const customers = simRef.current.customers;

    useFrame((state, rawDelta) => {
        const dt = clampDelta(rawDelta);
        const sim = simRef.current;

        const gStore = useGroceryStore.getState();
        const itemCount = Object.values(gStore.basket).reduce((n, q) => n + q, 0);
        sim.playerTargetScanCount = Math.max(1, itemCount);

        stepGrocerySimulation(
            sim,
            dt,
            (shopper, basket) => {
                const res = npcGroceryTrip(shopper, Math.random);
                if (res.kind === 'bought') return { ok: true, totalCents: res.totalCents };
                const out = gStore.npcCheckout('grocery', shopper.id, shopper.name, basket);
                return out.ok ? { ok: true, totalCents: out.totalCents } : { ok: false, totalCents: 0 };
            },
            () => {
                const receipt = gStore.checkoutBasket();
                if (!receipt) return { ok: false, totalCents: 0 };
                useGameStore.getState().setRewardToast(`CHECKOUT PAID · ${receipt.lines.length} ITEMS ($${(receipt.totalCents / 100).toFixed(2)})`);
                return { ok: true, totalCents: receipt.totalCents };
            },
        );

        const pq = sim.queue.findMember('player');
        if (pq && (gStore.activeQueueLane !== pq.laneIndex || gStore.activeQueueSlot !== pq.slotIndex)) {
            gStore.setPlayerQueueStatus(pq.laneIndex, pq.slotIndex);
        } else if (!pq && gStore.activeQueueLane !== null) {
            gStore.setPlayerQueueStatus(null, -1);
        }

        const key = sim.customers.map((c) => `${c.id}:${c.carryItem}`).join('|');
        if (key !== knownSnapshotRef.current) {
            knownSnapshotRef.current = key;
            setVersion((v) => v + 1);
        }

        const t = state.clock.elapsedTime;
        const speechPool: IndoorSpeechEntry[] = [];
        for (let lane = 0; lane < 2; lane++) {
            const rig = cashierRigs.current[lane];
            const scanArm = sim.cashierScanActive[lane] ? Math.abs(Math.sin(sim.cashierScanPulse[lane])) : Math.max(0, Math.sin(t * 1.4 + lane) * 0.12);
            const cx = lane === 0 ? -4.2 : 4.2;
            const cz = -9.85;
            applyRigMotion(rig, cx, 0, cz, 0, t, false, false, scanArm, false, false);
            const cText = sim.cashierScanActive[lane]
                ? `Scanning groceries — please pay at Lane ${lane + 1}.`
                : lane === 0
                    ? 'Lane 1 open! Step up to check out.'
                    : 'Express Lane 2 ready for your basket!';
            speechPool.push({
                key: `${placeId}-cashier-${lane}`,
                speakerName: lane === 0 ? 'Cashier Elena' : 'Cashier Sam',
                role: `Lane ${lane + 1}`,
                text: cText,
                x: cx,
                y: 0,
                z: cz,
            });
        }

        const spokenCustomers = sim.customers.slice(0, 3);
        for (const c of sim.customers) {
            const rig = shopperRigs.current.get(c.id);
            const prev = prevPosRef.current.get(c.id);
            const moved = prev ? Math.hypot(c.x - prev[0], c.z - prev[1]) > 0.004 : false;
            prevPosRef.current.set(c.id, [c.x, c.z]);
            applyRigMotion(
                rig,
                c.x,
                c.y,
                c.z,
                c.yaw,
                c.walkPhase,
                moved,
                false,
                c.armReach,
                c.carryItem === 'trolley',
                c.carryItem === 'basket' || c.carryItem === 'bags',
            );
            if (spokenCustomers.includes(c)) {
                speechPool.push({
                    key: `${placeId}-${c.id}`,
                    speakerName: c.shopper.name,
                    role: c.badge,
                    text: groceryLineForStage(c.stage),
                    x: c.x,
                    y: c.y,
                    z: c.z,
                });
            }
        }
        const sig = speechPool.map((s) => `${s.key}:${s.text}`).join('|');
        if (sig !== lastSpeechSigRef.current) {
            lastSpeechSigRef.current = sig;
            liveSpeechRef.current = speechPool;
            setIndoorSpeechEntries(placeId, speechPool);
        } else {
            for (let si = 0; si < liveSpeechRef.current.length && si < speechPool.length; si++) {
                liveSpeechRef.current[si].x = speechPool[si].x;
                liveSpeechRef.current[si].y = speechPool[si].y;
                liveSpeechRef.current[si].z = speechPool[si].z;
            }
        }
    });

    return (
        <group>
            {[0, 1].map((lane) => (
                <ArticulatedIndoorHuman
                    key={`cashier-${lane}`}
                    shirtColor="#16a34a"
                    pantsColor="#0f172a"
                    skinColor={lane === 0 ? '#d6a587' : '#8d5a3c'}
                    hairColor="#1c1917"
                    registerRef={(el) => {
                        cashierRigs.current[lane] = el;
                    }}
                />
            ))}
            {customers.map((c: GroceryNpcAgent) => (
                <ArticulatedIndoorHuman
                    key={c.id}
                    shirtColor={c.shirtColor}
                    pantsColor={c.pantsColor}
                    skinColor={c.skinColor}
                    hairColor={c.hairColor}
                    carryItem={c.carryItem}
                    trolley={c.carryItem === 'trolley'}
                    registerRef={(el) => {
                        shopperRigs.current.set(c.id, el);
                    }}
                />
            ))}
        </group>
    );
}

export function MuseumLivingActors({
    placeId,
    simRef,
}: {
    placeId: string;
    simRef: React.MutableRefObject<MuseumSimulationState>;
}) {
    const actorRigs = useRef<(HumanAnimRig | null)[]>([]);
    const prevPosRef = useRef<[number, number][]>([]);
    const liveSpeechRef = useRef<IndoorSpeechEntry[]>([]);
    const lastSpeechSigRef = useRef('');

    useFrame((state, rawDelta) => {
        const dt = clampDelta(rawDelta);
        stepMuseumSimulation(simRef.current, dt);
        const actors = simRef.current.actors;
        const t = state.clock.elapsedTime;
        const speechPool: IndoorSpeechEntry[] = [];
        const activeExhibit = simRef.current.exhibits[simRef.current.tourStopIndex];
        for (let i = 0; i < actors.length; i++) {
            const a = actors[i];
            const prev = prevPosRef.current[i];
            const moved = prev ? Math.hypot(a.x - prev[0], a.z - prev[1]) > 0.004 : false;
            prevPosRef.current[i] = [a.x, a.z];
            const armGesture = a.role === 'curator' && !moved ? 0.35 + Math.sin(t * 2.4) * 0.25 : 0;
            applyRigMotion(
                actorRigs.current[i],
                a.x,
                a.y,
                a.z,
                a.yaw,
                a.walkPhase,
                moved,
                a.resting,
                armGesture,
                false,
                a.role === 'visitor',
            );
            const text = a.role === 'curator'
                ? (activeExhibit?.curatorLine ?? 'Follow along through our curated exhibits.')
                : a.role === 'receptionist'
                    ? 'Museum passes $15 · Guided Curator Tours $25!'
                    : a.resting
                        ? 'Taking a quiet moment in the sculpture atrium.'
                        : 'Look at the archival details on this plaque.';
            if (a.role !== 'visitor' || i <= 3) {
                speechPool.push({
                    key: `${placeId}-${a.id}`,
                    speakerName: a.role === 'curator' ? 'Curator' : a.role === 'receptionist' ? 'Reception' : `Visitor ${i}`,
                    role: a.badge,
                    text,
                    x: a.x,
                    y: a.y,
                    z: a.z,
                });
            }
        }
        const sig = speechPool.map((s) => `${s.key}:${s.text}`).join('|');
        if (sig !== lastSpeechSigRef.current) {
            lastSpeechSigRef.current = sig;
            liveSpeechRef.current = speechPool;
            setIndoorSpeechEntries(placeId, speechPool);
        } else {
            for (let si = 0; si < liveSpeechRef.current.length && si < speechPool.length; si++) {
                liveSpeechRef.current[si].x = speechPool[si].x;
                liveSpeechRef.current[si].y = speechPool[si].y;
                liveSpeechRef.current[si].z = speechPool[si].z;
            }
        }
    });

    return (
        <group>
            {simRef.current.actors.map((a: MuseumNpcAgent, idx) => (
                <ArticulatedIndoorHuman
                    key={a.id}
                    shirtColor={a.shirtColor}
                    pantsColor={a.pantsColor}
                    skinColor={a.skinColor}
                    hairColor={a.hairColor}
                    carryItem={a.role === 'visitor' ? 'guidebook' : 'none'}
                    registerRef={(el) => {
                        actorRigs.current[idx] = el;
                    }}
                />
            ))}
        </group>
    );
}

function ambientSpeechForActor(roleLabel: string, placeName: string, phaseSlot: number): string {
    const r = roleLabel.toLowerCase();
    if (r.includes('barista') || r.includes('chef') || r.includes('server')) {
        return phaseSlot % 2 === 0 ? `Welcome to ${placeName}! Press E at the counter to order.` : 'Fresh brews and hot plates ready.';
    }
    if (r.includes('doctor') || r.includes('nurse') || r.includes('triage')) {
        return phaseSlot % 2 === 0 ? 'Care team on duty 24/7 — step up to reception.' : 'All triage rooms are prepped and clear.';
    }
    if (r.includes('officer') || r.includes('desk') || r.includes('chief')) {
        return phaseSlot % 2 === 0 ? 'Sector dispatch channels are live and clear.' : 'Report incidents or check records anytime.';
    }
    if (r.includes('teller') || r.includes('bank') || r.includes('vault')) {
        return phaseSlot % 2 === 0 ? 'Teller desks & ATMs are open for transfers.' : 'Step to the service counter for account help.';
    }
    if (r.includes('trainer') || r.includes('athlete')) {
        return phaseSlot % 2 === 0 ? 'Focus on steady breathing every rep!' : 'Great energy in the studio today.';
    }
    if (r.includes('guard')) {
        return 'Venue closed right now — evening patrol active.';
    }
    return phaseSlot % 2 === 0 ? `Checking out ${placeName} today.` : 'Great atmosphere inside this building!';
}

export function InteriorLivingNPCs({
    place,
    floor,
}: {
    place: CityPlace;
    floor: number;
}) {
    const timeOfDay = useGameStore((s) => s.timeOfDay);
    const shopType = shopForSubType(place.subType);

    const grocerySimRef = useRef<GrocerySimulationState | null>(null);
    if (shopType === 'grocery') {
        grocerySimRef.current = getGrocerySim(place.id);
    }

    const museumSimRef = useRef<MuseumSimulationState | null>(null);
    if (place.subType === 'museum' || place.subType === 'art-gallery' || place.subType === 'heritage-site') {
        museumSimRef.current = getMuseumSim(place);
    }

    const ambientRoster = useMemo(
        () => buildInteriorLivingRoster(place, floor, timeOfDay),
        [place, floor, Math.floor(timeOfDay)],
    );
    const ambientRigs = useRef<(HumanAnimRig | null)[]>([]);
    const liveSpeechRef = useRef<IndoorSpeechEntry[]>([]);
    const lastSpeechSigRef = useRef('');

    useEffect(() => {
        return () => {
            clearIndoorSpeech(place.id);
        };
    }, [place.id]);

    useFrame((state) => {
        if (shopType === 'grocery' || place.subType === 'museum' || place.subType === 'art-gallery' || place.subType === 'heritage-site') {
            return;
        }
        const t = state.clock.elapsedTime;
        const phaseSlot = Math.floor(t / 7);
        const speechPool: IndoorSpeechEntry[] = [];
        for (let i = 0; i < ambientRoster.length; i++) {
            const a = ambientRoster[i];
            const rig = ambientRigs.current[i];
            let ax = a.x;
            let az = a.z;
            if (a.stationary) {
                applyRigMotion(rig, a.x, a.y, a.z, a.yaw, t + a.phase, false, a.seated, 0, false, a.carryItem !== 'none');
            } else {
                const ping = 0.5 - 0.5 * Math.cos(t * 0.42 + a.phase);
                ax = a.patrolA[0] + (a.patrolB[0] - a.patrolA[0]) * ping;
                az = a.patrolA[1] + (a.patrolB[1] - a.patrolA[1]) * ping;
                const dir = Math.sin(t * 0.42 + a.phase) >= 0 ? 1 : -1;
                const dx = (a.patrolB[0] - a.patrolA[0]) * dir;
                const dz = (a.patrolB[1] - a.patrolA[1]) * dir;
                const yaw = Math.hypot(dx, dz) > 0.01 ? Math.atan2(dx, dz) : a.yaw;
                applyRigMotion(rig, ax, a.y, az, yaw, t * 5.2 + a.phase, true, false, 0, false, a.carryItem !== 'none');
            }
            if (i < 3) {
                speechPool.push({
                    key: `${place.id}-${floor}-${a.id}`,
                    speakerName: a.roleLabel,
                    role: place.subTypeLabel,
                    text: ambientSpeechForActor(a.roleLabel, place.name, phaseSlot + i),
                    x: ax,
                    y: a.y,
                    z: az,
                });
            }
        }
        const sig = speechPool.map((s) => `${s.key}:${s.text}`).join('|');
        if (sig !== lastSpeechSigRef.current) {
            lastSpeechSigRef.current = sig;
            liveSpeechRef.current = speechPool;
            setIndoorSpeechEntries(place.id, speechPool);
        } else {
            for (let si = 0; si < liveSpeechRef.current.length && si < speechPool.length; si++) {
                liveSpeechRef.current[si].x = speechPool[si].x;
                liveSpeechRef.current[si].y = speechPool[si].y;
                liveSpeechRef.current[si].z = speechPool[si].z;
            }
        }
    });

    if (shopType === 'grocery' && grocerySimRef.current) {
        return <GroceryStoreLivingActors placeId={place.id} simRef={grocerySimRef as React.MutableRefObject<GrocerySimulationState>} />;
    }

    if ((place.subType === 'museum' || place.subType === 'art-gallery' || place.subType === 'heritage-site') && museumSimRef.current) {
        return <MuseumLivingActors placeId={place.id} simRef={museumSimRef as React.MutableRefObject<MuseumSimulationState>} />;
    }

    return (
        <group>
            {ambientRoster.map((a, idx) => (
                <ArticulatedIndoorHuman
                    key={a.id}
                    shirtColor={a.shirtColor}
                    pantsColor={a.pantsColor}
                    skinColor={a.skinColor}
                    hairColor={a.hairColor}
                    carryItem={a.carryItem}
                    registerRef={(el) => {
                        ambientRigs.current[idx] = el;
                    }}
                />
            ))}
        </group>
    );
}
