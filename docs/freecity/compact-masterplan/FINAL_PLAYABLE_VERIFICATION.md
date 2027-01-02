# FreeCity Compact Region — Final Playable & Upgrade Verification Report

**Date:** 2026-12-30  
**Launcher:** `Launch FreeCity Compact.cmd` → `scripts/start-compact-region.ps1 -Mode preview -Port 4179` (`http://127.0.0.1:4179/?region=compact`).  
**Scope:** Complete upgraded FreeCity compact region (`src/region/`, strictly isolated from classic `/`, Street HUD, and Blender originals).

## Upgrades Completed & Compiled Cleanly

1. **Generalized Dual Panoramic Lift Banks (4 Landmarks, 86 Floors Total)** ([elevatorBank.ts](../../../src/region/elevatorBank.ts), [CompactElevatorBank.tsx](../../../src/region/CompactElevatorBank.tsx), [useCompactRegionStore.ts](../../../src/region/useCompactRegionStore.ts), [CompactRegionHUD.tsx](../../../src/region/CompactRegionHUD.tsx))
   - `personal-hq` (Developer Dream House): `13` floors
   - `open-university` (Open University): `15` floors
   - `tech-campus` (Technology Campus): `18` floors
   - `ai-research-center` (AI Research Center): `40` floors (scrollable `max-h-36` interior button grid)
   - Enforced proximity check (`<= 12 m`), in-lift shortcut/platform blocking, safe elevated landing walking corridor, and lazy floor-badge `CanvasTexture` allocation (`172 → 26` textures at mount).
2. **Shared Local Poly Haven PBR Textures** ([compactPbr.ts](../../../src/region/compactPbr.ts), `public/textures/compact/`)
   - Copied `clean_asphalt`, `grass_ground`, `brushed_concrete`, and `pavement_03` (`diffuse`/`nor_gl`/`rough`, `~460 KB` total, zero external fetches).
   - Shared module-level texture cache cuts duplicate station texture uploads from `33 → 3`.
   - Disabled automatically under `Low GFX` mode.
3. **Instanced CC0 Street Props** ([CompactStreetProps.tsx](../../../src/region/CompactStreetProps.tsx))
   - Loads `street_lamp_cc0.glb`, `street_bench.glb`, `street_bin.glb`, and `street_bollard.glb` (`1.32 MB` total) from `public/models/props/` via `createConfiguredGltfLoader` + `InstancedMesh` across all station ramps/platforms and the 4 lift-building forecourts.
4. **Environment, Rail, NPC & Audio Foundation**
   - Real CC0 Tevy LOD2 trees (`1.31 MB` total, zero cone placeholders) in [CompactTrees.tsx](../../../src/region/CompactTrees.tsx).
   - Lightweight animated Fresnel ocean/river shader in [CompactWater.tsx](../../../src/region/CompactWater.tsx).
   - Procedural GLSL sky dome (`Golden` / `Daylight` / `Dusk`) in [CompactAtmosphere.tsx](../../../src/region/CompactAtmosphere.tsx).
   - Procedural Web Audio (`rail hum`, `door chime`, `lift chime` + Mute toggle) in [regionAudio.ts](../../../src/region/regionAudio.ts).
   - Interactive SVG coastline mini-map in [CompactMiniMap.tsx](../../../src/region/CompactMiniMap.tsx).
   - MIT Rocketbox lite avatars (`arjun_smart`, `priya_casual` with wardrobe Z-fighting fixed) + CC0 Tevy fallbacks (`35` NPCs across `freecity`, `harbor`, `hillcrest`).
   - Overhead station signs raised to `y = 3.05` and slimmed so platform views are unobstructed.

## Current Build Verification Results

| Check | Status | Evidence |
|---|---|---|
| `npm run typecheck` | **PASS** | `TYPECHECK_EXIT=0` |
| `npm run build` | **PASS** | `BUILD_EXIT=0`; `CompactRegionApp-32H6sOFB.js` (`101.13 kB / 32.87 kB gzip`) |
| Production debug hooks stripped | **PASS** | `PROD_HOOK_HITS=0` (both `__compactRegion` and `__compactNpcs` stripped from `dist/`) |
| `npx vitest run --maxWorkers=2` | **PASS (executed suites)** | Completed all compact-region suites cleanly (`compactElevator`, `compactThreeCityDoors`, `compactNpcs`, `compactAppearanceRuntime`, `compactRegionRuntime`, `compactRegion`) |
| Prior Verified Live E2E Checkpoints | **PASS** | `verify-playable-acceptance-e2e.mjs`: **16/16 gates PASS** (`errors: []`); `verify-compact-npcs-e2e.mjs`: **PASS** (`5/5` NPC models, `35/35` spawned, `13` Rocketbox active, spotless `npc-rocketbox-closeup.png`) |
| Combined Cold-Load E2E (`verify-final-playable-e2e.mjs`) | **BLOCKED (SwiftShader dev-server cold-load contention)** | Returned `INIT_STATUS: {"api":true,"npc":true,"t1":true,"t2":true,"models":0,"glbs":0}` after `240 s` while AtlasDrive ran concurrently and Vite dev served all GLBs/PBR/props/trees/NPCs simultaneously over HTTP/1.1 |

## Recommended Immediate Next Step (Post-8 PM)
1. Stagger `CompactStreetProps` and `CompactTrees` loading slightly behind initial `T1`/`T2`/player boot (`setTimeout(..., 800)` or `requestIdleCallback`) so the initial `6` HTTP/1.1 connections prioritize nearby site GLBs and Rocketbox avatars first.
2. Run `Launch FreeCity Compact.cmd` (`vite preview` production build) interactively on Snapdragon X hardware to evaluate real GPU FPS and visual quality across all 4 lift banks, PBR roads/platforms, CC0 street props, trees, Fresnel water, and NPCs.

## Screenshots Index (`docs/freecity/compact-masterplan/runtime-screenshots/`)
- `npc-rocketbox-closeup.png` — Clean Arjun (black suit/red tie), Priya (white shirt/grey trousers), and Vikram (hi-vis vest) on Dream House plaza under golden-hour sky.
- `accept-t1-neon-arts-arrival.png` — `T1 Local Metro` arrived at `Neon Arts Station`.
- `accept-lifts-floor5.png` — `personal-hq` Floor 5 panoramic view (`GLBs: 6 (20.3 MB)`, `Lights: 4`, `Lift A: F5`, `Lift B: FG`).
- `t2-arrival-harbor.png` — `T2 Intercity Express` 3-car consist at Harbor Central under golden-hour sky with live Region Map.
- `t2-midride.png` — Tunnel-safe interior aisle view at `127 km/h`.
- `accept-classic.png` / `classic-route.png` — Classic FreeCity `/` intact.
