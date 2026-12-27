import { useMemo } from 'react';
import { PropGltfInstancer, type PropTransform } from '../assets/PropGltfInstancer';

/**
 * Places six verified CC0 1.0 service & emergency vehicle GLBs along curb
 * parking bays and the civic/police showcase pads around Downtown Core.
 * Non-invasive visual layer preserving existing driving/traffic physics.
 */
export function HeroServiceVehicles() {
    const cityBuses = useMemo<PropTransform[]>(() => [
        { x: -16, y: 0.02, z: 54.4, rotY: Math.PI / 2 },
    ], []);

    const deliveryVans = useMemo<PropTransform[]>(() => [
        { x: 22, y: 0.02, z: 54.4, rotY: Math.PI / 2 },
        { x: -72, y: 0.02, z: 86, rotY: 0 },
    ], []);

    const yellowTaxis = useMemo<PropTransform[]>(() => [
        { x: 4, y: 0.02, z: 65.6, rotY: -Math.PI / 2 },
        { x: -24, y: 0.02, z: 65.6, rotY: -Math.PI / 2 },
    ], []);

    const policeCars = useMemo<PropTransform[]>(() => [
        { x: -74, y: 0.02, z: -84, rotY: Math.PI / 2 },
        { x: 16, y: 0.02, z: 65.6, rotY: -Math.PI / 2 },
    ], []);

    const ambulances = useMemo<PropTransform[]>(() => [
        { x: -74, y: 0.02, z: -94, rotY: Math.PI / 2 },
    ], []);

    const fireEngines = useMemo<PropTransform[]>(() => [
        { x: 74, y: 0.02, z: 86, rotY: -Math.PI / 2 },
    ], []);

    return (
        <group name="freecity.hero-service-vehicles">
            <PropGltfInstancer
                name="freecity.vehicles.city-bus"
                url="/models/vehicles/city_bus.glb"
                targetHeight={3.15}
                instances={cityBuses}
            />
            <PropGltfInstancer
                name="freecity.vehicles.delivery-van"
                url="/models/vehicles/delivery_van.glb"
                targetHeight={2.35}
                instances={deliveryVans}
            />
            <PropGltfInstancer
                name="freecity.vehicles.yellow-taxi"
                url="/models/vehicles/yellow_taxi.glb"
                targetHeight={1.52}
                instances={yellowTaxis}
            />
            <PropGltfInstancer
                name="freecity.vehicles.police-car"
                url="/models/vehicles/police_car.glb"
                targetHeight={1.58}
                instances={policeCars}
            />
            <PropGltfInstancer
                name="freecity.vehicles.ambulance"
                url="/models/vehicles/ambulance.glb"
                targetHeight={2.65}
                instances={ambulances}
            />
            <PropGltfInstancer
                name="freecity.vehicles.fire-engine"
                url="/models/vehicles/fire_engine.glb"
                targetHeight={3.2}
                instances={fireEngines}
            />
        </group>
    );
}
