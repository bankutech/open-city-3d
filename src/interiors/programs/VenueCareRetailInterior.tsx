import { useMemo } from 'react';
import type { CityPlace } from '../../config/cityPlaces';
import { SignBoard } from '../../world/SignBoard';
import { Blocker, RoomShell } from '../architecture';
import { Bookshelf, Desk, LedWall, Monitor, Pedestal, Plant, ReceptionDesk, Sofa, TerminalKiosk } from '../furniture';
import { screenTexture } from '../surfaces';
import { ArcadeCabinet, PROGRAM_SOUTH, ProgramCeilingGrid, StaticInteriorVehicle } from './interiorShared';
import { ShoppingBasketMesh, ShoppingTrolleyMesh } from '../../world/CarryProps';

export function GroceryStoreEquipment({ accent }: { accent: string }) {
    return (
        <group>
            {[-4.2, 4.2].map((lx, idx) => (
                <group key={`chk-lane-${idx}`} position={[lx, 0, -8.5]}>
                    <mesh position={[0, 0.5, 0]} castShadow receiveShadow>
                        <boxGeometry args={[1.55, 1.0, 2.4]} />
                        <meshStandardMaterial color="#1e293b" roughness={0.45} />
                    </mesh>
                    <mesh position={[0, 1.02, 0.25]}>
                        <boxGeometry args={[0.92, 0.06, 1.65]} />
                        <meshStandardMaterial color="#0f172a" roughness={0.7} />
                    </mesh>
                    <mesh position={[0, 1.06, -0.35]}>
                        <boxGeometry args={[0.45, 0.04, 0.28]} />
                        <meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={1.5} />
                    </mesh>
                    <mesh position={[0.52, 1.24, -0.7]} castShadow>
                        <boxGeometry args={[0.35, 0.36, 0.28]} />
                        <meshStandardMaterial color="#334155" roughness={0.4} />
                    </mesh>
                    <SignBoard text={`LANE ${idx + 1} · CHECKOUT`} width={1.8} height={0.45} color={accent} position={[0, 2.15, -0.9]} />
                    <Blocker x={lx} z={-8.5} w={1.75} d={2.5} />
                    {[0, 1, 2].map((slot) => (
                        <mesh key={slot} position={[0, 0.015, 1.25 + slot * 1.42]} rotation={[-Math.PI / 2, 0, 0]}>
                            <planeGeometry args={[0.75, 0.14]} />
                            <meshStandardMaterial color="#facc15" emissive="#eab308" emissiveIntensity={0.45} />
                        </mesh>
                    ))}
                </group>
            ))}
            <group position={[-9.8, 0, 8.2]}>
                <mesh position={[0, 0.45, 0]} castShadow>
                    <boxGeometry args={[2.2, 0.9, 0.95]} />
                    <meshStandardMaterial color="#334155" metalness={0.5} roughness={0.4} />
                </mesh>
                <group position={[-0.55, 0.96, 0]}>
                    <ShoppingBasketMesh />
                </group>
                <group position={[0.65, 0, -0.3]}>
                    <ShoppingTrolleyMesh />
                </group>
                <SignBoard text="BASKETS & TROLLEYS" width={2.1} height={0.42} color="#fbbf24" position={[0, 1.65, 0]} />
                <Blocker x={-9.8} z={8.2} w={2.4} d={1.2} />
            </group>
        </group>
    );
}

