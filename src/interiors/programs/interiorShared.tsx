import type * as THREE from 'three';
import type { CityPlace } from '../../config/cityPlaces';
import { DOOR_WIDTH, ROOM_HALF, type Opening, type WallSpec } from '../architecture';
import { CeilingPanel } from '../furniture';

export const PROGRAM_H = ROOM_HALF;

const PROGRAM_DOOR: Opening = {
    from: PROGRAM_H - DOOR_WIDTH / 2,
    to: PROGRAM_H + DOOR_WIDTH / 2,
    bottom: 0,
    top: 3.7,
    kind: 'door',
};

export const PROGRAM_SOUTH: WallSpec = {
    openings: [
        PROGRAM_DOOR,
        { from: 2.0, to: PROGRAM_H - DOOR_WIDTH / 2 - 0.6, bottom: 0.7, top: 4.5, kind: 'window' },
        { from: PROGRAM_H + DOOR_WIDTH / 2 + 0.6, to: PROGRAM_H * 2 - 2.0, bottom: 0.7, top: 4.5, kind: 'window' },
    ],
};

export function ProgramCeilingGrid({ color = '#eef4ff', intensity = 1.65, height = 5.8 }: {
    color?: string;
    intensity?: number;
    height?: number;
}) {
    return (<>
      {[-7, 0, 7].flatMap((x) => [-7, 0, 7].map((z) => <CeilingPanel key={`${x}-${z}`} x={x} z={z} y={height} w={1.8} d={0.6} color={color} intensity={intensity}/>))}
    </>);
}

export function StaticInteriorVehicle({ position, rotation = [0, 0, 0], bodyColor = '#1e3a8a', roofLight = 'none' }: {
    position: [number, number, number];
    rotation?: [number, number, number];
    bodyColor?: string;
    roofLight?: 'none' | 'ambulance';
}) {
    return (<group position={position} rotation={rotation}>
      <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.9, 0.56, 4.1]}/>
        <meshStandardMaterial color={bodyColor} roughness={0.3} metalness={0.5}/>
      </mesh>
      <mesh position={[0, 0.88, roofLight === 'ambulance' ? 0.25 : -0.1]} castShadow>
        <boxGeometry args={[roofLight === 'ambulance' ? 1.82 : 1.56, roofLight === 'ambulance' ? 0.75 : 0.46, roofLight === 'ambulance' ? 2.55 : 1.95]}/>
        <meshStandardMaterial color={roofLight === 'ambulance' ? '#f8fafc' : bodyColor} roughness={0.28} metalness={roofLight === 'ambulance' ? 0.15 : 0.45}/>
      </mesh>
      <mesh position={[0, 0.9, roofLight === 'ambulance' ? 1.53 : -0.1]}>
        <boxGeometry args={[1.5, 0.34, 1.98]}/>
        <meshStandardMaterial color="#0f172a" roughness={0.12} metalness={0.7}/>
      </mesh>
      {roofLight === 'ambulance' && (<>
          <mesh position={[0, 1.32, 1.0]}>
            <boxGeometry args={[1.1, 0.12, 0.28]}/>
            <meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={1.6}/>
          </mesh>
          <mesh position={[0.93, 0.72, -0.1]}>
            <boxGeometry args={[0.04, 0.12, 2.3]}/>
            <meshStandardMaterial color="#ef4444" emissive="#dc2626" emissiveIntensity={0.4}/>
          </mesh>
          <mesh position={[-0.93, 0.72, -0.1]}>
            <boxGeometry args={[0.04, 0.12, 2.3]}/>
            <meshStandardMaterial color="#ef4444" emissive="#dc2626" emissiveIntensity={0.4}/>
          </mesh>
        </>)}
      {[[-0.86, 1.28], [0.86, 1.28], [-0.86, -1.28], [0.86, -1.28]].map(([wx, wz], idx) => (<mesh key={idx} position={[wx, 0.26, wz]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.26, 0.26, 0.18, 16]}/>
          <meshStandardMaterial color="#111827" roughness={0.85}/>
        </mesh>))}
    </group>);
}

