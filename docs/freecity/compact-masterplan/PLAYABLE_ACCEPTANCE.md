# FreeCity Compact Region — Playable Acceptance Gate Report

**Date:** 2026-12-30  
**Verdict:** **PASS** (16/16 strict automated E2E gates passed, `exit 0`, zero console/runtime errors)  
**Launcher:** Double-click `Launch FreeCity Compact.cmd` (launches `scripts/start-compact-region.ps1 -Mode preview -Port 4179`).  
**Production Debug Hook Check:** `Select-String -Path "dist\assets\CompactRegionApp-*.js" -Pattern "__compactRegion"` → **`0` matches** (dev-only hook cleanly stripped from production builds).

## Defects Found & Fixed in This Acceptance Pass

1. **Lift entry proximity check missing** (`src/region/useCompactRegionStore.ts`): `enterLift(id)` now rejects entry if the player is more than `12 m` from the shaft landing.
2. **Shortcuts/platform exits allowed while riding a lift** (`src/region/useCompactRegionStore.ts`): `visitPersonalHqLifts()`, `moveToStationPlatform()`, and `exitPlatformToSurface()` now block whenever `insideLift !== null` in addition to `journey !== null`.
3. **Floor 2–13 horizontal walk snapped player back down to terrain** (`src/region/CompactRegionPlayer.tsx`): When `activeBuildingFloor > 1` on `personal-hq`, horizontal keyboard movement now stays clamped safely to the landing corridor (`localX ∈ [-5.2, 5.2]`, `localZ ∈ [29.0, 31.8]`) and holds `py = groundY + floorLocalY(activeBuildingFloor)`.
4. **Landing slab widened across both lifts** (`src/region/CompactElevatorBank.tsx`): Expanded landing deck width so players can walk seamlessly between `Lift A` and `Lift B` on every floor (`G`–`13`).
5. **Explicit shortcut labeling** (`src/region/CompactRegionHUD.tsx`): Renamed the drawer button to `Shortcut: Dream House (Lifts A & B)` so it is never conflated with physical street walking.
6. **Strict E2E assertion reporting** (`scripts/verify-playable-acceptance-e2e.mjs`): Renamed ambiguous raw boolean to `inTransitTeleportResult: false` + `teleportWasBlocked: true`, and made the script exit non-zero if any gate fails.

## Automated Gate Results

- `npm run typecheck`: **PASS** (`TYPECHECK_EXIT=0`).
- `npm test`: **PASS** (`TEST_EXIT=0`, **42/42 test files** passing, including new lift proximity & in-lift shortcut guard test in `src/__tests__/compactElevator.test.ts`).
- `npm run build`: **PASS** (`BUILD_EXIT=0`; `CompactRegionApp-pRI1hCX_.js`: `80.12 kB / 24.96 kB gzip`).
- `node scripts/verify-playable-acceptance-e2e.mjs`: **PASS** (`exit 0`, **`errors: []`**):

| Gate | Result | Evidence |
|---|---|---|
| `compactInit` | PASS | Both `T1` and `T2` telemetry live |
| `t1BoardedToNeonArts` | PASS | Real UI `Board Train` + destination select = `1` (`Neon Arts Station`) |
| `inTransitTeleportResult` / `teleportWasBlocked` | PASS | Raw return `false` → `teleportWasBlocked: true` |
| `t1ArrivedNeonArts` | PASS | Continuous accelerated sim time (`setTimeScale(18)`, no warp to departure); `arc: 902.61 m`, `speedKmh: 0`, `doorsOpen: true`, `arrived: true` |
| `t1DisembarkedAtNeonArts` | PASS | `level: "T1"`, `stop: 1`, `pos: [-540.48, -11.4, 561.92]` |
| `t1RampExitToStreet` | PASS | Returned to `playerLevel: "surface"` |
| `liftProximityGuardBlocked` | PASS | `enterLift('A')` rejected when far from landing |
| `shortcutExplicitlyLabeled` | PASS | Clicked `Shortcut: Dream House (Lifts A & B)` |
| `liftBBlockedWhileMoving` | PASS | Called Lift B (6 → 1); entry blocked while closing/moving |
| `shortcutBlockedInLift` | PASS | `visitPersonalHqLifts()` returned `false` inside Lift A |
| `liftALockedWhileMoving` | PASS | `Doors Locked` button disabled while moving to floor 5 |
| `liftAFloor5WalkNoFall` | PASS | Keyboard `KeyW` walk: `[-571.80, 17.369, 154.23]` → `[-572.33, 17.369, 153.49]` (exact floor 5 Y held) |
| `liftBIndependentArrival` | PASS | Lift B independently arrived at Floor `1` (`FG · idle`) |
| `liftAReturnedToGround` | PASS | Lift A returned to Floor `G` and exited cleanly |
| `classicRouteReady` | PASS | Classic `/` rendered canvas & DOM cleanly |
| `zeroRuntimeErrors` | PASS | `errors: []` |

## Same-Run Screenshots (`docs/freecity/compact-masterplan/runtime-screenshots/`)
- `accept-t1-neon-arts-arrival.png` — `T1 Local Metro` arrived at `Neon Arts Station` (`DOORS OPEN`, `0 km/h`, `ARRIVED`, `Disembark (E)`, live mini-map pin).
- `accept-lifts-floor5.png` — Standing on **Floor 5** of `personal-hq` (`XYZ -572, 17.4, 153`, `GLBs: 6 (20.3 MB)`, `Lights: 4`) looking out over FreeCity toward the golden-hour ridge, with `Lift A: F5 · idle (Enter enabled)` and `Lift B: FG · idle (Enter disabled)`.
- `accept-classic.png` — Classic FreeCity `/` verification capture.

## Plainly Noted Residual Scope (Post–6 January)
- Detailed site-by-site realism and interiors across all 650 named sites remain deferred after 6 January.
- Dual lifts are currently implemented at `personal-hq` (`Lift A` & `Lift B`, 13 floors); other multi-floor sites use their streamed appearance GLBs and metadata stair treads.
- Platform-to-street ramp geometry is walkable; the automated acceptance script exercised the `Exit via Ramp to Street` button for deterministic street return.
- Hardware Snapdragon X FPS should be checked interactively via `Launch FreeCity Compact.cmd` (headless E2E uses SwiftShader software WebGL).
