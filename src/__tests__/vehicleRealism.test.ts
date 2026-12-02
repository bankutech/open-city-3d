import { describe, expect, it } from 'vitest';
import { VEHICLE_STATS, stepLongitudinalSpeed } from '../vehicles/vehicleDynamics';
import { INITIAL_PARKED_VEHICLES, getSurfaceHeight, HIGHWAY_Z, type VehicleClass, } from '../config/cityLayout';
import { resolveWorldMovement } from '../physics/cityCollision';
const DT = 1 / 120;
const KMH = (kmh: number) => kmh / 3.6;
function timeToSpeed(cls: VehicleClass, targetMs: number) {
    const st = VEHICLE_STATS[cls];
    let v = 0;
    let t = 0;
    while (v < targetMs && t < 120) {
        v = stepLongitudinalSpeed(st, { speed: v, throttle: 1, handbrake: false, topSpeedLimit: st.maxSpeed, boostAccel: 1, dt: DT });
        t += DT;
    }
    return v >= targetMs ? t : Infinity;
}
function brakingDistance(cls: VehicleClass, startMs: number) {
    const st = VEHICLE_STATS[cls];
    let v = startMs;
    let d = 0;
    let t = 0;
    while (v > 0 && t < 120) {
        const next = stepLongitudinalSpeed(st, { speed: v, throttle: -1, handbrake: false, topSpeedLimit: st.maxSpeed, boostAccel: 1, dt: DT });
        d += ((v + next) / 2) * DT;
        v = next;
        t += DT;
    }
    return d;
}
describe('vehicle acceleration matches real-world 0-100 km/h times', () => {
    it('family sedan takes roughly 8 to 11 s', () => {
        const t = timeToSpeed('sedan', KMH(100));
        expect(t).toBeGreaterThan(8);
        expect(t).toBeLessThan(11);
    });
    it('sports car takes roughly 3.8 to 5.5 s', () => {
        const t = timeToSpeed('sports', KMH(100));
        expect(t).toBeGreaterThan(3.8);
        expect(t).toBeLessThan(5.5);
    });
    it('superbike takes roughly 2.5 to 4 s', () => {
        const t = timeToSpeed('motorcycle', KMH(100));
        expect(t).toBeGreaterThan(2.5);
        expect(t).toBeLessThan(4);
    });
    it('bus and truck are much slower than cars (over 20 s to 100 km/h, or never)', () => {
        expect(timeToSpeed('bus', KMH(100))).toBeGreaterThan(20);
        expect(timeToSpeed('truck', KMH(100))).toBeGreaterThan(20);
    });
});
describe('top speeds stay within real-world limits', () => {
    it('no car exceeds 220 km/h and a bicycle stays under 35 km/h', () => {
        for (const cls of Object.keys(VEHICLE_STATS) as VehicleClass[]) {
            expect(VEHICLE_STATS[cls].maxSpeed).toBeLessThanOrEqual(KMH(220));
        }
        expect(VEHICLE_STATS.bicycle.maxSpeed).toBeLessThanOrEqual(KMH(35));
    });
    it('buses and trucks are governed to 90 km/h or less', () => {
        expect(VEHICLE_STATS.bus.maxSpeed).toBeLessThanOrEqual(KMH(90));
        expect(VEHICLE_STATS.truck.maxSpeed).toBeLessThanOrEqual(KMH(90));
    });
    it('no vehicle reaches its top speed beyond the limit at full throttle', () => {
        const st = VEHICLE_STATS.sedan;
        let v = 0;
        for (let i = 0; i < 120 * 60; i++) {
            v = stepLongitudinalSpeed(st, { speed: v, throttle: 1, handbrake: false, topSpeedLimit: st.maxSpeed, boostAccel: 1, dt: DT });
        }
        expect(v).toBeLessThanOrEqual(st.maxSpeed + 1e-9);
        expect(v).toBeGreaterThan(st.maxSpeed * 0.95);
    });
});
describe('braking is physically plausible', () => {
    it('sedan from 100 km/h stops in about 40 to 50 m', () => {
        const d = brakingDistance('sedan', KMH(100));
        expect(d).toBeGreaterThan(40);
        expect(d).toBeLessThan(50);
    });
    it('braking from forward speed never jumps past zero within one step', () => {
        const st = VEHICLE_STATS.sports;
        let v = KMH(60);
        let reachedZero = false;
        for (let i = 0; i < 600; i++) {
            const next = stepLongitudinalSpeed(st, { speed: v, throttle: -1, handbrake: false, topSpeedLimit: st.maxSpeed, boostAccel: 1, dt: DT });
            if (v > 0)
                expect(next).toBeGreaterThanOrEqual(0);
            if (next === 0)
                reachedZero = true;
            v = next;
        }
        expect(reachedZero).toBe(true);
    });
});
describe('coasting and reverse', () => {
    it('coasting at 30 m/s loses about 0.4 m/s² (rolling plus aero drag), not an exponential crash', () => {
        const st = VEHICLE_STATS.sedan;
        const next = stepLongitudinalSpeed(st, { speed: 30, throttle: 0, handbrake: false, topSpeedLimit: st.maxSpeed, boostAccel: 1, dt: 1 });
        const decel = 30 - next;
        expect(decel).toBeGreaterThan(0.3);
        expect(decel).toBeLessThan(0.6);
    });
    it('reverse is capped at the class reverse maximum', () => {
        const st = VEHICLE_STATS.sedan;
        let v = 0;
        for (let i = 0; i < 2000; i++) {
            v = stepLongitudinalSpeed(st, { speed: v, throttle: -1, handbrake: false, topSpeedLimit: st.maxSpeed, boostAccel: 1, dt: DT });
        }
        expect(v).toBeCloseTo(-st.reverseMax, 6);
    });
    it('handbrake brings a moving car to a stop in finite time', () => {
        const st = VEHICLE_STATS.sedan;
        let v = KMH(80);
        let t = 0;
        while (v > 0 && t < 60) {
            v = stepLongitudinalSpeed(st, { speed: v, throttle: 0, handbrake: true, topSpeedLimit: st.maxSpeed, boostAccel: 1, dt: DT });
            t += DT;
        }
        expect(v).toBe(0);
        expect(t).toBeLessThan(20);
    });
});
describe('parked vehicles & highway surface alignment', () => {
    it('every initial parked vehicle sits clear of building colliders and on valid surface height', () => {
        for (const v of INITIAL_PARKED_VEHICLES) {
            const [rx, rz, collided] = resolveWorldMovement(v.position[0], v.position[2], 1.5, v.position[1]);
            expect(collided, `${v.id} overlaps world collider`).toBe(false);
            expect(Math.hypot(rx - v.position[0], rz - v.position[2])).toBeLessThan(0.01);
            expect(Math.abs(getSurfaceHeight(v.position[0], v.position[2], v.position[1]) - v.position[1])).toBeLessThan(0.15);
        }
    });
    it('expressway ramp and bridge height stays continuous along HIGHWAY_Z without floating over gaps', () => {
        expect(getSurfaceHeight(0, HIGHWAY_Z, 8.8)).toBeCloseTo(8.8, 2);
        expect(getSurfaceHeight(545, HIGHWAY_Z, 2.2)).toBeCloseTo(0.04, 2);
        expect(getSurfaceHeight(578, HIGHWAY_Z, 2.2)).toBeCloseTo(1.12, 1);
        expect(getSurfaceHeight(759, HIGHWAY_Z, 2.2)).toBeCloseTo(2.2, 2);
    });
});
