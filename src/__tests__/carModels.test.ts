import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import {
    ALL_CAR_MODEL_FILES,
    CAR_MODEL_BY_CLASS,
    CAR_MODEL_BY_VEHICLE_ID,
    animateCarModel,
    carModelUrl,
    instantiateCarModel,
    resolveCarModelUrl,
} from '../vehicles/carModels';

function buildTemplate(): THREE.Group {
    const root = new THREE.Group();
    const paint = new THREE.MeshPhysicalMaterial({ name: 'Paint_Blue', color: '#0000ff' });
    const glass = new THREE.MeshStandardMaterial({ name: 'Glass', color: '#111111' });
    const headlight = new THREE.MeshStandardMaterial({ name: 'LED', color: '#ffffff', emissive: '#ffffff' });
    const taillight = new THREE.MeshStandardMaterial({ name: 'LED_Red', color: '#ff0000', emissive: '#ff0000' });
    const body = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 2), [paint, glass, headlight, taillight]);
    body.name = 'Body';
    root.add(body);
    for (const name of ['Wheel_FL', 'Wheel_FR', 'Wheel_RL', 'Wheel_RR']) {
        const wheel = new THREE.Group();
        wheel.name = name;
        wheel.rotation.set(0, name.endsWith('R') ? Math.PI : 0, 0);
        root.add(wheel);
    }
    const steer = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.02, 4, 8));
    steer.name = 'Steering_Wheel';
    root.add(steer);
    return root;
}

describe('car model catalogue', () => {
    it('maps every car class including police to real Vinish.Dev GLB files on disk', () => {
        expect(Object.keys(CAR_MODEL_BY_CLASS).sort()).toEqual(['drift', 'police', 'sedan', 'sports', 'suv']);
        expect(carModelUrl('sedan')).toMatch(/models\/cars\/executive-sedan\.glb$/);
        expect(carModelUrl('suv')).toMatch(/models\/cars\/luxury-suv\.glb$/);
        expect(carModelUrl('police')).toMatch(/models\/cars\/sport-sedan\.glb$/);
        for (const file of ALL_CAR_MODEL_FILES) {
            expect(existsSync(join(process.cwd(), 'public', 'models', 'cars', file)), `${file} missing`).toBe(true);
        }
    });

    it('resolves distinct Vinish.Dev variants across fleet vehicles and traffic indices', () => {
        expect(resolveCarModelUrl('sedan', { vehicleId: 'meridian-consul-chauffeur' })).toMatch(/luxury-limousine\.glb$/);
        expect(resolveCarModelUrl('suv', { vehicleId: 'car-tech-suv' })).toMatch(/boxy-off-roader\.glb$/);
        expect(resolveCarModelUrl('sedan', { vehicleId: 'service-ev-charger' })).toMatch(/electric-fastback\.glb$/);
        expect(resolveCarModelUrl('sedan', { variantIndex: 4 })).toMatch(/retro-city-car\.glb$/);
        expect(Object.keys(CAR_MODEL_BY_VEHICLE_ID).length).toBeGreaterThanOrEqual(20);
    });

    it('keeps non-car classes (bus, truck, ambulance, motorcycle, bicycle) procedural', () => {
        expect(carModelUrl('bus')).toBeNull();
        expect(carModelUrl('truck')).toBeNull();
        expect(carModelUrl('ambulance')).toBeNull();
        expect(carModelUrl('motorcycle')).toBeNull();
        expect(carModelUrl('bicycle')).toBeNull();
    });
});

describe('instantiateCarModel', () => {
    it('recolours only its own paint and light materials while leaving template and glass untouched', () => {
        const template = buildTemplate();
        const templateMesh = template.getObjectByName('Body') as THREE.Mesh;
        const templatePaint = (templateMesh.material as THREE.Material[])[0];

        const inst = instantiateCarModel(template, new THREE.Color('#ff0000'), 0, true);
        const bodyMesh = inst.root.getObjectByName('Body') as THREE.Mesh;
        const [paint, glass, led, tail] = bodyMesh.material as THREE.Material[];

        expect((paint as THREE.MeshPhysicalMaterial).color.r).toBeGreaterThan(0.9);
        expect(paint).not.toBe(templatePaint);
        expect(glass).toBe((templateMesh.material as THREE.Material[])[1]);
        expect(inst.headlightMats).toContain(led);
        expect(inst.taillightMats).toContain(tail);
        expect(templatePaint.name).toBe('Paint_Blue');
        expect((templatePaint as THREE.MeshPhysicalMaterial).color.b).toBeGreaterThan(0.9);
        expect(inst.ownedMaterials).toContain(paint);
        expect(bodyMesh.castShadow).toBe(true);
    });

    it('finds the four wheels and the steering wheel, and steers only the front pair', () => {
        const inst = instantiateCarModel(buildTemplate(), new THREE.Color('#ffffff'), 0, false);
        expect(inst.wheels.map((w) => w.node.name)).toEqual(['Wheel_FL', 'Wheel_FR', 'Wheel_RL', 'Wheel_RR']);
        expect(inst.wheels.filter((w) => w.steers).map((w) => w.node.name)).toEqual(['Wheel_FL', 'Wheel_FR']);
        expect(inst.steeringWheel).not.toBeNull();
        expect((inst.root.getObjectByName('Body') as THREE.Mesh).castShadow).toBe(false);
    });

    it('rolls wheels and steers the front wheels each frame', () => {
        const inst = instantiateCarModel(buildTemplate(), new THREE.Color('#ffffff'), 0, false);
        animateCarModel(inst, 1.5, 0.4);
        const fl = inst.wheels[0].node;
        const rr = inst.wheels[3].node;
        expect(fl.rotation.x).toBeCloseTo(1.5);
        expect(rr.rotation.x).toBeCloseTo(-1.5);
        expect(fl.rotation.y).toBeCloseTo(0.4);
        expect(rr.rotation.y).toBeCloseTo(Math.PI);
    });
});
