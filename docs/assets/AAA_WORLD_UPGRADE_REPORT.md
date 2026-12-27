# FreeCity / Open City 3D — AAA World Asset Upgrade Report

## Target Hardware
- **Platform**: Snapdragon X ARM64 · Integrated Adreno X1-45 · 15.6 GB RAM · Windows 11.
- **Design rule**: All newly added models use `EXT_meshopt_compression` + `KHR_texture_basisu` (KTX2) decoded locally via `/basis/`, GPU instancing, and `LOW`/`MEDIUM`/`HIGH`/`ULTRA` scaling.

## Newly Integrated CC0 1.0 Assets (Directly in `public/models/` — No ZIP)

| File | Original Asset | Source | License | Size | Triangles | Textures | SHA-256 |
| --- | --- | --- | --- | ---: | ---: | ---: | --- |
| `public/models/characters/player.glb` | Istra — Echo of Glasshouse | User-supplied | User-supplied | 22.88 MB | 185,961 | 3 PBR | (local user file) |
| `public/models/characters/civilian_a.glb` | Casual Walker | `tevy.dev/models/casual-walker` | CC0 1.0 | 1.71 MB | 27,997 | 3 KTX2 | `60f7fec2c35fc46b848d99da4c67f43213eea6d8464aa05ac683ffacf2a576d7` |
| `public/models/trees/oak_tree.glb` | Plane Tree | `tevy.dev/models/plane-tree` | CC0 1.0 | 4.01 MB | 35,238 | 4 KTX2 | `c32b9fe0ec875a7adaca31fb5e0b5a7a7afb042d5518515c6de5813c7459f2cc` |
| `public/models/trees/palm_tree.glb` | Mature Italian Cypress *(sub)* | `tevy.dev/models/italian-cypress-mature` | CC0 1.0 | 3.54 MB | 26,578 | 4 KTX2 | `f5ae45200909beb774d19f74acdf2453ab8ff74acff766eae54b559929192e7d` |
| `public/models/trees/pine_tree.glb` | Scots Pine | `tevy.dev/models/scots-pine` | CC0 1.0 | 4.14 MB | 46,910 | 4 KTX2 | `937d65ec30f47b72800e684d9cb1c1b4524bcfbb1bcd65bd4532c1e28dd47f7b` |
| `public/models/props/street_bench.glb` | Oak Plank Bench | `tevy.dev/models/oak-plank-bench` | CC0 1.0 | 103 KB | 84 | 3 KTX2 | `b3c213f35b3c65a8266aacd3f430a27d5a83fcac25df628907d6ccabb9eb9e83` |
| `public/models/props/street_bollard.glb` | Black Steel Street Bollard | `tevy.dev/models/black-steel-street-bollard` | CC0 1.0 | 195 KB | 408 | 3 KTX2 | `bb076dbf3595bcf5c34639b688121b2dd8515839b3832d13b1e88942199ea29e` |
| `public/models/props/concrete_planter.glb` | Concrete Planter | `tevy.dev/models/concrete-planter` | CC0 1.0 | 1.28 MB | 7,454 | 3 KTX2 | `5328fabe6f8184e60975938f50e8e416024fc5e9fabe9993855fd6b531c6a356` |
| `public/models/props/street_bin.glb` | Street Recycling Bin | `tevy.dev/models/street-recycling-bin` | CC0 1.0 | 130 KB | 72 | 3 KTX2 | `a8776737c700ca5619cdea2cc9a230dabb3ac01710df7d710222a567a1cf444b` |

*(Plus 12 pre-existing CC BY 4.0 cars by `vinish.dev`, 16 building/airport GLBs, and 2 prop GLBs = **39 total `.glb` files** in `public/models/`.)*

## Systems Built & Verified
- **Graphics presets & persistence**: Working `LOW` / `MEDIUM` / `HIGH` / `ULTRA` presets, adaptive auto-quality hysteresis, sub-100% render scaling.
- **Lighting & Shadows**: Rebalanced sun vs. sky-bounce fill, `2048` `PCFSoftShadowMap`, texel snapping, contact shadows under player/vehicles, dynamic exposure, upgraded IBL.
- **Rendering Engine (`src/rendering/`)**: Metallic flake clearcoat paint, backlit leaf translucency + wind sway, screen-space tangent POM, calibrated PBR presets, physical `decay=2` light-falloff helpers.
- **Atmosphere & FX**: GPU raymarched volumetric clouds, volumetric sun shafts, industrial volumetric smoke, daytime heat haze, GPU-driven ambient particles, vehicle wet-spray/exhaust trails, selective bloom + ACES color grading, wet-surface planar reflections.
- **Roads & Streetscape**: Double-amber centerlines, intersection turn arrows, night-reactive reflective studs, localized rain puddles, procedural instanced sidewalk scatter, `PropGltfInstancer` + `HeroStreetProps` on Plaza Grand Blvd.
- **Asset Pipeline (`src/assets/`)**: `configuredGltfLoader.ts` (`MeshoptDecoder` + local `/basis/` `KTX2Loader`), `CharacterGltfRig.tsx` (`SkeletonUtils.clone` + `AnimationMixer`), `TreeGltfInstancer.tsx`, `HeroBuildingGltfLoader.tsx`, `PropGltfInstancer.tsx`, `assetValidator.ts`, `dropInManifest.ts`.
- **Gameplay Loop**: 5 District Contracts with 3D checkpoint beacons, countdown timers, cash payouts, XP & rank progression (`MissionBeaconSystem`, `MissionTracker`, `useMissionStore`).

## Category Status (Honest)
| Category | Status | Notes |
| --- | --- | --- |
| Player character (`player.glb`) | `PASS` | Visually verified grounded, textured & casting golden-hour shadow (`final_step_38.png`) |
| Hero civilian (`civilian_a.glb`) | `PASS` | Visually verified walking Plaza Grand Blvd |
| Named dialogue NPCs / crowd | `PARTIAL` | Rounded primitives (scheduled for additional CC0 rigged character swaps) |
| Vehicles (12 hero cars) | `PASS` | CC BY 4.0 sculpted GLBs with clearcoat + metallic flake |
| Service vehicles (bus/truck/cycle) | `PARTIAL` | Procedural geometry remains |
| Hero street props (Plaza Grand Blvd) | `PARTIAL` | 4 CC0 GLBs wired (`HeroStreetProps`); awaiting fresh browser screenshot after latest restart |
| Trees (3 CC0 species + leaf-card fallback) | `PASS` | HTTP 200 & visually healthy branching canopies |
| Buildings (16 GLBs / 284 parametric) | `PARTIAL` | Upgraded crowns, chamfer piers, POM, sky-bounce fill; still parametric outside GLB slots |
| Roads, markings, puddles & lighting | `PASS` | Visually verified on Plaza Grand Blvd |
| Airport, rail, waterfront, 220 interiors | `NOT VERIFIED` | Preserved & compiling; not individually visually re-audited in this pass |
| Snapdragon X Adreno 10-min FPS benchmark | `NOT VERIFIED` | Needs on-device telemetry capture |

## Remaining Honest Weaknesses
- 284 of 300 buildings remain parametric rather than hand-sculpted architectural GLBs.
- Crowd pedestrians (beyond hero Casual Walker) and service vehicles (bus/truck) remain procedural.
- True multi-cascade hardware CSM and MRT per-object velocity-buffer motion blur are not enabled on the single-pass R3F composer.
- `docs/freecity/ASSET_SOURCING.md` and `docs/freecity/ASSET_AUDIT.md` predate the CC BY 4.0 cars and newly added CC0 models (`docs/assets/` holds the authoritative updated records).
