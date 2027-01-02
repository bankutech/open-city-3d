# Compact Region Runtime Report (FreeCity)

**Date:** 2026-12-30  
**Scope:** Playable compact-region train & movement first milestone (`?region=compact`).  
**Isolation:** Classic 300-site FreeCity world, existing Street HUD, and Blender asset generation pipeline (`public/models/blender/...`) were left untouched.

## Implemented Files

- `src/region/regionRuntime.ts` — Pure runtime math: coach specifications (`T1` metro 3-car consist, `T2` intercity 3-car consist), airport access connectors (`airport-causeway-1`, `airport-causeway-2`), combined walkability, exact side-platform alignment (`getPlatformTransform`, `isPointOnPlatform`), arc-length consist articulation (`getConsistFrames`, `getCenteredTrainArc`), live telemetry (`getServiceTelemetry`), boarding/disembark validation (`canBoardAtStop`, `getDisembarkPose`), ridge tunnel classification (`t2SegmentKind`), and camera poses (`window`, `interior`, `cinematic` with `reducedMotion`).
- `src/region/useCompactRegionStore.ts` — Isolated Zustand store managing player pose/level (`surface | T1 | T2`), active train journey, camera view, seat side, reduced motion, low graphics, streamed site GLB toggle/count, station directory drawer, and throttled telemetry. Blocks in-transit teleports (`moveToStationPlatform`, `exitPlatformToSurface`) and blocks disembarking while moving/doors closed.
- `src/region/CompactTerrainAndCity.tsx` — Finite 3.95 km × 2.57 km terrain with coastal shoreline polygon, river ribbon, 348 road segments, airport access causeways, airport & raceway pads, `InstancedMesh` massing for all 650 named sites and 1,400 context rooftops, plus bounded LRU `SiteGlbStreamer` (max 10 nearby `/base-sites/<id>.glb` models; hides instanced placeholder when loaded to prevent duplicate massing).
- `src/region/CompactRailNetwork.tsx` — Renders exact physical track curves for both `T1` (8-stop underground metro at `y = -12.5`) and `T2` (3-stop elevated viaduct at `y = 9.5` with piers and lit mountain tunnels through West/East ridges). Includes dual steel rails, instanced sleepers, tunnel ceiling LED strips and rib frames, station platforms with tactile stripes and signboards, and `metro-coach.glb` / `intercity-coach.glb` articulated 3-car consists (with procedural fallback if a GLB fails to load).
- `src/region/CompactRegionPlayer.tsx` — On-foot WASD/Arrow + Shift sprint + Q/drag look on both surface (with `buildWalkability`) and station platforms (`isPointOnPlatform`), seated camera damping with `window` / `interior` / `cinematic` modes and `reducedMotion` option, keyboard bindings (`E` board/exit, `C` cycle camera, `M` reduced motion, `Tab` stations), and dev-only `window.__compactRegion` inspection hook.
- `src/region/CompactRegionHUD.tsx` — Isolated compact-region HUD showing real telemetry only (XYZ coordinates, level, streamed GLB count, live speed km/h, remaining distance, route progress bar, doors state, dwell countdown, selectable destination, seat side, camera mode, reduced motion, low graphics toggle, station drawer, link back to classic FreeCity).
- `src/region/CompactRegionApp.tsx` — Opt-in R3F `<Canvas>` shell fetching `/models/blender/compact-region/layout.json` and `base-site-registry.json`, validated via `validateRegion`.
- `src/main.tsx` — Minimal opt-in route switch on `?region=compact`, with both `ClassicApp` and `CompactRegionApp` dynamically imported via `React.lazy` so the compact region does not load the 300-site classic world on boot.
- `src/__tests__/compactRegionRuntime.test.ts` — 8 targeted runtime unit tests.

## Asset Strategy (Snapdragon X 16 GB)

- `approved-world-stage.glb` (67.67 MB, 833 nodes) is **not** eagerly loaded at startup to avoid stalling ARM64/16 GB integrated GPUs and to prevent duplicate massing against streamed site GLBs.
- All 650 named sites and 1,400 context rooftops render immediately via two `InstancedMesh` calls derived from `layout.json`.
- Nearby `/models/blender/compact-region/base-sites/<id>.glb` models stream lazily (max 10 active, load radius 260 m, evict radius 380 m, disabled under Low GFX mode).
- Train consists use the approved compact GLBs: `metro-coach.glb` (0.22 MB) and `intercity-coach.glb` (0.28 MB).

