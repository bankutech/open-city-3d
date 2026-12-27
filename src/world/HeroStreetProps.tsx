import { useMemo } from 'react';
import { SIDEWALK_HEIGHT } from '../config/cityLayout';
import { PropGltfInstancer, type PropTransform } from '../assets/PropGltfInstancer';

/**
 * Hero CC0 street furniture along Plaza Grand Blvd (Sagnik's Dream House &
 * downtown promenade): real PBR benches, steel bollards, concrete planters,
 * and recycling bins using GPU instancing with Meshopt/KTX2 decoding.
 */
export function HeroStreetProps() {
    const benches = useMemo<PropTransform[]>(() => [
        { x: -16, y: SIDEWALK_HEIGHT, z: 50.5, rotY: Math.PI },
        { x: -4, y: SIDEWALK_HEIGHT, z: 50.5, rotY: Math.PI },
        { x: 18, y: SIDEWALK_HEIGHT, z: 50.5, rotY: Math.PI },
        { x: 28, y: SIDEWALK_HEIGHT, z: 50.5, rotY: Math.PI },
        { x: -14, y: SIDEWALK_HEIGHT, z: 69.5, rotY: 0 },
        { x: 14, y: SIDEWALK_HEIGHT, z: 69.5, rotY: 0 },
    ], []);

    const bollards = useMemo<PropTransform[]>(() => {
        const list: PropTransform[] = [];
        for (const x of [-24, -19, -14, -9, 9, 14, 19, 24, 29]) {
            list.push({ x, y: SIDEWALK_HEIGHT, z: 52.0 });
        }
        for (const x of [-22, -16, -10, 10, 16, 22]) {
            list.push({ x, y: SIDEWALK_HEIGHT, z: 68.0 });
        }
        return list;
    }, []);

    const planters = useMemo<PropTransform[]>(() => [
        { x: -20.5, y: SIDEWALK_HEIGHT, z: 49.4 },
        { x: 10.5, y: SIDEWALK_HEIGHT, z: 49.4 },
        { x: 24.5, y: SIDEWALK_HEIGHT, z: 49.4 },
        { x: -18, y: SIDEWALK_HEIGHT, z: 70.6 },
        { x: 18, y: SIDEWALK_HEIGHT, z: 70.6 },
    ], []);

    const bins = useMemo<PropTransform[]>(() => [
        { x: -11, y: SIDEWALK_HEIGHT, z: 51.0, rotY: Math.PI },
        { x: 15, y: SIDEWALK_HEIGHT, z: 51.0, rotY: Math.PI },
        { x: -9, y: SIDEWALK_HEIGHT, z: 69.0, rotY: 0 },
        { x: 21, y: SIDEWALK_HEIGHT, z: 69.0, rotY: 0 },
    ], []);

    const atmKiosks = useMemo<PropTransform[]>(() => [
        { x: -25, y: SIDEWALK_HEIGHT, z: 46.5, rotY: 0 },
        { x: 32, y: SIDEWALK_HEIGHT, z: 46.5, rotY: 0 },
    ], []);

    const streetLamps = useMemo<PropTransform[]>(() => [
        { x: -26, y: SIDEWALK_HEIGHT, z: 51.6, rotY: Math.PI },
        { x: 0, y: SIDEWALK_HEIGHT, z: 51.6, rotY: Math.PI },
        { x: 26, y: SIDEWALK_HEIGHT, z: 51.6, rotY: Math.PI },
        { x: -26, y: SIDEWALK_HEIGHT, z: 68.4, rotY: 0 },
        { x: 0, y: SIDEWALK_HEIGHT, z: 68.4, rotY: 0 },
        { x: 26, y: SIDEWALK_HEIGHT, z: 68.4, rotY: 0 },
    ], []);

    // Placed at West/East Meridian Ave intersection approaches (x = ±60)
    const trafficLights = useMemo<PropTransform[]>(() => [
        { x: -49.2, y: SIDEWALK_HEIGHT, z: 52.1, rotY: Math.PI / 2 },
        { x: 49.2, y: SIDEWALK_HEIGHT, z: 67.9, rotY: -Math.PI / 2 },
    ], []);

    const walkSignals = useMemo<PropTransform[]>(() => [
        { x: -48.0, y: SIDEWALK_HEIGHT, z: 52.2, rotY: 0 },
        { x: 48.0, y: SIDEWALK_HEIGHT, z: 67.8, rotY: Math.PI },
    ], []);

    const fireHydrants = useMemo<PropTransform[]>(() => [
        { x: -29.5, y: SIDEWALK_HEIGHT, z: 51.6, rotY: Math.PI },
        { x: 29.5, y: SIDEWALK_HEIGHT, z: 68.4, rotY: 0 },
    ], []);

    const stopSigns = useMemo<PropTransform[]>(() => [
        { x: -46.8, y: SIDEWALK_HEIGHT, z: 51.7, rotY: Math.PI },
        { x: 46.8, y: SIDEWALK_HEIGHT, z: 68.3, rotY: 0 },
    ], []);

    const speedLimitSigns = useMemo<PropTransform[]>(() => [
        { x: -12, y: SIDEWALK_HEIGHT, z: 51.7, rotY: Math.PI },
        { x: 12, y: SIDEWALK_HEIGHT, z: 68.3, rotY: 0 },
    ], []);

    const junctionCabinets = useMemo<PropTransform[]>(() => [
        { x: -44.5, y: SIDEWALK_HEIGHT, z: 49.4, rotY: 0 },
        { x: 44.5, y: SIDEWALK_HEIGHT, z: 70.6, rotY: Math.PI },
    ], []);

    // Centered between bollards so nothing clips or overlaps
    const parkingMeters = useMemo<PropTransform[]>(() => [
        { x: -21.5, y: SIDEWALK_HEIGHT, z: 52.1, rotY: Math.PI },
        { x: -11.5, y: SIDEWALK_HEIGHT, z: 52.1, rotY: Math.PI },
        { x: 11.5, y: SIDEWALK_HEIGHT, z: 52.1, rotY: Math.PI },
        { x: 21.5, y: SIDEWALK_HEIGHT, z: 52.1, rotY: Math.PI },
    ], []);

    const roadBarriers = useMemo<PropTransform[]>(() => [
        { x: -40.5, y: 0.02, z: 53.6, rotY: 0 },
        { x: -37.5, y: 0.02, z: 53.6, rotY: 0 },
        { x: 37.5, y: 0.02, z: 66.4, rotY: Math.PI },
    ], []);

    // Seated cleanly along inner sidewalk promenade edges (clear of walkers & planters)
    const hedges = useMemo<PropTransform[]>(() => [
        { x: -23.5, y: SIDEWALK_HEIGHT, z: 49.3, rotY: 0 },
        { x: -16.5, y: SIDEWALK_HEIGHT, z: 49.3, rotY: 0 },
        { x: 16.5, y: SIDEWALK_HEIGHT, z: 49.3, rotY: 0 },
        { x: 21.0, y: SIDEWALK_HEIGHT, z: 49.3, rotY: 0 },
        { x: -21.5, y: SIDEWALK_HEIGHT, z: 70.7, rotY: 0 },
        { x: 21.5, y: SIDEWALK_HEIGHT, z: 70.7, rotY: 0 },
    ], []);

    const shrubs = useMemo<PropTransform[]>(() => [
        { x: -28.0, y: SIDEWALK_HEIGHT, z: 49.3, scale: 1.0 },
        { x: -13.0, y: SIDEWALK_HEIGHT, z: 49.3, scale: 0.88 },
        { x: 13.5, y: SIDEWALK_HEIGHT, z: 49.3, scale: 0.92 },
        { x: 28.0, y: SIDEWALK_HEIGHT, z: 49.3, scale: 1.05 },
        { x: -25.0, y: SIDEWALK_HEIGHT, z: 70.7, scale: 0.95 },
        { x: 25.0, y: SIDEWALK_HEIGHT, z: 70.7, scale: 1.0 },
    ], []);

    // Poly Haven CC0 reusable props exported from FreeCity_Meridian_HighStreet_PHOTOREAL.blend
    const phCoffeeCarts = useMemo<PropTransform[]>(() => [
        { x: -18.5, y: SIDEWALK_HEIGHT, z: 45.2, rotY: 0 },
    ], []);

    const phCafeTables = useMemo<PropTransform[]>(() => [
        { x: -15.5, y: SIDEWALK_HEIGHT, z: 45.0, rotY: 0.15 },
        { x: -21.5, y: SIDEWALK_HEIGHT, z: 45.0, rotY: -0.1 },
    ], []);

    const phPlanterBoxes = useMemo<PropTransform[]>(() => [
        { x: -4.0, y: SIDEWALK_HEIGHT, z: 45.4, rotY: 0 },
        { x: 6.0, y: SIDEWALK_HEIGHT, z: 45.4, rotY: 0 },
    ], []);

    return (
        <group name="freecity.hero-street-props">
            <PropGltfInstancer
                name="freecity.props.benches"
                url="/models/props/street_bench.glb"
                targetHeight={0.86}
                instances={benches}
            />
            <PropGltfInstancer
                name="freecity.props.bollards"
                url="/models/props/street_bollard.glb"
                targetHeight={0.92}
                instances={bollards}
            />
            <PropGltfInstancer
                name="freecity.props.planters"
                url="/models/props/concrete_planter.glb"
                targetHeight={0.82}
                instances={planters}
            />
            <PropGltfInstancer
                name="freecity.props.bins"
                url="/models/props/street_bin.glb"
                targetHeight={1.02}
                instances={bins}
            />
            <PropGltfInstancer
                name="freecity.props.atm-kiosks"
                url="/models/buildings/atm_kiosk.glb"
                targetHeight={2.85}
                instances={atmKiosks}
            />
            <PropGltfInstancer
                name="freecity.props.street-lamps"
                url="/models/props/street_lamp_cc0.glb"
                targetHeight={6.4}
                instances={streetLamps}
            />
            <PropGltfInstancer
                name="freecity.props.traffic-lights"
                url="/models/props/traffic_light.glb"
                targetHeight={5.6}
                instances={trafficLights}
            />
            <PropGltfInstancer
                name="freecity.props.walk-signals"
                url="/models/props/walk_signal.glb"
                targetHeight={3.2}
                instances={walkSignals}
            />
            <PropGltfInstancer
                name="freecity.props.fire-hydrants"
                url="/models/props/fire_hydrant.glb"
                targetHeight={0.82}
                instances={fireHydrants}
            />
            <PropGltfInstancer
                name="freecity.props.stop-signs"
                url="/models/props/stop_sign.glb"
                targetHeight={2.5}
                instances={stopSigns}
            />
            <PropGltfInstancer
                name="freecity.props.speed-limit-signs"
                url="/models/props/speed_limit_sign.glb"
                targetHeight={2.6}
                instances={speedLimitSigns}
            />
            <PropGltfInstancer
                name="freecity.props.junction-cabinets"
                url="/models/props/junction_cabinet.glb"
                targetHeight={1.45}
                instances={junctionCabinets}
            />
            <PropGltfInstancer
                name="freecity.props.parking-meters"
                url="/models/props/parking_meter.glb"
                targetHeight={1.45}
                instances={parkingMeters}
            />
            <PropGltfInstancer
                name="freecity.props.road-barriers"
                url="/models/props/road_barrier.glb"
                targetHeight={1.0}
                instances={roadBarriers}
            />
            <PropGltfInstancer
                name="freecity.trees.clipped-hedges"
                url="/models/trees/clipped_hedge.glb"
                targetHeight={1.05}
                instances={hedges}
            />
            <PropGltfInstancer
                name="freecity.trees.juniper-shrubs"
                url="/models/trees/juniper_shrub.glb"
                targetHeight={1.15}
                instances={shrubs}
            />
            <PropGltfInstancer
                name="freecity.props.ph-coffee-carts"
                url="/models/showcase/prop_coffee_cart.glb"
                targetHeight={2.15}
                instances={phCoffeeCarts}
            />
            <PropGltfInstancer
                name="freecity.props.ph-cafe-tables"
                url="/models/showcase/prop_cafe_table_set.glb"
                targetHeight={0.78}
                instances={phCafeTables}
            />
            <PropGltfInstancer
                name="freecity.props.ph-planter-boxes"
                url="/models/showcase/prop_planter_box.glb"
                targetHeight={0.72}
                instances={phPlanterBoxes}
            />
        </group>
    );
}
