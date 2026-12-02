import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
vi.mock('zustand', async (importOriginal) => {
    const actual = await importOriginal<typeof import('zustand')>();
    return {
        ...actual,
        create: ((...args: unknown[]) => {
            const created = (actual.create as (...a: unknown[]) => unknown)(...args);
            if (typeof created === 'function' && !('getState' in created)) {
                return (fn: unknown) => {
                    const store = (created as (f: unknown) => ((s?: (st: unknown) => unknown) => unknown) & {
                        getState: () => unknown;
                    })(fn);
                    const hook = (sel?: (st: unknown) => unknown) => typeof sel === 'function' ? sel(store.getState()) : store.getState();
                    return Object.assign(hook, store);
                };
            }
            const store = created as ((s?: (st: unknown) => unknown) => unknown) & {
                getState: () => unknown;
            };
            const hook = (sel?: (st: unknown) => unknown) => typeof sel === 'function' ? sel(store.getState()) : store.getState();
            return Object.assign(hook, store);
        }) as typeof actual.create,
    };
});
import { BUILDING_DESTINATIONS } from '../config/destinations';
import { DREAM_HOUSE_AWARDS, DREAM_HOUSE_CERTIFICATIONS, DREAM_HOUSE_FOOTPRINT, DREAM_HOUSE_PROJECTS, DREAM_HOUSE_ROOMS, SKILL_TROPHIES, TROPHY_TIERS, } from '../config/dreamHouseData';
import { useGameStore } from '../store/useGameStore';
import { SKYWATCH_CLIMB_Z, SKYWATCH_CORE_COLLISION_RADIUS, SKYWATCH_DECK_SAFE_RADIUS, SKYWATCH_DECK_Y, SKYWATCH_TOWER_POS, clampHelicopterAirspace, clampTowerDeckPos, liveHelicopterPose, } from '../vehicles/liveMotion';
import { DREAM_HOUSE_FLOOR_LIST, DREAM_HOUSE_MAX_FLOOR, getAllFloorDirectories, getDreamHouseFloorMeta, } from '../config/buildingFloors';
import { ARCHITECTURAL_STANDARDS, isWithinRange } from '../interiors/realWorldDimensions';
import { DreamHouseInspector } from '../ui/DreamHouseInspector';
import { getBuildingSeats } from '../utils/seating';
describe('Personal Developer Dream House data, trophies, rooms, and inspector', () => {
    afterEach(() => {
        useGameStore.setState({
            activeExhibit: null,
            skillLevelOverrides: {},
            personalHqFloor: 1,
            interiorWaypoint: null,
            activeInteriorId: null,
            helicopterActive: false,
            towerClimbMode: 'none',
            towerAltitude: 0,
            touchClimb: 0,
        });
    });
    it('registers all 27 verified tech skills across the 4 dedicated skill rooms', () => {
        const names = new Set(SKILL_TROPHIES.map((s) => s.name));
        expect(SKILL_TROPHIES).toHaveLength(27);
        for (const req of [
            'Python', 'C', 'C++', 'JavaScript', 'TypeScript', 'SQL', 'HTML', 'CSS',
            'React', 'Next.js', 'Node.js', 'Express.js', 'Tailwind CSS', 'Vite',
            'Google Gemini API', 'LLM & Generative AI', 'Pandas', 'NumPy', 'ML Fundamentals',
            'MySQL', 'SQLite', 'REST APIs', 'JWT Auth', 'Git', 'GitHub Actions', 'Vercel', 'Render',
        ]) {
            expect(names.has(req)).toBe(true);
        }
        const rooms = new Set(SKILL_TROPHIES.map((s) => s.room));
        expect(rooms).toEqual(new Set(['programming', 'web', 'ai-ml', 'backend']));
    });
    it('defines 4 distinct trophy cup tiers with non-inflated initial defaults and live overrides', () => {
        expect(TROPHY_TIERS[1].title).toBe('Level 1 · Bronze Cup');
        expect(TROPHY_TIERS[2].title).toBe('Level 2 · Silver Cup');
        expect(TROPHY_TIERS[3].title).toBe('Level 3 · Gold Cup');
        expect(TROPHY_TIERS[4].title).toBe('Level 4 · Platinum Cup');
        expect(SKILL_TROPHIES.every((s) => s.level >= 1 && s.level <= 3)).toBe(true);
        useGameStore.getState().setSkillLevelOverride('skill-python', 4);
        expect(useGameStore.getState().skillLevelOverrides['skill-python']).toBe(4);
    });
    it('includes the 5 real projects, 3 real awards, and strictly the 3 verified certifications', () => {
        expect(DREAM_HOUSE_PROJECTS.map((p) => p.title)).toEqual([
            'Bodha AI',
            'ClauseGuard',
            'AI Memory Assistant',
            'Moodwave',
            'ResearcX',
        ]);
        expect(DREAM_HOUSE_AWARDS.map((a) => a.title)).toEqual([
            'ACM-W Make-A-Thon 3.0',
            'Elite Hack 1.0',
            'Digisys Innosol Technical Hackathon',
        ]);
        expect(DREAM_HOUSE_CERTIFICATIONS.map((c) => c.title)).toEqual([
            'Oracle Cloud Infrastructure 2025 Certified AI Foundations Associate',
            'Python Certification',
            'Full-Stack Web Development Course',
        ]);
    });
    it('keeps all Dream House exhibits inside bounds with collision-free spacing and reachable seats', () => {
        const floor1Exhibits = [
            ...DREAM_HOUSE_PROJECTS.map((p) => ({ id: p.id, pos: p.position })),
            ...DREAM_HOUSE_AWARDS.map((a) => ({ id: a.id, pos: a.position })),
            ...DREAM_HOUSE_CERTIFICATIONS.map((c) => ({ id: c.id, pos: c.position })),
        ];
        for (let i = 0; i < floor1Exhibits.length; i++) {
            const a = floor1Exhibits[i];
            expect(Math.abs(a.pos[0])).toBeLessThan(DREAM_HOUSE_FOOTPRINT.halfW - 1.5);
            expect(Math.abs(a.pos[2])).toBeLessThan(DREAM_HOUSE_FOOTPRINT.halfD - 1.5);
            for (let j = i + 1; j < floor1Exhibits.length; j++) {
                const b = floor1Exhibits[j];
                expect(Math.hypot(a.pos[0] - b.pos[0], a.pos[2] - b.pos[2])).toBeGreaterThanOrEqual(3.2);
            }
        }
        for (let i = 0; i < SKILL_TROPHIES.length; i++) {
            const a = SKILL_TROPHIES[i];
            expect(Math.abs(a.position[0])).toBeLessThan(DREAM_HOUSE_FOOTPRINT.halfW - 1.5);
            expect(Math.abs(a.position[2])).toBeLessThan(DREAM_HOUSE_FOOTPRINT.halfD - 1.5);
            for (let j = i + 1; j < SKILL_TROPHIES.length; j++) {
                const b = SKILL_TROPHIES[j];
                expect(Math.hypot(a.position[0] - b.position[0], a.position[2] - b.position[2])).toBeGreaterThanOrEqual(3.0);
            }
        }
        expect(DREAM_HOUSE_ROOMS).toHaveLength(9);
        expect(getBuildingSeats('personal-hq', 1).length).toBeGreaterThanOrEqual(4);
        expect(getBuildingSeats('personal-hq', 25).length).toBeGreaterThanOrEqual(4);
        expect(getBuildingSeats('personal-hq', 30).length).toBeGreaterThanOrEqual(4);
        const hq = BUILDING_DESTINATIONS.find((d) => d.id === 'personal-hq')!;
        expect(hq.position).toEqual([0, 0, 0]);
        expect(hq.entranceOffset).toEqual([0, 44]);
    });
    it('renders DreamHouseInspector cleanly for skills, projects, awards, and certs', () => {
        useGameStore.setState({
            activeExhibit: { kind: 'skill', id: 'skill-python' },
            skillLevelOverrides: { 'skill-python': 4 },
        });
        const skillHtml = renderToStaticMarkup(<DreamHouseInspector />);
        expect(skillHtml).toContain('Python');
        expect(skillHtml).toContain('Level 4 · Platinum Cup');
        expect(skillHtml).toContain('86%');
        expect(skillHtml).toContain('Configure 3D Trophy Cup Tier');
        useGameStore.setState({ activeExhibit: { kind: 'project', id: 'researcx' } });
        const projHtml = renderToStaticMarkup(<DreamHouseInspector />);
        expect(projHtml).toContain('ResearcX');
        expect(projHtml).toContain('Scientific Research Intelligence');
        useGameStore.setState({ activeExhibit: { kind: 'award', id: 'award-makeathon' } });
        const awardHtml = renderToStaticMarkup(<DreamHouseInspector />);
        expect(awardHtml).toContain('ACM-W Make-A-Thon 3.0');
        expect(awardHtml).toContain('1st Prize');
        useGameStore.setState({ activeExhibit: { kind: 'cert', id: 'cert-oci-ai' } });
        const certHtml = renderToStaticMarkup(<DreamHouseInspector />);
        expect(certHtml).toContain('Oracle Cloud Infrastructure 2025 Certified AI Foundations Associate');
    });
    it('supports rooftop Dream House helicopter takeoff, airspace bounds, and safe Sky Terrace landing', () => {
        const [, roofFloorY] = clampHelicopterAirspace(0, 10, 0, 0.2);
        expect(roofFloorY).toBeGreaterThanOrEqual(38);
        const [, groundY] = clampHelicopterAirspace(240, -5, 474, 0.16);
        expect(groundY).toBeCloseTo(0.58, 1);
        useGameStore.getState().enterBuilding('personal-hq');
        useGameStore.getState().launchHelicopterFromDreamHouse();
        expect(useGameStore.getState().activeInteriorId).toBeNull();
        expect(useGameStore.getState().helicopterActive).toBe(true);
        expect(liveHelicopterPose.origin).toBe('dreamhouse');
        expect(liveHelicopterPose.y).toBeGreaterThanOrEqual(38);
        useGameStore.getState().landHelicopterAtDreamHouse();
        expect(useGameStore.getState().helicopterActive).toBe(false);
        expect(useGameStore.getState().activeInteriorId).toBe('personal-hq');
        expect(useGameStore.getState().personalHqFloor).toBe(30);
        expect(liveHelicopterPose.origin).toBe('bayview');
    });
    it('enforces Skywatch Tower 140m deck bounds, center spire clearance, and ladder climb transitions', () => {
        const [ix, iz] = clampTowerDeckPos(SKYWATCH_TOWER_POS[0] + 0.2, SKYWATCH_TOWER_POS[2] + 0.2);
        expect(Math.hypot(ix - SKYWATCH_TOWER_POS[0], iz - SKYWATCH_TOWER_POS[2])).toBeCloseTo(SKYWATCH_CORE_COLLISION_RADIUS, 4);
        const [ox, oz] = clampTowerDeckPos(SKYWATCH_TOWER_POS[0] + 20, SKYWATCH_TOWER_POS[2] - 20);
        expect(Math.hypot(ox - SKYWATCH_TOWER_POS[0], oz - SKYWATCH_TOWER_POS[2])).toBeCloseTo(SKYWATCH_DECK_SAFE_RADIUS, 4);
        const [hx, , hz] = clampHelicopterAirspace(SKYWATCH_TOWER_POS[0] + 2, 120, SKYWATCH_TOWER_POS[2] + 2, 0.16);
        expect(Math.hypot(hx - SKYWATCH_TOWER_POS[0], hz - SKYWATCH_TOWER_POS[2])).toBeGreaterThanOrEqual(11.4);
        expect(SKYWATCH_CLIMB_Z).toBeLessThan(SKYWATCH_TOWER_POS[2] - 8.5);
        expect(SKYWATCH_DECK_Y).toBe(140);
        useGameStore.getState().setTowerClimb('climbing', 72);
        expect(useGameStore.getState().towerClimbMode).toBe('climbing');
        expect(useGameStore.getState().towerAltitude).toBe(72);
        useGameStore.getState().setTowerClimb('deck', SKYWATCH_DECK_Y);
        expect(useGameStore.getState().towerClimbMode).toBe('deck');
        expect(useGameStore.getState().towerAltitude).toBe(140);
    });
    it('serves every floor 1 to 144 in Dream House lift, provides real per-building floor lists, and enforces Section 5 real-world dimensions', () => {
        expect(DREAM_HOUSE_MAX_FLOOR).toBe(144);
        expect(DREAM_HOUSE_FLOOR_LIST).toHaveLength(144);
        expect(DREAM_HOUSE_FLOOR_LIST[0]).toBe(1);
        expect(DREAM_HOUSE_FLOOR_LIST[143]).toBe(144);
        for (const sampleFloor of [1, 2, 17, 25, 30, 88, 120, 144]) {
            const meta = getDreamHouseFloorMeta(sampleFloor);
            expect(meta.floor).toBe(sampleFloor);
            expect(getBuildingSeats('personal-hq', sampleFloor).length).toBeGreaterThanOrEqual(3);
            useGameStore.getState().setPersonalHqFloor(sampleFloor);
            expect(useGameStore.getState().personalHqFloor).toBe(sampleFloor);
        }
        const dirs = getAllFloorDirectories();
        expect(dirs.get('office--480--240')?.floors.length).toBe(22);
        expect(dirs.get('hotel-480--480')?.floors.length).toBe(9);
        expect(dirs.get('fac-goldcrest-hotel')?.floors.length).toBe(20);
        expect(dirs.get('hospital--480--480')?.floors.length).toBe(4);
        for (const [id, d] of dirs) {
            expect(d.floors[0], `${id} ground exit floor`).toBe(1);
        }
        expect(isWithinRange(ARCHITECTURAL_STANDARDS.internalDoor.width, 0.8, 0.9)).toBe(true);
        expect(isWithinRange(ARCHITECTURAL_STANDARDS.internalDoor.height, 2.0, 2.1)).toBe(true);
        expect(isWithinRange(ARCHITECTURAL_STANDARDS.mainEntranceDoor.width, 1.0, 1.2)).toBe(true);
        expect(ARCHITECTURAL_STANDARDS.corridor.width).toBeGreaterThanOrEqual(1.2);
        expect(isWithinRange(ARCHITECTURAL_STANDARDS.stair.rise, 0.15, 0.19)).toBe(true);
        expect(isWithinRange(ARCHITECTURAL_STANDARDS.stair.tread, 0.25, 0.28)).toBe(true);
        expect(ARCHITECTURAL_STANDARDS.stair.handrailHeight).toBe(0.9);
        expect(isWithinRange(ARCHITECTURAL_STANDARDS.desk.width, 1.2, 1.6)).toBe(true);
        expect(isWithinRange(ARCHITECTURAL_STANDARDS.doubleBed.width, 1.4, 1.6)).toBe(true);
        expect(isWithinRange(ARCHITECTURAL_STANDARDS.doubleBed.length, 1.9, 2.0)).toBe(true);
        expect(isWithinRange(ARCHITECTURAL_STANDARDS.parkingBay.width, 2.4, 2.5)).toBe(true);
        expect(isWithinRange(ARCHITECTURAL_STANDARDS.parkingBay.length, 4.8, 5.0)).toBe(true);
    });
});