## Verification Evidence

### 1. Targeted Unit Tests — PASS
Command: `npx vitest run src/__tests__/compactRegion.test.ts src/__tests__/compactRegionRuntime.test.ts src/__tests__/trainJourney.test.ts`  
Result: **3/3 files passed, 15/15 tests passed** (`376 ms`).

### 2. Typecheck — PASS
Command: `npm run typecheck`  
Result: `TYPECHECK_EXIT=0` (after fixing one `readonly` tuple annotation in `CompactRailNetwork.tsx`).

### 3. Production Build — PASS
Command: `npm run build`  
Result: `BUILD_EXIT=0`. Code-split chunk `dist/assets/CompactRegionApp-DgZLsjZm.js` is **47.11 kB** (**14.97 kB gzip**).

### 4. Full Regression Suite — PASS
Command: `npm test`  
Result: **40/40 test files passed, 142/142 tests passed** (`17.02 s`), `TEST_EXIT=0`.

### 5. Headless Edge E2E (`/?region=compact`) — PASS (0 console/runtime errors)
Verified via Microsoft Edge (`--headless=new`, SwiftShader WebGL) over CDP against live Vite dev server:
- Exact route registry loaded:
  - `T1 Local Metro`: 8 stops, `4588.69 m` (`metro-fac-meridian-rail-junction` → `metro-harbor-civic-regional-railway-station`)
  - `T2 Intercity Express`: 3 stops, `2971.07 m` (`fac-meridian-rail-junction` → `hillcrest-oldtown-regional-railway-station` → `harbor-civic-regional-railway-station`)
- `T2` boarding at Meridian Central (stop 0, `doorsOpen: true`, `stopped: true`): **`true`**
- Camera switches: `window` → `interior` → `cinematic`, `reducedMotion`: **`true`**
- Mid-transit telemetry (`arc: 204.57 m`, `speedKmh: 95`, `doorsOpen: false`, `stopped: false`, `progressPct: 7%`, `remainingM: 2766 m`):
  - `disembark()` while moving: **`false`** (blocked)
  - `moveToPlatform('T1', 3)` while in transit: **`false`** (blocked)
- Arrival at Harbor Central (`Civic Centre Regional railway station`, `arc: 2971.07 m`, `progressPct: 100%`, `direction: -1` reversed, `doorsOpen: true`, `stopped: true`, `arrived: true`): **`true`**
- Physical disembark at Harbor Central: **`true`**, `playerLevel: "T2"`, `activeStopIndex: 2`, `pos: [1145.53, 10.6, 112.71]`, `journey: null`
- `T1` underground metro boarding at stop 0 & tunnel transit (`arc: 245.17 m`, `y: -12.5`, `speedKmh: 76`, `doorsOpen: false`, `inTunnel: true`, `remainingM: 657 m` to Neon Arts Station): **`true`**
- Airport causeway walkability (`(-1258, 499)`): **`true`**; outside finite bounds (`(9999, 9999)`): **`false`**
- Runtime/console errors collected: **`[]` (0 errors)**

## Known Limitations (First Milestone)

- Not all 650 named sites are interactive yet; this milestone delivers the approved layout, terrain, streaming foundation, collision bounds, and playable T1/T2 train journeys.
- Visual polish for the 650 individual buildings depends on the separate ongoing Blender asset upgrade pipeline (preserved untouched).
- `T2` traverses West Ridge and East Ridge using straight concrete mountain tunnels where terrain rises above `y = 9.5 m`; station-to-surface access currently uses a vertical stairwell/lift transfer action rather than walked multi-flight interior stairs.
- Coach doors are represented via live door status lamps (emerald open / amber closed) rather than animated sliding door leaves.
- Headless software-WebGL (SwiftShader) navigation back to classic `/` did not finish mounting `ClassicApp` within the 2.5 s post-navigation probe window; classic FreeCity regression is covered by the 40/40 passing vitest suite and production build.
- No natural audio engine for rail rumble/door chimes is included in this milestone.
