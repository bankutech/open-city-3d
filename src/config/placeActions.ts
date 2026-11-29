import type { CityPlace } from './cityPlaces';
import { shopForSubType } from '../economy/shopStock';
import { RECREATION_SUBTYPES } from '../economy/recreation';
import { servicesForSubType } from '../economy/services';

// Actions a player can take at a named place. Every id here must be backed by an existing
// system; do not add an id without a handler. See PlaceDetailsPanel for the handlers.
export type PlaceActionId =
  | 'set-route'      // GPS route to the place (all places)
  | 'fast-travel'    // teleport to the place (all places)
  | 'enter-interior' // walk into an enclosed building interior
  | 'open-shop'      // buy from this place's shop (food, drink, grocery and convenience subtypes)
  | 'bank-services'  // deposit and withdraw from the player's bank account (bank branches)
  | 'recreation'     // timed activities such as a workout, swim, or a walk (parks, gyms, pools, sports venues)
  | 'services';     // tickets, bookings, vehicle fuel and care, civic documents (see economy/services.ts)

/** Subtypes where the player's bank account can be used: deposit and withdraw. */
export const BANK_SERVICE_SUBTYPES: ReadonlySet<string> = new Set(['atm', 'bank', 'financial-institution']);

/** Only the bank branch itself offers the robbery mission, as before. */
export const ROBBABLE_SUBTYPES: ReadonlySet<string> = new Set(['bank']);

/** Open-air outdoor venues, streets, utilities, and open kiosks that do not represent enclosed indoor buildings. */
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

/**
 * Municipal plants that are staff-controlled: no public interior, only a campus gate
 * prompt that states the access rule and shift hours.
 */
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

/** True for a fenced utility campus where only staff and contractors may go beyond the gate. */
export function isRestrictedSite(place: Pick<CityPlace, 'subType'>): boolean {
  return RESTRICTED_SITE_SUBTYPES.has(place.subType);
}

/** True when a city place represents an enclosed building the player can physically enter into an interior scene. */
export function canEnterPlaceInterior(
  place: Pick<CityPlace, 'source' | 'subType' | 'solidCollider'>,
): boolean {
  if (place.source === 'landmark') return true;
  if (!place.solidCollider) return false;
  return !OUTDOOR_ONLY_SUBTYPES.has(place.subType);
}

export function getPlaceActions(
  place: Pick<CityPlace, 'source' | 'subType' | 'civicLotId' | 'solidCollider'>,
): PlaceActionId[] {
  const actions: PlaceActionId[] = ['set-route', 'fast-travel'];
  if (canEnterPlaceInterior(place)) actions.push('enter-interior');
  if (shopForSubType(place.subType)) actions.push('open-shop');
  if (BANK_SERVICE_SUBTYPES.has(place.subType)) actions.push('bank-services');
  if (RECREATION_SUBTYPES.has(place.subType)) actions.push('recreation');
  if (servicesForSubType(place.subType).length > 0) actions.push('services');
  return actions;
}