export function QueueStanchions({ x, z, width = 2.4, cordColor = '#991b1b' }: {
    x: number;
    z: number;
    width?: number;
    cordColor?: string;
}) {
    const half = width / 2;
    return (<group position={[x, 0, z]}>
      {[-half, half].map((sx) => (<group key={sx} position={[sx, 0, 0]}>
          <mesh position={[0, 0.04, 0]}>
            <cylinderGeometry args={[0.14, 0.16, 0.08, 12]}/>
            <meshStandardMaterial color="#ca8a04" metalness={0.75} roughness={0.28}/>
          </mesh>
          <mesh position={[0, 0.48, 0]} castShadow>
            <cylinderGeometry args={[0.032, 0.032, 0.9, 10]}/>
            <meshStandardMaterial color="#eab308" metalness={0.8} roughness={0.25}/>
          </mesh>
        </group>))}
      <mesh position={[0, 0.78, 0]}>
        <boxGeometry args={[width, 0.045, 0.045]}/>
        <meshStandardMaterial color={cordColor} roughness={0.75}/>
      </mesh>
    </group>);
}

export function ArcadeCabinet({ position, rotation, screen, neon }: {
    position: [number, number, number];
    rotation: [number, number, number];
    screen: THREE.Texture;
    neon: string;
}) {
    return (<group position={position} rotation={rotation}>
      <mesh position={[0, 0.95, 0]} castShadow>
        <boxGeometry args={[0.8, 1.9, 0.7]}/>
        <meshStandardMaterial color="#121218" roughness={0.5} metalness={0.3}/>
      </mesh>
      <mesh position={[0, 1.25, 0.36]}>
        <planeGeometry args={[0.6, 0.45]}/>
        <meshStandardMaterial color="#000000" emissive="#ffffff" emissiveMap={screen} emissiveIntensity={1.2}/>
      </mesh>
      <mesh position={[0, 1.75, 0.355]}>
        <boxGeometry args={[0.7, 0.18, 0.01]}/>
        <meshStandardMaterial color={neon} emissive={neon} emissiveIntensity={2}/>
      </mesh>
    </group>);
}

export type InteriorProgramKind =
    | 'parking-deck'
    | 'car-service'
    | 'ev-hub'
    | 'industrial-works'
    | 'courtroom'
    | 'police-hq-command'
    | 'post-office-hall'
    | 'citizen-token-hall'
    | 'civic-council-hall'
    | 'community-stage-hall'
    | 'ngo-relief-hub'
    | 'museum-gallery'
    | 'public-library'
    | 'school-classroom'
    | 'engineering-lab'
    | 'arts-science-studio'
    | 'coding-training-lab'
    | 'coworking-studio'
    | 'software-it-lab'
    | 'corporate-tower'
    | 'apartment-residence'
    | 'hotel-hospitality'
    | 'hostel-dormitory'
    | 'theatre-auditorium'
    | 'convention-expo'
    | 'entertainment-arcade'
    | 'ambulance-bay'
    | 'diagnostic-lab'
    | 'dental-clinic'
    | 'veterinary-hospital'
    | 'trauma-hospital'
    | 'specialized-dining'
    | 'specialized-retail'
    | 'aviation-hub'
    | 'transit-terminal'
    | 'fleet-inspection'
    | 'villa-resort'
    | 'specialty-service'
    | 'standard';

