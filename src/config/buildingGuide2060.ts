import { ALL_CITY_PLACES, type CityPlace } from './cityPlaces';
import { getBuildingFloorDirectory } from './buildingFloors';
import { BUILDING_GUIDE_2060_ENTRIES, type RawGuideEntry2060 } from './buildingGuide2060Data';
import { ARCHITECTURAL_STANDARDS } from '../interiors/realWorldDimensions';
export type AcousticLevel = 'loud' | 'moderate' | 'quiet';
export interface InteriorZoneRoom {
    id: string;
    name: string;
    floor: number;
    width: number;
    depth: number;
    centerX: number;
    centerZ: number;
    doorWidth: number;
    doorHeight: number;
    features: string;
    connectedTo: string[];
}
export interface RoomPlacedObject {
    id: string;
    roomId: string;
    kind: 'desk' | 'chair' | 'dining-table' | 'counter' | 'atm' | 'shelf' | 'toilet' | 'double-bed' | 'stairwell' | 'lift' | 'fire-alarm';
    x: number;
    z: number;
    w: number;
    d: number;
    h: number;
}
export interface BuildingGuideProfile {
    placeId: string;
    name: string;
    category: string;
    subType: string;
    isDocumented198: boolean;
    whoComesAndWants: string;
    exterior: string;
    hifiNostalgia: string;
    acousticLevel: AcousticLevel;
    floors: number[];
    floorLabels: Record<number, string>;
    hasRamp: boolean;
    hasLift: boolean;
    hasAccessibleToilet: boolean;
    exitCount: number;
    hasFireAlarm: boolean;
    hasProtectedStairs: boolean;
    entranceDoorWidth: number;
    entranceDoorHeight: number;
    corridorWidth: number;
    rooms: InteriorZoneRoom[];
    objects: RoomPlacedObject[];
}
const RAW_BY_NAME = new Map<string, RawGuideEntry2060>(BUILDING_GUIDE_2060_ENTRIES.map((e) => [e.name, e]));
function inferAcousticLevel(place: CityPlace): AcousticLevel {
    const st = place.subType;
    const n = place.name.toLowerCase();
    if (st === 'club' ||
        st === 'race-track' ||
        st === 'amusement-park' ||
        st === 'stadium' ||
        n.includes('night club') ||
        n.includes('lounge') ||
        n.includes('arcade')) {
        return 'loud';
    }
    if (place.category === 'healthcare' ||
        st === 'library' ||
        st === 'research-institution' ||
        st === 'cemetery' ||
        st === 'spa' ||
        st === 'court' ||
        st === 'botanical-garden' ||
        n.includes('archive') ||
        n.includes('faculty')) {
        return 'quiet';
    }
    return 'moderate';
}
function defaultZonesForPlace(place: CityPlace): string[] {
    const st = place.subType;
    if (place.source === 'landmark') {
        const feat = place.landmarkDest?.featuredItems ?? place.services;
        return [
            `Main Ground Foyer & Welcome Desk`,
            ...feat.slice(0, 4).map((f) => `${f} Zone`),
            `Accessible Restroom & Exit Core`,
        ];
    }
    if (st === 'restaurant' || st === 'cafe' || st === 'bakery' || st === 'fast-food' || st === 'food-court' || st === 'tea-stall' || st === 'juice-shop' || st === 'street-food') {
        return [
            'Service Counter & Till Bay',
            'Main Dining & Window Seating Hall',
            'Open Kitchen & Prep Area',
            'Cold Pantry & Stock Store',
            'Accessible Customer Washroom',
        ];
    }
    if (place.category === 'healthcare' || st === 'veterinary-clinic' || st === 'animal-hospital') {
        return [
            'Triage Reception & Waiting Lounge',
            'Consultation & Exam Bays',
            'Treatment & Procedure Suite',
            'Pharmacy & Cold Medicine Store',
            'Accessible Patient Restroom',
        ];
    }
    if (st === 'bank' || st === 'financial-institution' || st === 'atm') {
        return [
            'Customer Lobby & Queue Desk',
            '24x7 ATM & Self-Service Bay',
            'Teller Counters & Advisory Pods',
            'Secure Vault & Manager Office',
        ];
    }
    if (place.category === 'accommodation' || place.category === 'residential') {
        return [
            'Entrance Lobby & Concierge/Mail',
            'Residents Common Lounge & Kitchen',
            'Double-Bed Guest / Apartment Suites',
            'Laundry, Storage & Accessible Bath',
        ];
    }
    if (place.category === 'education' || st === 'museum' || st === 'art-gallery' || st === 'heritage-site' || st === 'heritage-quarter') {
        return [
            'Entrance Atrium & Information Desk',
            'Main Gallery / Lecture Hall',
            'Study Workstations & Reading Archive',
            'Staff Office & Restroom Wing',
        ];
    }
    if (place.category === 'transportation' || place.category === 'automotive') {
        return [
            'Ticketing / Service Reception Hall',
            'Passenger Lounge / Bay Lanes',
            'Operations & Control Office',
            'Maintenance Store & Accessible Restroom',
        ];
    }
    return [
        'Main Entrance Foyer & Reception',
        `${place.services[0] ?? 'Primary Service'} Hall`,
        `${place.services[1] ?? 'Workstation'} Zone`,
        'Staff Back Office & Accessible Restroom',
    ];
}
function slugifyRoomId(idx: number, raw: string): string {
    const base = raw
        .split(':')[0]
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 32);
    return `z${idx + 1}-${base || 'room'}`;
}
function buildValidatedRoomsAndObjects(place: CityPlace, rawZones: string[], floors: number[], hasLift: boolean, hasStairs: boolean, hasFireAlarm: boolean, floorLabels: Record<number, string>): {
    rooms: InteriorZoneRoom[];
    objects: RoomPlacedObject[];
} {
    const cappedZones = rawZones.slice(0, 6);
    while (cappedZones.length < 3) {
        cappedZones.push(cappedZones.length === 1 ? 'Main Activity Hall' : 'Staff & Accessible Restroom');
    }
    const CLEAN_SLOTS = [
        { w: 25.0, d: 6.4, cx: 0, cz: 9.6 },
        { w: 11.4, d: 7.0, cx: -7.2, cz: 1.8 },
        { w: 11.4, d: 7.0, cx: 7.2, cz: 1.8 },
        { w: 11.4, d: 7.4, cx: -7.2, cz: -7.2 },
        { w: 11.4, d: 7.4, cx: 7.2, cz: -7.2 },
        { w: 11.4, d: 2.2, cx: -7.2, cz: -12.4 },
    ];
    const rooms: InteriorZoneRoom[] = [];
    const usedIds = new Set<string>();
    cappedZones.forEach((zText, idx) => {
        let rid = slugifyRoomId(idx, zText);
        while (usedIds.has(rid))
            rid = `${rid}-${idx}`;
        usedIds.add(rid);
        const slot = CLEAN_SLOTS[idx];
        const [labelPart, featPart] = zText.split(':').map((s) => s.trim());
        const roomFloor = idx === 0 ? 1 : floors[Math.min(floors.length - 1, Math.min(idx, floors.length - 1))];
        rooms.push({
            id: rid,
            name: labelPart || `Zone ${idx + 1}`,
            floor: roomFloor,
            width: slot.w,
            depth: slot.d,
            centerX: slot.cx,
            centerZ: slot.cz,
            doorWidth: idx === 0 ? ARCHITECTURAL_STANDARDS.mainEntranceDoor.width : ARCHITECTURAL_STANDARDS.internalDoor.width,
            doorHeight: idx === 0 ? ARCHITECTURAL_STANDARDS.mainEntranceDoor.height : ARCHITECTURAL_STANDARDS.internalDoor.height,
            features: featPart || labelPart,
            connectedTo: [],
        });
    });
    const link = (i: number, j: number) => {
        if (!rooms[i] || !rooms[j])
            return;
        if (!rooms[i].connectedTo.includes(rooms[j].id))
            rooms[i].connectedTo.push(rooms[j].id);
        if (!rooms[j].connectedTo.includes(rooms[i].id))
            rooms[j].connectedTo.push(rooms[i].id);
    };
    link(0, 1);
    link(0, 2);
    link(1, 3);
    link(2, 4);
    link(3, 5);
    link(1, 2);
    const objects: RoomPlacedObject[] = [];
    const r0 = rooms[0];
    objects.push({
        id: `${place.id}-counter`,
        roomId: r0.id,
        kind: 'counter',
        x: r0.centerX - 4.0,
        z: r0.centerZ - 1.2,
        w: 2.4,
        d: ARCHITECTURAL_STANDARDS.counter.depth,
        h: ARCHITECTURAL_STANDARDS.counter.height,
    });
    if (hasFireAlarm) {
        objects.push({
            id: `${place.id}-fire-alarm`,
            roomId: r0.id,
            kind: 'fire-alarm',
            x: r0.centerX + 5.0,
            z: r0.centerZ + 1.4,
            w: 0.4,
            d: 0.4,
            h: 1.4,
        });
    }
    if (hasLift) {
        objects.push({
            id: `${place.id}-lift`,
            roomId: r0.id,
            kind: 'lift',
            x: r0.centerX + 8.5,
            z: r0.centerZ - 1.5,
            w: ARCHITECTURAL_STANDARDS.liftCar.width,
            d: ARCHITECTURAL_STANDARDS.liftCar.depth,
            h: ARCHITECTURAL_STANDARDS.liftCar.height,
        });
    }
    if (hasStairs) {
        objects.push({
            id: `${place.id}-stairwell`,
            roomId: r0.id,
            kind: 'stairwell',
            x: r0.centerX - 9.0,
            z: r0.centerZ + 0.6,
            w: 1.5,
            d: 2.16,
            h: 1.8,
        });
    }
    rooms.forEach((rm, rIdx) => {
        if (rIdx === 0)
            return;
        if (rm.name.toLowerCase().includes('toilet') || rm.name.toLowerCase().includes('restroom') || rm.name.toLowerCase().includes('washroom')) {
            objects.push({
                id: `${place.id}-toilet-${rIdx}`,
                roomId: rm.id,
                kind: 'toilet',
                x: rm.centerX,
                z: rm.centerZ,
                w: ARCHITECTURAL_STANDARDS.toiletCubicle.accessibleWidth,
                d: ARCHITECTURAL_STANDARDS.toiletCubicle.accessibleLength,
                h: 2.1,
            });
        }
        else if (place.subType === 'atm' || rm.name.toLowerCase().includes('atm')) {
            objects.push({
                id: `${place.id}-atm-${rIdx}`,
                roomId: rm.id,
                kind: 'atm',
                x: rm.centerX,
                z: rm.centerZ,
                w: ARCHITECTURAL_STANDARDS.atm.width,
                d: ARCHITECTURAL_STANDARDS.atm.depth,
                h: ARCHITECTURAL_STANDARDS.atm.height,
            });
        }
        else if (place.category === 'accommodation' || place.category === 'residential') {
            if (rIdx >= 3) {
                objects.push({
                    id: `${place.id}-bed-${rIdx}`,
                    roomId: rm.id,
                    kind: 'double-bed',
                    x: rm.centerX,
                    z: rm.centerZ,
                    w: ARCHITECTURAL_STANDARDS.doubleBed.width,
                    d: ARCHITECTURAL_STANDARDS.doubleBed.length,
                    h: 1.0,
                });
            }
            else {
                objects.push({
                    id: `${place.id}-table-${rIdx}`,
                    roomId: rm.id,
                    kind: 'dining-table',
                    x: rm.centerX,
                    z: rm.centerZ,
                    w: ARCHITECTURAL_STANDARDS.diningTable.width,
                    d: ARCHITECTURAL_STANDARDS.diningTable.depth,
                    h: ARCHITECTURAL_STANDARDS.diningTable.height,
                });
            }
        }
        else if (place.subType === 'restaurant' || place.subType === 'cafe' || place.subType === 'bakery' || place.subType === 'fast-food' || place.subType === 'food-court') {
            objects.push({
                id: `${place.id}-dining-${rIdx}`,
                roomId: rm.id,
                kind: 'dining-table',
                x: rm.centerX,
                z: rm.centerZ,
                w: ARCHITECTURAL_STANDARDS.diningTable.width,
                d: ARCHITECTURAL_STANDARDS.diningTable.depth,
                h: ARCHITECTURAL_STANDARDS.diningTable.height,
            });
        }
        else if (place.subType === 'library' || place.subType === 'supermarket' || place.subType === 'grocery-shop') {
            objects.push({
                id: `${place.id}-shelf-${rIdx}`,
                roomId: rm.id,
                kind: 'shelf',
                x: rm.centerX,
                z: rm.centerZ,
                w: 2.0,
                d: ARCHITECTURAL_STANDARDS.shelf.depth,
                h: ARCHITECTURAL_STANDARDS.shelf.height,
            });
        }
        else {
            objects.push({
                id: `${place.id}-desk-${rIdx}`,
                roomId: rm.id,
                kind: 'desk',
                x: rm.centerX,
                z: rm.centerZ,
                w: ARCHITECTURAL_STANDARDS.desk.width,
                d: ARCHITECTURAL_STANDARDS.desk.depth,
                h: ARCHITECTURAL_STANDARDS.desk.height,
            });
        }
    });
    const connect = (a: InteriorZoneRoom, b: InteriorZoneRoom) => {
        if (!a.connectedTo.includes(b.id))
            a.connectedTo.push(b.id);
        if (!b.connectedTo.includes(a.id))
            b.connectedTo.push(a.id);
    };
    const zoneRoomCount = cappedZones.length;
    const coreSlotOrder = [1, 2, 3, 4, 0];
    const coreByFloor = new Map<number, InteriorZoneRoom>();
    for (const f of floors) {
        if (f < 2)
            continue;
        const takenSlots = new Set<number>();
        rooms.slice(0, zoneRoomCount).forEach((r, i) => {
            if (r.floor === f)
                takenSlots.add(i);
        });
        const slotIdx = coreSlotOrder.find((s) => !takenSlots.has(s));
        if (slotIdx === undefined)
            continue;
        const slot = CLEAN_SLOTS[slotIdx];
        const core: InteriorZoneRoom = {
            id: `f${f}-core`,
            name: floorLabels[f] ?? `Level ${f}`,
            floor: f,
            width: slot.w,
            depth: slot.d,
            centerX: slot.cx,
            centerZ: slot.cz,
            doorWidth: ARCHITECTURAL_STANDARDS.internalDoor.width,
            doorHeight: ARCHITECTURAL_STANDARDS.internalDoor.height,
            features: 'Lift lobby and fire stair landing',
            connectedTo: [],
        };
        rooms.push(core);
        coreByFloor.set(f, core);
        rooms.slice(0, zoneRoomCount).forEach((r) => {
            if (r.floor === f)
                connect(core, r);
        });
        const below = f === 2 ? rooms[0] : coreByFloor.get(f - 1);
        if (below)
            connect(core, below);
        if (hasStairs) {
            objects.push({
                id: `${place.id}-stairwell-f${f}`,
                roomId: core.id,
                kind: 'stairwell',
                x: slot.cx - 3.0,
                z: slot.cz + 0.6,
                w: 1.5,
                d: 2.16,
                h: 1.8,
            });
        }
        if (hasLift) {
            objects.push({
                id: `${place.id}-lift-f${f}`,
                roomId: core.id,
                kind: 'lift',
                x: slot.cx + 3.0,
                z: slot.cz - 1.5,
                w: ARCHITECTURAL_STANDARDS.liftCar.width,
                d: ARCHITECTURAL_STANDARDS.liftCar.depth,
                h: ARCHITECTURAL_STANDARDS.liftCar.height,
            });
        }
    }
    return { rooms, objects };
}
function buildProfileForPlace(place: CityPlace): BuildingGuideProfile {
    const raw = RAW_BY_NAME.get(place.name);
    const floorDir = getBuildingFloorDirectory(place);
    const zones = raw ? [...raw.zones] : defaultZonesForPlace(place);
    const acousticLevel = inferAcousticLevel(place);
    const isLargeBuilding = place.size[0] >= 30 || place.size[2] >= 30 || place.size[1] >= 10 || floorDir.floors.length >= 2;
    const hasFireAlarm = isLargeBuilding || place.source === 'landmark';
    const hasProtectedStairs = floorDir.floors.length >= 2;
    const exitCount = isLargeBuilding || place.source === 'landmark' ? 2 : 1;
    const hasRamp = true;
    const hasAccessibleToilet = place.subType !== 'atm' && place.subType !== 'bus-stop';
    const { rooms, objects } = buildValidatedRoomsAndObjects(place, zones, floorDir.floors, floorDir.hasLift, hasProtectedStairs, hasFireAlarm, floorDir.floorLabels);
    return {
        placeId: place.id,
        name: place.name,
        category: place.categoryLabel,
        subType: place.subTypeLabel,
        isDocumented198: Boolean(raw),
        whoComesAndWants: raw?.whoComesAndWants ??
            `FreeCity residents, staff and visitors visiting ${place.name} for ${place.services.slice(0, 3).join(', ').toLowerCase()}.`,
        exterior: raw?.exterior ??
            `${place.subTypeLabel} facade designed in FreeCity 2060 architectural steel, stone and illuminated glazing along ${place.street}.`,
        hifiNostalgia: raw?.hifiNostalgia ??
            `Subtle retro amber wayfinding plaques paired with tactile analogue indicators inside ${place.name}.`,
        acousticLevel,
        floors: floorDir.floors,
        floorLabels: floorDir.floorLabels,
        hasRamp,
        hasLift: floorDir.hasLift,
        hasAccessibleToilet,
        exitCount,
        hasFireAlarm,
        hasProtectedStairs,
        entranceDoorWidth: ARCHITECTURAL_STANDARDS.mainEntranceDoor.width,
        entranceDoorHeight: ARCHITECTURAL_STANDARDS.mainEntranceDoor.height,
        corridorWidth: ARCHITECTURAL_STANDARDS.corridor.width,
        rooms,
        objects,
    };
}
let cachedProfiles: BuildingGuideProfile[] | null = null;
let cachedProfileMap: Map<string, BuildingGuideProfile> | null = null;
export function getAllBuildingGuideProfiles(): readonly BuildingGuideProfile[] {
    if (!cachedProfiles) {
        cachedProfiles = ALL_CITY_PLACES.map(buildProfileForPlace);
        cachedProfileMap = new Map(cachedProfiles.map((p) => [p.placeId, p]));
    }
    return cachedProfiles;
}
export function getBuildingGuideProfile(placeId: string | null | undefined): BuildingGuideProfile | undefined {
    if (!placeId)
        return undefined;
    if (!cachedProfileMap)
        getAllBuildingGuideProfiles();
    return cachedProfileMap!.get(placeId);
}
