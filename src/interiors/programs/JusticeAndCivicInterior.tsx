import { useMemo } from 'react';
import type { CityPlace } from '../../config/cityPlaces';
import { SignBoard } from '../../world/SignBoard';
import { Blocker, RoomShell } from '../architecture';
import { Bookshelf, Desk, LedWall, Monitor, OfficeChair, Pendant, Plant, ReceptionDesk, ServerRack, Sofa, TerminalKiosk } from '../furniture';
import { rugTexture, screenTexture } from '../surfaces';
import { PROGRAM_SOUTH, ProgramCeilingGrid, QueueStanchions } from './interiorShared';

export function CourtroomInterior({ place, accent, floor }: {
    place: CityPlace;
    accent: string;
    floor: number;
}) {
    const screen = useMemo(() => screenTexture('dashboard', accent, 121 + floor), [accent, floor]);
    const rug = useMemo(() => rugTexture('#1c2a3a', '#c9a24a', 31), []);
    return (<RoomShell height={6.2} floor="walnut" floorTile={3.5} wallColor="#d6cbb9" ceilingColor="#f5efe6" walls={{ south: PROGRAM_SOUTH }}>
      <ProgramCeilingGrid color="#fff6e0" intensity={1.7} height={6.2}/>
      <SignBoard text={place.name} subtext={floor > 1 ? `Chamber ${floor}F · Appellate & Civil Hearings` : 'Courtroom Hall 01 · In Session · Silence Observed'} width={7.6} height={1.2} color="#b45309" position={[0, 5.15, -13.65]}/>

      <mesh position={[0, 0.01, -0.5]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[2.6, 12.0]}/>
        <meshStandardMaterial map={rug} roughness={0.9}/>
      </mesh>

      <group position={[0, 0, -8.8]}>
        <mesh position={[0, 0.22, 0]} receiveShadow castShadow>
          <boxGeometry args={[8.4, 0.44, 2.2]}/>
          <meshStandardMaterial color="#451a03" roughness={0.6}/>
        </mesh>
        <ReceptionDesk position={[0, 0.44, 0]} w={7.0} d={1.45} wood="#5c3018" brass="#ca8a04"/>
        <OfficeChair position={[0, 0.44, -0.9]} color="#7f1d1d"/>
        <Blocker x={0} z={-8.8} w={8.6} d={2.4}/>
      </group>

      <TerminalKiosk position={[0, 0, -6.5]} screen={screen} accent="#b45309"/>
      <Blocker x={0} z={-6.5} w={1.1} d={0.8}/>

      <Desk position={[-5.6, 0, -7.8]} w={1.8} d={1.3} top="#78350f" legs="#451a03"/>
      <Blocker x={-5.6} z={-7.8} w={1.9} d={1.4}/>
      <OfficeChair position={[-5.6, 0, -7.8]} color="#7f1d1d"/>

      {[-5.6, 5.6].map((tx) => (<group key={tx}>
          <Desk position={[tx, 0, -1.8]} w={3.8} d={1.3} top="#78350f" legs="#451a03"/>
          <Blocker x={tx} z={-1.8} w={3.9} d={1.4}/>
          <OfficeChair position={[tx - 0.8, 0, -0.7]} rotation={[0, Math.PI, 0]} color="#1e293b"/>
          <OfficeChair position={[tx + 0.8, 0, -0.7]} rotation={[0, Math.PI, 0]} color="#1e293b"/>
        </group>))}

      <QueueStanchions x={-5.6} z={0.6} width={3.6} cordColor="#7f1d1d"/>
      <QueueStanchions x={5.6} z={0.6} width={3.6} cordColor="#7f1d1d"/>
      {[-6.8, 6.8].map((gx) => [2.2, 4.4].map((gz) => (<group key={`${gx}-${gz}`} position={[gx, 0, gz]}>
            <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
              <boxGeometry args={[5.4, 0.9, 0.72]}/>
              <meshStandardMaterial color="#5c3018" roughness={0.62}/>
            </mesh>
            <Blocker x={gx} z={gz} w={5.5} d={0.85}/>
          </group>)))}

      <Bookshelf position={[-12.9, 0, -8.5]} rotation={[0, Math.PI / 2, 0]} w={3.8} h={2.6} seed={41}/>
      <Blocker x={-12.9} z={-8.5} w={0.7} d={4.0}/>
      <Plant position={[-12.2, 0, -12.2]}/>
      <Plant position={[12.2, 0, -12.2]}/>
    </RoomShell>);
}

