import { computeCityRoute } from '../navigation/pathfinder';
import { expect, it } from 'vitest';
import { centerOn, nearestPin, zoomAt } from '../navigation/streetMap';
import { worldToMapPx, MAP_CANVAS_SIZE } from '../navigation/mapRenderer';
import { ALL_CITY_PLACES, filterCityPlaces } from '../config/cityPlaces';
import { DISTRICT_INFO } from '../config/cityLayout';

it('centers on an actual city location and preserves the mouse position during zoom', () => {
    const [x,,z] = ALL_CITY_PLACES[0].position;
    const [u,v] = worldToMapPx(x,z);
    const pan = centerOn(x,z,5000);
    expect(pan[0] + (u / MAP_CANVAS_SIZE - 0.5) * 5000).toBeCloseTo(0);
    expect(pan[1] + (v / MAP_CANVAS_SIZE - 0.5) * 5000).toBeCloseTo(0);
    expect(zoomAt(15, 45, 2)).toBe(-15);
});

it('targets the nearest displayed pin and rejects empty space', () => {
    const pins = [{ id: 'a', x: 22, y: 31 }, { id: 'b', x: 45, y: 31 }];
    expect(nearestPin(pins, 36, 31)).toBe('b');
    expect(nearestPin(pins, 90, 31)).toBeUndefined();
});

it('combines district and category terms independent of order', () => {
    const p = ALL_CITY_PLACES[0];
    expect(filterCityPlaces(DISTRICT_INFO[p.district].name + ' ' + p.categoryLabel)).toContain(p);
});

it('uses a cross street for parallel downtown roads and finishes at the entrance', () => {
    const route = computeCityRoute(0, 60, {position: [-20, 0, 140], entranceOffset: [0, 19]}, true);
    expect(route.points).toEqual([[0, 60], [-60, 60], [-60, 180], [-20, 180], [-20, 159]]);
    expect(route.distanceMeters).toBe(241);
});

it('keeps a short journey on the same road direct', () => {
    const route = computeCityRoute(12, 60, {position: [48, 0, 60], entranceOffset: [0, 0]}, false);
    expect(route.points).toEqual([[12, 60], [48, 60]]);
});
