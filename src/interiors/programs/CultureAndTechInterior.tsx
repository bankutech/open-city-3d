import { useMemo } from 'react';
import type { CityPlace } from '../../config/cityPlaces';
import { getMuseumExhibits, resolveMuseumTheme } from '../../cityLife/worldSimulation';
import { SignBoard } from '../../world/SignBoard';
import { Blocker, RoomShell } from '../architecture';
import { Bookshelf, Desk, LedWall, Monitor, OfficeChair, Pedestal, Pendant, Plant, ReceptionDesk, Rug, ServerRack, Sofa, TerminalKiosk, Whiteboard } from '../furniture';
import { rugTexture, screenTexture } from '../surfaces';
import { PROGRAM_SOUTH, ProgramCeilingGrid, QueueStanchions } from './interiorShared';

function ExhibitSculpture({ themeId, index }: { themeId: string; index: number }) {
    if (themeId === 'maritime') {
        if (index === 0) {
            return (
                <group position={[0, 1.35, 0]}>
                    <mesh castShadow>
                        <boxGeometry args={[0.36, 0.22, 0.86]} />
                        <meshStandardMaterial color="#78350f" roughness={0.7} />
                    </mesh>
                    <mesh position={[0, 0.38, 0]}>
                        <cylinderGeometry args={[0.025, 0.03, 0.62, 8]} />
                        <meshStandardMaterial color="#92400e" />
                    </mesh>
                    <mesh position={[0, 0.42, 0.04]}>
                        <boxGeometry args={[0.42, 0.36, 0.02]} />
                        <meshStandardMaterial color="#f8fafc" roughness={0.8} />
                    </mesh>
                </group>
            );
        }
        return (
            <group position={[0, 1.5, 0]}>
                <mesh rotation={[0.4, 0.6, 0]} castShadow>
                    <torusGeometry args={[0.32, 0.045, 10, 24]} />
                    <meshStandardMaterial color="#eab308" metalness={0.85} roughness={0.22} />
                </mesh>
                <mesh>
                    <cylinderGeometry args={[0.16, 0.24, 0.36, 12]} />
                    <meshPhysicalMaterial color="#7dd3fc" transparent opacity={0.75} roughness={0.1} />
                </mesh>
            </group>
        );
    }
    if (themeId === 'aviation' || themeId === 'railway') {
        return (
            <group position={[0, 1.55, 0]}>
                <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
                    <cylinderGeometry args={[0.28, 0.22, 0.56, 14]} />
                    <meshStandardMaterial color={themeId === 'aviation' ? '#cbd5e1' : '#dc2626'} metalness={0.75} roughness={0.28} />
                </mesh>
                <mesh rotation={[0, 0.3, 0]}>
                    <boxGeometry args={[0.06, 0.72, 0.14]} />
                    <meshStandardMaterial color="#1e293b" metalness={0.65} roughness={0.35} />
                </mesh>
            </group>
        );
    }
    if (themeId === 'royal') {
        return (
            <group position={[0, 1.48, 0]}>
                <mesh castShadow>
                    <cylinderGeometry args={[0.28, 0.22, 0.26, 8]} />
                    <meshStandardMaterial color="#facc15" metalness={0.9} roughness={0.18} />
                </mesh>
                <mesh position={[0, 0.16, 0]}>
                    <octahedronGeometry args={[0.18, 0]} />
                    <meshStandardMaterial color="#dc2626" roughness={0.15} metalness={0.5} emissive="#dc2626" emissiveIntensity={0.25} />
                </mesh>
            </group>
        );
    }
    const colors = ['#f59e0b', '#22d3ee', '#10b981', '#f97316'];
    const col = colors[index % colors.length];
    return (
        <group position={[0, 1.55, 0]}>
            {index % 2 === 0 ? (
                <mesh castShadow>
                    <torusKnotGeometry args={[0.22, 0.06, 48, 8]} />
                    <meshStandardMaterial color={col} roughness={0.22} metalness={0.78} emissive={col} emissiveIntensity={0.25} />
                </mesh>
            ) : (
                <mesh castShadow>
                    <octahedronGeometry args={[0.36, 0]} />
                    <meshStandardMaterial color={col} roughness={0.22} metalness={0.75} emissive={col} emissiveIntensity={0.28} />
                </mesh>
            )}
        </group>
    );
}