export function PoliceHQCommandInterior({ place, accent, floor }: {
    place: CityPlace;
    accent: string;
    floor: number;
}) {
    const mapScreen = useMemo(() => screenTexture('map', '#38bdf8', 130 + floor), [floor]);
    const opsScreen = useMemo(() => screenTexture('dashboard', '#22d3ee', 135), []);
    return (<RoomShell height={6.0} floor="concrete" floorTile={3.5} wallColor="#1e293b" ceilingColor="#0f172a" walls={{ south: PROGRAM_SOUTH }}>
      <ProgramCeilingGrid color="#bae6fd" intensity={1.65} height={6.0}/>
      <SignBoard text={`${place.name} · ${floor}F`} subtext={floor > 1 ? 'Cyber Crime, Intelligence & Metro Tactical Ops' : 'Metro Command Desk · 911 Situation Room'} width={8.0} height={1.2} color={accent || '#38bdf8'} position={[0, 5.0, -13.65]}/>
      <LedWall texture={mapScreen} w={8.4} h={2.6} position={[-2.2, 2.7, -13.7]} intensity={1.0}/>

      <ReceptionDesk position={[0, 0, -8.6]} w={8.0} d={1.5} wood="#0f172a" brass="#38bdf8"/>
      <Blocker x={0} z={-8.6} w={8.2} d={1.7}/>
      <TerminalKiosk position={[0, 0, -6.5]} screen={opsScreen} accent="#38bdf8"/>
      <Blocker x={0} z={-6.5} w={1.1} d={0.8}/>

      {[-7.8, 7.8].map((dx, i) => (<group key={dx}>
          <Desk position={[dx, 0, -2.0]} w={3.6} d={1.2} top="#1e293b" legs="#020617"/>
          <Blocker x={dx} z={-2.0} w={3.7} d={1.3}/>
          <Monitor screen={i === 0 ? mapScreen : opsScreen} position={[dx - 0.7, 0.78, -2.2]}/>
          <Monitor screen={i === 0 ? opsScreen : mapScreen} position={[dx + 0.7, 0.78, -2.2]}/>
          <OfficeChair position={[dx, 0, -0.7]} rotation={[0, Math.PI, 0]} color="#0284c7"/>
        </group>))}

      <Desk position={[6.8, 0, 3.6]} w={3.6} d={1.4} top="#334155" legs="#0f172a"/>
      <Blocker x={6.8} z={3.6} w={3.7} d={1.5}/>
      <OfficeChair position={[6.8, 0, 2.4]} color="#1e293b"/>
      <OfficeChair position={[6.8, 0, 4.8]} rotation={[0, Math.PI, 0]} color="#1e293b"/>

      {[-11.8, -8.8].map((rz) => (<group key={rz}>
          <ServerRack position={[-13.0, 0, rz]} rotation={[0, Math.PI / 2, 0]} led="#38bdf8"/>
          <Blocker x={-13.0} z={rz} w={1.0} d={0.9}/>
        </group>))}
      <Sofa position={[-8.6, 0, 3.6]} rotation={[0, Math.PI / 2, 0]} color="#1e3a5f" w={2.6}/>
      <Blocker x={-8.6} z={3.6} w={1.0} d={2.7}/>
    </RoomShell>);
}

