import { useMemo } from 'react';
import { Environment, Lightformer } from '@react-three/drei';
import { useMeridianRental } from '../rental/useMeridianRental';
import { MERIDIAN_FLEET, type RentalVehicle } from '../rental/meridianFleet';
import { VehicleBodyMesh } from '../vehicles/VehicleModels';
import { SignBoard } from '../world/SignBoard';
import { Blocker, DOOR_WIDTH, RoomShell, Wall, type Opening } from './architecture';
import { Armchair, Bookshelf, CeilingPanel, CoffeeTable, Column, Desk, DiningTable, ElevatorBank, LedWall, Monitor, OfficeChair, Plant, Rug, Sofa, TerminalKiosk, Whiteboard } from './furniture';
import { rugTexture, screenTexture } from './surfaces';


const W = 25.2;
const D = 26;
const HW = W / 2;
const HD = D / 2;
const FLOOR_HEIGHT = 5.4;

const BAY_POSITION: [number, number, number] = [0, 0, 10.6];

function DisplayPlatform({ vehicle, x, z, yaw = Math.PI / 2, plaqueSide = 1 }: {
    vehicle: RentalVehicle;
    x: number;
    z: number;
    yaw?: number;
    plaqueSide?: 1 | -1;
}) {
    const plaqueZ = z + 3.35 * plaqueSide;
    const plaqueYaw = plaqueSide === 1 ? 0 : Math.PI;
    return (
        <>
            <mesh position={[x, 0.05, z]} receiveShadow>
                <cylinderGeometry args={[3.0, 3.1, 0.1, 40]} />
                <meshStandardMaterial color="#0b1119" metalness={0.45} roughness={0.42} />
            </mesh>
            <mesh position={[x, 0.105, z]} rotation={[-Math.PI / 2, 0, 0]}>
                <ringGeometry args={[2.7, 2.82, 44]} />
                <meshBasicMaterial color={vehicle.accent} transparent opacity={0.75} />
            </mesh>
            <group position={[x, 0.11, z]} rotation={[0, yaw, 0]}>
                <VehicleBodyMesh vehicleClass={vehicle.vehicleClass} color={vehicle.color} vehicleId={vehicle.id} headlightsOn simplified={false} />
            </group>
            <group position={[x, 0, plaqueZ]} rotation={[0, plaqueYaw, 0]}>
                <mesh position={[0, 0.62, -0.06]} castShadow>
                    <boxGeometry args={[4.7, 1.02, 0.12]} />
                    <meshStandardMaterial color="#0a1018" metalness={0.5} roughness={0.35} />
                </mesh>
                <mesh position={[0, 0.1, 0]} castShadow>
                    <boxGeometry args={[4.9, 0.12, 0.5]} />
                    <meshStandardMaterial color={vehicle.accent} metalness={0.7} roughness={0.3} />
                </mesh>
                <SignBoard
                    text={vehicle.name.toUpperCase()}
                    subtext={`$${vehicle.pricePerHour}/HR · ${vehicle.seats} SEATS · ${vehicle.condition}%`}
                    position={[0, 0.62, 0.02]}
                    rotation={[0, 0, 0]}
                    width={4.4}
                    height={0.84}
                    color={vehicle.accent}
                />
                <Blocker x={x} z={plaqueZ} w={4.9} d={0.5} />
            </group>
            <Blocker x={x} z={z} w={3.2} d={6.0} />
        </>
    );
}

function StaffFigure({ position, uniform, yaw = 0 }: {
    position: [number, number, number];
    uniform: string;
    yaw?: number;
}) {
    return (
        <group position={position} rotation={[0, yaw, 0]}>
            <mesh position={[0, 0.42, 0]} castShadow>
                <boxGeometry args={[0.2, 0.84, 0.24]} />
                <meshStandardMaterial color="#0f172a" roughness={0.85} />
            </mesh>
            <mesh position={[0, 1.05, 0]} castShadow>
                <boxGeometry args={[0.46, 0.62, 0.28]} />
                <meshStandardMaterial color={uniform} roughness={0.7} />
            </mesh>
            <mesh position={[0, 1.47, 0]} castShadow>
                <capsuleGeometry args={[0.12, 0.1, 4, 10]} />
                <meshStandardMaterial color="#c9a27c" roughness={0.8} />
            </mesh>
        </group>
    );
}

