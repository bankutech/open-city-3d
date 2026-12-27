# FreeCity / Open City 3D — Production Readiness & Recruiter Pack

**Verdict: RELEASE CANDIDATE (Portfolio / Demo-Ready) — NOT Certified Production-Ready**

Measured on **Windows 11 ARM64 · Qualcomm Adreno X1-45 (Direct3D11) · 15.6 GB RAM · Microsoft Edge (`1366×768`)**.
Original Blender library (`blender-assets/`, `619.4 MB`), runtime GLBs (`public/models/`, `366.8 MB`, `400/400` exports), and Git recovery tag `backup-pre-blender-migration` are preserved untouched. No push or deployment performed.

---

## 1. Architecture Diagram

```mermaid
flowchart LR
  subgraph Assets["Offline Asset Pipeline"]
    B["Blender 5.3.1 (.blend Library)\n300 locations · 11 hero interiors\n17 ground floors · 6 kits · showcase"]
    EXP["Headless Export Scripts\nexport-blender-library.py\nexport-targeted-blender.py"]
    OPT["compress-glb-textures.mjs\n(ffmpeg 1024px q=5)\nstorefronts_shells: 26.76 MB -> 2.05 MB"]
    B --> EXP --> OPT
  end

  subgraph Runtime["Three.js / React Three Fiber Runtime"]
    MAN["Manifests & Fit Overrides\nmanifest.json · blenderFitOverrides.json\n(300 IDs, <=2.0x XZ stretch)"]
    CACHE["RefCountedTemplateCache\nURL-keyed, bounded LRU,\nretry cooldown, 0 live disposal"]
    MERGE["mergeStaticByMaterial.ts\nOpaque batched by material.uuid\nTransparent glass kept separate"]
    WORLD["City World & Gameplay\nBlenderCityReplacement · MeridianHighStreetSlice\nBlenderExtendedAssets · HeroInteriorGltfLayer\nCannon-es PhysicsWorld · VehicleController"]
    HUD["Accessible HUD & Recovery\nFullMapModal · SettingsMenu (LOW-ULTRA)\nTutorialOverlay · WebGL lose/restore + gl.resetState()"]
    MAN --> CACHE --> WORLD
    MERGE --> WORLD
    WORLD --> HUD
  end

  OPT --> MAN
```

---

## 2. Exact Test Commands & Verified Results

| Command | Result | Evidence |
| --- | --- | --- |
| `npm run lint` | **PASS** | `tsc --noEmit && tsc -p tsconfig.node.json --noEmit` exited `0` (`task-1424`) |
| `npm test` | **PASS** | Full Vitest suite passed (`task-1424`; includes `physicsStabilityAudit`, `robustnessLifecycle`, `buildingAccessAudit`, `heroInteriorsAudit`, `mergeStaticByMaterial`, `blenderCityReplacement`, `meridianShowcase`, `ui`, `hudTransitions`, `settingsPresets`) |
| `npm run build` | **PASS** | `tsc -b && vite build` succeeded (`task-1424`, `1m 13s`) |
| `npm audit --omit=dev` | **PASS** | **`found 0 vulnerabilities`** (`task-1424`) |
| `vite preview` static check | **PASS** | HTTP `200 OK` with exact MIME types (`text/html`, `application/json`, `model/gltf-binary`, `application/wasm`) |

---

## 3. Native Hardware Benchmarks (`Qualcomm Adreno X1-45 D3D11`, `1366×768`)

| Check / Leg | Before Optimization | After Optimization | Notes |
| --- | ---: | ---: | --- |
| `0_spawn_baseline` | `7.5 FPS` (`5,016.6 ms` p95) | **`59.9 FPS` (`116.6 ms` p95)** | `task-1320` vs `task-1177` |
| `1_real_walk` (`Shift+W`, `18.45 m`) | `59.5 FPS` (`133.3 ms` p95) | **`59.9 FPS` (`16.8 ms` p95)** | Locked 60 FPS |
| `2_high_street` draw calls / FPS | `6,727` / `15.0 FPS` | **`2,236` / `29.9 FPS` (`33.5 ms`)** | `−4,491` calls (**−66.8%**) |
| `4_return_1` / `6_return_2` calls | `7,296` / `7,313` | **`2,415` / `2,416`** | `−67%` draw calls |
| 5-cycle GPU plateau (`task-1373`) | — | HS **`2,241→2,240→2,241` geom / `407→407→407` tex** | Beach **`2,211→2,211→2,212` / `400→400→400`** |
| 5-cycle JS heap (`task-1373`) | — | HS `728.9 → 612.8 → 655.5 MB` | Beach `690.8 → 556.4 → 628.5 → 562.2 MB` |
| Real `WEBGL_lose_context` (`task-1299`) | — | **`PASS`** | Overlay shown/cleared, `gl.resetState()`, `25` frames resumed, `0` errors |
| Real driving route (`task-1338`) | — | **`PASS`** (`15.12 m`, `51 KM/H`, Gear 2) | Walk → `F` enter → `W+D` → `S` brake → `F` exit, `0` errors |