export function PostOfficeInterior({ place, accent }: {
    place: CityPlace;
    accent: string;
}) {
    const screen = useMemo(() => screenTexture('dashboard', accent, 141), [accent]);
    return (<RoomShell height={5.6} floor="marble" floorTile={3.0} wallColor="#eee5d6" ceilingColor="#faf7f0" walls={{ south: PROGRAM_SOUTH }}>
      <ProgramCeilingGrid color="#fff7e6" intensity={1.7} height={5.6}/>
      <SignBoard text={place.name} subtext="Registered Mail · Express Parcel Weighbridge · PO Boxes" width={7.6} height={1.2} color="#b91c1c" position={[0, 4.65, -13.65]}/>

      <ReceptionDesk position={[0, 0, -8.6]} w={9.2} d={1.55} wood="#5c3a21" brass="#dc2626"/>
      <Blocker x={0} z={-8.6} w={9.4} d={1.75}/>
      <TerminalKiosk position={[0, 0, -6.5]} screen={screen} accent="#dc2626"/>
      <Blocker x={0} z={-6.5} w={1.1} d={0.8}/>

      {[-3.0, 3.0].map((sx) => (<mesh key={sx} position={[sx, 1.18, -8.4]} castShadow>
          <boxGeometry args={[0.75, 0.14, 0.65]}/>
          <meshStandardMaterial color="#94a3b8" metalness={0.6} roughness={0.3}/>
        </mesh>))}

      {[-9.8, 9.8].map((lx) => (<group key={lx} position={[lx, 0, -1.6]}>
          <mesh position={[0, 1.2, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.1, 2.4, 5.4]}/>
            <meshStandardMaterial color="#78350f" roughness={0.5}/>
          </mesh>
          <mesh position={[lx < 0 ? 0.56 : -0.56, 1.25, 0]}>
            <boxGeometry args={[0.04, 1.9, 4.9]}/>
            <meshStandardMaterial color="#ca8a04" metalness={0.78} roughness={0.28}/>
          </mesh>
          <Blocker x={lx} z={-1.6} w={1.3} d={5.6}/>
        </group>))}

      <Desk position={[-5.6, 0, 3.6]} w={2.4} d={1.1} top="#d6c3a5" legs="#78350f"/>
      <Blocker x={-5.6} z={3.6} w={2.5} d={1.2}/>
      <Sofa position={[7.4, 0, 3.6]} rotation={[0, -Math.PI / 2, 0]} color="#7f1d1d" w={2.5}/>
      <Blocker x={7.4} z={3.6} w={1.0} d={2.6}/>
      <Plant position={[-12.2, 0, -12.0]}/>
      <Plant position={[12.2, 0, -12.0]}/>
    </RoomShell>);
}

