import { obbOverlap, type Obb } from './geom';
import { AIRPORT_SPEC } from './worldSpec';

export type AirportElementKind = 'runway' | 'taxiway' | 'taxilane' | 'stand';

export interface AirportElement {
  id: string;
  name: string;
  kind: AirportElementKind;
  obb: Obb;
}

const axisBox = (cx: number, cz: number, w: number, d: number): Obb => ({ cx, cz, w, d, rot: 0 });

const TAXIWAY_WIDTH = 23;
const NORTH_CONNECTOR_Z = -478;
const SOUTH_CONNECTOR_Z = 378;
const TRUNK_CZ = (NORTH_CONNECTOR_Z + SOUTH_CONNECTOR_Z) / 2;
const TRUNK_LEN = SOUTH_CONNECTOR_Z - NORTH_CONNECTOR_Z + TAXIWAY_WIDTH;
const APRON_TAXILANE_Z = -80;
const APRON_TAXILANE_X0 = -848.5;
const APRON_TAXILANE_X1 = -661.5;
const STAND_LANE_X = -650;
const STAND_LANE_Z0 = -149;
const STAND_LANE_Z1 = -19;

const runwayElements: AirportElement[] = AIRPORT_SPEC.runways.map((rw) => {
  const cz = (rw.a[1] + rw.b[1]) / 2;
  const len = Math.abs(rw.b[1] - rw.a[1]);
  return { id: rw.id, name: rw.name, kind: 'runway', obb: axisBox(rw.a[0], cz, rw.width, len) };
});

const taxiwayElements: AirportElement[] = [
  { id: 'twy-alpha', name: 'Taxiway Alpha', kind: 'taxiway', obb: axisBox(-1118, TRUNK_CZ, TAXIWAY_WIDTH, TRUNK_LEN) },
  { id: 'twy-bravo', name: 'Taxiway Bravo', kind: 'taxiway', obb: axisBox(-995, TRUNK_CZ, TAXIWAY_WIDTH, TRUNK_LEN) },
  { id: 'twy-charlie', name: 'Taxiway Charlie', kind: 'taxiway', obb: axisBox(-860, TRUNK_CZ, TAXIWAY_WIDTH, TRUNK_LEN) },
  { id: 'twy-north-connector', name: 'North Connector', kind: 'taxiway', obb: axisBox(-989, NORTH_CONNECTOR_Z, 292, TAXIWAY_WIDTH) },
  { id: 'twy-south-connector', name: 'South Connector', kind: 'taxiway', obb: axisBox(-989, SOUTH_CONNECTOR_Z, 292, TAXIWAY_WIDTH) },
  {
    id: 'twy-apron-lane', name: 'Apron Taxilane', kind: 'taxilane',
    obb: axisBox((APRON_TAXILANE_X0 + APRON_TAXILANE_X1) / 2, APRON_TAXILANE_Z, APRON_TAXILANE_X1 - APRON_TAXILANE_X0, TAXIWAY_WIDTH),
  },
  {
    id: 'twy-stand-lane', name: 'Stand Lane', kind: 'taxilane',
    obb: axisBox(STAND_LANE_X, (STAND_LANE_Z0 + STAND_LANE_Z1) / 2, TAXIWAY_WIDTH, STAND_LANE_Z1 - STAND_LANE_Z0),
  },
];

export const STAND_BAY_X = -667;
export const STAND_BAY_Z = [-128, -120, -40, -32] as const;

const standElements: AirportElement[] = STAND_BAY_Z.map((z, i) => ({
  id: `stand-bay-${i + 1}`, name: `Stand ${i + 1}`, kind: 'stand' as const, obb: axisBox(STAND_BAY_X, z, 4.9, 2.45),
}));

export const AIRPORT_ELEMENTS: readonly AirportElement[] = [...runwayElements, ...taxiwayElements, ...standElements];

export function airportElementsOfKind(kind: AirportElementKind): AirportElement[] {
  return AIRPORT_ELEMENTS.filter((e) => e.kind === kind);
}

export interface AirportIssue {
  code: string;
  a: string;
  b?: string;
  detail: string;
}

const insidePlatform = (o: Obb) => {
  const p = AIRPORT_SPEC.platform;
  return o.cx - o.w / 2 >= p.minX && o.cx + o.w / 2 <= p.maxX && o.cz - o.d / 2 >= p.minZ && o.cz + o.d / 2 <= p.maxZ;
};

export function validateAirportLayout(): AirportIssue[] {
  const issues: AirportIssue[] = [];
  for (const e of AIRPORT_ELEMENTS) {
    if (!insidePlatform(e.obb)) issues.push({ code: 'OUTSIDE_PLATFORM', a: e.id, detail: 'element leaves the airport platform' });
  }
  const runwayIds = new Set(runwayElements.map((r) => r.id));
  for (let i = 0; i < AIRPORT_ELEMENTS.length; i++) {
    for (let j = i + 1; j < AIRPORT_ELEMENTS.length; j++) {
      const a = AIRPORT_ELEMENTS[i];
      const b = AIRPORT_ELEMENTS[j];
      if (a.kind === 'stand' && b.kind === 'stand') continue;
      if (!obbOverlap(a.obb, b.obb, 0)) continue;
      const runwayInvolved = runwayIds.has(a.id) || runwayIds.has(b.id);
      const taxiJunction = !runwayInvolved && a.kind !== 'stand' && b.kind !== 'stand';
      if (taxiJunction) continue;
      issues.push({
        code: runwayInvolved ? 'RUNWAY_CONFLICT' : 'STAND_IN_TAXI',
        a: a.id,
        b: b.id,
        detail: runwayInvolved ? 'taxi surface crosses a runway strip' : 'stand sits on a taxi surface',
      });
    }
  }
  return issues;
}

const TOUCH_MARGIN = 8;

export function taxiGraphComponents(): string[][] {
  const ids = AIRPORT_ELEMENTS.map((e) => e.id);
  const parent = new Map(ids.map((id) => [id, id]));
  const find = (id: string): string => {
    let cur = id;
    while (parent.get(cur) !== cur) cur = parent.get(cur)!;
    return cur;
  };
  for (let i = 0; i < AIRPORT_ELEMENTS.length; i++) {
    for (let j = i + 1; j < AIRPORT_ELEMENTS.length; j++) {
      const a = AIRPORT_ELEMENTS[i];
      const b = AIRPORT_ELEMENTS[j];
      if (a.kind === 'stand' && b.kind === 'stand') continue;
      if (obbOverlap(a.obb, b.obb, TOUCH_MARGIN)) parent.set(find(a.id), find(b.id));
    }
  }
  const groups = new Map<string, string[]>();
  for (const id of ids) {
    const root = find(id);
    groups.set(root, [...(groups.get(root) ?? []), id]);
  }
  return [...groups.values()];
}

export function airportIsConnected(): boolean {
  return taxiGraphComponents().length === 1;
}
