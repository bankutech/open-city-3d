import * as CANNON from 'cannon-es';
import { BLOCK_COORDS, ROAD_COORDS, SIDEWALK_HEIGHT, SIDEWALK_OUTER, getSurfaceHeight } from '../config/cityLayout';
import { getAllLandmarkColliders, getCityBlueprint } from '../world/cityData';
import { CITY_FACILITIES } from '../config/cityPlacesData';
import { getHeroGlbFacilityFootprint } from '../world/glbFootprints';
export interface DynamicProp {
    kind: 'cone' | 'crate' | 'barrier' | 'ball';
    body: CANNON.Body;
    color: string;
}
export interface PropSim {
    world: CANNON.World;
    playerPusher: CANNON.Body;
    vehiclePusher: CANNON.Body;
    cones: DynamicProp[];
    crates: DynamicProp[];
    barriers: DynamicProp[];
    balls: DynamicProp[];
}
const SLAB_HALF_HEIGHT = SIDEWALK_HEIGHT / 2;
const SPAWN_LIFT = 0.3;
export function createPropSim(): PropSim {
    const world = new CANNON.World({ gravity: new CANNON.Vec3(0, -18.5, 0) });
    world.broadphase = new CANNON.SAPBroadphase(world);
    world.allowSleep = true;
    const defaultMat = new CANNON.Material('default');
    const ballMat = new CANNON.Material('bouncy');
    world.addContactMaterial(new CANNON.ContactMaterial(defaultMat, defaultMat, { friction: 0.45, restitution: 0.25 }));
    world.addContactMaterial(new CANNON.ContactMaterial(defaultMat, ballMat, { friction: 0.25, restitution: 0.78 }));
    const groundBody = new CANNON.Body({ type: CANNON.Body.STATIC, material: defaultMat, shape: new CANNON.Plane() });
    groundBody.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
    world.addBody(groundBody);
    const slabInset = SIDEWALK_OUTER - 1;
    for (const bx of BLOCK_COORDS) {
        for (const bz of BLOCK_COORDS) {
            const corners = [
                getSurfaceHeight(bx - slabInset, bz - slabInset),
                getSurfaceHeight(bx + slabInset, bz - slabInset),
                getSurfaceHeight(bx - slabInset, bz + slabInset),
                getSurfaceHeight(bx + slabInset, bz + slabInset),
            ];
            if (!corners.every((h) => Math.abs(h - SIDEWALK_HEIGHT) < 1e-6))
                continue;
            const slab = new CANNON.Body({
                type: CANNON.Body.STATIC,
                material: defaultMat,
                position: new CANNON.Vec3(bx, SIDEWALK_HEIGHT - SLAB_HALF_HEIGHT, bz),
                shape: new CANNON.Box(new CANNON.Vec3(SIDEWALK_OUTER, SLAB_HALF_HEIGHT, SIDEWALK_OUTER)),
            });
            world.addBody(slab);
        }
    }
    const { buildings } = getCityBlueprint();
    for (const b of buildings) {
        world.addBody(new CANNON.Body({
            type: CANNON.Body.STATIC,
            position: new CANNON.Vec3(b.x, b.h * 0.5, b.z),
            shape: new CANNON.Box(new CANNON.Vec3(b.w * 0.5, b.h * 0.5, b.d * 0.5)),
        }));
    }
    for (const lm of getAllLandmarkColliders()) {
        const w = lm.maxX - lm.minX;
        const d = lm.maxZ - lm.minZ;
        world.addBody(new CANNON.Body({
            type: CANNON.Body.STATIC,
            position: new CANNON.Vec3((lm.minX + lm.maxX) * 0.5, lm.maxY * 0.5, (lm.minZ + lm.maxZ) * 0.5),
            shape: new CANNON.Box(new CANNON.Vec3(w * 0.5, lm.maxY * 0.5, d * 0.5)),
        }));
    }
    for (const fac of CITY_FACILITIES) {
        const glb = getHeroGlbFacilityFootprint(fac);
        if (!glb)
            continue;
        const w = glb.maxX - glb.minX;
        const d = glb.maxZ - glb.minZ;
        world.addBody(new CANNON.Body({
            type: CANNON.Body.STATIC,
            position: new CANNON.Vec3((glb.minX + glb.maxX) * 0.5, glb.maxY * 0.5, (glb.minZ + glb.maxZ) * 0.5),
            shape: new CANNON.Box(new CANNON.Vec3(w * 0.5, glb.maxY * 0.5, d * 0.5)),
        }));
    }
    const playerPusher = new CANNON.Body({
        type: CANNON.Body.KINEMATIC,
        position: new CANNON.Vec3(0, -40, 0),
        shape: new CANNON.Sphere(0.75),
    });
    world.addBody(playerPusher);
    const vehiclePusher = new CANNON.Body({
        type: CANNON.Body.KINEMATIC,
        position: new CANNON.Vec3(0, -40, 0),
        shape: new CANNON.Box(new CANNON.Vec3(1.1, 0.85, 2.3)),
    });
    world.addBody(vehiclePusher);
    const cones: DynamicProp[] = [];
    const crates: DynamicProp[] = [];
    const barriers: DynamicProp[] = [];
    const balls: DynamicProp[] = [];
    const coneCoords: [
        number,
        number
    ][] = [
        [-14, 48], [-10, 48], [14, 48], [18, 48],
        [-48, 56], [-48, 64], [48, 56], [48, 64],
        [-74, -74], [-74, -80], [-74, -86], [-74, -92],
        [-105, -72], [-115, -72], [-125, -72], [-135, -72],
        [-128, 194], [-112, 194], [112, 194], [128, 194],
        [314, -14], [314, 14], [314, -106], [314, -134],
    ];
    for (const [cx, cz] of coneCoords) {
        const body = new CANNON.Body({
            mass: 3.5,
            material: defaultMat,
            position: new CANNON.Vec3(cx, 0.45 + SPAWN_LIFT, cz),
            linearDamping: 0.25,
            angularDamping: 0.35,
            shape: new CANNON.Cylinder(0.18, 0.36, 0.85, 8),
        });
        body.sleepSpeedLimit = 0.2;
        body.sleepTimeLimit = 0.6;
        world.addBody(body);
        cones.push({ kind: 'cone', body, color: '#f97316' });
    }
    const crateCoords: [
        number,
        number,
        number
    ][] = [
        [-82, 0.65, -88], [-82, 1.85, -88], [-84, 0.65, -88],
        [-80, 0.65, -92], [-80, 1.85, -92],
        [82, 0.65, -310], [84, 0.65, -310], [83, 1.85, -310],
        [152, 0.65, -310], [154, 0.65, -310],
        [-32, 0.65, 48], [-34, 0.65, 48],
    ];
    for (const [x, y, z] of crateCoords) {
        const body = new CANNON.Body({
            mass: 14,
            material: defaultMat,
            position: new CANNON.Vec3(x, y + SPAWN_LIFT, z),
            linearDamping: 0.28,
            angularDamping: 0.38,
            shape: new CANNON.Box(new CANNON.Vec3(0.6, 0.6, 0.6)),
        });
        body.sleepSpeedLimit = 0.2;
        body.sleepTimeLimit = 0.6;
        world.addBody(body);
        crates.push({ kind: 'crate', body, color: '#b4834c' });
    }
    const barrierCoords: [
        number,
        number,
        number
    ][] = [
        [-105, 0.55, -72], [-115, 0.55, -72], [-125, 0.55, -72],
        [20, 0.55, 68], [26, 0.55, 68],
        [ROAD_COORDS[4] + 13, 0.55, -60],
    ];
    for (const [x, y, z] of barrierCoords) {
        const body = new CANNON.Body({
            mass: 28,
            material: defaultMat,
            position: new CANNON.Vec3(x, y + SPAWN_LIFT, z),
            linearDamping: 0.35,
            angularDamping: 0.45,
            shape: new CANNON.Box(new CANNON.Vec3(1.4, 0.5, 0.38)),
        });
        body.sleepSpeedLimit = 0.2;
        body.sleepTimeLimit = 0.6;
        world.addBody(body);
        barriers.push({ kind: 'barrier', body, color: '#ea580c' });
    }
    const ballColors = ['#ef4444', '#3b82f6', '#eab308', '#10b981', '#ec4899', '#f97316'];
    for (let i = 0; i < 8; i++) {
        const body = new CANNON.Body({
            mass: 2.2,
            material: ballMat,
            position: new CANNON.Vec3(-220 + i * 62, 1.0, 538 + (i % 2) * 8),
            linearDamping: 0.12,
            angularDamping: 0.15,
            shape: new CANNON.Sphere(0.55),
        });
        body.sleepSpeedLimit = 0.15;
        body.sleepTimeLimit = 0.8;
        world.addBody(body);
        balls.push({ kind: 'ball', body, color: ballColors[i % ballColors.length] });
    }
    return { world, playerPusher, vehiclePusher, cones, crates, barriers, balls };
}
