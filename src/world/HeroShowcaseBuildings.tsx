import { useMemo } from 'react';
import { SIDEWALK_HEIGHT } from '../config/cityLayout';
import { HeroBuildingGltfLoader } from '../assets/HeroBuildingGltfLoader';
import { getDropInAsset } from '../assets/dropInManifest';

/**
 * Places verified CC0 1.0 architectural GLBs (Apartment Block, Corner Shop
 * Block, Police Station) onto clean perimeter showcase pads surrounding
 * Downtown Core without disturbing existing building collisions or interiors.
 */
export function HeroShowcaseBuildings() {
    const apartment = useMemo(() => getDropInAsset('hero-apartment-block'), []);
    const cornerShop = useMemo(() => getDropInAsset('hero-corner-shop-block'), []);
    const policeStation = useMemo(() => getDropInAsset('hero-police-station-cc0'), []);

    return (
        <group name="freecity.hero-showcase-buildings">
            {cornerShop && (
                <HeroBuildingGltfLoader
                    entry={cornerShop}
                    position={[-82, SIDEWALK_HEIGHT, 92]}
                    rotationY={0}
                />
            )}
            {apartment && (
                <HeroBuildingGltfLoader
                    entry={apartment}
                    position={[84, SIDEWALK_HEIGHT, 92]}
                    rotationY={Math.PI}
                />
            )}
            {policeStation && (
                <HeroBuildingGltfLoader
                    entry={policeStation}
                    position={[-86, SIDEWALK_HEIGHT, -92]}
                    rotationY={Math.PI / 2}
                />
            )}
        </group>
    );
}
