import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { createBirds } from '../cityLife/ambientBirds';
import {
  getStreetLabelAt,
  getSurfaceHeight,
  sampleSmoothCoastline,
  WEST_AIRPORT_BOUNDS,
  WEST_AIRPORT_BRIDGES,
} from '../config/cityLayout';
import { CITY_FACILITIES } from '../config/cityPlacesData';
import { ensureCollisionGrid, resolveWorldMovement } from '../physics/cityCollision';
import { computeJetbridgeSpan } from '../world/TerrainAndRoads';
import { shouldRenderFacilityAtDistance } from '../world/CityFacilities';
import { AirportInteriorConcourseLife, AirportLivingSystem, ArticulatedAirportPerson } from '../cityLife/AirportLivingSystem';

describe('expanded city bird flocks', () => {
  it('generates abundant flocks across coast, plaza streets, parks, districts, and high V-formations', () => {
    const birds = createBirds();
    expect(birds.length).toBeGreaterThanOrEqual(140);

    const kinds = new Set(birds.map((b) => b.kind));
    expect(kinds.has('seagull')).toBe(true);
    expect(kinds.has('pigeon')).toBe(true);
    expect(kinds.has('swallow')).toBe(true);
    expect(kinds.has('hawk')).toBe(true);

    // Low street/park-level birds visible to pedestrians
    expect(birds.some((b) => b.y < 12 && b.kind === 'pigeon')).toBe(true);

    // Every bird agent has valid finite flight parameters and avoids airport runway lanes
    for (const b of birds) {
      expect(Number.isFinite(b.cx)).toBe(true);
      expect(Number.isFinite(b.cz)).toBe(true);
      expect(Number.isFinite(b.y)).toBe(true);
      expect(b.scale).toBeGreaterThan(0.5);
      expect(Math.abs(b.speed)).toBeGreaterThan(0.1);
      // Clear of west airport runways (-1060 and -930)
      if (b.cz >= WEST_AIRPORT_BOUNDS.minZ && b.cz <= WEST_AIRPORT_BOUNDS.maxZ) {
        expect(b.cx - b.r).toBeGreaterThan(-760);
      }
    }
  });
});

describe('airport bridge heights, coastline separation, and jet colliders', () => {
  it('matches airport bridge, concourse, and runway ground heights cleanly', () => {
    for (const bz of WEST_AIRPORT_BRIDGES) {
      expect(getSurfaceHeight(-562, bz, 0)).toBeCloseTo(0.27, 2);
    }
    // Terminal concourse terrazzo floor
    expect(getSurfaceHeight(-711, -60, 0)).toBeCloseTo(0.095, 3);
    // Runways
    expect(getSurfaceHeight(-1060, -60, 0)).toBeCloseTo(0.072, 3);
    expect(getSurfaceHeight(-930, -60, 0)).toBeCloseTo(0.072, 3);
    // Airport street labels
    expect(getStreetLabelAt(-648, -60)).toBe('Mega-Airport Terminal Dr');
    expect(getStreetLabelAt(-930, -60)).toBe('Mega-Airport Runways');
  });

  it('keeps western mainland coastline clear of airport island bounds to prevent shoreline z-fighting', () => {
    const poly = sampleSmoothCoastline();
    for (const [wx, wz] of poly) {
      if (wz >= WEST_AIRPORT_BOUNDS.minZ && wz <= WEST_AIRPORT_BOUNDS.maxZ) {
        // Sand expands by 1.032x; keep mainland coastline east of the airport slab (-576)
        expect(wx * 1.032).toBeGreaterThan(WEST_AIRPORT_BOUNDS.maxX);
      }
    }
  });

  it('keeps airport parked widebody jets and gate lounge benches solid while doorways stay clear', () => {
    ensureCollisionGrid();
    // Parked jumbo jet at Gate 3 (-812, -75) must block movement
    const [, , hitJet] = resolveWorldMovement(-810, -75, 0.55, 0.2);
    expect(hitJet).toBe(true);

    // Waiting bench at Gate 3 (-725, -75) must block movement
    const [, , hitBench] = resolveWorldMovement(-725, -75, 0.55, 0.2);
    expect(hitBench).toBe(true);

    // Concourse aisle between desks and benches stays walkable
    const [, , hitAisle] = resolveWorldMovement(-710, -60, 0.55, 0.2);
    expect(hitAisle).toBe(false);
  });

  it('aligns nested jetbridge transforms to aircraft L1 doors with zero roll twist and keeps Terminal Dr & runways clear', () => {
    const portal = [-746, 0.2, -75] as const;
    const rotunda = [-771, 2.55, -80.6] as const;
    const l1Door = [-796.5, 4.54, -78.71] as const;

    for (const [a, b] of [
      [portal, rotunda],
      [rotunda, l1Door],
    ] as const) {
      const span = computeJetbridgeSpan(a, b);
      // Outer yaw -> inner local-Z pitch keeps up/deck level with zero side roll
      const yawQ = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), span.yaw);
      const pitchQ = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), span.pitch);
      const combined = yawQ.clone().multiply(pitchQ);
      const halfVec = new THREE.Vector3(span.length * 0.5, 0, 0).applyQuaternion(combined);
      const endPos = new THREE.Vector3(...span.mid).add(halfVec);
      expect(endPos.x).toBeCloseTo(b[0], 3);
      expect(endPos.y).toBeCloseTo(b[1], 3);
      expect(endPos.z).toBeCloseTo(b[2], 3);
      // Horizontal Z axis of bridge deck remains horizontal (y component === 0 -> zero lateral twist)
      const sideVec = new THREE.Vector3(0, 0, 1).applyQuaternion(combined);
      expect(Math.abs(sideVec.y)).toBeLessThan(1e-6);
    }

    // All airport support buildings stay west of Mega-Airport Terminal Drive curb (-670..-604) & east of runways (-930, -1060)
    const supportIds = [
      'fac-atc-tower',
      'fac-aviation-hangar',
      'fac-air-cargo-terminal',
      'fac-airport-ground-ops',
      'fac-airport-terminal-2',
    ];
    for (const id of supportIds) {
      const fac = CITY_FACILITIES.find((f) => f.id === id)!;
      expect(fac).toBeDefined();
      expect(fac.x + fac.w * 0.5).toBeLessThan(-672);
      expect(fac.x - fac.w * 0.5).toBeGreaterThan(-900);
    }
  });

  it('culls distant low/mid-rise city facilities from Mega-Airport while keeping local airport structures and highlighted targets active', () => {
    expect(typeof AirportLivingSystem).toBe('function');
    expect(typeof AirportInteriorConcourseLife).toBe('function');
    expect(typeof ArticulatedAirportPerson).toBe('function');

    // Local Mega-Airport hangar (within 260m) must remain visible
    expect(shouldRenderFacilityAtDistance(120, -210, 48, 36, 950, false, false, 18)).toBe(true);
    // Distant East Tech Corridor low-rise shop (~920m away from airport) must cull at normal play
    expect(shouldRenderFacilityAtDistance(900, 180, 26, 24, 950, false, false, 14)).toBe(false);
    // Highlighted GPS/selected destination or tall skyline landmark (h >= 38m) remains visible
    expect(shouldRenderFacilityAtDistance(900, 180, 26, 24, 950, false, true, 14)).toBe(true);
    expect(shouldRenderFacilityAtDistance(820, 120, 44, 44, 950, false, false, 58)).toBe(true);
  });
});