export function TheatreAuditoriumInterior({ place, accent, isMultiplex }: {
    place: CityPlace;
    accent: string;
    isMultiplex: boolean;
}) {
    const screen = useMemo(() => screenTexture('brand', accent, isMultiplex ? 211 : 212), [accent, isMultiplex]);
    return (<RoomShell height={6.2} floor="dark-tile" floorTile={3} wallColor="#18121e" ceilingColor="#0b0812" walls={{ south: PROGRAM_SOUTH }}>
      <ProgramCeilingGrid color="#fca5a5" intensity={1.05} height={6.2}/>
      <SignBoard text={place.name} subtext={isMultiplex ? 'IMAX Projection Screen · Dolby Atmos Auditorium' : 'Main Proscenium Stage · Evening Performance'} width={8.0} height={1.2} color={accent} position={[0, 5.15, -13.65]}/>
      <LedWall texture={screen} w={8.8} h={3.2} position={[-2.2, 2.75, -13.7]} intensity={1.15}/>

      <ReceptionDesk position={[0, 0, -8.6]} w={6.2} d={1.4} wood="#450a0a" brass={accent}/>
      <Blocker x={0} z={-8.6} w={6.4} d={1.6}/>
      <TerminalKiosk position={[0, 0, -6.5]} screen={screen} accent={accent}/>
      <Blocker x={0} z={-6.5} w={1.1} d={0.8}/>

      {[-7.2, 7.2].map((sx) => [-2.2, 0.8, 3.8].map((sz, row) => (<group key={`${sx}-${sz}`} position={[sx, row * 0.18, sz]}>
            <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
              <boxGeometry args={[5.4, 0.84, 0.92]}/>
              <meshStandardMaterial color="#7f1d1d" roughness={0.78}/>
            </mesh>
            <Blocker x={sx} z={sz} w={5.5} d={1.05}/>
          </group>)))}
    </RoomShell>);
}

export function ExpoAndArcadeInterior({ place, accent, isExpo }: {
    place: CityPlace;
    accent: string;
    isExpo: boolean;
}) {
    const screen = useMemo(() => screenTexture('dashboard', accent, isExpo ? 215 : 219), [accent, isExpo]);
    const arcScreen = useMemo(() => screenTexture('code', '#22d3ee', 222), []);
    return (<RoomShell height={6.0} floor={isExpo ? 'marble' : 'dark-tile'} floorTile={3.5} wallColor={isExpo ? '#e2e8f0' : '#0f1022'} ceilingColor={isExpo ? '#f8fafc' : '#070814'} walls={{ south: PROGRAM_SOUTH }}>
      <ProgramCeilingGrid color={isExpo ? '#ffffff' : '#c4b5fd'} intensity={isExpo ? 1.75 : 1.1} height={6.0}/>
      <SignBoard text={place.name} subtext={isExpo ? 'Exhibition Pavilions · Keynote Registration Desk' : 'Neon Arcade Arena · VR Pods & Prize Counter'} width={8.0} height={1.2} color={accent} position={[0, 4.95, -13.65]}/>
      <LedWall texture={screen} w={8.2} h={2.5} position={[-2.2, 2.7, -13.7]}/>

      <ReceptionDesk position={[0, 0, -8.6]} w={6.6} d={1.45} wood="#1e293b" brass={accent}/>
      <Blocker x={0} z={-8.6} w={6.8} d={1.65}/>
      <TerminalKiosk position={[0, 0, -6.5]} screen={screen} accent={accent}/>
      <Blocker x={0} z={-6.5} w={1.1} d={0.8}/>

      {isExpo ? (<>
          {[-7.8, 7.8].map((bx, i) => (<group key={bx} position={[bx, 0, 0]}>
              <Desk position={[0, 0, 0]} w={4.0} d={1.8} top="#f8fafc" legs="#0284c7"/>
              <Blocker x={bx} z={0} w={4.1} d={1.95}/>
              <SignBoard text={i === 0 ? 'FREECITY TECH BOOTH' : 'FUTURE MOBILITY PAVILION'} width={3.4} height={0.7} color={accent} position={[0, 2.4, -0.5]}/>
            </group>))}
        </>) : (<>
          {[-9.2, -6.2].map((ax, i) => (<group key={ax}>
              <ArcadeCabinet position={[ax, 0, -1.6]} rotation={[0, 0, 0]} screen={i === 0 ? arcScreen : screen} neon={accent}/>
              <Blocker x={ax} z={-1.6} w={0.9} d={0.9}/>
              <ArcadeCabinet position={[-ax, 0, -1.6]} rotation={[0, 0, 0]} screen={i === 0 ? screen : arcScreen} neon="#22d3ee"/>
              <Blocker x={-ax} z={-1.6} w={0.9} d={0.9}/>
            </group>))}
          <Sofa position={[7.6, 0, 3.6]} rotation={[0, -Math.PI / 2, 0]} color="#4c1d95" w={2.6}/>
          <Blocker x={7.6} z={3.6} w={1.0} d={2.7}/>
        </>)}
    </RoomShell>);
}