export function CitizenTokenHallInterior({ place, accent, floor }: {
    place: CityPlace;
    accent: string;
    floor: number;
}) {
    const tokenScreen = useMemo(() => screenTexture('dashboard', '#0284c7', 148 + floor), [floor]);
    const isRto = place.subType === 'rto-office';
    return (<RoomShell height={5.6} floor="marble" floorTile={3.0} wallColor="#eef2f6" ceilingColor="#f8fafc" walls={{ south: PROGRAM_SOUTH }}>
      <ProgramCeilingGrid color="#ffffff" intensity={1.75} height={5.6}/>
      <SignBoard text={place.name} subtext={isRto ? 'Token Counter · License Test · RC Desk' : 'Now Serving Token A-104 · Biometrics & Document Check'} width={8.0} height={1.2} color={accent} position={[0, 4.7, -13.65]}/>

      <ReceptionDesk position={[0, 0, -8.6]} w={10.2} d={1.55} wood="#1e293b" brass="#0ea5e9"/>
      <Blocker x={0} z={-8.6} w={10.4} d={1.75}/>
      <TerminalKiosk position={[0, 0, -6.5]} screen={tokenScreen} accent="#0ea5e9"/>
      <Blocker x={0} z={-6.5} w={1.1} d={0.8}/>

      {[-3.6, 0, 3.6].map((cx) => (<Monitor key={cx} screen={tokenScreen} position={[cx, 1.18, -8.4]} w={0.72} h={0.44}/>))}

      <QueueStanchions x={-4.6} z={-4.2} width={3.0} cordColor="#0284c7"/>
      <QueueStanchions x={4.6} z={-4.2} width={3.0} cordColor="#0284c7"/>

      <group position={[-8.8, 0, -1.2]}>
        <mesh position={[0, 1.15, 0]} castShadow>
          <boxGeometry args={[2.2, 2.3, 2.0]}/>
          <meshStandardMaterial color="#cbd5e1" roughness={0.45}/>
        </mesh>
        <mesh position={[1.12, 1.35, 0]}>
          <boxGeometry args={[0.04, 1.4, 1.2]}/>
          <meshStandardMaterial color="#0ea5e9" emissive="#0284c7" emissiveIntensity={0.4}/>
        </mesh>
        <Blocker x={-8.8} z={-1.2} w={2.4} d={2.2}/>
      </group>

      <Sofa position={[-8.6, 0, 3.6]} rotation={[0, Math.PI / 2, 0]} color="#334155" w={2.8}/>
      <Blocker x={-8.6} z={3.6} w={1.0} d={2.9}/>
      <Sofa position={[8.6, 0, 3.6]} rotation={[0, -Math.PI / 2, 0]} color="#334155" w={2.8}/>
      <Blocker x={8.6} z={3.6} w={1.0} d={2.9}/>
      <Sofa position={[8.6, 0, -1.2]} rotation={[0, -Math.PI / 2, 0]} color="#334155" w={2.8}/>
      <Blocker x={8.6} z={-1.2} w={1.0} d={2.9}/>
    </RoomShell>);
}

export function CivicCouncilInterior({ place, accent, floor }: {
    place: CityPlace;
    accent: string;
    floor: number;
}) {
    const screen = useMemo(() => screenTexture('chart', accent, 155 + floor), [accent, floor]);
    return (<RoomShell height={6.0} floor="marble" floorTile={3.5} wallColor="#e7dfd3" ceilingColor="#f8f6f0" walls={{ south: PROGRAM_SOUTH }}>
      <ProgramCeilingGrid color="#fff6df" intensity={1.7} height={6.0}/>
      <SignBoard text={`${place.name} · ${floor}F`} subtext={floor > 1 ? 'Urban Planning & Public Works Council Chamber' : 'Citizen Grievance Counter & Municipal Charter'} width={7.8} height={1.2} color={accent} position={[0, 4.9, -13.65]}/>

      <ReceptionDesk position={[0, 0, -8.6]} w={7.6} d={1.55} wood="#451a03" brass="#d97706"/>
      <Blocker x={0} z={-8.6} w={7.8} d={1.75}/>
      <TerminalKiosk position={[0, 0, -6.5]} screen={screen} accent={accent}/>
      <Blocker x={0} z={-6.5} w={1.1} d={0.8}/>

      {[-7.8, 7.8].map((wx) => (<group key={wx}>
          <Desk position={[wx, 0, -1.5]} w={3.6} d={1.3} top="#78350f" legs="#292524"/>
          <Blocker x={wx} z={-1.5} w={3.7} d={1.4}/>
          <Monitor screen={screen} position={[wx, 0.78, -1.6]}/>
          <OfficeChair position={[wx - 0.9, 0, -0.3]} rotation={[0, Math.PI, 0]} color="#78350f"/>
          <OfficeChair position={[wx + 0.9, 0, -0.3]} rotation={[0, Math.PI, 0]} color="#78350f"/>
        </group>))}

      <Bookshelf position={[-12.8, 0, -9.0]} rotation={[0, Math.PI / 2, 0]} w={3.6} h={2.5} seed={55}/>
      <Blocker x={-12.8} z={-9.0} w={0.7} d={3.8}/>
      <Sofa position={[-8.8, 0, 3.6]} rotation={[0, Math.PI / 2, 0]} color="#1e3a5f" w={2.6}/>
      <Blocker x={-8.8} z={3.6} w={1.0} d={2.7}/>
      <Sofa position={[8.8, 0, 3.6]} rotation={[0, -Math.PI / 2, 0]} color="#1e3a5f" w={2.6}/>
      <Blocker x={8.8} z={3.6} w={1.0} d={2.7}/>
      <Plant position={[-12.2, 0, -12.2]}/>
      <Plant position={[12.2, 0, -12.2]}/>
    </RoomShell>);
}

