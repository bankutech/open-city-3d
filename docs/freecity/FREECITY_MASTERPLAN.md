# FreeCity — Organic City Masterplan, review checkpoint (30 Dec 2026)

The map image is a plan for the next game-world layout, not a screenshot of newly built terrain. It is separate from the current game coordinates. The current game is still accessible using its original IDs and route graph.

## Art direction and experience
- A continuous coastline rather than a square island; waterfront greenway, a natural river and bridge crossings.
- Eight readable districts: Downtown Core, Tech District, Midtown, Neon & Arts, Oceanfront, University Quarter, Harbor Industrial and Palmwood.
- Major arterial boulevard, collector roads, smaller local streets and a scenic coastal ring; road centerlines vary direction and spacing. Pedestrian alleys, parks, public recreation and neighborhood streets.
- 300 registered locations (the precise existing IDs retained); 1050 optional low-detail, non-interactive contextual background buildings for density (not additional completed landmarks), seven proposed open-space pockets, and realistic reserved airport/raceway land.
- Rail and metro are distinct networks. Blue Metro connects Westside Bayview, Central Plaza, FreeCity Interchange and Meridian Central. Coastal Metro connects Central Plaza, Eastside Tech, Oceanfront and Westside. Regional rail connects the Meridian junction, Union Rail Platforms and airport. Metro paths are underground design corridors, and regional rail requires grade-separated crossings or validated dedicated rights-of-way. No claim of completed continuous train travel.
- Airport on a western platform, dedicated terminal/runway footprint and bridge approach; drift circuit on a southeastern recreational island and proposed access bridge.

## Verified design data
proposed-real-city-masterplan.json contains 300 proposed lot footprints, zero unplaced IDs, zero oriented bounding-box overlaps among named buildings, 153 road segments, 1050 contextual roofs and the station sequences. A graph audit found one connected component among the 153 roadway shapes using endpoints within 3.5m of another centerline. That is geometric connectivity, not yet a gameplay navigation validation. Airport/raceway bridges and all rail vertical/at-grade conflicts require implementation validation. Waterfront outline and river are visually smoothed in the SVG; the JSON retains control geometry. Human-readable SVG and PNG placed beside this document.

## Safe implementation order after map review
1. Freeze the city plan and allocate stable place IDs. Build a parallel world layout, rather than overwriting the existing grid. Validate land/road/parcel clearances and access entrances.
2. Build geospatial terrain, slopes and waterways; render actual road splines, lane hierarchy, bridges, curbs, footpaths and lighting; unify collision height and car/walker navigation.
3. Migrate the 300 footprints, placement fitting, player spawn, shops, existing mission markers, fast travel entrances and minimap to the new coordinate plan. Preserve services, inventory, NPC behavior and save migration.
4. Replace the shortcut rail teleport with route-specific ticket boarding, station and real tunnel/track geometry, moving trains, stops, doors, actual disembarkation and underground station layouts; integrate map transit overlays only after the corresponding gameplay is working.
5. Build real street/outdoor context and 220 enterable interiors; 80 currently outdoor-only/non-enterable sites need outdoor exploration appropriate to their purposes. Finish per-place Blender model, game entrance/exit, floor/room use, realistic furniture, lighting, textures and accessibility.
6. Run full map, route, traffic, collision, scene-streaming, station travel and gameplay tests; typecheck, production build, runtime browser checks, performance benchmark on Sagnik's 16GB ARM laptop. Do not publish or change remote branches without request.

The live first-pass changes already produce 300 actual GLB roof-profiles, different roadway widths, rounded park geometry and clearance-checked pedestrian alleys. These are not the full organic masterplan implemented.
