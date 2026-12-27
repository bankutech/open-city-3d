# FreeCity / Open City 3D — Release Verification & Portfolio Summary

Verified locally on **Windows 11 ARM64 · Qualcomm Adreno X1-45 (Direct3D11) · 15.6 GB RAM**.
All original `.blend` source files and Git recovery tag `backup-pre-blender-migration` are preserved. No push/deploy performed.

## Reproducible Commands
```powershell
npm run dev                                               # Local dev server (http://localhost:3000/?autostart=1)
npm run lint                                              # tsc --noEmit && tsc -p tsconfig.node.json --noEmit
npm test                                                  # Full Vitest suite
npm run build                                             # tsc -b && vite build
node scripts/run-native-route.mjs http://localhost:3000/?autostart=1
node scripts/generate-coverage-manifest.mjs               # Exported + mounted Blender GLB coverage
```

## Verified Native Hardware Benchmark (`1366×768`, `Qualcomm Adreno X1-45 D3D11`)
Source: `docs/assets/NATIVE_PLAYABLE_ROUTE_REPORT.json` (`task-1192` vs. baseline `task-1177`)

| Metric | Baseline (`task-1177`) | Optimized (`task-1192`) |
| --- | ---: | ---: |
| `0_spawn_baseline` median FPS / p95 | `7.5 FPS` / `5,016.6 ms` | **`59.9 FPS` / `116.6 ms`** |
| `1_real_walk` (`10.79 m`, `Shift+W`) | `59.5 FPS` / `133.3 ms` | **`59.9 FPS` / `33.3 ms`** |
| `2_high_street` draw calls / median FPS | `6,727` / `15.0 FPS` | **`4,596` / `20.0 FPS`** |
| `3_stream_out_1` & `5_stream_out_2` | `59.9 FPS` (`16.7 ms`) | **`59.9 FPS` (`16.7 ms`)** |
| Geometries plateau (`ret1 → ret2`) | `4,151 → 4,152` | **`2,808 → 2,808`** (`0` leak) |
| Textures plateau (`ret1 → ret2`) | `362 → 362` | **`347 → 347`** (`0` leak) |
| JS Heap (`return_2`) | `752.4 MB` | **`614.8 MB`** (`−137.6 MB`) |
| `contextPaused` / Console / HTTP ≥400 | `false` / `0` / `0` | **`false` / `0` / `0`** |

## Key Engineering & Asset Docs
- [BLENDER_COVERAGE_MANIFEST.json](file:///c:/Development/Projects/open-city-3d-main/docs/assets/BLENDER_COVERAGE_MANIFEST.json) — `400 / 400 OK` exported GLBs (`270.9 MB`), mounted paths, `300` fit overrides (`≤ 2.0×` XZ stretch)
- [BLENDER_RUNTIME_PROVENANCE.md](file:///c:/Development/Projects/open-city-3d-main/docs/assets/BLENDER_RUNTIME_PROVENANCE.md) — Static vs. rigged CC0 actor provenance & licensing
- [ART_DIRECTION_AUDIT.md](file:///c:/Development/Projects/open-city-3d-main/docs/assets/ART_DIRECTION_AUDIT.md) — 6-district visual review
- [ASSET_LICENSES.md](file:///c:/Development/Projects/open-city-3d-main/docs/assets/ASSET_LICENSES.md) — CC0 1.0 / CC BY 4.0 attribution records
- [FINAL_10_PROMPT_REPORT.md](file:///c:/Development/Projects/open-city-3d-main/docs/assets/FINAL_10_PROMPT_REPORT.md) — 10-work-order audit trail

## Evidence-Based Portfolio Bullets
- Engineered a **ref-counted, URL-keyed Three.js/R3F streaming pipeline** for **300 mapped city locations, 11 hero interiors, 17 expansion ground floors, and 6 environment kits**, maintaining an exact **0-leak GPU plateau (`2,808 → 2,808` geometries, `347 → 347` textures)** across repeated stream-out/return cycles.
- Built a **reproducible headless Blender 5.3.1 → glTF/GLB export + `ffmpeg` texture-compression pipeline** (`storefronts_shells.glb` compressed **`26.76 MB → 2.05 MB`**, 400/400 exports valid) with deterministic bounded anisotropic fit overrides (`≤ 2.0×` XZ stretch across all 300 lots).
- Profiled and optimized **real Qualcomm Adreno X1-45 Direct3D11 performance** via native Edge CDP automation — lifting spawn median FPS from **`7.5 → 59.9 FPS`**, cutting `p95` stall from **`5,016 ms → 116.6 ms`**, cutting High Street draw calls by **`2,131` (−32%)**, and reducing JS heap by **`137.6 MB`** with zero console or network errors.

## Honest Partial / Unrun Items
- Meridian High Street runs at **`~20 FPS`** (`4,596–5,070` unmerged calls on `LOW`); static material-batch merging is the next lever to reach `30–60 FPS`.
- Full automated CDP route covers spawn, real `Shift+W` walk, Map → High Street, and `2×` stream-out/return plateau; scripted vehicle driving (`F`), **Grand Cinema** floor selectors, live `WEBGL_lose_context` injection, and day/night same-camera diff after the south bay storefront upgrade remain manual checks.
- Not all 300 locations are full multi-room interiors; 220 are enterable via modular/program rooms + `11 + 17` exported Blender interior/ground-floor GLBs.
