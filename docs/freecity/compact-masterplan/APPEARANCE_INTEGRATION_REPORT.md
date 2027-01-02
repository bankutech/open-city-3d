# Compact Region Appearance, Rail & Dual-Lift Integration Report

**Date:** 2026-12-30  
**Scope:** Playable milestone for FreeCity Compact Region (`/?region=compact`) integrating the completed 650-site Blender appearance pass (`872,619,220` bytes total), real GLB-local collision metadata, walkable station ramps, animated coach doors, destination navigation, and dual independent elevators at `personal-hq` (Developer Dream House, 13 floors).  
**Classic Route & Originals:** `/` classic 300-site FreeCity world, existing Street HUD, and all Blender files under `public/models/blender/...` preserved untouched. No remote push, deploy, or paid dependencies added.

## Quick Local Launch

```powershell
# Development server (auto-opens http://127.0.0.1:3000/?region=compact)
.\scripts\start-compact-region.ps1 -Mode dev -Port 3000

# Production preview server (builds dist/ if missing)
.\scripts\start-compact-region.ps1 -Mode preview -Port 4173
```

## Key Integrations Completed

1. **On-Demand Appearance Streaming & Byte Budget** ([CompactTerrainAndCity.tsx](../../../src/region/CompactTerrainAndCity.tsx), [siteMetadata.ts](../../../src/region/siteMetadata.ts))
   - Reads `/models/blender/compact-region/appearance-site-registry.json` (`650` sites, `872,619,220` total bytes) — **never preloads** the region.
   - Streams nearby `appearance-sites/*.glb` and `appearance-metadata/*.json` via a bounded LRU cache capped at `MAX_LOADED_APPEARANCE_GLBS = 6` and `MAX_LOADED_APPEARANCE_BYTES = 32 MB` (load radius `210 m`, evict radius `320 m`; disabled in Low GFX mode).
   - Hides each loaded site's instanced placeholder to prevent duplicate massing.
   - Renders up to `MAX_ACTIVE_INTERIOR_LIGHTS = 4` nearest warm interior point lights from `interiorLightingAnchors` (guarded against redundant React re-renders).

2. **Exact GLB-Local Y-Up Collision & Stair Support** ([siteMetadata.ts](../../../src/region/siteMetadata.ts), [CompactRegionPlayer.tsx](../../../src/region/CompactRegionPlayer.tsx))
   - Transforms player coordinates into each loaded site's exact GLB-local Y-up frame using the identical registered `(position, yaw)` transform as the Three.js mesh.
   - Separates `walkable` boxes (floor slabs, landings, actual stair treads with `0.45 m` step-up) from `solid` walls/piers/partitions/glazing/counters while skipping overhead lintels/beams/roofs so real doorways stay passable.

3. **Walkable Station Ramps & Animated Train Doors** ([regionRuntime.ts](../../../src/region/regionRuntime.ts), [CompactRailNetwork.tsx](../../../src/region/CompactRailNetwork.tsx))
   - Added sloped walkable access ramps connecting every `T1` underground platform (`y = -11.4 m`) and `T2` elevated platform (`y = 10.6 m`) to the surface plaza.
   - Added smooth sliding door animation on the platform side driven by `getDoorOpenAmount(service, time)` (`1.6 s` open/close ramp; locked at `0` while moving).
   - Live status chips display `DOORS OPEN`, `OPENING`, `CLOSING`, or `DOORS CLOSED`.

