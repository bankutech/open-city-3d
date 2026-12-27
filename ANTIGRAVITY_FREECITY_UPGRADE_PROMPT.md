# Antigravity execution brief — FreeCity, production-grade realistic 3D city

Act as a senior real-time graphics engineer, technical art lead, game physics engineer, gameplay programmer, UX designer, test engineer and release engineer. Work directly in this existing repository:

`C:\Development\Projects\open-city-3d-main`

Your task is to build a coherent, realistic, genuinely playable open-world city, not a landing page, a static Blender render or a generic Three.js block scene. The visual target is contemporary AAA open-world street-level realism, using original FreeCity identity and legally licensed assets. Do not reproduce GTA VI artwork, map, branding, characters, vehicles or assets. Do not claim AAA or photorealistic quality unless the actual in-browser results merit it. Produce visible working changes and evidence, not only recommendations.

## 1. Read and establish the baseline before modifying code

Inspect package.json, README, PROJECT_UPGRADE_REPORT.md, git status/history and actual source. Preserve uncommitted user changes. Use the existing React 19 / TypeScript / Vite / Three.js / React Three Fiber / Drei / Cannon-es / Zustand architecture; do not perform a gratuitous framework migration. Verify the current node version against the repository engine requirement. Run npm run typecheck, npm test, npm run lint and npm run build; record the exact initial failures. Avoid modifying unrelated projects or user machine settings.

Read these assets and handoffs:
- `blender-assets/asset_catalog.json` (original 334 numbered models).
- `blender-assets/realism-expansion/expansion_catalog.json` (20 additional dedicated locations + 6 reusable environment kits).
- `blender-assets/realism-expansion/runtime_asset_mapping.csv` (all 300 stable named location IDs). This mapping is authoritative for names, not a proof of dimensions, orientation, or in-game integration.
- `blender-assets/realism-expansion/REALISM_AUDIT_AND_ASTRA_HANDOFF.md` and `final_blender_validation.json` (372 original and expansion files independently opened).
- `blender-assets/interiors/` (11 standalone hero interiors; other models have representative furnishings, not complete building programs).
- `blender-assets/environment/FreeCity_Meridian_Boulevard.blend` (earlier district reference).
- `blender-assets/photoreal-showcase/FreeCity_Meridian_HighStreet_PHOTOREAL.blend` and actual accompanying render previews, scene manifest, source and texture manifests, README. This is a detailed street-level reference and reusable asset source, not a replacement city map.
- `blender-assets/photoreal-showcase/source_assets/` (original Poly Haven CC0 library assets; preserve source provenance). Read the existing repository's asset credits. Do not publish or download protected assets without valid rights.
- Blender location: `C:\Program Files\Blender Foundation\Blender 5.3\blender.exe`. Use background Python exports or the installed Blender MCP bridge if available. No need to open or overwrite the user's original files.

The current city registry has 300 named places: 11 landmarks, 19 civic lots, 270 facilities. Preserve all stable IDs, district/layout relationships, destination links, access rules, and user progress. Do not pretend that 300 named model files equal 300 fully walkable interiors.

## 2. Define and deliver a playable vertical slice first

Make the Meridian High Street showcase a playable, physically correct section of FreeCity using real engine-rendered geometry. Select a suitable street segment that exists in the current layout; do not add mismatched decorative duplicate buildings on top of existing colliders. If necessary author a clearly labeled, separate showcase district that uses stable map coordinates and does not destroy existing content.

In the slice include an accessible coffee house, grocery, restaurant, adjacent multistory streetfront, a junction and sidewalk, street lights/trees/benches, a working drivable civilian vehicle, moving pedestrian and traffic NPCs, weather and an enterable furnished room. Start from the Blender street-level reference. Use several street-level camera positions, including eye-height 1.6–1.8m. No screenshot skybox trick as a substitute for terrain and architecture. Existing lighting HDRI should provide illumination/reflection, not appear as enormous photographic scenery behind modeled buildings.

Acceptance: a player can spawn, walk along continuous sidewalk, cross a road, enter and exit each showcase building, walk around furniture without clipping, enter a parked civilian car, drive around the block, park, exit at a valid adjacent point, change time of day and wet/dry conditions, and return to the city map. Record an actual browser demo.

## 3. Technical asset pipeline (Blender to runtime)