function LiftBank({ floor, label }: { floor: number; label: string }) {
    const indicator = useMemo(() => screenTexture('brand', '#d4af37', floor), [floor]);
    return (
        <>
            <ElevatorBank position={[0, 0, -12.2]} w={3.6} h={4.2} accent="#d4af37" indicator={indicator} />
            <SignBoard text={label} position={[0, 4.12, -12.05]} width={6.2} height={0.4} color="#d4af37" />
            <Blocker x={0} z={-11.9} w={3.8} d={0.9} />
        </>
    );
}

function ShowroomFloor() {
    const rug = useMemo(() => rugTexture('#121a26', '#d4af37', 4), []);
    const brand = useMemo(() => screenTexture('brand', '#d4af37', 12), []);
    const fleetScreen = useMemo(() => screenTexture('dashboard', '#22d3ee', 8), []);
    const rowA = MERIDIAN_FLEET.slice(0, 3);
    const rowB = MERIDIAN_FLEET.slice(3, 6);
    return (
        <RoomShell
            width={W}
            depth={D}
            height={FLOOR_HEIGHT}
            floor="marble"
            floorTile={3.2}
            wallColor="#1b2430"
            ceilingColor="#3d4a5c"
            walls={{
                north: { openings: [{ from: 2.4, to: HW - 2.4, bottom: 0.75, top: 4.6, kind: 'window' }] },
                east: { openings: [{ from: 2.4, to: D - 2.4, bottom: 0.75, top: 4.6, kind: 'window' }] },
                west: { openings: [{ from: 2.4, to: D - 2.4, bottom: 0.75, top: 4.6, kind: 'window' }] },
                south: {
                    openings: [
                        { from: HW - DOOR_WIDTH / 2, to: HW + DOOR_WIDTH / 2, bottom: 0, top: 4.2, kind: 'door' },
                        { from: 1.6, to: HW - DOOR_WIDTH / 2 - 0.6, bottom: 0.75, top: 4.6, kind: 'window' },
                        { from: HW + DOOR_WIDTH / 2 + 0.6, to: W - 1.6, bottom: 0.75, top: 4.6, kind: 'window' },
                    ],
                },
            }}
        >
            {[-9, -3, 3, 9].flatMap((x) => [-8, 2].map((z) => (
                <CeilingPanel key={`sh-${x}-${z}`} x={x} z={z} y={FLOOR_HEIGHT - 0.06} w={3.4} d={0.85} color="#ffe9c2" intensity={3.0} />
            )))}
            <hemisphereLight args={['#e6eeff', '#2a2418', 0.55]} />
            <Environment frames={1} resolution={64}>
                <Lightformer form="rect" intensity={2.2} color="#fff7ed" scale={[20, 20, 1]} rotation={[Math.PI / 2, 0, 0]} position={[0, 5.2, 0]} />
                <Lightformer form="rect" intensity={1.4} color="#dbeafe" scale={[24, 6, 1]} position={[0, 2.5, 13]} />
            </Environment>
            {[[-8, -8], [8, -8], [-8, 8], [8, 8]].map(([lx, lz]) => (
                <pointLight key={`sh-lamp-${lx}-${lz}`} position={[lx, 4.6, lz]} intensity={26} distance={18} decay={2} color="#ffe9c2" />
            ))}
            <LedWall texture={brand} w={8.4} h={2.4} position={[0, 3.1, -12.72]} intensity={0.9} />
            <SignBoard text="MERIDIAN LUXURY CAR RENTAL" subtext="Grand Showroom · Ground Floor" position={[0, 4.95, -12.55]} width={9.6} height={0.62} color="#d4af37" />

            {rowA.map((vehicle, i) => (
                <DisplayPlatform key={vehicle.id} vehicle={vehicle} x={-8 + i * 8} z={-7.2} />
            ))}
            {rowB.map((vehicle, i) => (
                <DisplayPlatform key={vehicle.id} vehicle={vehicle} x={-8 + i * 8} z={1.6} plaqueSide={-1} />
            ))}

            <Rug texture={rug} w={9.5} d={5.0} position={[0, 0.01, 9.2]} />
            <Sofa w={3.0} position={[-6.4, 0, 9.6]} rotation={[0, Math.PI / 2, 0]} color="#1f2937" />
            <Blocker x={-6.4} z={9.6} w={1.2} d={3.2} />
            <CoffeeTable position={[-4.6, 0, 9.6]} />
            <Blocker x={-4.6} z={9.6} w={1.4} d={0.8} />
            <Armchair position={[4.6, 0, 9.6]} rotation={[0, -Math.PI / 2, 0]} color="#3f2f1c" />
            <Blocker x={4.6} z={9.6} w={1.2} d={1.2} />

            <Desk position={[8.6, 0, 6.4]} rotation={[0, Math.PI, 0]} w={2.6} d={1.0} top="#2a2118" legs="#111827" />
            <Blocker x={8.6} z={6.4} w={2.7} d={1.1} />
            <Monitor screen={fleetScreen} position={[8.0, 0.78, 6.4]} rotation={[0, Math.PI, 0]} />
            <OfficeChair position={[8.6, 0, 5.0]} rotation={[0, 0, 0]} color="#111827" />
            <Blocker x={8.6} z={5.0} w={0.7} d={0.7} />
            <StaffFigure position={[8.6, 0, 5.0]} uniform="#1f2937" yaw={Math.PI} />
            <SignBoard text="RECEPTION" position={[8.6, 1.9, 7.9]} width={2.8} height={0.6} color="#d4af37" />

            <TerminalKiosk position={[BAY_POSITION[0], 0, BAY_POSITION[2]]} screen={fleetScreen} accent="#d4af37" />
            <Blocker x={BAY_POSITION[0]} z={BAY_POSITION[2]} w={1.3} d={0.9} />
            <SignBoard text="VEHICLE COLLECTION" subtext="Press E to browse the Meridian fleet" position={[0, 2.3, 11.4]} width={5.6} height={0.8} color="#22d3ee" />

            <Column x={-11.4} z={-2.6} r={0.38} h={FLOOR_HEIGHT} />
            <Blocker x={-11.4} z={-2.6} w={0.9} d={0.9} />
            <Column x={11.4} z={-2.6} r={0.38} h={FLOOR_HEIGHT} />
            <Blocker x={11.4} z={-2.6} w={0.9} d={0.9} />
            {[[-11.8, 6.6], [11.8, 6.6], [-11.8, -10.6], [11.8, -10.6]].map(([px, pz]) => (
                <group key={`shp-${px}-${pz}`}>
                    <Plant position={[px, 0, pz]} scale={1.2} />
                    <Blocker x={px} z={pz} w={0.8} d={0.8} />
                </group>
            ))}
            <LiftBank floor={1} label="LIFT TO EXECUTIVE LOUNGE" />
        </RoomShell>
    );
}

