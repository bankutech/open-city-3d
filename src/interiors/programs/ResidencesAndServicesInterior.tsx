import { useMemo } from 'react';
import type { CityPlace } from '../../config/cityPlaces';
import { SignBoard } from '../../world/SignBoard';
import { Blocker, RoomShell } from '../architecture';
import { Bookshelf, CoffeeTable, Desk, DiningTable, DoubleBed, LedWall, OfficeChair, Pendant, Plant, ReceptionDesk, Rug, Sofa, TerminalKiosk } from '../furniture';
import { rugTexture, screenTexture } from '../surfaces';
import { PROGRAM_SOUTH, ProgramCeilingGrid } from './interiorShared';

export function VillaAndResortInterior({ place, accent, floor }: {
    place: CityPlace;
    accent: string;
    floor: number;
}) {
    const isResort = place.subType === 'resort';
    const screen = useMemo(() => screenTexture('brand', accent, 280 + floor), [accent, floor]);
    const rug = useMemo(() => rugTexture('#1e293b', accent, 34 + floor), [accent, floor]);
    return (<RoomShell height={5.6} floor="walnut" floorTile={3.5} wallColor={isResort ? '#f5efe6' : '#ede7dc'} ceilingColor="#faf6f0" walls={{ south: PROGRAM_SOUTH }}>
      <ProgramCeilingGrid color="#fff5e0" intensity={1.65} height={5.6}/>
      <SignBoard text={`${place.name} · ${floor}F`} subtext={isResort ? 'Coastal Beachfront Atrium · Lounge & Cabana Suites' : 'Open Kitchen, Dining & Private Residence Suite'} width={7.8} height={1.2} color={accent} position={[0, 4.7, -13.65]}/>
      <Rug texture={rug} w={8.8} d={6.0} position={[0, 0.01, -0.5]}/>

      <ReceptionDesk position={[0, 0, -8.6]} w={6.2} d={1.4} wood="#5c3a21" brass={accent}/>
      <Blocker x={0} z={-8.6} w={6.4} d={1.6}/>
      <TerminalKiosk position={[0, 0, -6.5]} screen={screen} accent={accent}/>
      <Blocker x={0} z={-6.5} w={1.1} d={0.8}/>

      <Desk position={[-8.6, 0, -2.8]} w={3.6} d={1.1} top="#f8fafc" legs="#78350f"/>
      <Blocker x={-8.6} z={-2.8} w={3.7} d={1.25}/>
      <DiningTable position={[-8.2, 0, 2.2]}/>
      <Blocker x={-8.2} z={2.2} w={1.0} d={1.0}/>

      <DoubleBed position={[8.6, 0, -1.6]} duvetColor={accent}/>
      <Blocker x={8.6} z={-1.6} w={1.85} d={2.2}/>
      <Bookshelf position={[12.8, 0, -1.6]} rotation={[0, -Math.PI / 2, 0]} w={2.4} h={2.2} seed={63}/>
      <Blocker x={12.8} z={-1.6} w={0.6} d={2.5}/>

      <Sofa position={[0, 0, 2.8]} rotation={[0, Math.PI, 0]} color="#334155" w={2.8}/>
      <Blocker x={0} z={2.8} w={2.9} d={1.1}/>
      <CoffeeTable position={[0, 0, 0.8]}/>
      <Blocker x={0} z={0.8} w={1.4} d={0.8}/>
      <Pendant x={0} z={1.2} y={3.8} ceiling={5.6} color="#fde68a"/>

      <Plant position={[-12.2, 0, -12.0]}/>
      <Plant position={[12.2, 0, -12.0]}/>
    </RoomShell>);
}

