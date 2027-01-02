# FreeCity Compact Region — Environment & Playable Status Report

**Date:** 2026-12-30  
**Priority Applied:** Playable-first stability (`18:29 IST` directive) with lightweight, non-blocking CC0 tree & Fresnel water upgrades that remove primitive cone trees while preserving frame time on Snapdragon X 16 GB.

## Implemented Upgrades (`src/region/`)

1. **Real CC0 Tevy LOD2 Trees (no cone placeholders)** ([CompactTrees.tsx](../../../src/region/CompactTrees.tsx))
   - Copied the 3 lightweight LOD2 species (`1.31 MB` total) + `tree-candidate-manifest.json` to `public/models/trees/lod2/`:
     - `scots-pine-lod2.glb` (`0.32 MB`, `1,942` tris)
     - `italian-cypress-mature-lod2.glb` (`0.43 MB`, `4,262` tris)
     - `plane-tree-lod2.glb` (`0.56 MB`, `4,736` tris)
   - Decoded via `createConfiguredGltfLoader(gl)` (local Meshopt/KTX2 BasisU transcoder), grounded via runtime `Box3`, and rendered via `InstancedMesh` (`150` trees normal / `60` Low GFX) strictly outside `plan.sites`, roads, and river corridor.
2. **Lightweight Animated Fresnel Water Shader** ([CompactWater.tsx](../../../src/region/CompactWater.tsx))
   - Replaced flat metallic ocean and river meshes with a zero-mirror GLSL shader featuring dual-direction ripple normals, Fresnel sky tint, and sun specular glints synced to `SKY_PRESETS[timeOfDay]` (`golden`, `daylight`, `dusk`).
   - Pauses wave animation automatically when `reducedMotion` or `lowGraphics` is active.
3. **Rocketbox Outfit Z-Fighting Cleanup** ([CompactNpcSystem.tsx](../../../src/region/CompactNpcSystem.tsx))
   - Hid redundant base body layers (`m025_body` / `f008_body`) alongside unused wardrobe outfits so `arjun_smart` (formal suit) and `priya_casual` (shirt + trousers) render cleanly with natural WebP textures.

## Verification Evidence

- `npm run typecheck`: **PASS** (`TYPECHECK_EXIT=0`).
- `npm test`: **PASS** (`TEST_EXIT=0`, **43/43 test files**).
- `npm run build`: **PASS** (`BUILD_EXIT=0`; `CompactRegionApp-BQv3FOU4.js`: `94.49 kB / 30.47 kB gzip`).
- `node scripts/verify-compact-npcs-e2e.mjs`: **PASS** (`exit 0`, **`errors: []`**) — all 5 NPC models (`civilian_a`, `road_worker`, `dog_walker`, `arjun_smart`, `priya_casual`), 35/35 NPCs spawned (`13` Rocketbox active), real CC0 LOD2 trees and Fresnel water loaded with zero runtime errors.
- Previously passed strict playable acceptance gate (`scripts/verify-playable-acceptance-e2e.mjs`): **16/16 gates PASS** (see [PLAYABLE_ACCEPTANCE.md](PLAYABLE_ACCEPTANCE.md)) — complete `T1` ride to `Neon Arts Station`, physical disembark & ramp exit, both independent `personal-hq` lifts (`A` & `B`), Floor 5 walk without falling, proximity & shortcut guards, classic `/` route intact.
- Double-click launcher `Launch FreeCity Compact.cmd` and all 650 Blender assets preserved untouched.

## Deferred Visual Scope (Post–6 January / Hardware QA)
- Poly Haven PBR asphalt/pavement/concrete road textures, CC0 street props (`street_lamp_cc0`, `street_bench`, `traffic_light`), and Geometry Nodes facade shell presets remain documented candidates in `environment-asset-candidates/` and `blender-assets/compact-realism-textures/` — intentionally deferred until after the playable milestone per the `18:29 IST` priority.
- Not all 650 buildings are individually QA'd; hardware Snapdragon X FPS should be verified interactively via `Launch FreeCity Compact.cmd`.