export function MuseumGalleryInterior({ place, accent, floor }: {
    place: CityPlace;
    accent: string;
    floor: number;
}) {
    const themeId = useMemo(() => resolveMuseumTheme(place), [place]);
    const exhibits = useMemo(() => getMuseumExhibits(themeId), [themeId]);
    const screen = useMemo(() => screenTexture('brand', accent, 171 + floor), [accent, floor]);
    const rug = useMemo(() => rugTexture('#1e1b24', '#d97706', 18), []);
    return (<RoomShell height={6.2} floor="marble" floorTile={3.5} wallColor="#272226" ceilingColor="#18151a" walls={{ south: PROGRAM_SOUTH }}>
      <ProgramCeilingGrid color="#fff2d6" intensity={1.45} height={6.2}/>
      <SignBoard text={`${place.name} · ${floor}F`} subtext={floor > 1 ? 'Curator Archives · Special Exhibition Wing' : 'Ticket Desk · Curated Exhibition Hall · Guided Tours'} width={7.8} height={1.2} color="#eab308" position={[0, 5.15, -13.65]}/>
      <Rug texture={rug} w={11.0} d={6.5} position={[0, 0.01, -0.5]}/>

      <ReceptionDesk position={[0, 0, -8.6]} w={6.2} d={1.4} wood="#3f2b1c" brass="#eab308"/>
      <Blocker x={0} z={-8.6} w={6.4} d={1.6}/>
      <TerminalKiosk position={[0, 0, -6.5]} screen={screen} accent="#eab308"/>
      <Blocker x={0} z={-6.5} w={1.1} d={0.8}/>
      <TerminalKiosk position={[3.4, 0, -6.5]} screen={screen} accent="#22d3ee"/>
      <Blocker x={3.4} z={-6.5} w={1.1} d={0.8}/>

      {exhibits.map((ex, idx) => (
        <group key={ex.id}>
          <group position={[ex.position[0], 0, ex.position[1]]}>
            <Pedestal position={[0, 0, 0]} w={1.6} d={1.6} h={1.05} color="#1f2937"/>
            <ExhibitSculpture themeId={themeId} index={idx}/>
            <mesh position={[0, 1.65, 0]}>
              <boxGeometry args={[1.38, 1.25, 1.38]}/>
              <meshPhysicalMaterial color="#dbeafe" transparent opacity={0.22} roughness={0.08}/>
            </mesh>
            <Pendant x={ex.position[0]} z={ex.position[1]} y={3.8} ceiling={6.2} color="#fde68a"/>
            <Blocker x={ex.position[0]} z={ex.position[1]} w={1.8} d={1.8}/>
          </group>
          <group position={[ex.plaquePosition[0], 0, ex.plaquePosition[1]]}>
            <mesh position={[0, 0.55, 0]} castShadow>
              <boxGeometry args={[0.55, 1.1, 0.35]}/>
              <meshStandardMaterial color="#1e293b" metalness={0.5} roughness={0.4}/>
            </mesh>
            <SignBoard text={ex.title} width={1.5} height={0.42} color="#fde047" position={[0, 1.28, 0]}/>
            <Blocker x={ex.plaquePosition[0]} z={ex.plaquePosition[1]} w={0.7} d={0.5}/>
          </group>
        </group>
      ))}

      <Sofa position={[-5.4, 0, 6.4]} rotation={[0, Math.PI, 0]} color="#78350f" w={2.4}/>
      <Blocker x={-5.4} z={6.4} w={2.6} d={1.0}/>
      <ReceptionDesk position={[10.2, 0, 6.4]} w={2.8} d={1.1} wood="#451a03" brass="#f59e0b"/>
      <Blocker x={10.2} z={6.4} w={3.0} d={1.3}/>
      <SignBoard text="MUSEUM GIFT SHOP" width={2.4} height={0.48} color="#fbbf24" position={[10.2, 2.2, 6.4]}/>

      <QueueStanchions x={-7.8} z={4.2} width={2.4} cordColor="#991b1b"/>
      <QueueStanchions x={7.8} z={4.2} width={2.4} cordColor="#991b1b"/>
      <Plant position={[-12.2, 0, -12.0]}/>
      <Plant position={[12.2, 0, -12.0]}/>
    </RoomShell>);
}

