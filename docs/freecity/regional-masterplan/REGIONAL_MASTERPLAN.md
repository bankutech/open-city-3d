# FREECITY REGION — 650-location masterplan

**Design checkpoint, 30 Dec 2026.** This is a proposed three-city map with an explicit named-location registry, plot locations and transport topology. It is not a deployed or fully playable expansion. The current FreeCity runtime retains its 300-location registry and existing geography.

## City identities

| City | Named places | Gameplay identity |
|---|---:|---|
| FreeCity | 300 existing IDs | Metropolitan technology, nightlife, academic district, business, coast, airport and drift circuit. |
| Harbor City | 200 new named places | Working port, Docklands, Civic Centre, Trade & Finance, Marina & Waterfront, Eastgate Residential, Old Harbor Market, Marine University and South Works. Eight 25-place districts. |
| Hillcrest | 150 new named places | Mountain tourism, Summit Ridge, Old Town & Valley, Valley Residential, Hillcrest Campus, Lakeside & Tourism and North Gateway. Six 25-place districts. |

2,210 optional background context buildings are separately planned for density, not counted in the named registry or claimed complete. Each city should stream only nearby chunks, not the entire region, on the user's ARM 16 GB machine.

## Transport design

- Two intercity regional corridors (coastal and inland), plus a dedicated tunneled airport approach. Total proposed regional rail path length approx. 16.3 km. All five regional platform reference points lie on their designated paths, with geographic continuity through shared junctions. Harbor and Hillcrest's regional station/metro interchanges have approximately 50 m walking links between station centres; platform access paths are approximately 53–56 m. Physical stations need accessibility ramps/lifts and safe crossing validation.
- Two FreeCity underground lines, two Harbor City underground lines, and two Hillcrest underground lines. Station routes use actual proposed station centres instead of arbitrary lines. Separate tunnel depths (first line about 14 m, second about 20 m), platforms and transfers must be physically built and clearance-tested. Regional airport approach is intended to be underground deeper than the city metro. Actual tunnel profiles/vertical crossings not yet checked.
- Two motorways: coastal and mountain. Dedicated railway rights-of-way in new city layouts are reserved and named-building placements are clear of the local railway footprint. Surface or elevated rail crossings must be modeled as grade-separated. Intercity highway and rail geometry must use smooth splines, connected graph nodes, bridge/viaduct and tunnel structures, not instant teleportation; train stops and route choice must match service rather than next-hub-by-array-order.
- Regional map supports travel through hills, roads and coastal links. Keep the regional airport connection; don't add unrealistic short-distance flights between adjacent cities simply for quantity.

## Evidence

REGIONAL_PLAN_VALIDATION.json: 650 unique named IDs, none unplaced, zero registered oriented bounding box overlaps. Road centerline topology: one connected component for each city (153 FreeCity, 116 Harbor, 109 Hillcrest). All five platform reference points match regional track paths geometrically (0 m). Six municipal metro lines and approximately 50 m transfer links checked. These are geometric design checks, not 3D navigation/physics certification.

Files: regional-world-plan.json (full coordinates and route data), 650_named_locations.csv, REGIONAL_PLAN_VALIDATION.json, FreeCity_Regional_Atlas.svg, harbor_city_plan.svg, hillcrest_city_plan.svg, and the corresponding v2 PNGs. No external copyrighted imagery used; map is generated from original vector geometry.

## Safe implementation phases

1. Regional planning UI, route selection and registry validation.
2. Streamed terrain cells and regional motorway/rail centerlines, bridges and tunnels using one shared coordinate source. Maintain current FreeCity until new routes, collisions, navigation and save migration are validated.
3. Regional rail vehicle models and working train service: board, travel along physical continuous rail, stop at platforms, disembark.
4. Each city's inner roads, underground physical network with real track beds, tunnel shells, station concourse and platforms; explicit metro route choice and continuous journey.
5. Individual exterior and interior building design, road-aligned doors and floors, shops, civic services, NPC life and activities. Keep outdoor sites outdoor; no fake open doors.
6. Verify full navigation graph, station transfers, physics, route collision clearance, 650 unique registry IDs, local performance and regression tests. No claims that 650 locations or 6 metro lines already run in the live game.