function ExecutiveLoungeFloor() {
    const indicator = useMemo(() => screenTexture('brand', '#d4af37', 21), []);
    const board = useMemo(() => screenTexture('chart', '#22d3ee', 5), []);
    const rug = useMemo(() => rugTexture('#141b25', '#38bdf8', 6), []);
    return (
        <RoomShell
            width={W}
            depth={D}
            height={4.8}
            floor="walnut"
            floorTile={3.6}
            wallColor="#1c2531"
            ceilingColor="#3a4658"
            walls={{
                north: { openings: [{ from: 1.8, to: HW - 1.8, bottom: 0.7, top: 4.1, kind: 'window' }] },
                east: { openings: [{ from: 1.8, to: D - 1.8, bottom: 0.7, top: 4.1, kind: 'window' }] },
                west: { openings: [{ from: 1.8, to: D - 1.8, bottom: 0.7, top: 4.1, kind: 'window' }] },
                south: { openings: [{ from: 1.8, to: W - 1.8, bottom: 0.7, top: 4.1, kind: 'window' }] },
            }}
        >
            {[-8, 0, 8].flatMap((x) => [-7, 3].map((z) => (
                <CeilingPanel key={`ex-${x}-${z}`} x={x} z={z} y={4.74} w={2.2} d={0.6} color="#f6e7c5" intensity={2.2} />
            )))}
            <SignBoard text="MERIDIAN EXECUTIVE LOUNGE" subtext="Members and long-term clients · Floor 2" position={[12.55, 3.2, -2.0]} rotation={[0, -Math.PI / 2, 0]} width={6.8} height={0.62} color="#d4af37" />
            <hemisphereLight args={['#e6eeff', '#2a2418', 0.5]} />
            {[[-7, -4], [7, -4], [-7, 7], [7, 7]].map(([lx, lz]) => (
                <pointLight key={`ex-lamp-${lx}-${lz}`} position={[lx, 4.3, lz]} intensity={22} distance={16} decay={2} color="#ffe9c2" />
            ))}

            <Wall start={[-4.2, -HD]} end={[-4.2, 1.4]} height={4.8} color="#232c38" openings={[{ from: 6.0, to: 10.0, bottom: 0, top: 3.3, kind: 'door' }]} />
            <Blocker x={-4.2} z={-10.0} w={0.42} d={6.0} />
            <Blocker x={-4.2} z={-0.8} w={0.42} d={4.4} />
            <DiningTable position={[-8.2, 0, -5.4]} />
            <Blocker x={-8.2} z={-5.4} w={1.1} d={1.1} />
            {[-9.6, -6.8].map((z) => (
                <OfficeChair key={`mt-${z}`} position={[-6.9, 0, z]} rotation={[0, Math.PI / 2, 0]} color="#1e293b" />
            ))}
            <Whiteboard w={4.0} h={1.6} position={[-11.9, 2.4, -5.4]} rotation={[0, Math.PI / 2, 0]} />
            <SignBoard text="PRIVATE CONSULTATION ROOM" position={[-8.2, 3.6, -8.6]} width={5.2} height={0.62} color="#94a3b8" />

            <Rug texture={rug} w={7.6} d={6.4} position={[5.2, 0.01, -4.4]} />
            <Sofa w={3.2} position={[1.9, 0, -4.4]} rotation={[0, Math.PI / 2, 0]} color="#1e293b" />
            <Blocker x={1.9} z={-4.4} w={1.2} d={3.4} />
            <Sofa w={3.2} position={[8.5, 0, -4.4]} rotation={[0, -Math.PI / 2, 0]} color="#1e293b" />
            <Blocker x={8.5} z={-4.4} w={1.2} d={3.4} />
            <CoffeeTable position={[5.2, 0, -4.4]} w={2.2} d={1.0} />
            <Blocker x={5.2} z={-4.4} w={2.3} d={1.1} />

            <Desk position={[9.4, 0, 8.6]} rotation={[0, Math.PI, 0]} w={2.8} d={1.0} top="#2a2118" legs="#111827" />
            <Blocker x={9.4} z={8.6} w={2.9} d={1.1} />
            <Monitor screen={board} position={[9.4, 0.78, 8.55]} rotation={[0, Math.PI, 0]} />
            <StaffFigure position={[9.4, 0, 7.2]} uniform="#2f2418" yaw={Math.PI} />
            <SignBoard text="RENTAL CONSULTANT" subtext="Press E to open the collection" position={[9.4, 2.2, 10.0]} width={4.0} height={0.8} color="#d4af37" />

            <group position={[-8.4, 0, 9.2]}>
                <mesh position={[0, 0.55, 0]} castShadow>
                    <boxGeometry args={[4.6, 1.1, 1.3]} />
                    <meshStandardMaterial color="#1a222d" metalness={0.4} roughness={0.4} />
                </mesh>
                <mesh position={[0, 1.13, 0]}>
                    <boxGeometry args={[4.7, 0.08, 1.4]} />
                    <meshStandardMaterial color="#d4af37" metalness={0.85} roughness={0.22} />
                </mesh>
                <Blocker x={-8.4} z={9.2} w={4.7} d={1.4} />
                {[-1.5, -0.5, 0.5, 1.5].map((x) => (
                    <mesh key={`cup-${x}`} position={[x, 0.9, 0]}>
                        <cylinderGeometry args={[0.07, 0.05, 0.16, 10]} />
                        <meshStandardMaterial color="#e7e5e4" roughness={0.6} />
                    </mesh>
                ))}
            </group>
            <SignBoard text="PREMIUM REFRESHMENTS" position={[-8.4, 1.9, 10.1]} width={4.4} height={0.6} color="#f5e6c8" />

            <ElevatorBank position={[-2.8, 0, -12.2]} w={3.0} h={3.9} accent="#d4af37" indicator={indicator} />
            <SignBoard text="LIFT · FLOOR 3 PREMIUM SELECTION" position={[-2.8, 3.2, -12.05]} width={4.6} height={0.5} color="#d4af37" />
            <Blocker x={-2.8} z={-11.9} w={3.2} d={0.9} />
            <ElevatorBank position={[2.8, 0, -12.2]} w={3.0} h={3.9} accent="#22d3ee" indicator={indicator} />
            <SignBoard text="LIFT · GROUND SHOWROOM" position={[2.8, 3.2, -12.05]} width={4.2} height={0.48} color="#22d3ee" />
            <Blocker x={2.8} z={-11.9} w={3.2} d={0.9} />
            <Bookshelf position={[11.9, 0, -1.6]} rotation={[0, -Math.PI / 2, 0]} w={3.0} h={2.2} d={0.4} seed={14} />
            <Blocker x={11.9} z={-1.6} w={0.6} d={3.1} />
        </RoomShell>
    );
}