export function SpecializedCareInterior({ place, accent, variant }: {
    place: CityPlace;
    accent: string;
    variant: 'ambulance' | 'diagnostic' | 'dental' | 'vet' | 'hospital';
}) {
    const screen = useMemo(() => screenTexture('dashboard', accent || '#0ea5e9', 228), [accent]);
    const subtext = variant === 'ambulance'
        ? 'Emergency Dispatch Bay · Parked Medic Unit & Gurneys'
        : variant === 'diagnostic'
            ? 'Pathology Blood Draw & Hematology Analyzers'
            : variant === 'dental'
                ? 'Operatory Suite · Ultrasonic & X-Ray Imaging'
                : variant === 'vet'
                    ? 'Pet Examination Table · Heated Recovery Kennels'
                    : 'Triage Reception · Trauma Bays & Vital Monitors';
    return (<RoomShell height={5.6} floor="concrete" floorTile={3.0} wallColor="#eef6fa" ceilingColor="#f8fafc" walls={{ south: PROGRAM_SOUTH }}>
      <ProgramCeilingGrid color="#ffffff" intensity={1.85} height={5.6}/>
      <SignBoard text={place.name} subtext={subtext} width={7.8} height={1.2} color={variant === 'ambulance' ? '#ef4444' : accent || '#0ea5e9'} position={[0, 4.7, -13.65]}/>

      <ReceptionDesk position={[0, 0, -8.6]} w={6.8} d={1.45} wood="#e2e8f0" brass={variant === 'ambulance' ? '#ef4444' : '#0ea5e9'}/>
      <Blocker x={0} z={-8.6} w={7.0} d={1.65}/>
      <TerminalKiosk position={[0, 0, -6.5]} screen={screen} accent="#0ea5e9"/>
      <Blocker x={0} z={-6.5} w={1.1} d={0.8}/>

      {variant === 'ambulance' ? (<>
          <StaticInteriorVehicle position={[-8.4, 0, -1.2]} bodyColor="#f8fafc" roofLight="ambulance"/>
          <Blocker x={-8.4} z={-1.2} w={2.4} d={4.4}/>
          <group position={[8.4, 0, -1.5]}>
            <mesh position={[0, 0.55, 0]} castShadow>
              <boxGeometry args={[0.95, 0.25, 2.1]}/>
              <meshStandardMaterial color="#f97316" roughness={0.45}/>
            </mesh>
            <Blocker x={8.4} z={-1.5} w={1.2} d={2.3}/>
          </group>
        </>) : variant === 'diagnostic' ? (<>
          {[-8.2, 8.2].map((dx) => (<group key={dx}>
              <Desk position={[dx, 0, -1.8]} w={3.4} d={1.2} top="#f8fafc" legs="#475569"/>
              <Blocker x={dx} z={-1.8} w={3.5} d={1.3}/>
              <mesh position={[dx - 0.8, 1.15, -1.8]} castShadow>
                <boxGeometry args={[0.95, 0.72, 0.75]}/>
                <meshStandardMaterial color="#e2e8f0" metalness={0.35} roughness={0.3}/>
              </mesh>
              <Monitor screen={screen} position={[dx + 0.7, 0.78, -1.8]}/>
            </group>))}
        </>) : (<>
          {[[-8.6, -2.5], [8.6, -2.5]].map(([bx, bz], i) => (<group key={i} position={[bx, 0, bz]}>
              <mesh position={[0, 0.55, 0]} castShadow>
                <boxGeometry args={[2.1, 0.32, 1.15]}/>
                <meshStandardMaterial color={variant === 'dental' ? '#38bdf8' : variant === 'vet' ? '#cbd5e1' : '#f8fafc'} metalness={variant === 'vet' ? 0.75 : 0.1} roughness={0.35}/>
              </mesh>
              <mesh position={[0, 0.2, 0]}>
                <boxGeometry args={[1.6, 0.4, 0.9]}/>
                <meshStandardMaterial color="#64748b" metalness={0.5}/>
              </mesh>
              <Blocker x={bx} z={bz} w={2.3} d={1.3}/>
            </group>))}
          {variant === 'vet' && (<group position={[12.8, 0, -9.2]}>
              <mesh position={[0, 1.05, 0]} castShadow>
                <boxGeometry args={[1.0, 2.1, 2.8]}/>
                <meshStandardMaterial color="#94a3b8" metalness={0.55} roughness={0.35}/>
              </mesh>
              <Blocker x={12.8} z={-9.2} w={1.2} d={3.0}/>
            </group>)}
        </>)}

      <Sofa position={[-8.8, 0, 3.4]} rotation={[0, Math.PI / 2, 0]} color="#0369a1" w={2.6}/>
      <Blocker x={-8.8} z={3.4} w={1.0} d={2.7}/>
      <Sofa position={[8.8, 0, 3.4]} rotation={[0, -Math.PI / 2, 0]} color="#0369a1" w={2.6}/>
      <Blocker x={8.8} z={3.4} w={1.0} d={2.7}/>
    </RoomShell>);
}