Build reproducible export scripts, not manual drag-and-drop instructions. Never ship .blend files or source texture libraries as a web payload.
- Export only the intended marked asset collections; exclude preview rig, cameras, lamps, duplicate source examples, and collision-only render geometry. Split showcase into independent facade, store, interiors, road chunks, trees and props; do not load an entire 3,000+ object render scene as one GLB.
- Keep units in meters; apply transforms safely; map Blender Z-up / -Y frontage to glTF Y-up with explicit orientation metadata. Record exact pivot, world footprint, doorway entry position and collision proxy IDs. Avoid arbitrary nonuniform scaling to force old dimensions. The Dream House and airport especially require reconciliation with actual runtime dimensions.
- For every exported GLB verify mesh geometry, nonnegative dimensions, material equivalence, normals/tangents, UVs, texture references, alpha masks for foliage, transparency, normal-map color space, animation clips if any, and ground anchors. Convert KTX2 images for Blender preview when necessary, then use supported compressed KTX2 only in the tested web runtime; existing repository tree GLBs contain compressed texture images and may need the project's decoder. Keep a fallback for unsupported formats.
- Adopt explicit stable runtime location-to-asset manifests and versioned URLs. Validate no duplicate keys or missing file paths. Check all 300 location mappings. Build a missing-asset fallback that is visible or logged; no silent failure, invisible blockers, placeholder boxes or fake success.
- Use `src/assets/configuredGltfLoader.ts`, `assetValidator.ts`, `HeroBuildingGltfLoader.tsx`, `PropGltfInstancer.tsx`, `TreeGltfInstancer.tsx`, `CharacterGltfRig.tsx` and `src/world/CityGltfModels.tsx` appropriately, improving rather than competing with existing loading paths. Verify material/group/UV loss if merging.
- Asset tiers: close street-level hero meshes, mid-distance simplified geometry, distant silhouettes or appropriate impostors. Keep all detail maps reusable; use instanced repeat props, shared mesh/material resources, meshopt where actually supported, KTX2 with tested decoder, light baking/AO where helpful, and texture budgets. Load interiors only as needed, unload far districts, dispose resources predictably. Track actual triangles, draw calls, texture memory, loading latency and frame times. Test on this machine, not a high-end desktop assumption. Never force a high graphics preset globally.

## 4. Photoreal-oriented technical art

Start with actual material and spatial quality, not post-processing filters. Use high-quality scanned CC0 PBR base color, normal and roughness maps from the supplied library, natural roughness variation, physically plausible exposure and materials, local dirt/scratches/curb wear, worn lane paint, drainage, manholes, street furniture, cables, roof units, window jambs and mullions, asymmetrical facade design and genuinely furnished store windows. Add distinct architectural silhouettes, not repeated large boxes.

Use a consistent local city identity: believable signs, storefronts, civic spaces, trees, parks, station forecourts. No copied GTA art. Add coherent sunlight, HDRI environment/PMREM where supported, shadow cascades or local budgeted shadows, contact shadows, ACES/AgX-compatible color management, ambient occlusion when measured, physically reasonable wetness and localized puddles. Glass should show a darkened real interior or reflection while avoiding impossible mirrored roads and huge HDRI backgrounds. No neon overload, heavy bloom, unrealistic depth of field during gameplay or cartoon gradients. Provide true sunny, dusk, overcast and rain states with measured performance; optional post effects must be adjustable and should not touch gameplay state.

Use new original player/NPC clothing and face designs, rigged skeletons and sensible proportions, actual walk/run/idle/sit/enter/exit animations, a consistent root motion policy and animation blending. Do not lie about missing animations. Retain the existing valid character only as a fallback until approved assets are available. Model recognizable original civilian vehicle cabins, windows, wheels, lights, door pivots, seats and controls. Use physically plausible wheel geometry; no unlicensed brand meshes.

## 5. Real game physics and movement

Audit `src/physics/PhysicsWorld.tsx`, `cityCollision.ts`, `propSim.ts`, `src/player/PlayerController.tsx`, `src/vehicles/VehicleController.tsx`, `vehicleDynamics.ts`, `liveMotion.ts`, `src/world/civicCollisionBoxes.ts`, `facilityDoorways.ts` and related controller code. Identify currently simulated vs visual-only paths. Prefer improving existing Cannon-es and collision architecture over creating conflicting parallel physics engines. Use a documented single authoritative pose and collision source per body. Static geometry: separate simplified collision shapes; dynamic geometry: convex/compound primitives, reasonable masses and inertia. A .blend rigid body scene is not gameplay physics.

Player:
- Implement reliable fixed-step or substep character controller with swept capsule or equivalent continuous collision, ground normal, slope limits, step height, ledge handling, gravity near 9.81 m/s² under meter units, grounded jump and fall recovery. Resolve walls, doors, stairs and obstacles without tunneling, jitter or sticky corners. Separate camera and avatar collision. Avoid spawning inside colliders.
- Walking speed, sprint, crouch/interaction, turning, foot planting and camera smoothing should be coherent. Never let arbitrary FPS change game movement speed. Stop input and restore controls on pause, modal, interior transition and focus loss.
- Doorway specification includes opening width/height, entry/exit trigger, hinge/slider orientation and collision state; doors cannot become permanent invisible walls. Stairs must conform to human movement; elevators have real served floors and validated exits. Provide safe spawn recovery without silently teleporting during normal movement.

Civilian vehicles:
- Use proper fixed-timestep dynamics and wheel contact with suspension, damping, steering curve/Ackermann approximation, tire grip, mass distribution, realistic acceleration, braking, vehicle lights, gear/reverse, terrain/wet traction and plausible friction. Correct front wheels turn and wheel rotations follow distance. Do not make the vehicle a sliding cube.
- Resist tunneling at ordinary driving speeds, curb collisions and unrealistic flips; use appropriate substep/CCD or deterministic swept handling. Validate steering/handling at 30/60/120 render FPS and after frame spikes. Separate decorative body and collision chassis. Provide accessible enter/exit and safe placement beside doors, not inside road barriers. 
- Vehicles share roadway physics with traffic and pedestrians; no ghosting through a static wall. Parked cars and props use correct collision proxies. Moving traffic follows lane topology and signals.

