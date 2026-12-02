import { GYM_EQUIPMENT, equipmentFacing, type GymEquipment } from '../economy/gymWorkouts';
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { CityPlace } from '../config/cityPlaces';
import { SignBoard } from '../world/SignBoard';
import { KitchenChef } from '../world/PlazaFoodCourtScene';
import { AirportInteriorConcourseLife } from '../cityLife/AirportLivingSystem';
import { InteriorLivingNPCs } from './InteriorLivingNPCs';
import { Blocker, DOOR_WIDTH, ROOM_HALF, RoomShell, Wall, type Opening, type WallSpec } from './architecture';
import { Bookshelf, CeilingPanel, CoffeeTable, Desk, ElevatorBank, LedWall, Monitor, OfficeChair, Pedestal, Pendant, Plant, ReceptionDesk, Rug, ServerRack, Sofa, TerminalKiosk, Whiteboard, } from './furniture';
import { getFacilityInteriorTheme } from './facilityInteriorTheme';
import { SPA_DOOR_TOP, SPA_FURNITURE_BLOCKERS, SPA_PARTITION_HEIGHT, SPA_PARTITIONS, SPA_ROOMS, spaAllBlockers, type SpaPartition, type SpaRoom, type SpaRoomKind, } from './spaLayout';
import { SHOP_STOCK, findAnyProduct, shopForSubType } from '../economy/shopStock';
import { useGameStore } from '../store/useGameStore';
import { getBuildingGuideProfile } from '../config/buildingGuide2060';
import { getVenueRuntimeStatus } from '../config/citySchedule';
import { NightLoungeInterior } from './NightLoungeInterior';
import { TransitTrainInterior } from './TransitTrainInterior';
import { rugTexture, screenTexture } from './surfaces';
import { FireSafetyStation, FireStairDoor, ToiletCubicle, } from './furniture';
import { PoliceStationInterior } from './police/PoliceStationInterior';
import { POLICE_STATION_PLACE_ID } from './police/policeStationLayout';
import { FireStationInterior } from './fire/FireStationInterior';
import { FIRE_STATION_PLACE_ID } from './fire/fireStationLayout';
import { FoodServiceInterior } from './food/FoodServiceInterior';
import { getFoodPlan } from './food/foodServiceConfigs';
import { getInteriorProgramKind, QueueStanchions } from './programs/interiorShared';
import { CarServiceInterior, EvHubInterior, IndustrialWorksInterior, ParkingDeckInterior } from './programs/ParkingAndIndustrialInterior';
import { CitizenTokenHallInterior, CivicCouncilInterior, CommunityAndNgoInterior, CourtroomInterior, PoliceHQCommandInterior, PostOfficeInterior } from './programs/JusticeAndCivicInterior';
import { AcademicProgramInterior, LibraryHallInterior, MuseumGalleryInterior, TechWorkspaceInterior } from './programs/CultureAndTechInterior';
import { HospitalityResidentialInterior } from './programs/HospitalityResidentialInterior';
import { DifferentiatedRetailInterior, ExpoAndArcadeInterior, SpecializedCareInterior, TheatreAuditoriumInterior } from './programs/VenueCareRetailInterior';
import { AviationFacilityInterior, FleetAndInspectionInterior, TransitHubTerminalInterior } from './programs/AviationAndTransitInterior';
import { SpecialtyServiceShopInterior, VillaAndResortInterior } from './programs/ResidencesAndServicesInterior';
const H = ROOM_HALF;
const DOOR: Opening = { from: H - DOOR_WIDTH / 2, to: H + DOOR_WIDTH / 2, bottom: 0, top: 3.7, kind: 'door' };
const SOUTH: WallSpec = {
    openings: [
        DOOR,
        { from: 2.0, to: H - DOOR_WIDTH / 2 - 0.6, bottom: 0.7, top: 4.5, kind: 'window' },
        { from: H + DOOR_WIDTH / 2 + 0.6, to: H * 2 - 2.0, bottom: 0.7, top: 4.5, kind: 'window' },
    ],
};
function CeilingGrid({ color = '#eef4ff', intensity = 1.65, height = 5.8 }: {
    color?: string;
    intensity?: number;
    height?: number;
}) {
    return (<>
      {[-7, 0, 7].flatMap((x) => [-7, 0, 7].map((z) => <CeilingPanel key={`${x}-${z}`} x={x} z={z} y={height} w={1.8} d={0.6} color={color} intensity={intensity}/>))}
    </>);
}
function Treadmill({ position, accent }: {
    position: [
        number,
        number,
        number
    ];
    accent: string;
}) {
    return (<group position={position} rotation={[0, -Math.PI / 2, 0]}>
      <mesh position={[0, 0.14, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.92, 0.22, 2.05]}/>
        <meshStandardMaterial color="#111827" roughness={0.6} metalness={0.35}/>
      </mesh>
      <mesh position={[0, 0.26, 0.08]}>
        <boxGeometry args={[0.72, 0.02, 1.68]}/>
        <meshStandardMaterial color="#1f2937" roughness={0.9}/>
      </mesh>
      {[-0.4, 0.4].map((x) => (<mesh key={x} position={[x, 0.72, -0.82]} castShadow>
          <boxGeometry args={[0.08, 1.15, 0.08]}/>
          <meshStandardMaterial color="#334155" metalness={0.6} roughness={0.35}/>
        </mesh>))}
      <mesh position={[0, 1.24, -0.78]} rotation={[-0.35, 0, 0]} castShadow>
        <boxGeometry args={[0.88, 0.34, 0.22]}/>
        <meshStandardMaterial color="#0f172a" roughness={0.4} metalness={0.4}/>
      </mesh>
      <mesh position={[0, 1.26, -0.66]} rotation={[-0.35, 0, 0]}>
        <planeGeometry args={[0.52, 0.22]}/>
        <meshStandardMaterial color="#000000" emissive={accent} emissiveIntensity={1.5}/>
      </mesh>
    </group>);
}
function SquatRack({ position, accent }: {
    position: [
        number,
        number,
        number
    ];
    accent: string;
}) {
    return (<group position={position} rotation={[0, Math.PI / 2, 0]}>
      {[-0.78, 0.78].map((x) => (<group key={x}>
          <mesh position={[x, 1.15, -0.35]} castShadow>
            <boxGeometry args={[0.1, 2.3, 0.1]}/>
            <meshStandardMaterial color="#1e293b" metalness={0.65} roughness={0.35}/>
          </mesh>
          <mesh position={[x, 1.15, 0.35]} castShadow>
            <boxGeometry args={[0.1, 2.3, 0.1]}/>
            <meshStandardMaterial color="#1e293b" metalness={0.65} roughness={0.35}/>
          </mesh>
          <mesh position={[x, 2.26, 0]}>
            <boxGeometry args={[0.1, 0.1, 0.8]}/>
            <meshStandardMaterial color={accent} roughness={0.35} metalness={0.4}/>
          </mesh>
        </group>))}
      
      <mesh position={[0, 2.26, -0.35]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.03, 0.03, 1.6, 10]}/>
        <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.2}/>
      </mesh>
      <mesh position={[0, 1.18, 0.35]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.025, 0.025, 2.2, 10]}/>
        <meshStandardMaterial color="#e2e8f0" metalness={0.9} roughness={0.18}/>
      </mesh>
      {[-0.98, -0.88, 0.88, 0.98].map((px, i) => (<mesh key={i} position={[px, 1.18, 0.35]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[i % 2 === 0 ? 0.24 : 0.28, i % 2 === 0 ? 0.24 : 0.28, 0.06, 16]}/>
          <meshStandardMaterial color={i % 2 === 0 ? accent : '#0f172a'} roughness={0.45}/>
        </mesh>))}
      
      <mesh position={[0, 0.44, 0.5]} castShadow receiveShadow>
        <boxGeometry args={[0.48, 0.12, 1.3]}/>
        <meshStandardMaterial color="#111827" roughness={0.75}/>
      </mesh>
      <mesh position={[0, 0.22, 0.95]} castShadow>
        <boxGeometry args={[0.18, 0.44, 0.18]}/>
        <meshStandardMaterial color="#334155" metalness={0.6}/>
      </mesh>
      <mesh position={[0, 0.22, 0.05]} castShadow>
        <boxGeometry args={[0.18, 0.44, 0.18]}/>
        <meshStandardMaterial color="#334155" metalness={0.6}/>
      </mesh>
    </group>);
}
function GymBench({ position, rotation = [0, 0, 0] }: {
    position: [
        number,
        number,
        number
    ];
    rotation?: [
        number,
        number,
        number
    ];
}) {
    return (<group position={position} rotation={rotation}>
      <mesh position={[0, 0.44, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.0, 0.1, 0.56]}/>
        <meshStandardMaterial color="#92400e" roughness={0.55}/>
      </mesh>
      {[-0.78, 0.78].map((x) => (<mesh key={x} position={[x, 0.2, 0]} castShadow>
          <boxGeometry args={[0.1, 0.4, 0.48]}/>
          <meshStandardMaterial color="#1e293b" metalness={0.5}/>
        </mesh>))}
    </group>);
}
function ShowroomCar({ color = '#0284c7', position }: {
    color?: string;
    position: [
        number,
        number,
        number
    ];
}) {
    const rotRef = useRef<THREE.Group>(null);
    useFrame((_, dt) => {
        if (rotRef.current)
            rotRef.current.rotation.y += dt * 0.32;
    });
    return (<group position={position}>
      <mesh position={[0, 0.12, 0]} receiveShadow>
        <cylinderGeometry args={[2.8, 3.0, 0.24, 36]}/>
        <meshStandardMaterial color="#1e293b" metalness={0.7} roughness={0.25}/>
      </mesh>
      <mesh position={[0, 0.25, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[2.8, 0.03, 8, 40]}/>
        <meshBasicMaterial color="#38bdf8"/>
      </mesh>
      <group ref={rotRef} position={[0, 0.24, 0]}>
        <mesh position={[0, 0.46, 0]} castShadow>
          <boxGeometry args={[2.0, 0.54, 4.1]}/>
          <meshStandardMaterial color={color} metalness={0.72} roughness={0.18}/>
        </mesh>
        <mesh position={[0, 0.92, -0.25]} castShadow>
          <boxGeometry args={[1.68, 0.46, 2.1]}/>
          <meshPhysicalMaterial color="#93c5fd" metalness={0.2} roughness={0.08} transparent opacity={0.85}/>
        </mesh>
        {[
            [-0.95, 0.28, 1.35],
            [0.95, 0.28, 1.35],
            [-0.95, 0.28, -1.35],
            [0.95, 0.28, -1.35],
        ].map(([wx, wy, wz], idx) => (<mesh key={idx} position={[wx, wy, wz]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.3, 0.3, 0.22, 16]}/>
            <meshStandardMaterial color="#0f172a" roughness={0.75}/>
          </mesh>))}
      </group>
      <Blocker x={position[0]} z={position[2]} w={5.6} d={5.6}/>
    </group>);
}
function GymMachine({ e, accent }: { e: GymEquipment; accent: string }) {
    const frame = <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.35}/>;
    const pad = <meshStandardMaterial color="#111827" roughness={0.8}/>;
    const steel = <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.25}/>;
    const [px, , pz] = e.pos;
    const facing = equipmentFacing(e);
    return (<group>
        <group position={[px, 0, pz]} rotation={[0, facing, 0]}>
          {e.kind === 'rowing' && (<>
              <mesh position={[0, 0.25, 0]} castShadow><boxGeometry args={[2.0, 0.5, 0.7]}/>{frame}</mesh>
              <mesh position={[0, 0.62, 0]}><boxGeometry args={[1.8, 0.12, 0.14]}/>{steel}</mesh>
              <mesh position={[0, 0.7, 0.36]}><boxGeometry args={[0.46, 0.1, 0.5]}/>{pad}</mesh>
              <mesh position={[0, 0.8, 0.02]} rotation={[0.3, 0, 0]}><boxGeometry args={[0.3, 0.08, 0.5]}/>{accent ? <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.35}/> : steel}</mesh>
            </>)}
          {e.kind === 'cycling' && (<>
              <mesh position={[0, 0.25, 0]} castShadow><boxGeometry args={[0.5, 0.5, 1.2]}/>{frame}</mesh>
              <mesh position={[0, 0.85, -0.2]}><boxGeometry args={[0.16, 0.9, 0.16]}/>{steel}</mesh>
              <mesh position={[0, 1.3, -0.45]}><boxGeometry args={[0.5, 0.1, 0.12]}/>{steel}</mesh>
              <mesh position={[0, 1.02, 0.25]}><boxGeometry args={[0.22, 0.08, 0.34]}/>{pad}</mesh>
            </>)}
          {e.kind === 'bench' && (<>
              <mesh position={[0, 0.4, 0]} castShadow><boxGeometry args={[2.0, 0.12, 0.5]}/>{pad}</mesh>
              <mesh position={[0, 0.2, 0]}><boxGeometry args={[1.9, 0.32, 0.14]}/>{frame}</mesh>
              <mesh position={[-0.75, 0.9, 0]}><boxGeometry args={[0.1, 1.0, 0.1]}/>{frame}</mesh>
              <mesh position={[0.75, 0.9, 0]}><boxGeometry args={[0.1, 1.0, 0.1]}/>{frame}</mesh>
              <mesh position={[0, 1.2, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.03, 0.03, 1.8, 8]}/>{steel}</mesh>
            </>)}
          {e.kind === 'cable' && (<>
              <mesh position={[-0.6, 1.1, 0]} castShadow><boxGeometry args={[0.12, 2.2, 0.12]}/>{frame}</mesh>
              <mesh position={[0.6, 1.1, 0]} castShadow><boxGeometry args={[0.12, 2.2, 0.12]}/>{frame}</mesh>
              <mesh position={[-0.6, 2.05, 0.1]}><boxGeometry args={[0.22, 0.22, 0.12]}/><meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.3}/></mesh>
              <mesh position={[0.6, 2.05, 0.1]}><boxGeometry args={[0.22, 0.22, 0.12]}/><meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.3}/></mesh>
              <mesh position={[0, 0.2, 0]}><boxGeometry args={[1.3, 0.2, 0.9]}/>{pad}</mesh>
            </>)}
          {e.kind === 'pullup' && (<>
              <mesh position={[-1.35, 1.2, 0]} castShadow><boxGeometry args={[0.12, 2.4, 0.12]}/>{frame}</mesh>
              <mesh position={[1.35, 1.2, 0]} castShadow><boxGeometry args={[0.12, 2.4, 0.12]}/>{frame}</mesh>
              <mesh position={[0, 2.35, 0]} castShadow><boxGeometry args={[2.8, 0.1, 0.1]}/>{steel}</mesh>
            </>)}
        </group>
        <Blocker x={px} z={pz} w={e.w} d={e.d}/>
      </group>);
}
function GymInterior({ place, accent }: {
    place: CityPlace;
    accent: string;
}) {
    const screen = useMemo(() => screenTexture('dashboard', accent, 41), [accent]);
    const boxingBagRef = useRef<THREE.Group>(null);
    useFrame(({ clock }) => {
        if (!boxingBagRef.current)
            return;
        const active = useGameStore.getState().activeWorkout?.kind === 'boxing';
        if (active) {
            boxingBagRef.current.rotation.z = Math.sin(clock.elapsedTime * 7.8) * 0.16;
            boxingBagRef.current.rotation.x = Math.cos(clock.elapsedTime * 3.9) * 0.06;
        }
        else if (Math.abs(boxingBagRef.current.rotation.z) > 0.002) {
            boxingBagRef.current.rotation.z *= 0.88;
            boxingBagRef.current.rotation.x *= 0.88;
        }
    });
    return (<RoomShell height={5.8} floor="concrete" floorTile={3.5} wallColor="#18202c" ceilingColor="#0f1622" walls={{ south: SOUTH }}>
      <CeilingGrid color="#dbeafe" intensity={1.75}/>
      <SignBoard text={place.name} subtext="Strength · Turf Track · Cardio Floor" width={7.2} height={1.25} color={accent} position={[0, 4.85, -13.65]}/>

      
      <mesh position={[0, 0.014, 1.0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[4.4, 22]}/>
        <meshStandardMaterial color="#0d6e4c" roughness={0.92}/>
      </mesh>
      {[-2.2, 2.2].map((lx) => (<mesh key={lx} position={[lx, 0.018, 1.0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.08, 22]}/>
          <meshStandardMaterial color="#e2e8f0" emissive={accent} emissiveIntensity={0.45}/>
        </mesh>))}

      
      <mesh position={[-13.72, 2.4, -2]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[18, 3.6]}/>
        <meshPhysicalMaterial color="#a5d8ff" metalness={0.88} roughness={0.08} envMapIntensity={1.6}/>
      </mesh>

      
      <SquatRack position={[-8.8, 0, -5.2]} accent={accent}/>
      <Blocker x={-8.8} z={-5.2} w={2.4} d={2.8}/>
      <SquatRack position={[-8.8, 0, 0.4]} accent={accent}/>
      <Blocker x={-8.8} z={0.4} w={2.4} d={2.8}/>

      
      <group position={[-10.5, 0, 4.2]}>
        {[-0.95, 0.95].map((dz) => (<mesh key={dz} position={[0, 0.52, dz]} castShadow>
            <boxGeometry args={[0.45, 1.04, 0.1]}/>
            <meshStandardMaterial color="#1e293b" metalness={0.65} roughness={0.35}/>
          </mesh>))}
        {[0.38, 0.78].map((ry) => (<group key={ry} position={[0, ry, 0]}>
            <mesh castShadow>
              <boxGeometry args={[0.36, 0.07, 1.98]}/>
              <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.3}/>
            </mesh>
            {[-0.65, -0.22, 0.22, 0.65].map((dz, idx) => (<group key={idx} position={[0, 0.11, dz]}>
                <mesh rotation={[0, 0, Math.PI / 2]}>
                  <cylinderGeometry args={[0.025, 0.025, 0.34, 8]}/>
                  <meshStandardMaterial color="#e2e8f0" metalness={0.85} roughness={0.2}/>
                </mesh>
                {[-0.14, 0.14].map((px) => (<mesh key={px} position={[px, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
                    <cylinderGeometry args={[0.09, 0.09, 0.05, 10]}/>
                    <meshStandardMaterial color={idx % 2 === 0 ? accent : '#0f172a'} roughness={0.45}/>
                  </mesh>))}
              </group>))}
          </group>))}
        <Blocker x={-10.5} z={4.2} w={0.9} d={2.3}/>
      </group>
      <mesh position={[-9.0, 0.016, 4.2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[1.6, 2.2]}/>
        <meshStandardMaterial color="#0f172a" roughness={0.9}/>
      </mesh>

      
      {[-6.0, -2.5, 1.0].map((z) => (<group key={z}>
          <Treadmill position={[8.8, 0, z]} accent={accent}/>
          <Blocker x={8.8} z={z} w={2.4} d={1.3}/>
        </group>))}

      
      <group position={[11.4, 0, -10.4]}>
        <group ref={boxingBagRef} position={[0, 3.2, 0]}>
          <mesh position={[0, -1.3, 0]} castShadow>
            <cylinderGeometry args={[0.3, 0.3, 1.5, 14]}/>
            <meshStandardMaterial color="#dc2626" roughness={0.5}/>
          </mesh>
          <mesh position={[0, -0.3, 0]}>
            <cylinderGeometry args={[0.04, 0.04, 0.6, 8]}/>
            <meshStandardMaterial color="#94a3b8" metalness={0.8}/>
          </mesh>
        </group>
        <Blocker x={11.4} z={-10.4} w={1.2} d={1.2}/>
      </group>

      
      <ReceptionDesk position={[0, 0, -9.2]} w={5.8} d={1.6} wood="#1e293b" brass={accent}/>
      <Blocker x={0} z={-9.2} w={6.0} d={1.8}/>
      <TerminalKiosk position={[0, 0, -7.2]} screen={screen} accent={accent}/>
      <Blocker x={0} z={-7.2} w={1.1} d={0.8}/>

      
      <GymBench position={[-6.8, 0, 6.2]} rotation={[0, Math.PI / 2, 0]}/>
      <Blocker x={-6.8} z={6.2} w={0.7} d={2.1}/>
      <GymBench position={[6.8, 0, 6.2]} rotation={[0, -Math.PI / 2, 0]}/>
      <Blocker x={6.8} z={6.2} w={0.7} d={2.1}/>

      {GYM_EQUIPMENT.map((e) => <GymMachine key={`${e.key}-${e.idx}`} e={e} accent={accent}/>)}
      <Plant position={[-12.2, 0, 11.2]}/>
      <Plant position={[12.2, 0, 11.2]}/>
    </RoomShell>);
}
function parseHour(text: string | undefined, fallback: number) {
    const match = text?.match(/(\d{1,2}):(\d{2})/);
    return match ? Number(match[1]) + Number(match[2]) / 60 : fallback;
}
function isOpenNow(hours: string | undefined) {
    const time = useGameStore.getState().timeOfDay;
    const open = parseHour(hours, 8);
    const rest = hours?.split(/[\u2013-]/)[1];
    let close = parseHour(rest, 23);
    if (close <= open)
        close += 24;
    const now = time < open ? time + 24 : time;
    return now >= open && now < close;
}
function menuTexture(name: string, accent: string, open: boolean, items: {
    name: string;
    price: string;
}[]) {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 512;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#0b0b0c';
    ctx.fillRect(0, 0, 1024, 512);
    ctx.fillStyle = accent;
    ctx.fillRect(0, 0, 1024, 86);
    ctx.fillRect(0, 500, 1024, 12);
    ctx.fillStyle = '#0b0b0c';
    ctx.font = 'bold 40px system-ui, sans-serif';
    ctx.fillText(name.toUpperCase().slice(0, 34), 34, 58);
    ctx.fillStyle = open ? '#052e16' : '#450a0a';
    ctx.beginPath();
    ctx.roundRect(742, 20, 248, 48, 24);
    ctx.fill();
    ctx.fillStyle = open ? '#4ade80' : '#f87171';
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.fillText(open ? 'KITCHEN OPEN' : 'KITCHEN CLOSED', 770, 52);
    ctx.font = 'bold 28px system-ui, sans-serif';
    items.slice(0, 6).forEach((item, index) => {
        const col = index % 2;
        const row = Math.floor(index / 2);
        const x = 40 + col * 480;
        const y = 158 + row * 108;
        ctx.fillStyle = '#e7e5e4';
        ctx.fillText(item.name.slice(0, 22), x, y);
        ctx.fillStyle = accent;
        ctx.fillText(item.price, x + 300, y);
        ctx.strokeStyle = 'rgba(255,255,255,0.12)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x, y + 26);
        ctx.lineTo(x + 420, y + 26);
        ctx.stroke();
    });
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    return texture;
}
function MenuBoard({ place, accent, open }: {
    place: CityPlace;
    accent: string;
    open: boolean;
}) {
    const items = useMemo(() => {
        const shop = shopForSubType(place.subType) ?? 'restaurant';
        return SHOP_STOCK[shop]
            .map((id) => findAnyProduct(id))
            .filter((p): p is NonNullable<typeof p> => Boolean(p))
            .map((p) => ({ name: p.name, price: `$${(p.priceCents / 100).toFixed(2)}` }));
    }, [place.subType]);
    const texture = useMemo(() => menuTexture(place.name, accent, open, items), [place.name, accent, open, items]);
    return (<mesh position={[0, 3.3, -13.66]}>
      <planeGeometry args={[9.4, 2.3]}/>
      <meshBasicMaterial map={texture} toneMapped={false}/>
    </mesh>);
}
function DiningStaff({ role, position, rotation = 0, color }: {
    role: 'waiter' | 'cashier';
    position: [
        number,
        number,
        number
    ];
    rotation?: number;
    color: string;
}) {
    const refs = useRef<{
        leftArm: THREE.Group | null;
        rightArm: THREE.Group | null;
        head: THREE.Group | null;
    }>({
        leftArm: null,
        rightArm: null,
        head: null,
    });
    useFrame((state) => {
        const t = state.clock.elapsedTime;
        const { leftArm, rightArm, head } = refs.current;
        if (role === 'waiter') {
            if (leftArm)
                leftArm.rotation.x = -1.15 + Math.sin(t * 1.6) * 0.12;
            if (rightArm)
                rightArm.rotation.x = -1.15 + Math.sin(t * 1.6 + 0.4) * 0.12;
            if (head)
                head.rotation.y = Math.sin(t * 0.7) * 0.45;
        }
        else {
            if (leftArm)
                leftArm.rotation.x = -0.55 + Math.sin(t * 1.2) * 0.06;
            if (rightArm)
                rightArm.rotation.x = -0.7 + Math.sin(t * 2.1) * 0.12;
            if (head)
                head.rotation.y = Math.sin(t * 0.9) * 0.3;
        }
    });
    return (<group position={position} rotation={[0, rotation, 0]}>
      <mesh position={[0, 0.42, 0]} castShadow>
        <capsuleGeometry args={[0.16, 0.5, 4, 8]}/>
        <meshStandardMaterial color="#1f2937" roughness={0.75}/>
      </mesh>
      <mesh position={[0, 1.12, 0]} castShadow>
        <capsuleGeometry args={[0.23, 0.5, 4, 10]}/>
        <meshStandardMaterial color={color} roughness={0.6}/>
      </mesh>
      <mesh position={[0, 1.1, 0.19]}> 
        <boxGeometry args={[0.36, 0.55, 0.05]}/>
        <meshStandardMaterial color="#f8fafc" roughness={0.7}/>
      </mesh>
      <group ref={(el) => { refs.current.head = el; }} position={[0, 1.52, 0]}>
        <mesh castShadow>
          <sphereGeometry args={[0.17, 14, 12]}/>
          <meshStandardMaterial color="#c68642" roughness={0.7}/>
        </mesh>
      </group>
      <group ref={(el) => { refs.current.leftArm = el; }} position={[-0.26, 1.32, 0]}>
        <mesh position={[0, -0.22, 0]} rotation={[0.2, 0, 0.12]} castShadow>
          <capsuleGeometry args={[0.07, 0.42, 4, 8]}/>
          <meshStandardMaterial color={color} roughness={0.65}/>
        </mesh>
      </group>
      <group ref={(el) => { refs.current.rightArm = el; }} position={[0.26, 1.32, 0]}>
        <mesh position={[0, -0.22, 0]} rotation={[0.2, 0, -0.12]} castShadow>
          <capsuleGeometry args={[0.07, 0.42, 4, 8]}/>
          <meshStandardMaterial color={color} roughness={0.65}/>
        </mesh>
        {role === 'waiter' && (<mesh position={[0, -0.48, 0.16]} castShadow>
            <cylinderGeometry args={[0.26, 0.26, 0.035, 16]}/>
            <meshStandardMaterial color="#e5e7eb" metalness={0.6} roughness={0.3}/>
          </mesh>)}
      </group>
    </group>);
}
function DiningInterior({ place, accent }: {
    place: CityPlace;
    accent: string;
}) {
    const screen = useMemo(() => screenTexture('dashboard', accent, 42), [accent]);
    const isPlazaFoodCourt = place.id === 'fac-plaza-food-court';
    const open = useMemo(() => isOpenNow(place.hours), [place.hours]);
    return (<RoomShell height={5.6} floor="walnut" floorTile={3.5} wallColor="#f5ede2" ceilingColor="#efe5d6" walls={{ south: SOUTH }}>
      <CeilingGrid color="#fff1d6" intensity={1.55} height={5.6}/>
      <SignBoard text={place.name} subtext={place.subType === 'bakery' ? (open ? 'Fresh Bakery & Pastry Vitrines · Espresso Bar' : 'Bakery closed · Counter orders only') : place.subType === 'fast-food' ? (open ? 'Express Pickup Screen · Combo Kiosk · Dining' : 'Express closed · Counter only') : place.subType === 'food-court' ? (open ? 'Multi-Cuisine Food Stalls · Central Seating' : 'Food Court closed · Counter only') : (open ? 'Open Kitchen · Dining Hall · Takeaway' : 'Kitchen closed · Takeaway counter only')} width={8.4} height={0.95} color={accent} position={[0, 4.95, -13.65]}/>
      <MenuBoard place={place} accent={accent} open={open}/>

      
      <ReceptionDesk position={[0, 0, -8.8]} w={11.0} d={1.6} wood="#5c3a21" brass={accent}/>
      <Blocker x={0} z={-8.8} w={11.2} d={1.8}/>
      <mesh position={[-3.6, 1.35, -8.8]} castShadow>
        <boxGeometry args={[1.6, 0.55, 0.9]}/>
        <meshPhysicalMaterial color="#d8eefc" transparent opacity={0.35} roughness={0.1}/>
      </mesh>
      <mesh position={[3.6, 1.35, -8.8]} castShadow>
        <boxGeometry args={[1.6, 0.55, 0.9]}/>
        <meshPhysicalMaterial color="#d8eefc" transparent opacity={0.35} roughness={0.1}/>
      </mesh>

      
      <group position={[-4.5, 0, -12.1]}>
        <mesh position={[0, 1.25, 0]} castShadow>
          <boxGeometry args={[3.2, 2.5, 2.0]}/>
          <meshStandardMaterial color="#b45309" roughness={0.85}/>
        </mesh>
        <mesh position={[0, 0.95, 1.02]}>
          <boxGeometry args={[1.2, 0.85, 0.08]}/>
          <meshStandardMaterial color="#000000" emissive="#fb923c" emissiveIntensity={1.9}/>
        </mesh>
      </group>
      <group position={[4.5, 0, -12.1]}>
        <mesh position={[0, 0.55, 0]} castShadow>
          <boxGeometry args={[3.2, 1.1, 1.6]}/>
          <meshStandardMaterial color="#94a3b8" metalness={0.7} roughness={0.25}/>
        </mesh>
        <mesh position={[0, 2.9, 0]} castShadow>
          <boxGeometry args={[3.4, 0.7, 1.8]}/>
          <meshStandardMaterial color="#cbd5e1" metalness={0.75} roughness={0.25}/>
        </mesh>
      </group>

      
      <KitchenChef position={[-3.6, 0, -10.1]} mode="knead" apronColor={isPlazaFoodCourt ? '#f97316' : accent}/>
      <KitchenChef position={[3.6, 0, -10.1]} mode="grill" apronColor="#1e293b" phaseOffset={1.3}/>

      
      <group position={[4.6, 1.13, -8.75]}>
        <mesh castShadow>
          <boxGeometry args={[0.52, 0.26, 0.42]}/>
          <meshStandardMaterial color="#111827" metalness={0.4} roughness={0.5}/>
        </mesh>
        <mesh position={[0, 0.2, 0.1]} rotation={[-0.5, 0, 0]}>
          <boxGeometry args={[0.34, 0.22, 0.02]}/>
          <meshStandardMaterial color="#a7f3d0" emissive="#34d399" emissiveIntensity={0.8}/>
        </mesh>
      </group>
      <DiningStaff role="cashier" position={[4.6, 0, -10.15]} color="#0f172a"/>

      
      <DiningStaff role="waiter" position={[-1.6, 0, 1.8]} rotation={0.9} color="#f8fafc"/>
      <DiningStaff role="waiter" position={[4.4, 0, 6.3]} rotation={-1.7} color="#f8fafc"/>

      
      <Desk position={[-9.8, 0, 10.5]} w={3.4} d={1.0} top="#7c4a24" legs="#27272a"/>
      <Blocker x={-9.8} z={10.5} w={3.5} d={1.1}/>
      <SignBoard text="TAKEAWAY" subtext="Order · Pickup · Delivery" width={2.9} height={0.62} color={accent} position={[-9.8, 3.0, 10.1]}/>
      {[-10.4, -9.9, -9.4].map((bx) => (<mesh key={bx} position={[bx, 1.15, 10.5]} castShadow>
          <boxGeometry args={[0.3, 0.3, 0.24]}/>
          <meshStandardMaterial color="#d6bfa3" roughness={0.85}/>
        </mesh>))}

      
      <TerminalKiosk position={[0, 0, -7.2]} screen={screen} accent={accent}/>
      <Blocker x={0} z={-7.2} w={1.1} d={0.8}/>

      
      {[-7.8, 7.8].map((tx) => [-1.2, 4.2].map((tz) => (<group key={`${tx}-${tz}`}>
            <Desk position={[tx, 0, tz]} w={1.7} d={1.1} top="#b48256" legs="#27272a"/>
            <Blocker x={tx} z={tz} w={1.8} d={1.2}/>
            <OfficeChair position={[tx, 0, tz - 0.95]} color="#7c2d12"/>
            <OfficeChair position={[tx, 0, tz + 0.95]} rotation={[0, Math.PI, 0]} color="#7c2d12"/>
            <Pendant x={tx} z={tz} y={3.8} ceiling={5.6} color="#fde68a"/>
          </group>)))}

      <Plant position={[-12.2, 0, -12.2]}/>
      <Plant position={[12.2, 0, -12.2]}/>
    </RoomShell>);
}
function BankInterior({ place, accent }: {
    place: CityPlace;
    accent: string;
}) {
    const screen = useMemo(() => screenTexture('dashboard', accent, 43), [accent]);
    return (<RoomShell height={6.0} floor="marble" floorTile={3.5} wallColor="#e7e0d2" ceilingColor="#f8f6f0" walls={{ south: SOUTH }}>
      <CeilingGrid color="#fff5df" intensity={1.7} height={6.0}/>
      <SignBoard text={place.name} subtext="Reserve Vault & ATM Banking Hall" width={7.2} height={1.25} color="#eab308" position={[0, 5.05, -13.65]}/>

      
      <group position={[0, 2.2, -13.45]}>
        <mesh castShadow>
          <boxGeometry args={[4.2, 4.2, 0.55]}/>
          <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.3}/>
        </mesh>
        <mesh position={[0, 0, 0.3]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[1.45, 1.45, 0.22, 28]}/>
          <meshStandardMaterial color="#64748b" metalness={0.9} roughness={0.22}/>
        </mesh>
        <mesh position={[0, 0, 0.44]}>
          <torusGeometry args={[0.56, 0.06, 10, 24]}/>
          <meshStandardMaterial color="#f59e0b" metalness={0.85} roughness={0.25}/>
        </mesh>
      </group>

      
      <ReceptionDesk position={[0, 0, -8.4]} w={9.6} d={1.6} wood="#3f2718" brass="#d97706"/>
      <Blocker x={0} z={-8.4} w={9.8} d={1.8}/>
      <TerminalKiosk position={[0, 0, -6.6]} screen={screen} accent={accent}/>
      <Blocker x={0} z={-6.6} w={1.1} d={0.8}/>
      <QueueStanchions x={-4.6} z={-4.4} width={2.8} cordColor="#b45309"/>
      <QueueStanchions x={4.6} z={-4.4} width={2.8} cordColor="#b45309"/>
      {place.subType === 'financial-institution' && <LedWall texture={screen} w={4.4} h={1.45} position={[-6.8, 3.0, -13.68]}/>}

      
      {[-2.5, 0.5].map((z) => (<group key={z} position={[12.9, 0, z]} rotation={[0, -Math.PI / 2, 0]}>
          <TerminalKiosk position={[0, 0, 0]} screen={screen} accent="#10b981"/>
          <Blocker x={12.9} z={z} w={1.0} d={1.0}/>
        </group>))}

      
      <Sofa position={[-9.4, 0, 3.2]} rotation={[0, Math.PI / 2, 0]} color="#1e3a5f" w={2.6}/>
      <Blocker x={-9.4} z={3.2} w={1.0} d={2.7}/>
      <Sofa position={[9.4, 0, 3.2]} rotation={[0, -Math.PI / 2, 0]} color="#1e3a5f" w={2.6}/>
      <Blocker x={9.4} z={3.2} w={1.0} d={2.7}/>
      <CoffeeTable position={[-6.8, 0, 3.2]}/>
      <Blocker x={-6.8} z={3.2} w={1.3} d={0.7}/>
      <Plant position={[-12.2, 0, -12.0]}/>
      <Plant position={[12.2, 0, -12.0]}/>
    </RoomShell>);
}
const SPA_PAD_COLOR: Record<SpaRoomKind, string> = {
    reception: '#ece7df',
    consultation: '#ddd6cc',
    relaxation: '#d6dcd8',
    massage: '#e4e9e5',
    facial: '#f1e6df',
    steam: '#cde9ee',
    sauna: '#c9a27a',
    changing: '#e6e8ec',
    shower: '#dbeafe',
    staff: '#e2e5ea',
};
const SPA_WALLS = SPA_PARTITIONS.map((p: SpaPartition) => ({
    id: p.id,
    start: (p.axis === 'x' ? [p.from, p.at] : [p.at, p.from]) as [
        number,
        number
    ],
    end: (p.axis === 'x' ? [p.to, p.at] : [p.at, p.to]) as [
        number,
        number
    ],
    color: p.color,
    openings: (p.openings ?? []).map((o) => ({
        from: o.from - p.from,
        to: o.to - p.from,
        bottom: o.bottom ?? 0,
        top: o.top ?? SPA_DOOR_TOP,
        kind: o.kind,
    })) as Opening[],
}));
const SPA_COLLIDERS = spaAllBlockers().map((b) => ({ x: b.x, z: b.z, w: b.hw * 2, d: b.hd * 2 }));
function spaFurniture(id: string) {
    const b = SPA_FURNITURE_BLOCKERS.find((f) => f.id === id);
    if (!b)
        throw new Error(`missing spa furniture: ${id}`);
    return b;
}
function SpaFloorPad({ room }: {
    room: SpaRoom;
}) {
    return (<mesh position={[room.cx, 0.012, room.cz]} receiveShadow>
      <boxGeometry args={[room.w - 0.3, 0.02, room.d - 0.3]}/>
      <meshStandardMaterial color={SPA_PAD_COLOR[room.kind]} roughness={0.9}/>
    </mesh>);
}
function SpaRoomLight({ room }: {
    room: SpaRoom;
}) {
    const panel = useMemo(() => new THREE.MeshStandardMaterial({ color: '#fff6e6', emissive: '#ffe7b3', emissiveIntensity: 0.9 }), []);
    return (<mesh position={[room.cx, 5.52, room.cz]} material={panel}>
      <boxGeometry args={[room.w * 0.4, 0.04, room.d * 0.4]}/>
    </mesh>);
}
function SpaTreatmentBed({ id }: {
    id: string;
}) {
    const b = spaFurniture(id);
    return (<group position={[b.x, 0, b.z]}>
      <mesh position={[0, 0.55, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.9, 0.3, 2.1]}/>
        <meshStandardMaterial color="#f5f1ea" roughness={0.8}/>
      </mesh>
      <mesh position={[0, 0.2, 0]} castShadow>
        <boxGeometry args={[0.95, 0.4, 2.15]}/>
        <meshStandardMaterial color="#a88b62" roughness={0.6}/>
      </mesh>
    </group>);
}
function SpaBench({ id, color }: {
    id: string;
    color: string;
}) {
    const b = spaFurniture(id);
    return (<mesh position={[b.x, 0.22, b.z]} castShadow receiveShadow>
      <boxGeometry args={[b.w, 0.44, b.d]}/>
      <meshStandardMaterial color={color} roughness={0.7}/>
    </mesh>);
}
function SpaBox({ id, color, height, y, metal = 0.1, glass = false }: {
    id: string;
    color: string;
    height: number;
    y?: number;
    metal?: number;
    glass?: boolean;
}) {
    const b = spaFurniture(id);
    return (<mesh position={[b.x, y ?? height / 2, b.z]} castShadow={!glass}>
      <boxGeometry args={[b.w, height, b.d]}/>
      {glass ? (<meshStandardMaterial color={color} transparent opacity={0.25} depthWrite={false}/>) : (<meshStandardMaterial color={color} roughness={0.4} metalness={metal}/>)}
    </mesh>);
}
function SpaInterior({ place, accent }: {
    place: CityPlace;
    accent: string;
}) {
    return (<RoomShell height={5.6} floor="marble" floorTile={3.0} wallColor="#f5efe6" ceilingColor="#f8f4ee" walls={{ south: SOUTH }}>
      <CeilingGrid color="#fff7ea" intensity={1.2} height={5.6}/>
      <SignBoard text={place.name} subtext="Wellness & Ayurveda Treatment Floor" width={7.2} height={1.25} color={accent} position={[0, 4.7, -13.65]}/>

      {SPA_ROOMS.map((room) => (<SpaFloorPad key={room.id} room={room}/>))}
      {SPA_ROOMS.map((room) => (<SpaRoomLight key={`light-${room.id}`} room={room}/>))}

      {SPA_WALLS.map((w) => (<Wall key={w.id} start={w.start} end={w.end} height={SPA_PARTITION_HEIGHT} color={w.color} openings={w.openings} frameColor="#8a8175"/>))}
      {SPA_COLLIDERS.map((c, i) => (<Blocker key={`collider-${i}`} x={c.x} z={c.z} w={c.w} d={c.d}/>))}

      <ReceptionDesk position={[spaFurniture('reception-desk').x, 0, spaFurniture('reception-desk').z]} w={6} d={1.4} wood="#d6c3a5" brass="#c9a24a"/>
      <Sofa position={[spaFurniture('reception-sofa-left').x, 0, spaFurniture('reception-sofa-left').z]} color="#8a9a8b" w={2.4}/>
      <Sofa position={[spaFurniture('reception-sofa-right').x, 0, spaFurniture('reception-sofa-right').z]} color="#8a9a8b" w={2.4}/>
      <Plant position={[-6.6, 0, 11]}/>
      <Plant position={[6.6, 0, 11]}/>

      <CoffeeTable position={[spaFurniture('consult-table').x, 0, spaFurniture('consult-table').z]} w={1.2} d={0.6}/>
      <Sofa position={[spaFurniture('consult-sofa').x, 0, spaFurniture('consult-sofa').z]} rotation={[0, Math.PI / 2, 0]} color="#a8a29e" w={2.2}/>

      <Sofa position={[spaFurniture('relax-chair-a').x, 0, spaFurniture('relax-chair-a').z]} rotation={[0, Math.PI / 2, 0]} color="#94a3b8" w={1.8}/>
      <Sofa position={[spaFurniture('relax-chair-b').x, 0, spaFurniture('relax-chair-b').z]} rotation={[0, Math.PI / 2, 0]} color="#94a3b8" w={1.8}/>
      <SpaBox id="relax-water" color="#e0f2fe" height={1.2} metal={0.1}/>

      <SpaTreatmentBed id="massage-bed-a"/>
      <SpaTreatmentBed id="massage-bed-b"/>
      <SpaTreatmentBed id="facial-bed-a"/>
      <SpaTreatmentBed id="facial-bed-b"/>
      {(['facial-bed-a', 'facial-bed-b'] as const).map((id) => (<mesh key={`mirror-${id}`} position={[11.6, 1.1, spaFurniture(id).z]} castShadow>
          <boxGeometry args={[0.06, 1.2, 0.9]}/>
          <meshStandardMaterial color="#dbeafe" metalness={0.8} roughness={0.1}/>
        </mesh>))}

      <mesh position={[-3.625, 1.1, 0]}>
        <boxGeometry args={[4.75, 2.2, 4.5]}/>
        <meshStandardMaterial color="#e0f7fa" transparent opacity={0.1} depthWrite={false}/>
      </mesh>
      <SpaBench id="steam-bench-a" color="#7dd3fc"/>
      <SpaBench id="steam-bench-b" color="#7dd3fc"/>

      <SpaBench id="sauna-bench-a" color="#b07d4a"/>
      <SpaBench id="sauna-bench-b" color="#b07d4a"/>
      <mesh position={[5.7, 0.5, 0]} castShadow>
        <boxGeometry args={[0.25, 0.8, 1.2]}/>
        <meshStandardMaterial color="#374151" roughness={0.5}/>
      </mesh>

      {[-2.5, -1.5, -0.5, 0.5, 1.5, 2.5].map((x) => (<mesh key={`locker-${x}`} position={[x, 0.95, -11.2]} castShadow>
          <boxGeometry args={[0.9, 1.9, 0.45]}/>
          <meshStandardMaterial color="#94a3b8" metalness={0.3} roughness={0.5}/>
        </mesh>))}
      <SpaBench id="changing-bench" color="#b08968"/>

      <SpaBox id="shower-stall-a" color="#bae6fd" height={2.1} y={1.05} glass/>
      <SpaBox id="shower-stall-b" color="#bae6fd" height={2.1} y={1.05} glass/>
      <SpaBox id="washroom-sink-a" color="#e5e7eb" height={0.9} y={0.45}/>
      <SpaBox id="washroom-sink-b" color="#e5e7eb" height={0.9} y={0.45}/>

      <SpaBox id="staff-shelving" color="#cbd5e1" height={2.1} y={1.05}/>
      <SpaBox id="towel-trolley" color="#f8fafc" height={0.5} y={0.25}/>
      <SpaBox id="cleaning-cart" color="#fbbf24" height={1.0} y={0.5}/>

      <Plant position={[-12, 0, -12]}/>
      <Plant position={[12, 0, -12]}/>
    </RoomShell>);
}
function RetailShowroomInterior({ place, accent, autoMode }: {
    place: CityPlace;
    accent: string;
    autoMode: boolean;
}) {
    const screen = useMemo(() => screenTexture('dashboard', accent, 45), [accent]);
    return (<RoomShell height={5.8} floor={autoMode ? 'marble' : 'concrete'} floorTile={3.5} wallColor="#e2e8f0" ceilingColor="#f8fafc" walls={{ south: SOUTH }}>
      <CeilingGrid color="#ffffff" intensity={1.8}/>
      <SignBoard text={place.name} subtext={autoMode ? 'Vehicle Showroom Floor' : 'Main Retail & Checkout Floor'} width={7.2} height={1.25} color={accent} position={[0, 4.85, -13.65]}/>

      <ReceptionDesk position={[0, 0, -8.8]} w={6.6} d={1.5} wood="#1e293b" brass={accent}/>
      <Blocker x={0} z={-8.8} w={6.8} d={1.7}/>
      <TerminalKiosk position={[0, 0, autoMode ? -6.8 : -6.6]} screen={screen} accent={accent}/>
      <Blocker x={0} z={autoMode ? -6.8 : -6.6} w={1.1} d={0.8}/>

      {autoMode ? (<>
          <ShowroomCar position={[-7.2, 0, -0.8]} color={accent}/>
          <ShowroomCar position={[7.2, 0, -0.8]} color="#ef4444"/>
        </>) : (<>
          
          {[-8.8, -5.0, 5.0, 8.8].map((ax, idx) => (<group key={ax} position={[ax, 0, -0.4]}>
              <mesh position={[0, 1.05, 0]} castShadow receiveShadow>
                <boxGeometry args={[1.1, 2.1, 7.6]}/>
                <meshStandardMaterial color="#334155" roughness={0.55}/>
              </mesh>
              <mesh position={[0, 2.15, 0]}>
                <boxGeometry args={[1.14, 0.14, 7.64]}/>
                <meshStandardMaterial color={idx % 2 === 0 ? accent : '#f59e0b'}/>
              </mesh>
              <Blocker x={ax} z={-0.4} w={1.3} d={7.8}/>
            </group>))}
        </>)}

      <Sofa position={[-9.6, 0, 5.2]} rotation={[0, Math.PI / 2, 0]} color="#475569" w={2.6}/>
      <Blocker x={-9.6} z={5.2} w={1.0} d={2.7}/>
      <Plant position={[12.2, 0, 11.2]}/>
    </RoomShell>);
}
function CivicOfficeInterior({ place, accent, theme }: {
    place: CityPlace;
    accent: string;
    theme: 'civic' | 'hospitality' | 'office' | 'transit' | 'workshop' | 'library-museum' | 'entertainment';
}) {
    const facilityFloor = useGameStore((s) => s.facilityFloor);
    const screen = useMemo(() => screenTexture('dashboard', accent, 46), [accent]);
    const wallTex = useMemo(() => screenTexture(theme === 'transit' ? 'map' : 'chart', accent, 47), [accent, theme]);
    const rug = useMemo(() => rugTexture('#182234', accent, 12), [accent]);
    const wallCol = theme === 'entertainment'
        ? '#141724'
        : theme === 'workshop'
            ? '#cbd5e1'
            : theme === 'civic' || theme === 'hospitality'
                ? '#d8cbb8'
                : '#e5e7eb';
    const isHospitalitySuite = theme === 'hospitality' && facilityFloor >= 2;
    const subLabel = isHospitalitySuite
        ? `${place.subTypeLabel} · SUITE ${facilityFloor}F · PRIVATE GUEST FLOOR`
        : facilityFloor > 1
            ? `${place.subTypeLabel} · UPPER FLOOR ${facilityFloor}F`
            : place.subTypeLabel;
    return (<RoomShell height={5.8} floor={theme === 'workshop' || theme === 'transit' ? 'concrete' : theme === 'hospitality' || theme === 'library-museum' ? 'walnut' : 'marble'} floorTile={3.5} wallColor={wallCol} ceilingColor={theme === 'entertainment' ? '#090d16' : '#f1f5f9'} walls={{ south: SOUTH }}>
      <CeilingGrid color={theme === 'entertainment' ? '#c7d2fe' : '#fff5e4'} intensity={theme === 'entertainment' ? 1.2 : 1.65}/>
      <SignBoard text={place.name} subtext={subLabel} width={7.4} height={1.25} color={accent} position={[0, 4.85, -13.65]}/>

      {(theme === 'transit' || theme === 'entertainment') && <LedWall texture={wallTex} w={10} h={3.1} position={[0, 2.75, -13.7]}/>}

      {isHospitalitySuite ? (<group>
          
          <Rug texture={rug} w={10} d={7} position={[0, 0.01, -1.0]}/>
          
          <group position={[0, 0, -5.6]}>
            <mesh position={[0, 0.25, 0]} castShadow receiveShadow>
              <boxGeometry args={[3.4, 0.5, 3.8]}/>
              <meshStandardMaterial color="#3f2b1c" roughness={0.55}/>
            </mesh>
            <mesh position={[0, 0.58, 0.08]} castShadow receiveShadow>
              <boxGeometry args={[3.1, 0.36, 3.5]}/>
              <meshStandardMaterial color="#f8fafc" roughness={0.85}/>
            </mesh>
            <mesh position={[0, 0.62, 0.55]} receiveShadow>
              <boxGeometry args={[3.14, 0.3, 2.3]}/>
              <meshStandardMaterial color={accent} roughness={0.75}/>
            </mesh>
            <mesh position={[0, 1.15, -1.78]} castShadow>
              <boxGeometry args={[3.5, 1.35, 0.18]}/>
              <meshStandardMaterial color="#2c1e16" roughness={0.5}/>
            </mesh>
            {[-0.75, 0.75].map((px) => (<mesh key={`pillow-${px}`} position={[px, 0.84, -1.3]} castShadow>
                <boxGeometry args={[1.05, 0.2, 0.55]}/>
                <meshStandardMaterial color="#ffffff" roughness={0.8}/>
              </mesh>))}
            {[-2.35, 2.35].map((nx) => (<group key={`nightstand-${nx}`} position={[nx, 0, -1.4]}>
                <mesh position={[0, 0.32, 0]} castShadow>
                  <boxGeometry args={[0.75, 0.64, 0.65]}/>
                  <meshStandardMaterial color="#3f2b1c" roughness={0.55}/>
                </mesh>
                <mesh position={[0, 0.85, 0]}>
                  <cylinderGeometry args={[0.18, 0.24, 0.3, 12]}/>
                  <meshStandardMaterial color="#fef3c7" emissive="#fbbf24" emissiveIntensity={1.2}/>
                </mesh>
              </group>))}
          </group>
          <Blocker x={0} z={-5.6} w={5.6} d={4.0}/>
          <CoffeeTable position={[0, 0, 1.8]}/>
          <Blocker x={0} z={1.8} w={1.4} d={0.8}/>
        </group>) : (<>
          <ReceptionDesk position={[0, 0, -8.6]} w={6.8} d={1.6} wood="#3f2b1c" brass={accent}/>
          <Blocker x={0} z={-8.6} w={7.0} d={1.8}/>
          <TerminalKiosk position={[0, 0, -6.5]} screen={screen} accent={accent}/>
          <Blocker x={0} z={-6.5} w={1.1} d={0.8}/>
          {theme === 'hospitality' && <Rug texture={rug} w={9} d={6} position={[0, 0.01, 2.5]}/>}
        </>)}

      {theme === 'office' && (<>
          <Whiteboard position={[0, 2.1, -13.72]} w={6.0} h={2.0}/>
          {[-7.6, 7.6].map((x) => [-2.2, 3.2].map((z) => (<group key={`${x}-${z}`}>
                <Desk position={[x, 0, z]} w={2.2} d={1.0} top="#cbd5e1" legs="#1e293b"/>
                <Blocker x={x} z={z} w={2.3} d={1.1}/>
                <Monitor screen={screen} position={[x, 0.75, z - 0.15]}/>
                <OfficeChair position={[x, 0, z + 1.05]} rotation={[0, Math.PI, 0]} color="#1e293b"/>
              </group>)))}
          <ServerRack position={[12.8, 0, -10.0]} rotation={[0, -Math.PI / 2, 0]} led={accent}/>
          <Blocker x={12.8} z={-10.0} w={1.0} d={0.9}/>
        </>)}

      {theme === 'library-museum' && (<>
          {[-9.2, 9.2].map((x) => (<group key={x}>
              <Bookshelf position={[x, 0, -3.5]} rotation={[0, x < 0 ? Math.PI / 2 : -Math.PI / 2, 0]} w={4.4} h={2.6} seed={x < 0 ? 4 : 9}/>
              <Blocker x={x} z={-3.5} w={0.7} d={4.6}/>
              <Pedestal position={[x * 0.6, 0, -0.5]} w={1.1} d={1.1} h={1.05} color={accent}/>
              <Blocker x={x * 0.6} z={-0.5} w={1.2} d={1.2}/>
            </group>))}
        </>)}

      {theme === 'workshop' && (<>
          {[-9.5, 9.5].map((x, idx) => (<group key={x} position={[x, 0, -1.5]}>
              <mesh position={[0, 1.05, 0]} castShadow receiveShadow>
                <boxGeometry args={[2.2, 2.1, 4.2]}/>
                <meshStandardMaterial color={idx === 0 ? '#b45309' : '#0369a1'} roughness={0.65} metalness={0.25}/>
              </mesh>
              <Blocker x={x} z={-1.5} w={2.4} d={4.4}/>
            </group>))}
        </>)}

      {(theme === 'civic' || theme === 'hospitality' || theme === 'library-museum' || theme === 'entertainment' || theme === 'transit') && (() => {
            const sofaX = theme === 'transit' ? 8.2 : theme === 'library-museum' ? 8.0 : 9.4;
            const sofaZ = theme === 'transit' ? 2.5 : theme === 'library-museum' ? 3.4 : 3.2;
            return (<>
            <Sofa position={[-sofaX, 0, sofaZ]} rotation={[0, Math.PI / 2, 0]} color="#334155" w={2.6}/>
            <Blocker x={-sofaX} z={sofaZ} w={1.0} d={2.7}/>
            <Sofa position={[sofaX, 0, sofaZ]} rotation={[0, -Math.PI / 2, 0]} color="#334155" w={2.6}/>
            <Blocker x={sofaX} z={sofaZ} w={1.0} d={2.7}/>
          </>);
        })()}

      <Plant position={[-12.2, 0, -12.0]}/>
      <Plant position={[12.2, 0, -12.0]}/>
      {place.subType === 'airport' && <AirportInteriorConcourseLife />}
    </RoomShell>);
}
function BuildingGuideZonesLayer({ place }: {
    place: CityPlace;
}) {
    const facilityFloor = useGameStore((s) => s.facilityFloor);
    const timeOfDay = useGameStore((s) => s.timeOfDay);
    const profile = useMemo(() => getBuildingGuideProfile(place.id), [place.id]);
    const status = useMemo(() => getVenueRuntimeStatus(place, timeOfDay), [place, timeOfDay]);
    const liftTex = useMemo(() => screenTexture('brand', place.accentColor || '#22d3ee', 19), [place.accentColor]);
    if (!profile)
        return null;
    const zoneList = profile.rooms.slice(0, 5).map((r) => r.name).join(' · ');
    const floorTotal = profile.floors.length;
    const showGuideBoards = getFacilityInteriorTheme(place) !== 'nightclub';
    return (<group>
      
      {showGuideBoards && (<> 
      <SignBoard text={`${profile.name.toUpperCase()} · ${status.state === 'open' ? 'OPEN' : status.state.toUpperCase()}`} subtext={`${status.scheduleLabel} · Floors: 1–${floorTotal}F (Current ${facilityFloor}F)`} width={7.8} height={1.35} color={status.state === 'open' ? '#34d399' : '#f59e0b'} position={[-13.68, 4.1, -3.2]} rotation={[0, Math.PI / 2, 0]}/>
      <SignBoard text="ZONES & 2060 HI-FI TOUCH" subtext={`${zoneList.slice(0, 58)}`} width={7.8} height={1.35} color="#38bdf8" position={[-13.68, 2.55, -3.2]} rotation={[0, Math.PI / 2, 0]}/>
      
      <SignBoard text="2060 RETRO HI-FI FEATURE" subtext={profile.hifiNostalgia.slice(0, 72)} width={7.8} height={1.35} color="#ffc23a" position={[13.68, 3.6, -3.2]} rotation={[0, -Math.PI / 2, 0]}/>
      <group position={[13.72, 2.65, -3.2]} rotation={[0, -Math.PI / 2, 0]}>
        <mesh>
          <boxGeometry args={[3.4, 0.28, 0.08]}/>
          <meshStandardMaterial color="#1e293b" metalness={0.65} roughness={0.3}/>
        </mesh>
        {[-1.1, -0.55, 0, 0.55, 1.1].map((bx, bi) => (<mesh key={`hifi-bar-${bi}`} position={[bx, 0, 0.05]}>
            <boxGeometry args={[0.36, 0.14, 0.02]}/>
            <meshStandardMaterial color={bi % 2 === 0 ? '#ffc23a' : '#22d3ee'} emissive={bi % 2 === 0 ? '#f59e0b' : '#06b6d4'} emissiveIntensity={1.25}/>
          </mesh>))}
      </group>
      </>)}
      
      <FireSafetyStation position={[4.1, 0, 13.65]}/>
      {profile.hasRamp && (<group position={[0, 0.02, 13.05]}>
          <mesh rotation={[-0.045, 0, 0]} receiveShadow>
            <boxGeometry args={[2.5, 0.05, 1.15]}/>
            <meshStandardMaterial color="#64748b" roughness={0.55} metalness={0.3}/>
          </mesh>
          <mesh position={[0, -0.015, -0.56]}>
            <boxGeometry args={[2.5, 0.02, 0.08]}/>
            <meshStandardMaterial color="#facc15" roughness={0.45}/>
          </mesh>
          <mesh position={[-0.92, 0.008, -0.15]}>
            <boxGeometry args={[0.32, 0.025, 0.32]}/>
            <meshStandardMaterial color="#0284c7" roughness={0.4}/>
          </mesh>
        </group>)}
      {profile.exitCount >= 2 && (<>
          <SignBoard text="EMERGENCY FIRE EXIT 2 · ACCESSIBLE RAMP" width={3.8} height={0.55} color="#4ade80" position={[0, 4.95, 13.65]} rotation={[0, Math.PI, 0]}/>
          <group position={[13.0, 0, 13.73]} rotation={[0, Math.PI, 0]}>
            <mesh position={[0, 1.18, 0]}>
              <boxGeometry args={[1.32, 2.36, 0.08]}/>
              <meshStandardMaterial color="#1e293b" metalness={0.5} roughness={0.4}/>
            </mesh>
            <mesh position={[0, 1.14, 0.045]}>
              <boxGeometry args={[1.14, 2.22, 0.04]}/>
              <meshStandardMaterial color="#e2e8f0" roughness={0.45} metalness={0.25}/>
            </mesh>
            <mesh position={[0, 1.04, 0.08]}>
              <boxGeometry args={[0.92, 0.09, 0.06]}/>
              <meshStandardMaterial color="#ef4444" roughness={0.35}/>
            </mesh>
            <mesh position={[0, 2.52, 0.06]}>
              <boxGeometry args={[0.85, 0.24, 0.06]}/>
              <meshStandardMaterial color="#22c55e" emissive="#4ade80" emissiveIntensity={1.6}/>
            </mesh>
          </group>
        </>)}
      
      {status.state !== 'open' && (<group position={[2.8, 0, 7.8]}>
          {[-0.75, 0.75].map((sx, si) => (<group key={`stanchion-${si}`} position={[sx, 0, 0]}>
              <mesh position={[0, 0.04, 0]}>
                <cylinderGeometry args={[0.16, 0.18, 0.08, 12]}/>
                <meshStandardMaterial color="#0f172a" roughness={0.6}/>
              </mesh>
              <mesh position={[0, 0.52, 0]}>
                <cylinderGeometry args={[0.045, 0.045, 0.94, 10]}/>
                <meshStandardMaterial color="#facc15" roughness={0.4} metalness={0.25}/>
              </mesh>
            </group>))}
          <mesh position={[0, 0.88, 0]}>
            <boxGeometry args={[1.5, 0.09, 0.02]}/>
            <meshStandardMaterial color="#f59e0b" emissive="#d97706" emissiveIntensity={0.45}/>
          </mesh>
          <mesh position={[1.12, 0.24, 0]}>
            <coneGeometry args={[0.18, 0.48, 12]}/>
            <meshStandardMaterial color="#ea580c" roughness={0.5}/>
          </mesh>
          <SignBoard text={status.state === 'outage' ? 'MAINTENANCE OUTAGE' : 'VENUE CURRENTLY CLOSED'} subtext={status.reason.slice(0, 48)} width={2.6} height={0.72} color="#fbbf24" position={[0, 1.38, 0]}/>
          <Blocker x={2.8} z={7.8} w={1.9} d={0.55}/>
        </group>)}
      
      {profile.hasAccessibleToilet && (<group>
          <ToiletCubicle accessible position={[-11.8, 0, 9.0]} rotation={[0, Math.PI * 0.5, 0]}/>
          <Blocker x={-11.8} z={9.0} w={1.7} d={1.85}/>
        </group>)}
      
      {profile.hasProtectedStairs && (<group>
          <FireStairDoor position={[13.8, 0, 9.0]} rotation={[0, -Math.PI * 0.5, 0]}/>
          <Blocker x={13.45} z={9.0} w={0.7} d={1.7}/>
          <SignBoard text={`FIRE STAIR · FLOOR ${facilityFloor} OF ${floorTotal}`} width={2.6} height={0.5} color="#4ade80" position={[13.74, 2.75, 9.0]} rotation={[0, -Math.PI * 0.5, 0]}/>
        </group>)}
      {profile.hasLift && (<group position={[6.4, 0, -13.45]}>
          <ElevatorBank w={2.6} h={3.2} accent={place.accentColor || '#22d3ee'} indicator={liftTex}/>
          <Blocker x={6.4} z={-13.1} w={2.8} d={0.9}/>
        </group>)}
    </group>);
}
export function FacilityInteriorScene({ place }: {
    place: CityPlace;
}) {
    const facilityFloor = useGameStore((s) => s.facilityFloor);
    const theme = getFacilityInteriorTheme(place);
    const programKind = getInteriorProgramKind(place);
    const accent = place.accentColor || '#22d3ee';
    const scene = place.id === POLICE_STATION_PLACE_ID ? <PoliceStationInterior place={place} accent={accent} floor={facilityFloor}/>
        : place.id === FIRE_STATION_PLACE_ID ? <FireStationInterior place={place} accent={accent} floor={facilityFloor}/>
        : getFoodPlan(place.id) ? <FoodServiceInterior place={place} accent={accent} floor={facilityFloor} plan={getFoodPlan(place.id)!}/> : (() => {
        if (theme === 'gym') return <GymInterior place={place} accent={accent}/>;
        if (theme === 'dining') return <DiningInterior place={place} accent={accent}/>;
        if (theme === 'bank') return <BankInterior place={place} accent={accent}/>;
        if (theme === 'spa') return <SpaInterior place={place} accent={accent}/>;
        if (theme === 'auto-showroom') return <RetailShowroomInterior place={place} accent={accent} autoMode/>;
        if (theme === 'nightclub') return <NightLoungeInterior place={place}/>;
        if (theme === 'transit' && place.subType === 'railway-station') return <TransitTrainInterior place={place}/>;
        switch (programKind) {
            case 'parking-deck': return <ParkingDeckInterior place={place} accent={accent} floor={facilityFloor}/>;
            case 'car-service': return <CarServiceInterior place={place} accent={accent} floor={facilityFloor}/>;
            case 'ev-hub': return <EvHubInterior place={place} accent={accent}/>;
            case 'industrial-works': return <IndustrialWorksInterior place={place} accent={accent} floor={facilityFloor}/>;
            case 'courtroom': return <CourtroomInterior place={place} accent={accent} floor={facilityFloor}/>;
            case 'police-hq-command': return <PoliceHQCommandInterior place={place} accent={accent} floor={facilityFloor}/>;
            case 'post-office-hall': return <PostOfficeInterior place={place} accent={accent}/>;
            case 'citizen-token-hall': return <CitizenTokenHallInterior place={place} accent={accent} floor={facilityFloor}/>;
            case 'civic-council-hall': return <CivicCouncilInterior place={place} accent={accent} floor={facilityFloor}/>;
            case 'community-stage-hall': return <CommunityAndNgoInterior place={place} accent={accent} isNgo={false}/>;
            case 'ngo-relief-hub': return <CommunityAndNgoInterior place={place} accent={accent} isNgo/>;
            case 'museum-gallery': return <MuseumGalleryInterior place={place} accent={accent} floor={facilityFloor}/>;
            case 'public-library': return <LibraryHallInterior place={place} accent={accent} floor={facilityFloor}/>;
            case 'school-classroom': return <AcademicProgramInterior place={place} accent={accent} floor={facilityFloor} variant="school"/>;
            case 'engineering-lab': return <AcademicProgramInterior place={place} accent={accent} floor={facilityFloor} variant="engineering"/>;
            case 'arts-science-studio': return <AcademicProgramInterior place={place} accent={accent} floor={facilityFloor} variant="arts-science"/>;
            case 'coding-training-lab': return <AcademicProgramInterior place={place} accent={accent} floor={facilityFloor} variant="coding-training"/>;
            case 'coworking-studio': return <TechWorkspaceInterior place={place} accent={accent} floor={facilityFloor} variant="coworking"/>;
            case 'software-it-lab': return <TechWorkspaceInterior place={place} accent={accent} floor={facilityFloor} variant="software"/>;
            case 'corporate-tower': return <TechWorkspaceInterior place={place} accent={accent} floor={facilityFloor} variant="corporate"/>;
            case 'apartment-residence': return <HospitalityResidentialInterior place={place} accent={accent} floor={facilityFloor} variant="apartment"/>;
            case 'hotel-hospitality': return <HospitalityResidentialInterior place={place} accent={accent} floor={facilityFloor} variant="hotel"/>;
            case 'hostel-dormitory': return <HospitalityResidentialInterior place={place} accent={accent} floor={facilityFloor} variant="hostel"/>;
            case 'theatre-auditorium': return <TheatreAuditoriumInterior place={place} accent={accent} isMultiplex={place.subType === 'multiplex'}/>;
            case 'convention-expo': return <ExpoAndArcadeInterior place={place} accent={accent} isExpo/>;
            case 'entertainment-arcade': return <ExpoAndArcadeInterior place={place} accent={accent} isExpo={false}/>;
            case 'ambulance-bay': return <SpecializedCareInterior place={place} accent={accent} variant="ambulance"/>;
            case 'diagnostic-lab': return <SpecializedCareInterior place={place} accent={accent} variant="diagnostic"/>;
            case 'dental-clinic': return <SpecializedCareInterior place={place} accent={accent} variant="dental"/>;
            case 'veterinary-hospital': return <SpecializedCareInterior place={place} accent={accent} variant="vet"/>;
            case 'trauma-hospital': return <SpecializedCareInterior place={place} accent={accent} variant="hospital"/>;
            case 'specialized-retail': return <DifferentiatedRetailInterior place={place} accent={accent}/>;
            case 'aviation-hub': return <AviationFacilityInterior place={place} accent={accent} floor={facilityFloor}/>;
            case 'transit-terminal': return <TransitHubTerminalInterior place={place} accent={accent} floor={facilityFloor}/>;
            case 'fleet-inspection': return <FleetAndInspectionInterior place={place} accent={accent}/>;
            case 'villa-resort': return <VillaAndResortInterior place={place} accent={accent} floor={facilityFloor}/>;
            case 'specialty-service': return <SpecialtyServiceShopInterior place={place} accent={accent}/>;
            default:
                if (theme === 'retail') return <DifferentiatedRetailInterior place={place} accent={accent}/>;
                if (theme === 'medical') return <SpecializedCareInterior place={place} accent={accent} variant="hospital"/>;
                return <CivicOfficeInterior place={place} accent={accent} theme={theme}/>;
        }
    })();
    return (<group>
      {scene}
      <InteriorLivingNPCs place={place} floor={facilityFloor}/>
      <BuildingGuideZonesLayer place={place}/>
    </group>);
}