export function SpecialtyServiceShopInterior({ place, accent }: {
    place: CityPlace;
    accent: string;
}) {
    const st = place.subType;
    const isCourier = st === 'courier-office';
    const isPet = st === 'pet-shop';
    const isLaundry = st === 'laundry';
    const isSalon = st === 'salon';
    const screen = useMemo(() => screenTexture('dashboard', accent, 290), [accent]);

    const subtext = isCourier ? 'Parcel Weighbridge · Smart Locker Bank & Express Dispatch'
        : isPet ? 'Aquarium Wall · Pet Nutrition Aisles & Grooming Station'
        : isLaundry ? 'Stainless Wash Drums · Folding Counters & Dryclean Press'
        : isSalon ? 'Illuminated Styling Mirrors · Wash Basins & Treatment Pods'
        : 'Everyday Essentials · Drinks Cooler & Quick Till Checkout';

    return (<RoomShell height={5.4} floor={isSalon ? 'marble' : 'oak'} floorTile={3.0} wallColor="#f1f5f9" ceilingColor="#ffffff" walls={{ south: PROGRAM_SOUTH }}>
      <ProgramCeilingGrid color="#ffffff" intensity={1.8} height={5.4}/>
      <SignBoard text={place.name} subtext={subtext} width={7.6} height={1.2} color={accent} position={[0, 4.5, -13.65]}/>

      <ReceptionDesk position={[0, 0, -8.6]} w={6.2} d={1.4} wood="#1e293b" brass={accent}/>
      <Blocker x={0} z={-8.6} w={6.4} d={1.6}/>
      <TerminalKiosk position={[0, 0, -6.5]} screen={screen} accent={accent}/>
      <Blocker x={0} z={-6.5} w={1.1} d={0.8}/>

      {isLaundry ? (<>
          {[-2.4, 0.2, 2.8].map((wz) => (<group key={wz} position={[-8.8, 0, wz]}>
              <mesh position={[0, 0.75, 0]} castShadow>
                <boxGeometry args={[1.3, 1.5, 1.3]}/>
                <meshStandardMaterial color="#e2e8f0" roughness={0.35} metalness={0.4}/>
              </mesh>
              <mesh position={[0.67, 0.85, 0]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.38, 0.38, 0.06, 16]}/>
                <meshStandardMaterial color="#38bdf8" emissive="#0284c7" emissiveIntensity={0.35}/>
              </mesh>
              <Blocker x={-8.8} z={wz} w={1.5} d={1.5}/>
            </group>))}
          <Desk position={[7.8, 0, 0]} w={3.6} d={1.3} top="#f8fafc" legs="#475569"/>
          <Blocker x={7.8} z={0} w={3.7} d={1.4}/>
        </>) : isSalon ? (<>
          {[-8.2, 8.2].map((sx) => (<group key={sx}>
              <Desk position={[sx, 0, -1.2]} w={3.2} d={1.1} top="#f8fafc" legs="#ca8a04"/>
              <Blocker x={sx} z={-1.2} w={3.3} d={1.2}/>
              <mesh position={[sx, 1.45, -1.55]}>
                <boxGeometry args={[2.6, 1.3, 0.08]}/>
                <meshStandardMaterial color="#bae6fd" metalness={0.85} roughness={0.08}/>
              </mesh>
              <OfficeChair position={[sx - 0.8, 0, 0.1]} rotation={[0, Math.PI, 0]} color="#1e293b"/>
              <OfficeChair position={[sx + 0.8, 0, 0.1]} rotation={[0, Math.PI, 0]} color="#1e293b"/>
            </group>))}
        </>) : isCourier ? (<>
          <LedWall texture={screen} w={5.6} h={1.8} position={[-2.2, 2.6, -13.7]}/>
          <Bookshelf position={[-9.0, 0, -1.2]} rotation={[0, Math.PI / 2, 0]} w={5.2} h={2.3} seed={97}/>
          <Blocker x={-9.0} z={-1.2} w={0.7} d={5.4}/>
          <Desk position={[7.8, 0, -1.2]} w={3.4} d={1.3} top="#d6c3a5" legs="#78350f"/>
          <Blocker x={7.8} z={-1.2} w={3.5} d={1.4}/>
        </>) : (<>
          {[-8.4, 8.4].map((ax, idx) => (<group key={ax} position={[ax, 0, -1.0]}>
              <Bookshelf position={[0, 0, 0]} rotation={[0, Math.PI / 2, 0]} w={4.8} h={2.2} d={0.75} seed={idx + 52}/>
              {isPet && (<mesh position={[0, 1.3, 0]}>
                  <boxGeometry args={[0.92, 0.8, 4.4]}/>
                  <meshStandardMaterial color="#38bdf8" emissive="#0284c7" emissiveIntensity={0.35} transparent opacity={0.45}/>
                </mesh>)}
              <Blocker x={ax} z={-1.0} w={1.1} d={5.0}/>
            </group>))}
        </>)}

      <Sofa position={[8.6, 0, 3.6]} rotation={[0, -Math.PI / 2, 0]} color="#334155" w={2.4}/>
      <Blocker x={8.6} z={3.6} w={1.0} d={2.5}/>
      <Plant position={[-12.2, 0, -12.0]}/>
      <Plant position={[12.2, 0, -12.0]}/>
    </RoomShell>);
}
