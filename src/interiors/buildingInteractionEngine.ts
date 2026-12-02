import type { CityPlace } from '../config/cityPlaces';
import { getVenueRuntimeStatus } from '../config/citySchedule';
import { FOOD_CATEGORY, FOOD_PLACE_OVERRIDES, FOOD_SUBTYPE_PROFILES, type FoodOverride, type FoodProfile, type FoodSubType, } from '../config/foodBuildingProfiles';
import { shopForSubType, type ShopTypeId } from '../economy/shopStock';
export interface ResolvedFoodBuilding {
    placeId: string;
    name: string;
    subType: FoodSubType;
    shop: ShopTypeId | null;
    profile: FoodProfile;
    hours: {
        open: number;
        close: number;
    } | null;
    override: FoodOverride | null;
}
const FOOD_SUBTYPES = new Set<string>(Object.keys(FOOD_SUBTYPE_PROFILES));
export function isFoodBuilding(place: Pick<CityPlace, 'category' | 'subType'>): boolean {
    return place.category === FOOD_CATEGORY && FOOD_SUBTYPES.has(place.subType);
}
export function resolveFoodBuilding(place: Pick<CityPlace, 'id' | 'name' | 'category' | 'subType'>): ResolvedFoodBuilding | null {
    if (!isFoodBuilding(place))
        return null;
    const subType = place.subType as FoodSubType;
    const base = FOOD_SUBTYPE_PROFILES[subType];
    const override = FOOD_PLACE_OVERRIDES[place.name] ?? null;
    const profile: FoodProfile = {
        ...base,
        interiorKind: override?.interiorKind ?? base.interiorKind,
        customerFlow: override?.customerFlow ?? base.customerFlow,
        eatIn: override?.eatIn ?? base.eatIn,
        equipment: [...base.equipment, ...(override?.extraEquipment ?? [])],
    };
    return {
        placeId: place.id,
        name: place.name,
        subType,
        shop: shopForSubType(subType),
        profile,
        hours: override?.hours ?? null,
        override,
    };
}
export function isInOpeningWindow(hour: number, open: number, close: number): boolean {
    const h = ((hour % 24) + 24) % 24;
    return open <= close ? h >= open && h < close : h >= open || h < close;
}
export function isFoodBuildingOpen(place: CityPlace, timeOfDay: number, dayIndex = 2): boolean {
    const resolved = resolveFoodBuilding(place);
    if (!resolved)
        return false;
    if (resolved.hours)
        return isInOpeningWindow(timeOfDay, resolved.hours.open, resolved.hours.close);
    return getVenueRuntimeStatus(place, timeOfDay, dayIndex).state === 'open';
}
export class ServiceQueue {
    private ids: string[] = [];
    constructor(readonly capacity: number) {
        if (!Number.isInteger(capacity) || capacity < 1) {
            throw new RangeError(`ServiceQueue capacity must be a positive integer, got ${capacity}`);
        }
    }
    enqueue(customerId: string): number | null {
        const existing = this.ids.indexOf(customerId);
        if (existing >= 0)
            return existing;
        if (this.ids.length >= this.capacity)
            return null;
        this.ids.push(customerId);
        return this.ids.length - 1;
    }
    dequeue(): string | undefined {
        return this.ids.shift();
    }
    position(customerId: string): number {
        return this.ids.indexOf(customerId);
    }
    remove(customerId: string): boolean {
        const i = this.ids.indexOf(customerId);
        if (i < 0)
            return false;
        this.ids.splice(i, 1);
        return true;
    }
    get length(): number {
        return this.ids.length;
    }
    get isFull(): boolean {
        return this.ids.length >= this.capacity;
    }
}