4. **Dual Independent Playable Lifts at `personal-hq`** ([elevatorBank.ts](../../../src/region/elevatorBank.ts), [CompactElevatorBank.tsx](../../../src/region/CompactElevatorBank.tsx))
   - Reuses existing [elevatorController.ts](../../../src/interiors/elevatorController.ts) state machine (`createElevator`, `requestFloor`, `tickElevator`, `doorsOpen`, `panelButtons`).
   - Two independent panoramic glass-and-steel shafts (`Lift A` starting on `G`, `Lift B` starting on floor `6`) aligned to `personal-hq`'s front facade (`local x = ±3.2, z = 27.6`), spanning all **13 approved floors** (`0.26 m` base, `3.4923 m` floor-to-floor spacing derived from `interiorLightingAnchors`).
   - Includes **Call Lift A / Call Lift B**, **Enter** (blocked unless idle/aligned/open), 13-floor interior button panel (`G, 2..13`), smooth vertical car travel, **Exit locked while closing/moving/opening**, and physical landing exit on the destination floor without falling through the shaft.
   - Accessible even if `personal-hq` metadata is still streaming (shaft geometry is self-contained).

5. **Selectable 650-Site Destination Navigation** ([CompactRegionHUD.tsx](../../../src/region/CompactRegionHUD.tsx), [CompactTerrainAndCity.tsx](../../../src/region/CompactTerrainAndCity.tsx))
   - Added a searchable **Named Sites (650)** tab inside the `Map & Rail (Tab)` drawer showing city, distance from player, asset MB, and a **Nav** waypoint button that places a cyan vertical beacon in the 3D world. Generic `1,400` context rooftops are explicitly excluded.

## Prioritized QA Manifest (11 Priority Landmarks)

| Site ID | City | Asset Size | Streaming & Metadata | Visual / Functional Status |
|---|---|---:|---|---|
| `personal-hq` | freecity | 5.40 MB | Verified loaded + 4 interior lights | **Playable milestone** — brick/wood interior visible in screenshot; dual 13-floor lifts (`A` & `B`) E2E verified |
| `fac-meridian-rail-junction` | freecity | 0.92 MB | Metadata unit-tested (289 colliders) | **Playable** — T1/T2 origin interchange; solid walls block, lintels clear, stair treads walkable |
| `hillcrest-oldtown-regional-railway-station` | hillcrest | 1.10 MB | Registry verified | **Playable** — T1/T2 stop & ramp; detailed interior review deferred post-6 Jan |
| `harbor-civic-regional-railway-station` | harbor | 1.13 MB | Registry verified | **Playable** — T1/T2 Harbor terminus arrival/reversal/disembark E2E verified |
| `open-university` | freecity | 5.81 MB | Registry & metadata inspected | Streamable on demand; detailed interior QA deferred post-6 Jan |
| `tech-campus` | freecity | 7.16 MB | Registry & metadata inspected | Streamable on demand; detailed interior QA deferred post-6 Jan |
| `ai-research-center` | freecity | ~14 MB | Registry inspected (13,988 colliders, 600 lights) | Capped light anchor selection verified; detailed interior QA deferred post-6 Jan |
| `gaming-center` | freecity | 2.77 MB | Registry & metadata inspected | Streamable on demand; detailed interior QA deferred post-6 Jan |
| `harbor-commerce` | harbor | ~4 MB | Registry & metadata inspected | Streamable on demand; detailed interior QA deferred post-6 Jan |
| `fac-freecity-intl-airport` | freecity | 0.62 MB | Causeway walkability verified | Runway/apron pad + connectors walkable; full terminal gameplay deferred post-6 Jan |
| `fac-freecity-drift-circuit` | freecity | 0.31 MB | Registry verified | Pad present; racing gameplay deferred post-6 Jan |

## Verification Evidence

### Automated Checks
- `npm run typecheck`: **PASS** (`TYPECHECK_EXIT=0`).
- `npm test`: **PASS** (`TEST_EXIT=0`, **42/42 test files** passing, including `compactRegion.test.ts`, `compactRegionRuntime.test.ts`, `compactAppearanceRuntime.test.ts`, and `compactElevator.test.ts`).
- `npm run build`: **PASS** (`BUILD_EXIT=0`; code-split `CompactRegionApp-BImHkZEy.js`: **67.56 kB / 20.98 kB gzip**).