function CollectionFloor() {
    const indicator = useMemo(() => screenTexture('brand', '#8b5cf6', 31), []);
    const compare = useMemo(() => screenTexture('chart', '#8b5cf6', 3), []);
    const special = MERIDIAN_FLEET.filter((v) => v.category === 'special-collection' || v.category === 'sports-gt').slice(0, 3);
    return (
        <RoomShell
            width={W}
            depth={D}
            height={5.6}
            floor="concrete"
            floorTile={3.0}
            wallColor="#171d26"
            ceilingColor="#39435a"
            walls={{
                north: { openings: [{ from: 1.6, to: HW - 1.6, bottom: 0.7, top: 4.8, kind: 'window' }] },
                east: { openings: [{ from: 1.6, to: D - 1.6, bottom: 0.7, top: 4.8, kind: 'window' }] },
                west: { openings: [{ from: 1.6, to: D - 1.6, bottom: 0.7, top: 4.8, kind: 'window' }] },
                south: { openings: [] },
            }}
        >
            {[-9, 0, 9].map((x) => (
                <CeilingPanel key={`col-${x}`} x={x} z={-4} y={5.54} w={2.4} d={0.7} color="#e9e2ff" intensity={2.8} />
            ))}
            <SignBoard text="PREMIUM SELECTION" subtext="Performance, grand touring and limited builds · Floor 3" position={[12.55, 3.5, -3.0]} rotation={[0, -Math.PI / 2, 0]} width={6.8} height={0.64} color="#8b5cf6" />
            <hemisphereLight args={['#efe8ff', '#241a2e', 0.5]} />
            {[[-7, -5], [7, -5], [-7, 6], [7, 6]].map(([lx, lz]) => (
                <pointLight key={`col-lamp-${lx}-${lz}`} position={[lx, 4.9, lz]} intensity={22} distance={18} decay={2} color="#e9e2ff" />
            ))}

            {special.map((vehicle, i) => (
                <DisplayPlatform key={vehicle.id} vehicle={vehicle} x={-8 + i * 8} z={-4.6} />
            ))}

            <TerminalKiosk position={[0, 0, 9.4]} screen={compare} accent="#8b5cf6" />
            <Blocker x={0} z={9.4} w={1.4} d={0.9} />
            <SignBoard text="VEHICLE COMPARISON" subtext="Press E to compare the collection side by side" position={[0, 2.2, 10.9]} width={6.4} height={0.8} color="#8b5cf6" />

            <Sofa w={3.0} position={[-8.6, 0, 5.4]} rotation={[0, Math.PI / 2, 0]} color="#1e1b4b" />
            <Blocker x={-8.6} z={5.4} w={1.2} d={3.2} />
            <Sofa w={3.0} position={[8.6, 0, 5.4]} rotation={[0, -Math.PI / 2, 0]} color="#1e1b4b" />
            <Blocker x={8.6} z={5.4} w={1.2} d={3.2} />
            <CoffeeTable position={[0, 0, 5.6]} w={2.4} d={1.1} />
            <Blocker x={0} z={5.6} w={2.5} d={1.2} />

            <ElevatorBank position={[-3.0, 0, -12.2]} w={3.0} h={4.0} accent="#8b5cf6" indicator={indicator} />
            <SignBoard text="LIFT · FLOOR 4 OPERATIONS" position={[-3.0, 3.4, -12.05]} width={4.4} height={0.5} color="#8b5cf6" />
            <Blocker x={-3.0} z={-11.9} w={3.2} d={0.9} />
            <ElevatorBank position={[3.0, 0, -12.2]} w={3.0} h={4.0} accent="#d4af37" indicator={indicator} />
            <SignBoard text="LIFT · GROUND SHOWROOM" position={[3.0, 3.4, -12.05]} width={4.2} height={0.48} color="#d4af37" />
            <Blocker x={3.0} z={-11.9} w={3.2} d={0.9} />
            <StaffFigure position={[11.0, 0, 8.6]} uniform="#312e81" yaw={-Math.PI / 2} />
        </RoomShell>
    );
}

