import { ALL_CITY_PLACES } from '../config/cityPlaces';
import { getBuildingFloorDirectory } from '../config/buildingFloors';
import { getAllBuildingGuideProfiles, type BuildingGuideProfile, type InteriorZoneRoom, type RoomPlacedObject, } from '../config/buildingGuide2060';
import { ARCHITECTURAL_STANDARDS, isWithinRange } from './realWorldDimensions';
export interface BuildingValidationViolation {
    buildingId: string;
    buildingName: string;
    rule: 'Entrance' | 'Ground exit' | 'Rooms' | 'Reachability' | 'Lift range' | 'Placement' | 'Names';
    message: string;
}
const INTERIOR_SHELL_HALF = 13.8;
function roomsOverlap(a: InteriorZoneRoom, b: InteriorZoneRoom): boolean {
    if (a.floor !== b.floor)
        return false;
    const ox = Math.abs(a.centerX - b.centerX) < (a.width + b.width) * 0.5 - 1e-4;
    const oz = Math.abs(a.centerZ - b.centerZ) < (a.depth + b.depth) * 0.5 - 1e-4;
    return ox && oz;
}
function objectsOverlap(a: RoomPlacedObject, b: RoomPlacedObject): boolean {
    const ox = Math.abs(a.x - b.x) < (a.w + b.w) * 0.5 - 1e-4;
    const oz = Math.abs(a.z - b.z) < (a.d + b.d) * 0.5 - 1e-4;
    return ox && oz;
}
export function validateBuildingProfile(profile: BuildingGuideProfile): BuildingValidationViolation[] {
    const v: BuildingValidationViolation[] = [];
    const push = (rule: BuildingValidationViolation['rule'], message: string) => {
        v.push({
            buildingId: profile.placeId,
            buildingName: profile.name,
            rule,
            message,
        });
    };
    const groundRooms = profile.rooms.filter((r) => r.floor === 1);
    if (groundRooms.length === 0 ||
        !isWithinRange(profile.entranceDoorWidth, ARCHITECTURAL_STANDARDS.mainEntranceDoor.minWidth, ARCHITECTURAL_STANDARDS.mainEntranceDoor.maxWidth) ||
        profile.entranceDoorHeight < 2.0) {
        push('Entrance', `Missing or undersized ground-floor entrance door (${profile.entranceDoorWidth}m).`);
    }
    if (profile.floors.length === 0 || profile.floors[0] !== 1 || profile.exitCount < 1) {
        push('Ground exit', 'Ground floor 1 exit is required for every building.');
    }
    if (profile.floors.length > 1 && !profile.hasLift && !profile.hasProtectedStairs) {
        push('Ground exit', 'Multi-storey building must connect upper floors to ground floor via lift or stairs.');
    }
    for (const f of profile.floors) {
        const onFloor = profile.rooms.filter((r) => r.floor === f);
        if (onFloor.length === 0) {
            push('Ground exit', `Floor ${f} has no rooms, so nothing on it can reach ground level.`);
            continue;
        }
        if (f > 1 && profile.hasProtectedStairs) {
            const hasStair = profile.objects.some((o) => o.kind === 'stairwell' && onFloor.some((r) => r.id === o.roomId));
            if (!hasStair)
                push('Ground exit', `Floor ${f} has no stair core to reach ground level.`);
        }
    }
    if (profile.rooms.length < 2) {
        push('Rooms', `Expected multi-room interior (>=2), got ${profile.rooms.length}.`);
    }
    const seenRoomIds = new Set<string>();
    const roomById = new Map<string, InteriorZoneRoom>();
    for (const rm of profile.rooms) {
        if (!rm.id || seenRoomIds.has(rm.id)) {
            push('Rooms', `Duplicate or empty room ID "${rm.id}".`);
        }
        seenRoomIds.add(rm.id);
        roomById.set(rm.id, rm);
        if (Math.abs(rm.centerX) + rm.width * 0.5 > INTERIOR_SHELL_HALF + 0.01 ||
            Math.abs(rm.centerZ) + rm.depth * 0.5 > INTERIOR_SHELL_HALF + 0.01) {
            push('Placement', `Room "${rm.id}" extends outside interior shell bounds.`);
        }
    }
    for (let i = 0; i < profile.rooms.length; i++) {
        for (let j = i + 1; j < profile.rooms.length; j++) {
            if (roomsOverlap(profile.rooms[i], profile.rooms[j])) {
                push('Rooms', `Rooms "${profile.rooms[i].id}" and "${profile.rooms[j].id}" overlap.`);
            }
        }
    }
    const startRoom = groundRooms[0];
    if (startRoom) {
        const visited = new Set<string>([startRoom.id]);
        const queue = [startRoom.id];
        while (queue.length > 0) {
            const currId = queue.shift()!;
            const curr = roomById.get(currId);
            if (!curr)
                continue;
            for (const nextId of curr.connectedTo) {
                if (roomById.has(nextId) && !visited.has(nextId)) {
                    visited.add(nextId);
                    queue.push(nextId);
                }
            }
        }
        for (const rm of profile.rooms) {
            if (!visited.has(rm.id)) {
                push('Reachability', `Room "${rm.id}" is unreachable from ground entrance "${startRoom.id}".`);
            }
        }
    }
    const place = ALL_CITY_PLACES.find((p) => p.id === profile.placeId);
    if (!place) {
        push('Lift range', 'No city place matches this profile, so its lift buttons cannot be checked.');
    }
    else {
        const liveFloors = getBuildingFloorDirectory(place).floors;
        if (liveFloors.length !== profile.floors.length) {
            push('Lift range', `Lift lists ${profile.floors.length} floors but the building directory has ${liveFloors.length}.`);
        }
    }
    for (const f of profile.floors) {
        if (!profile.floorLabels[f])
            push('Lift range', `Floor ${f} has no lift button label.`);
    }
    const expectedTop = profile.floors[profile.floors.length - 1];
    for (let i = 0; i < profile.floors.length; i++) {
        if (profile.floors[i] !== i + 1) {
            push('Lift range', `Non-contiguous floor list at index ${i}: got ${profile.floors[i]}.`);
            break;
        }
    }
    if (profile.hasLift && profile.floors.length < 2) {
        push('Lift range', 'Single-storey building must not expose a multi-floor lift.');
    }
    if (expectedTop < 1) {
        push('Lift range', 'Invalid top floor number.');
    }
    for (const rm of profile.rooms) {
        if (!profile.floors.includes(rm.floor)) {
            push('Lift range', `Room "${rm.id}" targets nonexistent floor ${rm.floor}.`);
        }
    }
    const objsByRoom = new Map<string, RoomPlacedObject[]>();
    for (const obj of profile.objects) {
        const rm = roomById.get(obj.roomId);
        if (!rm) {
            push('Placement', `Object "${obj.id}" references missing room "${obj.roomId}".`);
            continue;
        }
        const maxOffsetX = rm.width * 0.5 - obj.w * 0.5 - 0.1;
        const maxOffsetZ = rm.depth * 0.5 - obj.d * 0.5 - 0.1;
        if (Math.abs(obj.x - rm.centerX) > maxOffsetX + 1e-4 ||
            Math.abs(obj.z - rm.centerZ) > maxOffsetZ + 1e-4) {
            push('Placement', `Object "${obj.id}" sits outside or inside wall of room "${rm.id}".`);
        }
        const list = objsByRoom.get(rm.id) ?? [];
        list.push(obj);
        objsByRoom.set(rm.id, list);
    }
    for (const [roomId, list] of objsByRoom) {
        for (let i = 0; i < list.length; i++) {
            for (let j = i + 1; j < list.length; j++) {
                if (objectsOverlap(list[i], list[j])) {
                    push('Placement', `Objects "${list[i].id}" and "${list[j].id}" overlap in "${roomId}".`);
                }
            }
        }
    }
    if (!profile.name.trim() || !profile.category.trim()) {
        push('Names', 'Missing building name or category.');
    }
    return v;
}
export function validateAllCityBuildings(): BuildingValidationViolation[] {
    const profiles = getAllBuildingGuideProfiles();
    const violations: BuildingValidationViolation[] = [];
    const seenNames = new Map<string, string>();
    if (profiles.length !== ALL_CITY_PLACES.length) {
        violations.push({
            buildingId: 'global',
            buildingName: 'Global Catalog',
            rule: 'Rooms',
            message: `Expected ${ALL_CITY_PLACES.length} profiles, got ${profiles.length}.`,
        });
    }
    for (const profile of profiles) {
        const prevId = seenNames.get(profile.name.toLowerCase());
        if (prevId) {
            violations.push({
                buildingId: profile.placeId,
                buildingName: profile.name,
                rule: 'Names',
                message: `Duplicate building name shared with ${prevId}.`,
            });
        }
        else {
            seenNames.set(profile.name.toLowerCase(), profile.placeId);
        }
        violations.push(...validateBuildingProfile(profile));
    }
    return violations;
}
