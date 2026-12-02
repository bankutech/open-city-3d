import { describe, expect, it } from 'vitest';
import * as CANNON from 'cannon-es';
import { createPropSim } from '../physics/propSim';
function settle(sim: ReturnType<typeof createPropSim>, seconds: number) {
    for (let i = 0; i < seconds * 60; i++)
        sim.world.step(1 / 60);
}
describe('prop physics world', () => {
    it('builds one sidewalk slab per fully raised block', () => {
        const sim = createPropSim();
        const slabs = sim.world.bodies.filter((b) => b.type === CANNON.Body.STATIC && b.shapes[0] instanceof CANNON.Box && (b.shapes[0] as CANNON.Box).halfExtents.x === 49);
        expect(slabs).toHaveLength(72);
    });
    it('props on a sidewalk rest on top of it, not through it', () => {
        const sim = createPropSim();
        settle(sim, 3);
        expect(sim.crates[0].body.position.y).toBeCloseTo(0.8, 1);
        expect(sim.cones[0].body.position.y).toBeCloseTo(0.625, 1);
    });
    it('a crate dropped on the road rests on the road surface', () => {
        const sim = createPropSim();
        const body = new CANNON.Body({ mass: 14, shape: new CANNON.Box(new CANNON.Vec3(0.6, 0.6, 0.6)), position: new CANNON.Vec3(0, 3, -60) });
        sim.world.addBody(body);
        settle(sim, 6);
        expect(body.position.y).toBeCloseTo(0.6, 1);
    });
    it('a kinematic pusher knocks a prop only when its broadphase box is refreshed', () => {
        const run = (refresh: boolean) => {
            const sim = createPropSim();
            settle(sim, 5);
            const cone = sim.cones[0].body;
            const x0 = cone.position.x;
            cone.wakeUp();
            for (let i = 0; i < 90; i++) {
                sim.playerPusher.position.set(x0 - 2 + (i / 60) * 2.5, 1, cone.position.z);
                sim.playerPusher.velocity.set(2.5, 0, 0);
                if (refresh)
                    sim.playerPusher.aabbNeedsUpdate = true;
                sim.world.step(1 / 60);
            }
            return Math.abs(cone.position.x - x0);
        };
        expect(run(false)).toBeLessThan(0.01);
        expect(run(true)).toBeGreaterThan(0.3);
    });
});