export function LibraryHallInterior({ place, accent, floor }: {
    place: CityPlace;
    accent: string;
    floor: number;
}) {
    const screen = useMemo(() => screenTexture('dashboard', '#10b981', 177 + floor), [floor]);
    return (<RoomShell height={5.8} floor="walnut" floorTile={3.5} wallColor="#eee7db" ceilingColor="#faf6f0" walls={{ south: PROGRAM_SOUTH }}>
      <ProgramCeilingGrid color="#fff5df" intensity={1.7} height={5.8}/>
      <SignBoard text={`${place.name} · ${floor}F`} subtext={floor > 1 ? 'Reference Stacks · Quiet Research Carrels' : 'Lending Desk · Public Catalog · Reading Tables'} width={7.8} height={1.2} color={accent || '#10b981'} position={[0, 4.8, -13.65]}/>

      <ReceptionDesk position={[0, 0, -8.6]} w={6.6} d={1.45} wood="#5c3a21" brass="#10b981"/>
      <Blocker x={0} z={-8.6} w={6.8} d={1.65}/>
      <TerminalKiosk position={[0, 0, -6.5]} screen={screen} accent="#10b981"/>
      <Blocker x={0} z={-6.5} w={1.1} d={0.8}/>

      {[-9.6, -5.8, 5.8, 9.6].map((bx, i) => (<group key={bx}>
          <Bookshelf position={[bx, 0, -2.5]} rotation={[0, Math.PI / 2, 0]} w={4.8} h={2.5} seed={10 + i * 3}/>
          <Blocker x={bx} z={-2.5} w={0.7} d={5.0}/>
        </group>))}

      {[-7.6, 7.6].map((tx) => (<group key={tx}>
          <Desk position={[tx, 0, 3.6]} w={3.6} d={1.3} top="#78350f" legs="#292524"/>
          <Blocker x={tx} z={3.6} w={3.7} d={1.4}/>
          <mesh position={[tx, 0.92, 3.6]} castShadow>
            <boxGeometry args={[0.38, 0.24, 0.26]}/>
            <meshStandardMaterial color="#15803d" emissive="#22c55e" emissiveIntensity={0.7}/>
          </mesh>
          <OfficeChair position={[tx - 0.9, 0, 2.5]} color="#451a03"/>
          <OfficeChair position={[tx + 0.9, 0, 4.7]} rotation={[0, Math.PI, 0]} color="#451a03"/>
        </group>))}
      <Plant position={[-12.2, 0, -12.0]}/>
      <Plant position={[12.2, 0, -12.0]}/>
    </RoomShell>);
}

export function AcademicProgramInterior({ place, accent, floor, variant }: {
    place: CityPlace;
    accent: string;
    floor: number;
    variant: 'school' | 'engineering' | 'arts-science' | 'coding-training';
}) {
    const screen = useMemo(() => screenTexture(variant === 'engineering' || variant === 'coding-training' ? 'code' : 'chart', accent, 185 + floor), [accent, floor, variant]);
    const title = variant === 'engineering'
        ? 'Robotics & Electronics Fabrication Lab'
        : variant === 'arts-science'
            ? 'Science & Humanities Seminar Hall'
            : variant === 'coding-training'
                ? 'Full-Stack Coding & Exam Prep Studio'
                : 'Primary & Secondary Classroom Wing';
    return (<RoomShell height={5.8} floor={variant === 'engineering' ? 'concrete' : 'oak'} floorTile={3.5} wallColor="#eceff4" ceilingColor="#f8fafc" walls={{ south: PROGRAM_SOUTH }}>
      <ProgramCeilingGrid color="#ffffff" intensity={1.8} height={5.8}/>
      <SignBoard text={`${place.name} · ${floor}F`} subtext={title} width={7.8} height={1.2} color={accent} position={[0, 4.85, -13.65]}/>
      <Whiteboard position={[-1.8, 2.2, -13.7]} w={5.2} h={1.8}/>

      <ReceptionDesk position={[0, 0, -8.6]} w={5.8} d={1.4} wood={variant === 'engineering' ? '#1e293b' : '#78350f'} brass={accent}/>
      <Blocker x={0} z={-8.6} w={6.0} d={1.6}/>
      <TerminalKiosk position={[0, 0, -6.5]} screen={screen} accent={accent}/>
      <Blocker x={0} z={-6.5} w={1.1} d={0.8}/>

      {[-7.6, 7.6].map((x, colIdx) => [-2.5, 2.8].map((z, rowIdx) => (<group key={`${x}-${z}`}>
            <Desk position={[x, 0, z]} w={3.6} d={1.2} top={variant === 'engineering' ? '#334155' : '#cbd5e1'} legs="#1e293b"/>
            <Blocker x={x} z={z} w={3.7} d={1.3}/>
            {(variant === 'coding-training' || variant === 'engineering') && (<>
                <Monitor screen={screen} position={[x - 0.85, 0.78, z - 0.18]}/>
                <Monitor screen={screen} position={[x + 0.85, 0.78, z - 0.18]}/>
              </>)}
            {variant === 'arts-science' && rowIdx === 0 && (<mesh position={[x + (colIdx === 0 ? -0.5 : 0.5), 1.05, z]} castShadow>
                <cylinderGeometry args={[0.16, 0.22, 0.55, 12]}/>
                <meshPhysicalMaterial color="#38bdf8" transparent opacity={0.65}/>
              </mesh>)}
            <OfficeChair position={[x - 0.9, 0, z + 1.05]} rotation={[0, Math.PI, 0]} color={variant === 'school' ? '#0284c7' : '#334155'}/>
            <OfficeChair position={[x + 0.9, 0, z + 1.05]} rotation={[0, Math.PI, 0]} color={variant === 'school' ? '#0284c7' : '#334155'}/>
          </group>)))}

      {variant === 'engineering' && (<>
          <ServerRack position={[12.8, 0, -9.8]} rotation={[0, -Math.PI / 2, 0]} led={accent}/>
          <Blocker x={12.8} z={-9.8} w={1.0} d={0.9}/>
        </>)}
      {variant !== 'engineering' && (<>
          <Bookshelf position={[-12.9, 0, -9.0]} rotation={[0, Math.PI / 2, 0]} w={3.4} h={2.3} seed={71}/>
          <Blocker x={-12.9} z={-9.0} w={0.7} d={3.6}/>
        </>)}
      <Plant position={[-12.2, 0, -12.0]}/>
      <Plant position={[12.2, 0, -12.0]}/>
    </RoomShell>);
}