World:
- City static collision, sidewalk curbs, doors, terrain and floor geometry must align visually. Rigid movable cones/crates/benches only where sensible; sleeping bodies, bounded simulation radius, and clean dispose/reload.
- Implement deterministic fixed-step NPC pedestrian routines, traffic lane following, intersections, yielding and obstacle avoidance, navmesh or navigation graph with dynamic door access, transit boarding and path fallback. No mass teleporting or infinite jitter, no fake “AI active” counters. Make NPCs appear to inhabit actual shops and paths.
- Weather impacts materials, sound where authorized, visibility and traction, but must preserve correctness. No globally simulating all 300 buildings.

## 6. Interiors and city programs

Use the 11 hero interior .blend files, 17 representative furnished collections and expansion assets as building blocks; author missing program modules rather than pretending each is finished. Keep the map building register and current `src/interiors` implementation. Per facility manifest: floors, rooms, entrances/exits, walkable route, navigation nodes, static collider groups, elevator/stair connection, interaction points, business hours, meaningful content. Do not add balconies without railings, inaccessible stairs, black placeholder rooms, empty mall shelves or gigantic empty floors. Preserve the Developer Dream House's 144-floor concept with lazily streamed floor templates plus hand-authored important floors; never instantiate all floors at once. Design actual interior types for grocery, hospital, airport, shops, schools, cinema, dining, hotel, apartments and offices; do not claim full completion where room programs are still missing. Avoid fake live airline, medical, financial or booking services.

## 7. Usability and presentation

Real game interface: small HUD with map, current location, context action and optional speedometer; settings for graphics, control sensitivity, motion reduction, audio, reset/rebind. Use minimal readable typography, accessible labels/keyboard controls, consistent inputs, useful loading progress and recovery errors. No generic AI-dashboard cards, decorative gradient blobs, repetitive rounded UI or large overlay obstructing the world. Let the city itself be the visual centerpiece. Add useful first-run experience, clear entry/exit prompts, minimap/map accuracy, pause/resume and fallback when device performance is low. No disruptive modal flooding.

## 8. QA gates, strict and evidence-based

Run all original repository checks and add targeted automated tests. No skipping failing tests, deleting tests, disabling type checks, mass casting to any, hiding console warnings or labeling unexecuted tests pass. Fix actual causes. Pin dependency updates; review security and report remaining advisories. Use isolated test data where applicable.

Minimum tests:
- 300 unique runtime location IDs resolve a defined visual/fallback and valid entry metadata; exported assets and referenced textures exist; no duplicate assets/IDs accidentally instantiated.
- Every showcase physical collider aligns with geometry. A capsule cannot pass through a wall, can navigate a door opening and stairs, can step onto a curb, leave the building, recover from a fall and survive long frames. Test pause/resume, reload/save, boundary and spawn.
- Drive and steer/brake at different frame rates, stop without instability, collide against ordinary static geometry, park, exit safely, re-enter. No duplicate active physics bodies.
- NPCs walk along navigable paths, cross legal intersections and operate correctly during stream/unload, time changes and zone switches. Traffic signal phases remain coherent and cars yield or stop.
- Test day/night/rain, scene transitions, stale/missing assets, slow networks, failed decoders and memory release.
- For 5–10 minute real browser playthroughs on this device, record measured FPS/frame-time median/P95, draw calls, triangles, JS heap where supported, load time, asset weight, screenshots at street and interior viewpoints, console and network error counts. Profile LOW/MEDIUM/HIGH and choose recommended preset. Aim for stable 30 FPS LOW on supported hardware and improve with measured iterative changes; do not fabricate achieved metrics.
- Run npm run typecheck, npm run lint, npm test, npm run build and npm audit --omit=dev. Verify Vite dev and production preview, not merely source syntax. Confirm all critical interactions through real browser tests. Clearly label passed, failed, deferred, not tested.

## 9. Delivery sequence and completion definition

A. Baseline report + export/manifest validation.
B. One real, playable street slice with asset integration, meaningful physics, measured performance and screenshots.
C. Extend asset pipeline to the current 300-place registry, modular interiors and well-formed streaming; upgrade other districts in verified batches.
D. Improve rigging, vehicles, scenery, route system and rendering with measurable quality gates.
E. Final end-to-end regression, documented evidence and handoff.

Keep changes small and reviewable. Report files modified, actual command output, render comparisons, known limitations, third-party source licenses and reproducible steps. Do not make public deployments or pushes unless the owner explicitly asks. Do not delete prior assets or edit the original .blend library. The result must visibly work, not be an AI-generated checklist. If a task is too large to finish in one iteration, finish the playable slice, provide honest test evidence and stage the next batch. Never promise “zero errors” without evidence: target zero known defects in the tested scope and list remaining ones. 