export function getInteriorProgramKind(place: Pick<CityPlace, 'id' | 'subType' | 'category' | 'archKind'>): InteriorProgramKind {
    const st = place.subType;
    if (st === 'parking-building') return 'parking-deck';
    if (st === 'car-service' || st === 'garage' || st === 'car-wash') return 'car-service';
    if (st === 'ev-charging') return 'ev-hub';
    if (st === 'vehicle-rental' || st === 'motorcycle-rental' || st === 'driving-test-centre' || st === 'vehicle-inspection' || st === 'car-rental') return 'fleet-inspection';
    if (st === 'factory' || st === 'industrial-estate' || st === 'warehouse') return 'industrial-works';
    if (st === 'court') return 'courtroom';
    if (st === 'police-hq' || st === 'disaster-management') return 'police-hq-command';
    if (st === 'post-office') return 'post-office-hall';
    if (st === 'passport-office' || st === 'rto-office' || st === 'govt-service-centre') return 'citizen-token-hall';
    if (st === 'municipal-corporation' || st === 'government-office') return 'civic-council-hall';
    if (st === 'community-centre') return 'community-stage-hall';
    if (st === 'ngo') return 'ngo-relief-hub';
    if (st === 'museum' || st === 'heritage-site' || st === 'art-gallery') return 'museum-gallery';
    if (st === 'library') return 'public-library';
    if (st === 'school' || st === 'international-school' || st === 'preschool') return 'school-classroom';
    if (st === 'engineering-college') return 'engineering-lab';
    if (st === 'arts-science-college') return 'arts-science-studio';
    if (st === 'training-centre' || st === 'coaching-centre') return 'coding-training-lab';
    if (st === 'coworking-space') return 'coworking-studio';
    if (st === 'it-park' || st === 'software-company' || st === 'research-institution') return 'software-it-lab';
    if (st === 'corporate-office') return 'corporate-tower';
    if (st === 'apartment' || st === 'residential-tower' || st === 'housing-society') return 'apartment-residence';
    if (st === 'villa' || st === 'individual-house' || st === 'gated-community' || st === 'resort' || st === 'lodge' || st === 'guest-house') return 'villa-resort';
    if (st === 'hotel') return 'hotel-hospitality';
    if (st === 'hostel' || st === 'pg-accommodation') return 'hostel-dormitory';
    if (st === 'theatre' || st === 'multiplex') return 'theatre-auditorium';
    if (st === 'convention-centre' || st === 'event-venue') return 'convention-expo';
    if (place.category === 'entertainment' && st !== 'club' && place.archKind !== 'club-lounge') return 'entertainment-arcade';
    if (st === 'gaming-centre') return 'entertainment-arcade';
    if (st === 'ambulance-station') return 'ambulance-bay';
    if (st === 'emergency-care') return 'trauma-hospital';
    if (st === 'diagnostic-lab' || st === 'blood-bank') return 'diagnostic-lab';
    if (st === 'dental-hospital') return 'dental-clinic';
    if (st === 'veterinary-clinic' || st === 'animal-hospital') return 'veterinary-hospital';
    if (place.category === 'healthcare') return 'trauma-hospital';
    if (st === 'airport' || st === 'air-traffic-control' || st === 'aircraft-hangar' || st === 'air-cargo-terminal' || st === 'airport-ground-ops') return 'aviation-hub';
    if (st === 'bus-terminal' || st === 'interstate-bus-terminal' || st === 'ferry-terminal' || st === 'water-taxi' || st === 'marina' || st === 'rest-plaza' || st === 'truck-terminal' || st === 'toll-plaza' || st === 'bus-depot') return 'transit-terminal';
    if (st === 'street-shop' || st === 'courier-office' || st === 'pet-shop' || st === 'laundry' || st === 'salon') return 'specialty-service';
    if (st === 'food-court' || st === 'fast-food' || st === 'bakery' || st === 'restaurant' || st === 'cafe') return 'specialized-dining';
    if (
        st === 'pharmacy' || st === 'electronics-shop' || st === 'clothing-store' || st === 'furniture-store' ||
        st === 'grocery-shop' || st === 'supermarket' || st === 'shopping-mall' || st === 'departmental-store' ||
        st === 'shopping-complex' || st === 'local-market' || st === 'petrol-pump' || st === 'showroom' ||
        st === 'car-showroom' || st === 'bike-showroom' || st === 'vehicle-showroom'
    ) {
        return 'specialized-retail';
    }
    return 'standard';
}