export function TechWorkspaceInterior({ place, accent, floor, variant }: {
    place: CityPlace;
    accent: string;
    floor: number;
    variant: 'coworking' | 'software' | 'corporate';
}) {
    const codeScreen = useMemo(() => screenTexture('code', accent, 192 + floor), [accent, floor]);
    const chartScreen = useMemo(() => screenTexture('dashboard', accent, 198 + floor), [accent, floor]);
    return (<RoomShell height={6.0} floor={variant === 'corporate' ? 'marble' : 'oak'} floorTile={3.5} wallColor={variant === 'software' ? '#1e293b' : '#e5e7eb'} ceilingColor={variant === 'software' ? '#0f172a' : '#f8fafc'} walls={{ south: PROGRAM_SOUTH }}>
      <ProgramCeilingGrid color={variant === 'software' ? '#bae6fd' : '#ffffff'} intensity={1.75} height={6.0}/>
      <SignBoard text={`${place.name} · ${floor}F`} subtext={variant === 'coworking' ? 'Hot Desks · Creator Pods · Espresso Bar' : variant === 'software' ? 'Engineering Sprint Pods · Glass Server Lab' : `Corporate Atrium & Executive Suites · ${floor}F`} width={7.8} height={1.2} color={accent} position={[0, 4.95, -13.65]}/>
      {variant === 'software' && <LedWall texture={chartScreen} w={8.0} h={2.5} position={[-2.0, 2.7, -13.7]}/>}

      <ReceptionDesk position={[0, 0, -8.6]} w={6.6} d={1.45} wood="#1e293b" brass={accent}/>
      <Blocker x={0} z={-8.6} w={6.8} d={1.65}/>
      <TerminalKiosk position={[0, 0, -6.5]} screen={chartScreen} accent={accent}/>
      <Blocker x={0} z={-6.5} w={1.1} d={0.8}/>

      {[-7.8, 7.8].map((x) => [-2.2, 2.8].map((z) => (<group key={`${x}-${z}`}>
            <Desk position={[x, 0, z]} w={3.2} d={1.25} top="#cbd5e1" legs="#0f172a"/>
            <Blocker x={x} z={z} w={3.3} d={1.35}/>
            <Monitor screen={codeScreen} position={[x - 0.65, 0.78, z - 0.18]}/>
            <Monitor screen={chartScreen} position={[x + 0.65, 0.78, z - 0.18]}/>
            <OfficeChair position={[x - 0.7, 0, z + 1.05]} rotation={[0, Math.PI, 0]} color="#0f766e"/>
            <OfficeChair position={[x + 0.7, 0, z + 1.05]} rotation={[0, Math.PI, 0]} color="#0f766e"/>
          </group>)))}

      {variant === 'coworking' ? (<group position={[-12.6, 0, -8.8]}>
          <mesh position={[0, 1.15, 0]} castShadow>
            <boxGeometry args={[1.6, 2.3, 1.6]}/>
            <meshPhysicalMaterial color="#bae6fd" transparent opacity={0.35} roughness={0.1}/>
          </mesh>
          <Blocker x={-12.6} z={-8.8} w={1.8} d={1.8}/>
        </group>) : (<group>
          <ServerRack position={[12.8, 0, -10.2]} rotation={[0, -Math.PI / 2, 0]} led={accent}/>
          <Blocker x={12.8} z={-10.2} w={1.0} d={0.9}/>
        </group>)}

      <Plant position={[-12.2, 0, -12.0]}/>
      <Plant position={[12.2, 0, -12.0]}/>
    </RoomShell>);
}
