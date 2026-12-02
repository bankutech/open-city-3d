import { BUILDING_ASSETS } from '../src/config/assetRegistry';
import { forecourtFootprints, onCarriageway, planForecourt } from '../src/world/forecourtLayout';

/**
 * Geometric audit of the authored forecourts: plans every facility forecourt with
 * the same code the renderer uses, then checks the resulting footprints against
 * the road grid. Exits non-zero if any paving or pylon plinth reaches a carriageway.
 */

let planned = 0;
let skipped = 0;
const failures: string[] = [];

for (const asset of BUILDING_ASSETS) {
    if (asset.assetClass !== 'bespoke-facility' && asset.assetClass !== 'shell-tower')
        continue;
    const plan = planForecourt(asset);
    if (!plan) {
        skipped++;
        continue;
    }
    planned++;
    for (const footprint of forecourtFootprints(plan)) {
        for (const [x, z] of footprint.corners) {
            if (onCarriageway(x, z))
                failures.push(`${asset.buildingId} (${asset.name}) ${footprint.kind} corner ${x.toFixed(1)},${z.toFixed(1)} reaches a carriageway`);
        }
    }
}

console.log(`${planned + skipped} forecourts: ${planned} planned, ${skipped} skipped for a sidewalk too narrow to hold one`);
if (failures.length === 0) {
    console.log('no forecourt geometry reaches a carriageway');
}
else {
    for (const line of failures)
        console.log(line);
    process.exitCode = 1;
}