**Evidence Screenshots**
- Plaza Grand Blvd (hero character, CC0 NPCs, shadows): [final_step_38.png](file:///C:/Users/Sagni/.gemini/antigravity/brain/3f86cd4e-a792-4451-ba64-fa22ea04e223/browser_evidence/1bd8a200-6745-4b21-aaf0-02fb533f76b7/final_step_38.png)
- Meridian High Street post-upgrade (`CORNER COFFEE`, `APEX STATIONERY`, `MERIDIAN PHARMACY`, `SOUTH PLAZA BAKERY`): [evidence_highstreet_after.png](file:///c:/Development/Projects/open-city-3d-main/docs/assets/evidence_highstreet_after.png)
- Real driving route (`APEX GT COUPE`, `51 KM/H`): [evidence_driving.png](file:///c:/Development/Projects/open-city-3d-main/docs/assets/evidence_driving.png)
- Tactical Map (`300` places, `11` landmarks, `Meridian High Street` fast-travel): [evidence_cinema.png](file:///c:/Development/Projects/open-city-3d-main/docs/assets/evidence_cinema.png)

---

## 4. Supported Devices & Remaining External Blockers

**Tested & Supported**
- Windows 11 ARM64 · Qualcomm Adreno X1-45 (Edge D3D11) — `30–60 FPS` on `LOW` (`MEDIUM` default with `autoQuality: true` hysteresis and background-tab GPU pause).
- Desktop Chromium/Edge with WebGL2; automatic software-GL degraded fallback (`detectSoftwareGl()`).

**Honest Blockers Before Production-Ready Sign-Off**
1. **Strict CSP header** not yet added to `vercel.json` (must allow `'wasm-unsafe-eval'` for `basis_transcoder.wasm`).
2. **Static asset hosting size**: `dist/` is `414.6 MB` (`public/models/` GLBs); public production hosting should offload `/models/` to CDN/object storage.
3. **Grand Cinema live search-input E2E**: automated selection timed out under `MEDIUM` `8.14M`-tri startup load (unit floor/aisle/seat geometry audit passes in `heroInteriorsAudit.test.ts`).
4. **Unrun checks**: physical iOS/Android touch testing, matched nighttime High Street screenshot, full 10-minute wall-clock soak, and the small foreground asphalt puddle mark / thin concrete curb strip.

---

## 5. Three Truthful, Quantified Resume Bullets

1. Engineered a **ref-counted, URL-keyed Three.js/React Three Fiber streaming pipeline** for **300 mapped city locations, 11 hero interiors, 17 expansion ground floors, and 6 environment kits**, maintaining a flat **GPU plateau across 5 consecutive stream-out/return cycles (`2,241→2,240→2,241` geometries, `407→407→407` textures)** with zero WebGL context errors.
2. Built a **headless Blender 5.3.1 → glTF/GLB export and `ffmpeg` compression pipeline** (`400/400` exports validated, `storefronts_shells.glb` compressed **`26.76 MB → 2.05 MB`**) plus deterministic bounded anisotropic fit overrides (**`≤ 2.0×` XZ stretch** across all 300 lots) and static material-batch merging.
3. Profiled and optimized real **Qualcomm Adreno X1-45 Direct3D11** rendering via native Edge CDP automation — boosting spawn FPS **`7.5 → 59.9 FPS`** (`p95 5,016.6 ms → 116.6 ms`), cutting Meridian High Street draw calls **`6,727 → 2,236` (−66.8%)** and lifting arrival FPS **`15.0 → 29.9 FPS`**, verified by live keyboard walk/drive (`51 KM/H`) and real `WEBGL_lose_context` recovery tests.

---

## 6. 90-Second Real Gameplay Demo Script

- **0:00–0:15 · Spawn & Street Walk (`Plaza Grand Blvd`)**: Boot `/?autostart=1`, show player character (`player.glb`) and rigged CC0 pedestrians with golden-hour shadows; hold `Shift+W` to sprint down the raised sidewalk (`59.9 FPS`).
- **0:15–0:35 · Real Driving (`APEX GT COUPE`)**: Walk up to `car-downtown-apex`, press `F` (Quick Guide auto-hides), accelerate & steer down Plaza Grand Blvd (`51 KM/H`, Gear 2), brake with `S`, exit with `F`.
- **0:35–1:00 · Map & Meridian High Street**: Press `M` to open the searchable 300-place Tactical Map, click **Meridian High Street** (`[-120, 0.25, -580]`), walk down the street showing **CORNER COFFEE**, **APEX STATIONERY**, **MERIDIAN PHARMACY**, and **SOUTH PLAZA BAKERY** glazed storefronts, striped awnings, and interior furnishings.
- **1:00–1:18 · Streaming & Graphics Settings**: Open `Menu → Settings`, show `MEDIUM` default with `Adaptive Auto-Quality ON`, live telemetry readout, and fast-travel to **Beach Slides & Sea** (`59.9 FPS`) and back.
- **1:18–1:30 · Grand Cinema & Closeout**: Enter **Grand Cinema** (`KeyE`) to show the 9-row stepped auditorium with smooth central aisle ramp and clean exit back to the city.