export function DifferentiatedRetailInterior({ place, accent }: {
    place: CityPlace;
    accent: string;
}) {
    const st = place.subType;
    const screen = useMemo(() => screenTexture('dashboard', accent, 240), [accent]);
    const isMarket = st === 'local-market';
    const isPharma = st === 'pharmacy';
    const isElectronics = st === 'electronics-shop';
    const isClothing = st === 'clothing-store';
    const isFurniture = st === 'furniture-store';
    const isGrocery = st === 'grocery-shop' || st === 'supermarket';

    const subtext = isPharma ? '24x7 Prescription Counter · OTC Wellness Aisles'
        : isElectronics ? 'OLED TV Wall · Smartphone & Laptop Experience Tables'
        : isClothing ? 'Seasonal Collections · Fitting Rooms & Mirrors'
        : isFurniture ? 'Living & Bedroom Showroom Vignettes'
        : isGrocery ? 'Fresh Produce Bins · Chilled Beverages & Checkout'
        : isMarket ? 'Covered Artisan Stalls · Fresh Produce & Spices'
        : 'Flagship Showroom · Checkout & Service Counter';

    return (<RoomShell height={5.8} floor={isElectronics || isPharma ? 'marble' : 'oak'} floorTile={3.5} wallColor={isMarket ? '#efe4d0' : '#f1f5f9'} ceilingColor="#ffffff" walls={{ south: PROGRAM_SOUTH }}>
      <ProgramCeilingGrid color="#ffffff" intensity={1.8}/>
      <SignBoard text={place.name} subtext={subtext} width={7.8} height={1.2} color={isPharma ? '#16a34a' : accent} position={[0, 4.85, -13.65]}/>

      {!isGrocery && (
        <>
          <ReceptionDesk position={[0, 0, -8.8]} w={6.6} d={1.45} wood="#1e293b" brass={isPharma ? '#16a34a' : accent}/>
          <Blocker x={0} z={-8.8} w={6.8} d={1.65}/>
          <TerminalKiosk position={[0, 0, -6.4]} screen={screen} accent={isPharma ? '#16a34a' : accent}/>
          <Blocker x={0} z={-6.4} w={1.1} d={0.8}/>
        </>
      )}
      {isGrocery && <GroceryStoreEquipment accent={accent} />}

      {isElectronics ? (<>
          <LedWall texture={screen} w={7.8} h={2.3} position={[-2.2, 2.8, -13.7]}/>
          {[-7.6, 7.6].map((tx) => [-1.6, 3.0].map((tz) => (<group key={`${tx}-${tz}`}>
                <Desk position={[tx, 0, tz]} w={3.4} d={1.25} top="#f8fafc" legs="#94a3b8"/>
                <Blocker x={tx} z={tz} w={3.5} d={1.35}/>
                <Monitor screen={screen} position={[tx - 0.7, 0.78, tz]}/>
                <Monitor screen={screen} position={[tx + 0.7, 0.78, tz]}/>
              </group>)))}
        </>) : isClothing ? (<>
          {[-8.2, -5.2, 5.2, 8.2].map((rx, i) => (<group key={rx} position={[rx, 0, -1.0]}>
              <mesh position={[0, 1.45, 0]} castShadow>
                <boxGeometry args={[0.14, 0.1, 4.8]}/>
                <meshStandardMaterial color="#eab308" metalness={0.8} roughness={0.25}/>
              </mesh>
              <mesh position={[0, 0.95, 0]} castShadow>
                <boxGeometry args={[0.55, 0.95, 4.2]}/>
                <meshStandardMaterial color={['#dc2626', '#2563eb', '#10b981', '#a855f7'][i]} roughness={0.7}/>
              </mesh>
              <Blocker x={rx} z={-1.0} w={0.8} d={5.0}/>
            </group>))}
        </>) : isFurniture ? (<>
          <Pedestal position={[-7.8, 0, -1.2]} w={4.6} d={3.8} h={0.14} color="#78350f"/>
          <Sofa position={[-7.8, 0.14, -1.2]} color="#0f766e" w={2.8}/>
          <Blocker x={-7.8} z={-1.2} w={4.8} d={4.0}/>
          <Pedestal position={[7.8, 0, -1.2]} w={4.6} d={3.8} h={0.14} color="#78350f"/>
          <Desk position={[7.8, 0.14, -1.2]} w={2.8} d={1.4} top="#d6c3a5" legs="#451a03"/>
          <Blocker x={7.8} z={-1.2} w={4.8} d={4.0}/>
        </>) : isMarket ? (<>
          {[[-7.8, -2.0, '#16a34a'], [7.8, -2.0, '#ea580c'], [-7.8, 2.8, '#eab308'], [7.8, 2.8, '#dc2626']].map(([sx, sz, col], i) => (<group key={i} position={[Number(sx), 0, Number(sz)]}>
              <Desk position={[0, 0, 0]} w={3.6} d={1.4} top="#78350f" legs="#451a03"/>
              <mesh position={[0, 2.25, 0]} castShadow>
                <boxGeometry args={[3.8, 0.25, 1.8]}/>
                <meshStandardMaterial color={String(col)} roughness={0.6}/>
              </mesh>
              <Blocker x={Number(sx)} z={Number(sz)} w={3.8} d={1.6}/>
            </group>))}
        </>) : (<>
          {[-8.8, -5.2, 5.2, 8.8].map((ax, idx) => (<group key={ax} position={[ax, 0, -0.6]}>
              <Bookshelf position={[0, 0, 0]} rotation={[0, Math.PI / 2, 0]} w={5.6} h={2.2} d={0.75} seed={idx + 30}/>
              <mesh position={[0, 2.28, 0]}>
                <boxGeometry args={[0.85, 0.14, 5.65]}/>
                <meshStandardMaterial color={isPharma ? '#16a34a' : idx % 2 === 0 ? accent : '#f59e0b'}/>
              </mesh>
              <Blocker x={ax} z={-0.6} w={1.1} d={5.8}/>
            </group>))}
          {isPharma && (<mesh position={[0, 3.05, -13.68]}>
              <boxGeometry args={[1.1, 0.34, 0.08]}/>
              <meshStandardMaterial color="#16a34a" emissive="#22c55e" emissiveIntensity={1.6}/>
            </mesh>)}
        </>)}

      <Sofa position={[-9.6, 0, 5.2]} rotation={[0, Math.PI / 2, 0]} color="#475569" w={2.4}/>
      <Blocker x={-9.6} z={5.2} w={1.0} d={2.5}/>
      <Plant position={[12.2, 0, -12.0]}/>
    </RoomShell>);
}