function OperationsFloor() {
    const indicator = useMemo(() => screenTexture('brand', '#22d3ee', 41), []);
    const fleetBoard = useMemo(() => screenTexture('dashboard', '#22d3ee', 11), []);
    const records = useMemo(() => screenTexture('code', '#a3e635', 7), []);
    const cctv = useMemo(() => screenTexture('map', '#f87171', 2), []);
    return (
        <RoomShell
            width={W}
            depth={D}
            height={4.4}
            floor="carpet"
            floorTile={4.0}
            wallColor="#1a212b"
            ceilingColor="#333e50"
            walls={{
                north: { openings: [{ from: 2.2, to: HW - 2.2, bottom: 0.9, top: 3.6, kind: 'window' }] },
                east: { openings: [] },
                west: { openings: [] },
                south: { openings: [] },
            }}
        >
            {[-8, 0, 8].flatMap((x) => [-6, 4].map((z) => (
                <CeilingPanel key={`op-${x}-${z}`} x={x} z={z} y={4.34} w={2.0} d={0.55} color="#dbeafe" intensity={2.0} />
            )))}
            <SignBoard text="RENTAL OPERATIONS" subtext="Staff floor · Fleet control and booking administration" position={[-12.55, 2.9, -2.0]} rotation={[0, Math.PI / 2, 0]} width={6.4} height={0.6} color="#22d3ee" />
            <hemisphereLight args={['#e6f2ff', '#1e2a38', 0.5]} />
            {[[-7, -6], [7, -6], [-7, 5], [7, 5]].map(([lx, lz]) => (
                <pointLight key={`op-lamp-${lx}-${lz}`} position={[lx, 4.0, lz]} intensity={20} distance={16} decay={2} color="#dbeafe" />
            ))}
            <LedWall texture={fleetBoard} w={7.2} h={2.2} position={[0, 2.6, -12.8]} intensity={0.9} />

            {[-7.6, -2.6, 2.6, 7.6].map((x, i) => (
                <group key={`opdesk-${x}`}>
                    <Desk position={[x, 0, -6.4]} w={2.2} d={0.9} top="#1f2937" legs="#0b1118" />
                    <Blocker x={x} z={-6.4} w={2.3} d={1.0} />
                    <Monitor screen={i % 2 === 0 ? records : fleetBoard} position={[x, 0.75, -6.45]} rotation={[0, Math.PI, 0]} />
                    <OfficeChair position={[x, 0, -7.8]} rotation={[0, 0, 0]} color="#0f172a" />
                    <Blocker x={x} z={-7.8} w={0.7} d={0.7} />
                    <StaffFigure position={[x, 0, -7.8]} uniform={i % 2 === 0 ? '#0e7490' : '#1e3a8a'} yaw={Math.PI} />
                </group>
            ))}

            <Wall start={[6.0, 2.0]} end={[6.0, HD]} height={4.4} color="#222c38" openings={[{ from: 3.0, to: 6.2, bottom: 0, top: 3.1, kind: 'door' }]} />
            <Blocker x={6.0} z={3.5} w={0.42} d={3.0} />
            <Blocker x={6.0} z={9.5} w={0.42} d={7.0} />
            <Desk position={[9.2, 0, 8.4]} rotation={[0, Math.PI, 0]} w={3.0} d={1.1} top="#3d2a1d" legs="#111827" />
            <Blocker x={9.2} z={8.4} w={3.1} d={1.2} />
            <Monitor screen={cctv} position={[9.2, 0.8, 8.35]} rotation={[0, Math.PI, 0]} />
            <StaffFigure position={[9.2, 0, 6.9]} uniform="#0b3b2e" yaw={Math.PI} />
            <SignBoard text="SECURITY MONITORING" position={[9.2, 2.0, 9.8]} width={4.2} height={0.62} color="#f87171" />

            <Whiteboard w={4.2} h={1.7} position={[-9.4, 2.3, 3.0]} rotation={[0, Math.PI / 2, 0]} />
            <SignBoard text="OPERATIONS MANAGER" position={[-9.8, 1.9, 8.8]} width={4.0} height={0.6} color="#a3e635" />
            <Desk position={[-9.4, 0, 8.8]} rotation={[0, Math.PI / 2, 0]} w={2.2} d={0.9} top="#2a2118" legs="#111827" />
            <Blocker x={-9.4} z={8.8} w={1.0} d={2.3} />

            <ElevatorBank position={[0, 0, -12.2]} w={3.0} h={3.6} accent="#22d3ee" indicator={indicator} />
            <SignBoard text="LIFT · FLOOR 5 SKY DECK" position={[0, 2.9, -12.05]} width={4.2} height={0.5} color="#22d3ee" />
            <Blocker x={0} z={-11.9} w={3.2} d={0.9} />
            <Plant position={[-11.6, 0, -11.0]} scale={1.15} />
            <Blocker x={-11.6} z={-11.0} w={0.8} d={0.8} />
        </RoomShell>
    );
}

