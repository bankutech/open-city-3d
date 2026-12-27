# FreeCity / Open City 3D — Full World Asset Audit

Generated from the live repository and verified browser screenshots (`final_step_12.png`, `final_step_26.png`, `final_step_38.png`).
Target hardware: **Snapdragon X ARM64 · Integrated Adreno X1-45 · 15.6 GB RAM · Windows 11**.

## Classification Key
- **A. Keep** — High quality real asset; preserve as-is.
- **B. Improve** — Good structure; refine materials, lighting, LOD, or instancing.
- **C. Replace** — Fundamentally primitive/low-detail; swap with real GLB assets.
- **D. Create** — Missing urban detail to add progressively.

## Asset Audit by Category

| Category | Current Implementation & Source | Class | Geometry / Materials | Realism | Licence | Status |
| --- | --- | --- | --- | --- | --- | --- |
| **Player Character** | `public/models/characters/player.glb` (*Istra — Echo of Glasshouse*, user-supplied) | **A. Keep** | 185,961 tris, 55-bone rig, 3 embedded PBR maps, 167 clips (`SkeletonUtils.clone`) | 8.5 / 10 | User-supplied | Integrated & visually verified (`final_step_38.png`) |
| **Hero Civilian NPC** | `public/models/characters/civilian_a.glb` (*Casual Walker*, `tevy.dev`) | **A. Keep** | 27,997 tris, 55 bones, 3 KTX2 PBR maps, 4 clips (`idle`, `walk`, `wave`, `look_around`) | 8.0 / 10 | CC0 1.0 | Integrated on Plaza Grand Blvd & visually verified |
| **Background NPCs** | `PedestrianSystem.tsx` (instanced rounded capsule/sphere rigs) | **C. Replace** | Procedural primitives; fast for crowds | 4.0 / 10 | Project-owned | Scheduled for staged replacement with additional CC0 rigged civilians |
| **Vehicles (Hero Cars)** | 12 GLBs in `public/models/cars/` (`vinish.dev`) | **A. Keep** | Real sculpted car geometry, clearcoat + metallic flake shader, lights, shadows | 7.5 / 10 | CC BY 4.0 | Integrated & verified (`final_step_38.png`) |
| **Service Vehicles (Bus/Truck/Cycle)** | Procedural fallbacks in `VehicleModels.tsx` | **C. Replace** | Primitive box/cylinder proportions | 4.5 / 10 | Project-owned | Pending CC0/CC BY GLB replacements |
| **Hero Trees (Downtown)** | `oak_tree.glb` (*Plane Tree*), `palm_tree.glb` (*Italian Cypress* sub), `pine_tree.glb` (*Scots Pine*) from `tevy.dev` | **A. Keep** | 26k–46k tris each, bark + `MASK` alpha leaf cards, 4 KTX2 textures, GPU instanced | 8.0 / 10 | CC0 1.0 | Integrated & HTTP 200 verified |
| **City-Wide Fallback Trees** | `botanicalFoliage.ts` leaf-card oak + `createPalmCanopyGeometry` | **B. Improve** | Alpha-cutout leaf cards with wind sway, backlit translucency, shadows | 6.5 / 10 | Project-owned | Upgraded & verified |
| **Buildings (16 GLBs)** | 13 in `public/models/buildings/`, `airport-terminal.glb`, `modern_office_building.glb`, `waterfront_observatory.glb` | **B. Improve** | Real Blender GLB massing; tuned shadow extent & glazing `envMapIntensity` | 6.5 / 10 | Project-owned | Integrated; needs scanned grime/decals for AAA finish |
| **Buildings (284 Parametric)** | `CityFacilities.tsx`, `BuildingDetailSystem.tsx`, `ProceduralCity.tsx` | **B. Improve / C. Replace** | Stepped crowns, chamfer piers, mullion fins, POM, night glow bands; repetitive grids remain | 5.5 / 10 | Project-owned | Ongoing district-by-district upgrade |
| **Roads & Sidewalks** | `TerrainAndRoads.tsx`, `RoadMarkings.tsx`, `pbrDetail.ts` | **B. Improve** | PBR asphalt/sidewalk + normal/roughness/AO, double-amber centerlines, turn arrows, reflective studs, wet puddles | 6.5 / 10 | Project-owned | Upgraded & verified |
| **Street Furniture (Props)** | `modern_bus_shelter.glb`, `ev_charging_kiosk.glb` + NEW `street_bench.glb`, `street_bollard.glb`, `concrete_planter.glb`, `street_bin.glb` (`tevy.dev`) | **A. Keep / C. Replace** | Replacing procedural Plaza Grand Blvd props with CC0 KTX2 GLBs | 7.5 / 10 | CC0 1.0 / Project | Downloading & integrating now |
| **Traffic Controls & Signage** | `TrafficControls.tsx` (instanced poles, heads, signs) | **B. Improve** | Clean placement clear of intersections; needs richer hardware decals | 6.0 / 10 | Project-owned | Preserved & tested |
| **Airport & Express Rail** | `AirportLivingSystem.tsx`, `ExpressRail.tsx`, `airport-terminal.glb` | **B. Improve** | Functional operations; terminal interior/GSE props can be upgraded | 6.0 / 10 | Project-owned | Preserved |
| **Waterfront & Ocean** | Ocean Fresnel + animated rain ripples + `PlanarReflectionSurface.tsx` | **B. Improve** | Dynamic rain ripples, shore foam, planar wet reflections on `HIGH`/`ULTRA` | 7.0 / 10 | Project-owned | Upgraded |
| **Atmosphere, Sky & FX** | `AtmosphereSystem.tsx`, `VolumetricSunShafts.tsx`, `VolumetricSmokeSystem.tsx`, `GpuParticleSystem.tsx`, `VehicleTrailSystem.tsx`, `PostEffects.tsx` | **A. Keep** | Raymarched volumetric clouds, 2048 soft shadows, ACES grading, selective bloom | 7.5 / 10 | Project-owned | Upgraded & verified |
| **Interiors (220 Enterable)** | Modular rooms in `src/interiors/` | **B. Improve** | Consistent real-world dimensions; furniture props can progressively adopt GLBs | 5.5 / 10 | Project-owned | Preserved |