export function CommunityAndNgoInterior({ place, accent, isNgo }: {
    place: CityPlace;
    accent: string;
    isNgo: boolean;
}) {
    const screen = useMemo(() => screenTexture('brand', accent, isNgo ? 161 : 166), [accent, isNgo]);
    return (<RoomShell height={5.8} floor="oak" floorTile={3.5} wallColor="#f1eae0" ceilingColor="#fffaf0" walls={{ south: PROGRAM_SOUTH }}>
      <ProgramCeilingGrid color="#fff7e6" intensity={1.7} height={5.8}/>
      <SignBoard text={place.name} subtext={isNgo ? 'Emergency Aid Dispatch · Ration & Blanket Store' : 'Civic Auditorium Stage · Cultural Programs & Workshops'} width={7.8} height={1.2} color={accent} position={[0, 4.8, -13.65]}/>

      <ReceptionDesk position={[0, 0, -8.6]} w={6.2} d={1.45} wood="#5c3a21" brass={accent}/>
      <Blocker x={0} z={-8.6} w={6.4} d={1.65}/>
      <TerminalKiosk position={[0, 0, -6.5]} screen={screen} accent={accent}/>
      <Blocker x={0} z={-6.5} w={1.1} d={0.8}/>

      {isNgo ? (<>
          {[[-8.2, -2.5, '#0284c7'], [-8.2, 1.5, '#16a34a'], [8.2, -2.5, '#d97706']].map(([px, pz, col], i) => (<group key={i} position={[Number(px), 0, Number(pz)]}>
              <mesh position={[0, 0.72, 0]} castShadow receiveShadow>
                <boxGeometry args={[2.2, 1.44, 1.8]}/>
                <meshStandardMaterial color={String(col)} roughness={0.7}/>
              </mesh>
              <Blocker x={Number(px)} z={Number(pz)} w={2.4} d={2.0}/>
            </group>))}
          <Desk position={[7.4, 0, 3.2]} w={3.0} d={1.2} top="#e2e8f0" legs="#334155"/>
          <Blocker x={7.4} z={3.2} w={3.1} d={1.3}/>
        </>) : (<>
          <group position={[-8.6, 0, -1.8]}>
            <mesh position={[0, 0.25, 0]} receiveShadow castShadow>
              <boxGeometry args={[3.4, 0.5, 4.6]}/>
              <meshStandardMaterial color="#78350f" roughness={0.65}/>
            </mesh>
            <Pendant x={-8.6} z={-1.8} y={3.8} ceiling={5.8} color="#fde68a"/>
            <Blocker x={-8.6} z={-1.8} w={3.6} d={4.8}/>
          </group>
          <Sofa position={[8.2, 0, -2.2]} rotation={[0, -Math.PI / 2, 0]} color="#7c2d12" w={2.8}/>
          <Blocker x={8.2} z={-2.2} w={1.0} d={2.9}/>
          <Sofa position={[8.2, 0, 2.2]} rotation={[0, -Math.PI / 2, 0]} color="#7c2d12" w={2.8}/>
          <Blocker x={8.2} z={2.2} w={1.0} d={2.9}/>
        </>)}
      <Plant position={[-12.2, 0, -12.0]}/>
      <Plant position={[12.2, 0, -12.0]}/>
    </RoomShell>);
}
