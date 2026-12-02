import { describe, expect, it } from 'vitest';
import { CIVIC_LOTS, type CivicLot } from '../config/civicLots';
import { civicLotColliderBoxes, type LotBox } from '../world/civicCollisionBoxes';

const inside = (boxes: LotBox[], x: number, z: number, y = 1) =>
    boxes.some((b) => x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ && y <= b.maxY);

const lot = (id: string): CivicLot => CIVIC_LOTS.find((l) => l.id === id)!;

describe.each([
    ['police-station--360--480', 'Central Police Station'],
    ['fire-station--240--480', 'Station 4 Fire House'],
] as const)('%s: collision follows the building, not the lot', (id, _name) => {
    const l = lot(id);
    const boxes = civicLotColliderBoxes(l);
    const local = (x: number, z: number): [number, number] => [l.blockX + x, l.blockZ + z];

    it('uses more than one volume and never the whole lot footprint', () => {
        expect(boxes.length).toBeGreaterThan(1);
        const footprintArea = l.width * l.depth;
        const boxArea = boxes.reduce((a, b) => a + (b.maxX - b.minX) * (b.maxZ - b.minZ), 0);
        expect(boxArea).toBeLessThan(footprintArea * 0.9);
    });

    it('is solid where the building stands', () => {
        const [cx, cz] = local(0, 0);
        expect(inside(boxes, cx, cz)).toBe(true);
    });

    it.each([
        ['west side yard', -27, 0],
        ['east side yard', 27, -14],
        ['back of the lot', 0, 16],
        ['north-west corner of the lot', -27, -16],
    ] as const)('leaves the %s free', (_name, x, z) => {
        const [px, pz] = local(x, z);
        expect(inside(boxes, px, pz)).toBe(false);
    });

    it('keeps the entrance approach outside the collision volume', () => {
        const [dx, dz] = local(0, -19);
        expect(inside(boxes, dx, dz)).toBe(false);
    });
});

describe('other civic lots keep their full footprint', () => {
    it('returns the full lot for a lot without measured massing', () => {
        const other = CIVIC_LOTS.find((l) => l.id !== 'police-station--360--480' && l.id !== 'fire-station--240--480')!;
        const boxes = civicLotColliderBoxes(other);
        expect(boxes).toHaveLength(1);
        expect(boxes[0].maxX - boxes[0].minX).toBeCloseTo(other.width, 5);
        expect((boxes[0].minX + boxes[0].maxX) / 2).toBeCloseTo(other.blockX, 5);
        expect((boxes[0].minZ + boxes[0].maxZ) / 2).toBeCloseTo(other.blockZ, 5);
    });
});