function SkyDeckFloor() {
    const indicator = useMemo(() => screenTexture('brand', '#fbbf24', 51), []);
    const rail: Opening = { from: 0.4, to: W - 0.4, bottom: 0.16, top: 1.32, kind: 'window' };
    const sideRail: Opening = { from: 0.4, to: D - 0.4, bottom: 0.16, top: 1.32, kind: 'window' };
    const hero = MERIDIAN_FLEET[8];
    return (
        <RoomShell
            width={W}
            depth={D}
            height={1.5}
            floor="concrete"
            floorTile={3.4}
            wallColor="#1b2430"
            openSky
            walls={{
                north: { openings: [rail] },
                east: { openings: [sideRail] },
                west: { openings: [sideRail] },
                south: { openings: [rail] },
            }}
        >
            <SignBoard text="MERIDIAN SKY DECK" subtext="Photography platform and VIP events · Vehicles arrive by vehicle lift" position={[-12.55, 1.05, -5.4]} rotation={[0, Math.PI / 2, 0]} width={6.6} height={0.66} color="#fbbf24" />
            <pointLight position={[0, 3.2, 6]} intensity={30} distance={26} decay={2} color="#ffd9a0" />
            <pointLight position={[-7, 2.6, -6]} intensity={18} distance={18} decay={2} color="#ffe9c2" />
            <Sofa w={2.6} position={[9.0, 0, 8.6]} rotation={[0, Math.PI, 0]} color="#1f2937" />
            <Blocker x={9.0} z={8.6} w={2.8} d={1.2} />
            <CoffeeTable position={[6.4, 0, 8.6]} w={1.6} d={0.9} />
            <Blocker x={6.4} z={8.6} w={1.7} d={1.0} />

            <group position={[0, 0, -4.4]}>
                <mesh position={[0, 0.06, 0]} receiveShadow>
                    <cylinderGeometry args={[3.4, 3.5, 0.12, 40]} />
                    <meshStandardMaterial color="#0d131b" metalness={0.4} roughness={0.45} />
                </mesh>
                <mesh position={[0, 0.125, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                    <ringGeometry args={[3.05, 3.2, 44]} />
                    <meshBasicMaterial color="#fbbf24" />
                </mesh>
                <group position={[0, 0.13, 0]} rotation={[0, Math.PI / 2, 0]}>
                    <VehicleBodyMesh vehicleClass={hero.vehicleClass} color={hero.color} vehicleId={hero.id} headlightsOn simplified={false} />
                </group>
                <Blocker x={0} z={-4.4} w={3.2} d={6.2} />
            </group>

            <group position={[8.2, 0, 2.4]}>
                <mesh position={[0, 0.02, 0]} receiveShadow>
                    <boxGeometry args={[4.0, 0.06, 3.2]} />
                    <meshStandardMaterial color="#1f2937" roughness={0.7} />
                </mesh>
                <mesh position={[0, 1.1, -1.4]}>
                    <boxGeometry args={[4.0, 2.2, 0.12]} />
                    <meshStandardMaterial color="#0f172a" roughness={0.5} metalness={0.3} />
                </mesh>
                <Blocker x={8.2} z={2.4} w={4.0} d={3.2} />
            </group>
            <SignBoard text="PHOTOGRAPHY PLATFORM" position={[8.2, 1.7, 4.2]} width={4.2} height={0.6} color="#fbbf24" />

            <DiningTable position={[-8.0, 0, 3.4]} />
            <Blocker x={-8.0} z={3.4} w={1.1} d={1.1} />
            {[[-9.4, 5.2], [-6.6, 5.2]].map(([x, z]) => (
                <OfficeChair key={`deck-${x}`} position={[x, 0, z]} rotation={[0, Math.PI, 0]} color="#1f2937" />
            ))}
            <Sofa w={3.0} position={[-8.2, 0, 7.8]} rotation={[0, Math.PI / 2, 0]} color="#1e293b" />
            <Blocker x={-8.2} z={7.8} w={1.2} d={3.2} />

            {[[-11.4, -11.0], [11.4, -11.0], [-11.4, 8.0], [11.4, 8.0]].map(([x, z]) => (
                <group key={`deckp-${x}-${z}`}>
                    <Plant position={[x, 0, z]} scale={1.25} />
                    <Blocker x={x} z={z} w={0.9} d={0.9} />
                </group>
            ))}

            <ElevatorBank position={[0, 0, -12.2]} w={3.0} h={3.4} accent="#fbbf24" indicator={indicator} />
            <SignBoard text="LIFT · GROUND SHOWROOM" position={[0, 2.55, -12.05]} width={4.0} height={0.46} color="#fbbf24" />
            <Blocker x={0} z={-11.9} w={3.2} d={0.9} />
        </RoomShell>
    );
}

export function MeridianInterior() {
    const floor = useMeridianRental((s) => s.floor);
    if (floor === 2) return <ExecutiveLoungeFloor />;
    if (floor === 3) return <CollectionFloor />;
    if (floor === 4) return <OperationsFloor />;
    if (floor >= 5) return <SkyDeckFloor />;
    return <ShowroomFloor />;
}