### Persistent Headless Edge E2E (`scripts/verify-compact-appearance-e2e.mjs`)
- **Result:** **PASS** (`exit 0`, **`errors: []`** — zero console/runtime exceptions).
- **Cold transfer (compact route):** `14,490,508` bytes (~13.8 MB) — vs `872.6 MB` full region.
- **SwiftShader software WebGL frame time:** ~`948 ms` (software rasterizer only; real Snapdragon X hardware GPU is substantially faster).
- **Streaming budget stats:** `loadedSiteCount: 6`, `loadedSiteBytes: 21,280,068` (20.3 MB <= 32 MB cap), `compiledColliderCount: 6`, `activeInteriorLights: 4` (<= 4 cap).
- **T2 Intercity Express (real UI button clicks):**
  - `t2BoardClicked: true` at Meridian Central (`0 km/h`, `DOORS OPEN`).
  - `t2MidrideTel`: `arc: 546.41 m`, `speedKmh: 126`, `doorsOpen: false`, `inTunnel: true` (West Ridge tunnel), `progressPct: 18%`.
  - `disembarkLockedWhileMoving: true`, `teleportBlockedInTransit: false`.
  - `arrivedHarbor: true` (`arc: 2971.07 m`, `direction: -1` reversed, `doorsOpen: true`, `arrived: true`).
  - `t2DisembarkClicked: true` -> Harbor Central platform (`level: "T2"`, `stop: 2`, `pos: [1145.53, 10.6, 112.71]`).
- **T1 Local Metro:** `t1BoardClicked: true` -> underground tunnel transit (`arc: 307.95 m`, `y: -12.5`, `speedKmh: 80`, `inTunnel: true`).
- **Dual Elevators (`personal-hq`):** `liftEntered: true`, `liftFloor5Pressed: true`, `liftLockedWhileMoving: true`, `liftArrivedFloor5: true`, `liftExitClicked: true` -> physically on Floor 5 (`y: 17.37`, `insideLift: null`).
- **Classic Route (`/`):** `classicRouteReady: true` (canvas and body rendered cleanly).
- **Note on earlier E2E failure root cause:** Earlier runs timed out because Edge's `--user-data-dir` was placed inside the repo where Vite's file watcher crashed with `EBUSY` on `Cookies-journal`. Moving it to `os.tmpdir()` and spawning Vite directly via Node fixed it permanently.

### Same-Run Screenshots (`docs/freecity/compact-masterplan/runtime-screenshots/`)
- `t2-departure.png` — Seated window view through `intercity-coach.glb` at Meridian Central (`GLBs: 4 (8.6 MB)`, `DOORS OPEN`).
- `t2-midride.png` — Live T2 transit screenshot.
- `t2-arrival-harbor.png` — Exterior cinematic tracking shot of the 3-car `intercity-coach.glb` consist arrived at Harbor Central (`ARRIVED`, `DOORS OPEN`, Hillcrest ridges visible).
- `t1-tunnel.png` — Underground `T1` metro tunnel view.
- `personal-hq-lifts.png` — Inside panoramic `Lift A` looking directly into textured brick/wood `personal-hq.glb` (`GLBs: 1 (5.4 MB)`, `Lights: 4`, 13-floor panel, `Floor G · CLOSING`, `Doors Locked`).
- `classic-route.png` — Classic FreeCity route verification capture.

## Plain Residual Limitations (Playable Milestone Scope)

- **Not all 650 sites are individually QA'd or fully interactive yet:** detailed site-by-site realism, interior furnishings/activities, and custom multi-floor elevators for the remaining landmarks are intentionally deferred until after 6 January per user priority.
- **Lifts currently implemented at `personal-hq` only** (`Lift A` and `Lift B`, 13 floors); other multi-floor sites use their streamed GLBs and stair treads from metadata until staged later.
- **Surface-to-platform navigation:** walkable sloped ramps exist geometrically and in physics (`sampleStationRamp`); HUD still provides a convenience ramp exit button.
- **Ambient train/lift audio** is not yet implemented.
- **Real GPU frame rate** on Snapdragon X hardware should be verified interactively by the user (headless numbers reflect SwiftShader software WebGL only).
