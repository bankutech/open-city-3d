import { describe, expect, it } from 'vitest';
import { getCityBlueprint } from '../world/cityData';
import { CITY_FACILITIES } from '../config/cityPlacesData';

const GROUND_PROP_KINDS = new Set([
    'oak',
    'palm',
    'park-bench',
    'bus-shelter',
    'cafe-patio',
    'billboard',
    'park-fountain',
    'park-pond',
    'stadium-field',
]);

describe('city prop grounding', () => {
    const blueprint = getCityBlueprint();

    it('keeps trees and street furniture out of building footprints', () => {
        const offenders: string[] = [];
        for (const prop of blueprint.props) {
            if (!GROUND_PROP_KINDS.has(prop.kind)) continue;
            for (const b of blueprint.buildings) {
                const insideX = Math.abs(prop.x - b.x) < b.w * 0.5 - 0.5;
                const insideZ = Math.abs(prop.z - b.z) < b.d * 0.5 - 0.5;
                if (insideX && insideZ) {
                    offenders.push(`${prop.id} (${prop.x},${prop.z}) inside ${b.x},${b.z} ${b.w}x${b.d}`);
                }
            }
        }
        expect(offenders).toEqual([]);
    });

    it('keeps every tree clear of facility walls and doorways', () => {
        const offenders: string[] = [];
        const trees = blueprint.props.filter((p) => p.kind === 'oak' || p.kind === 'palm');
        const OPEN_AIR = /park|garden|plaza|promenade|field|festival|beach|marina|trail|pier/i;
        for (const tree of trees) {
            for (const fac of CITY_FACILITIES) {
                if (!fac.isBuildingShell || OPEN_AIR.test(fac.id) || OPEN_AIR.test(fac.subType))
                    continue;
                const insideX = Math.abs(tree.x - fac.x) < fac.w * 0.5 - 0.5;
                const insideZ = Math.abs(tree.z - fac.z) < fac.d * 0.5 - 0.5;
                if (insideX && insideZ) offenders.push(`${tree.id} inside ${fac.id}`);
            }
        }
        expect(offenders).toEqual([]);
    });

    it('reports how many props the city actually places', () => {
        expect(blueprint.props.length).toBeGreaterThan(200);
        expect(blueprint.buildings.length).toBeGreaterThan(10);
    });
});
