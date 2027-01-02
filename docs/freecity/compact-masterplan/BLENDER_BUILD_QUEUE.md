# Approved regional Blender build queue
User approved the final compact map on Dec 30, 15:57 IST, with strict visible collision and reliable development. Blender modeling has priority before full compact-world runtime migration.

## Definition of done per destination
- Purposeful original building or outdoor activity in correct 650 ID registry, lot dimensions and orientation.
- Actual three-dimensional exterior; entrance aligned to physical geometry; independent source and licensed materials.
- Usable interior where enterable, no solid core preventing passage, floor access, furniture, adequate lighting; outdoor interactions for nonbuilding places.
- Exported editable Blender file + local GLB, dimensions / triangle counts validated, visual review of exterior and street view, interior view where included. Distinguish visual quality review from actual movement/collision and interaction testing.
- Compact runtime test: correct location, accessible entrances, solid walls, no invisible barriers, true stair movement, required functionality, no runtime errors. No claims of complete production readiness before this.
- Current compact region GLB is only the approved terrain/road/massing stage. Future use per-building models and actual streaming; keep old game intact.

## Current checkpoints
1. 12 prior live exterior passes verified (first Dream House plaza pass only); City Grocery exact live production test entry/exit and walking 2.85 m, no JS/network errors.
2. City General Hospital and Central Police Station new exterior models rendered, visually reviewed, integrated as candidates, live verification and interiors pending.
3. Five individually named Harbor/Hillcrest library models, actual space, stairs, shelves, chairs and desks. First renders caught inadequate lighting and overlapping signage; corrected models render in sequential batch. Do not count until reviewed.
4. Firehouse batch script prepared for four sites: Station 4 Fire House, Civic Centre Fire station, South Works Industrial fire station, Old Town & Valley Fire station. First model and views must be inspected before considering reviewed.
5. Next high-priority batches: purpose-specific dining (cafes, restaurants, bakeries), medical clinics/pharmacies with patient waiting/consultation, station structures, cargo terminal, airport and raceway detailed models, residential and office typologies. Each output individual and checked.
6. Use sync-compact-realism-tracker.mjs to maintain 650 registry; update model stages and evidence without fabricating completed gameplay. 1,400 context rooftops excluded.

## Runtime checkpoint
Old-track train cinematic prototype passed actual dev movement 34.18m, arrival/exit, no JS/network errors; visual defects on old city track still require correction and proper new route. New compact service logic deduplicates repeated path vertices and validates exact route endpoints and reverse dwell; unit test passed 7/7 combined. Existing stable world and original assets preserved. Staged compact map has been exported meshopt-compressed. User wants no random collision; prioritize actual collision map and physical traversal after Blender.

## Revised order, 16:16–16:25 IST
Sagnik explicitly requested complete the base models for all 650 first, then upgrade realism. Batch benchmark 25/650 validated (66.23 seconds), each GLB valid and editable per-site collection saved in one 25-site .blend. The remaining 625 build in one sequential pipeline. Use scripts/verify-compact-base-pass.mjs, then scripts/update-compact-base-tracker.mjs, before measuring progress. The base pass has initial shell/room/functional props, not final realism or reliable gameplay. After all 650, stage placement using verified geometry, keep existing detailed models preferred where appropriate, execute systematic realism and collision/interaction testing. Never mark unverified gameplay as complete. Original detailed candidates remain intact.
