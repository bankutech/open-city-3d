export interface TransitHub {
  id: string;
  name: string;
  mode: 'rail' | 'metro' | 'ferry' | 'bus' | 'air' | 'water-taxi';
  /** Where the player is dropped when arriving at this hub. */
  arrival: [number, number, number];
}

/**
 * The hubs that form FreeCity's connected public transport network. Each hub sells
 * a ticket to the next one in the loop, so a player can ride the whole system
 * without walking between terminals.
 */
export const TRANSIT_HUBS: readonly TransitHub[] = [
  {
    id: 'fac-meridian-rail-junction',
    name: 'Meridian Central Railway Junction',
    mode: 'rail',
    arrival: [150, 0.25, -305],
  },
  {
    id: 'fac-interstate-bus-complex',
    name: 'Meridian Interstate Bus Complex',
    mode: 'bus',
    arrival: [-269, 0.25, 298],
  },
  {
    id: 'fac-metro-interchange',
    name: 'FreeCity Metro Interchange',
    mode: 'metro',
    arrival: [-153, 0.25, -138],
  },
  {
    id: 'fac-intl-ferry-terminal',
    name: 'FreeCity International Ferry Terminal',
    mode: 'ferry',
    arrival: [-210, 0.25, 487],
  },
  {
    id: 'fac-water-taxi-station',
    name: 'Harbor Water Taxi Station',
    mode: 'water-taxi',
    arrival: [80, 0.25, 522],
  },
  {
    id: 'fac-airport-terminal-2',
    name: 'FreeCity International Airport Terminal 2',
    mode: 'air',
    arrival: [-678, 0.25, 326],
  },
];

export function isTransitHub(placeId: string): boolean {
  return TRANSIT_HUBS.some((hub) => hub.id === placeId);
}

export function getTransitHub(placeId: string): TransitHub | undefined {
  return TRANSIT_HUBS.find((hub) => hub.id === placeId);
}

export function nextTransitHub(placeId: string): TransitHub {
  const index = TRANSIT_HUBS.findIndex((hub) => hub.id === placeId);
  if (index < 0) return TRANSIT_HUBS[0];
  return TRANSIT_HUBS[(index + 1) % TRANSIT_HUBS.length];
}

export const TRANSIT_MODE_LABEL: Record<TransitHub['mode'], string> = {
  rail: 'RAIL',
  metro: 'METRO',
  ferry: 'FERRY',
  bus: 'COACH',
  air: 'FLIGHT',
  'water-taxi': 'WATER TAXI',
};
