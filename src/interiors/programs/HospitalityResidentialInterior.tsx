import { useMemo } from 'react';
import type { CityPlace } from '../../config/cityPlaces';
import { SignBoard } from '../../world/SignBoard';
import { Blocker, RoomShell } from '../architecture';
import { Bookshelf, CoffeeTable, Desk, DiningTable, DoubleBed, Monitor, OfficeChair, Pendant, Plant, ReceptionDesk, Rug, Sofa, TerminalKiosk } from '../furniture';
import { rugTexture, screenTexture } from '../surfaces';
import { PROGRAM_SOUTH, ProgramCeilingGrid } from './interiorShared';

export function HospitalityResidentialInterior({ place, accent, floor, variant }: {
    place: CityPlace;
    accent: string;
    floor: number;
    variant: 'apartment' | 'hotel' | 'hostel';
}) {
    const screen = useMemo(() => screenTexture('dashboard', accent, 201 + floor), [accent, floor]);
    const rug = useMemo(() => rugTexture('#1f2937', accent, 25 + floor), [accent, floor]);
    const isUpper = floor >= 2;
    const subtext = isUpper
        ? variant === 'hotel'
            ? `Luxury Guest Suite ${floor}F · King Residence`
            : variant === 'hostel'
                ? `Dormitory Floor ${floor}F · Bunk Rooms & Study`
                : `Residence Unit ${floor}F · Living, Kitchen & Master Suite`
        : variant === 'hotel'
            ? '24x7 Concierge & Bellhop Atrium Lobby'
            : variant === 'hostel'
                ? 'Warden Reception · Resident Common Lounge & Lockers'
                : 'Lobby Concierge · Resident Parcel Lockers & Mailroom';

    return (<RoomShell height={5.6} floor="walnut" floorTile={3.5} wallColor={variant === 'hotel' ? '#e8dfd1' : '#ece7de'} ceilingColor="#faf6f0" walls={{ south: PROGRAM_SOUTH }}>
      <ProgramCeilingGrid color="#fff5e0" intensity={1.65} height={5.6}/>
      <SignBoard text={`${place.name} · ${floor}F`} subtext={subtext} width={7.8} height={1.2} color={accent} position={[0, 4.7, -13.65]}/>

      {!isUpper ? (<>
          <ReceptionDesk position={[0, 0, -8.6]} w={6.8} d={1.55} wood="#3f2b1c" brass={accent}/>
          <Blocker x={0} z={-8.6} w={7.0} d={1.75}/>
          <TerminalKiosk position={[0, 0, -6.5]} screen={screen} accent={accent}/>
          <Blocker x={0} z={-6.5} w={1.1} d={0.8}/>
          <Rug texture={rug} w={8.5} d={5.5} position={[0, 0.01, 2.2]}/>

          {variant === 'apartment' && (<group position={[-12.6, 0, -8.5]}>
              <mesh position={[0, 1.15, 0]} castShadow>
                <boxGeometry args={[0.9, 2.3, 4.2]}/>
                <meshStandardMaterial color="#ca8a04" metalness={0.72} roughness={0.28}/>
              </mesh>
              <Blocker x={-12.6} z={-8.5} w={1.1} d={4.4}/>
            </group>)}
          {variant === 'hotel' && (<>
              <Pendant x={0} z={1.2} y={3.8} ceiling={5.6} color="#fde68a"/>
              <group position={[5.6, 0, -8.2]}>
                <mesh position={[0, 0.16, 0]} castShadow>
                  <boxGeometry args={[1.4, 0.16, 0.9]}/>
                  <meshStandardMaterial color="#b45309" metalness={0.6} roughness={0.3}/>
                </mesh>
                <mesh position={[0, 1.0, 0]} rotation={[0, 0, Math.PI / 2]}>
                  <torusGeometry args={[0.68, 0.04, 8, 24, Math.PI]}/>
                  <meshStandardMaterial color="#eab308" metalness={0.85} roughness={0.22}/>
                </mesh>
                <Blocker x={5.6} z={-8.2} w={1.6} d={1.1}/>
              </group>
            </>)}
          {variant === 'hostel' && (<>
              <DiningTable position={[-7.6, 0, -2.5]}/>
              <Blocker x={-7.6} z={-2.5} w={1.0} d={1.0}/>
              <Bookshelf position={[12.8, 0, -9.2]} rotation={[0, -Math.PI / 2, 0]} w={3.6} h={2.2} seed={83}/>
              <Blocker x={12.8} z={-9.2} w={0.7} d={3.8}/>
            </>)}

          <Sofa position={[-9.2, 0, 3.2]} rotation={[0, Math.PI / 2, 0]} color="#334155" w={2.6}/>
          <Blocker x={-9.2} z={3.2} w={1.0} d={2.7}/>
          <Sofa position={[9.2, 0, 3.2]} rotation={[0, -Math.PI / 2, 0]} color="#334155" w={2.6}/>
          <Blocker x={9.2} z={3.2} w={1.0} d={2.7}/>
          <CoffeeTable position={[-6.8, 0, 3.2]}/>
          <Blocker x={-6.8} z={3.2} w={1.3} d={0.7}/>
        </>) : variant === 'hostel' ? (<>
          {[-8.4, 8.4].map((bx) => [-2.2, 2.8].map((bz) => (<group key={`${bx}-${bz}`} position={[bx, 0, bz]}>
                <DoubleBed position={[0, 0, 0]} duvetColor={accent}/>
                <mesh position={[0, 1.45, 0]} castShadow>
                  <boxGeometry args={[1.65, 0.25, 2.0]}/>
                  <meshStandardMaterial color={accent} roughness={0.75}/>
                </mesh>
                <Blocker x={bx} z={bz} w={1.85} d={2.2}/>
              </group>)))}
          <Desk position={[0, 0, -8.2]} w={4.4} d={1.2} top="#e2e8f0" legs="#334155"/>
          <Blocker x={0} z={-8.2} w={4.6} d={1.35}/>
          <Monitor screen={screen} position={[-1.0, 0.78, -8.35]}/>
          <Monitor screen={screen} position={[1.0, 0.78, -8.35]}/>
          <OfficeChair position={[0, 0, -6.9]} rotation={[0, Math.PI, 0]} color="#1e293b"/>
        </>) : (<>
          <Rug texture={rug} w={8.5} d={6.5} position={[0, 0.01, -0.5]}/>
          <DoubleBed position={[8.6, 0, -1.8]} duvetColor={accent}/>
          <Blocker x={8.6} z={-1.8} w={1.85} d={2.2}/>
          <Bookshelf position={[12.8, 0, -1.8]} rotation={[0, -Math.PI / 2, 0]} w={2.4} h={2.2} seed={91}/>
          <Blocker x={12.8} z={-1.8} w={0.6} d={2.5}/>

          <Desk position={[-8.6, 0, -3.0]} w={3.6} d={1.1} top="#f8fafc" legs="#451a03"/>
          <Blocker x={-8.6} z={-3.0} w={3.7} d={1.25}/>
          <DiningTable position={[-8.2, 0, 2.2]}/>
          <Blocker x={-8.2} z={2.2} w={1.0} d={1.0}/>

          <Sofa position={[0, 0, 2.8]} rotation={[0, Math.PI, 0]} color="#334155" w={2.8}/>
          <Blocker x={0} z={2.8} w={2.9} d={1.1}/>
          <CoffeeTable position={[0, 0, 0.8]}/>
          <Blocker x={0} z={0.8} w={1.4} d={0.8}/>
        </>)}

      <Plant position={[-12.2, 0, -12.0]}/>
      <Plant position={[12.2, 0, -12.0]}/>
    </RoomShell>);
}
