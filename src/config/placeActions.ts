import type { CityPlace } from './cityPlaces';
import { shopForSubType } from '../economy/shopStock';
import { RECREATION_SUBTYPES } from '../economy/recreation';
import { servicesForSubType } from '../economy/services';
export type PlaceActionId = 'set-route' | 'fast-travel' | 'enter-interior' | 'open-shop' | 'bank-services' | 'recreation' | 'services';
export const BANK_SERVICE_SUBTYPES: ReadonlySet<string> = new Set(['atm', 'bank', 'financial-institution']);
export const ROBBABLE_SUBTYPES: ReadonlySet<string> = new Set(['bank']);
export const OUTDOOR_ONLY_SUBTYPES: ReadonlySet<string> = new Set([
    'park',
    'garden',
    'playground',
    'swimming-pool',
    'race-track',
    'amusement-park',
    'tourist-attraction',
    'viewpoint',
    'monument',
    'cemetery',
    'water-tank',
    'electricity-substation',
    'water-treatment',
    'waste-management',
    'bus-stop',
    'auto-stand',
    'taxi-stand',
    'atm',
    'public-toilet',
    'residential-street',
    'street-food',
    'juice-shop',
    'tea-stall',
    'power-station',
    'solar-farm',
    'reservoir-dam',
    'sewage-plant',
    'waste-to-energy',
    'data-center',
    'desalination-plant',
    'gas-depot',
    'maintenance-depot',
    'heritage-quarter',
    'botanical-garden',
    'promenade',
    'lighthouse',
    'festival-grounds',
]);
export const RESTRICTED_SITE_SUBTYPES: ReadonlySet<string> = new Set([
    'power-station',
    'solar-farm',
    'sewage-plant',
    'waste-to-energy',
    'data-center',
    'desalination-plant',
    'gas-depot',
    'maintenance-depot',
    'electricity-substation',
    'water-treatment',
    'waste-management',
    'water-tank',
]);
export function isRestrictedSite(place: Pick<CityPlace, 'subType'>): boolean {
    return RESTRICTED_SITE_SUBTYPES.has(place.subType);
}
export function canEnterPlaceInterior(place: Pick<CityPlace, 'source' | 'subType' | 'solidCollider'>): boolean {
    if (place.source === 'landmark')
        return true;
    if (!place.solidCollider)
        return false;
    return !OUTDOOR_ONLY_SUBTYPES.has(place.subType);
}
export function getPlaceActions(place: Pick<CityPlace, 'source' | 'subType' | 'civicLotId' | 'solidCollider'>): PlaceActionId[] {
    const actions: PlaceActionId[] = ['set-route', 'fast-travel'];
    if (canEnterPlaceInterior(place))
        actions.push('enter-interior');
    if (shopForSubType(place.subType))
        actions.push('open-shop');
    if (BANK_SERVICE_SUBTYPES.has(place.subType))
        actions.push('bank-services');
    if (RECREATION_SUBTYPES.has(place.subType))
        actions.push('recreation');
    if (servicesForSubType(place.subType).length > 0)
        actions.push('services');
    return actions;
}
