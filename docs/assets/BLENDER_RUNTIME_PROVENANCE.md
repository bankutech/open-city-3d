# FreeCity — Blender Asset Runtime Provenance

Authoritative record distinguishing **runtime-mounted Blender GLBs** from **static source exports** preserved on disk.

| Category | Count | Export Location | Runtime System | Notes |
| --- | ---: | --- | --- | --- |
| Named city locations | 300 | `public/models/blender/locations/` | `BlenderCityReplacement.tsx` + `blenderFitOverrides.json` | Streamed per-district; deterministic bounded anisotropic fit (`max XZ stretch ≤ 2.0×`) + ground seating (`minY`); suppresses legacy box shell per ID on mount |
| Hero interiors | 11 | `public/models/blender/interiors/` | `HeroInteriorGltfLayer.tsx` | Lazily streamed on entering landmark interiors |
| Expansion ground floors | 17 | `public/models/blender/ground-floors/` | `HeroInteriorGltfLayer.tsx` | Lazily streamed on entering expansion facility interiors |
| Environment kits (`355–360`) | 6 | `public/models/blender/kits/` | `BlenderExtendedAssets.tsx` | Distributed to real Meridian High Street & Plaza Grand Blvd coordinates with distance streaming & colliders |
| Meridian Boulevard street | 1 | `public/models/blender/districts/` | `BlenderExtendedAssets.tsx` | Placed adjacent to Meridian High Street (`[-120, 0.01, -554]`) clear of existing roads |
| Extra structures (`281–287`) | 7 | `public/models/blender/catalog/` | `BlenderExtendedAssets.tsx` | Distributed to clear perimeter lots with solid AABB colliders in `cityCollision.ts` |
| Vehicles (`288–308`) | 21 | `public/models/blender/catalog/` | **Preserved CC0 runtime** (`public/models/cars/`, `public/models/vehicles/`) | Blender `.blend` exports contain **0 wheel/suspension rigs or armatures** (static meshes only); live driving/traffic uses wheeled CC0 GLBs with clearcoat & headlights |
| Characters (`309–314`) | 6 | `public/models/blender/catalog/` | **Preserved rigged runtime** (`public/models/characters/`) | Blender `.blend` exports contain **0 armatures / 0 animation clips**; live player (`player.glb`, 55 bones, 167 clips) and NPCs (`civilian_a`, `dog_walker`, `road_worker`, `cyclist`, 55 bones, 4 clips each) require skeletal animation |
| Street props & vegetation (`315–334`) | 20 | `public/models/blender/catalog/` | **Preserved GPU-instanced CC0 runtime** (`HeroStreetProps.tsx`, `TreeGltfInstancer.tsx`) | Live city uses KTX2/Meshopt GPU-instanced props & alpha-cutout leaf-card trees (far lower RAM & draw calls on Adreno X1-45) |
| Meridian High Street showcase | 11 | `public/models/showcase/` | `MeridianHighStreetSlice.tsx` + `HeroStreetProps.tsx` | `storefronts_shells.glb` compressed externally via `ffmpeg` (`26.76 MB → 2.05 MB`); 59 collision proxies registered; 6 `SignBoard` shop signs mounted |
