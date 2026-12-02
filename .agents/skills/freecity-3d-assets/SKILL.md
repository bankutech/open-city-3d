---
name: freecity-3d-assets
description: FreeCity-specific workflow for creating realistic 3D buildings/props/vehicles in Blender 5.3 via MCP, exporting optimized GLBs, and integrating/testing them inside Three.js / React Three Fiber.
---

# FreeCity 3D Game & Realistic Asset Production Workflow

## 1. Architecture & Scale Conventions
- **Stack**: React 19 + `@react-three/fiber` + `@react-three/drei` + `three@0.187.0` + `cannon-es` + Express/SQLite server (`server/`).
- **World Coordinates**: `1 unit = 1 meter`, `Y` is vertical up (`minY = 0` sits flush on terrain/sidewalk).
- **Knowledge Graph**: Consult `graphify-out/` before refactoring core world modules (`src/freecity/`, `src/world/`).

## 2. Blender -> GLB Asset Pipeline
1. Enable the `blender` Antigravity plugin and launch Blender 5.3.0 (`C:\Program Files\Blender Foundation\Blender 5.3\blender.exe`).
2. Model with `bmesh` (beveled mullions, recessed curtain glazing, doors, rooftop HVAC/solar/parapet, visible interior) and keep triangle counts web-safe (<= 50k triangles for hero buildings, <= 15k for street props/vehicles).
3. Pack generated procedural `bpy.data.images` (`img.pack()`) and export via `bpy.context.temp_override(...)` to `public/models/<category>/<asset>.glb` with `export_yup=True`, `export_apply=True`.
4. Close Blender after export to reclaim ~740–1,300 MB RAM.

## 3. FreeCity Integration & Verification
1. Validate the exported `.glb` binary and bounding box with `GLTFLoader`.
2. Wire into FreeCity following `src/world/AirportTerminalAnnex.tsx` (`loader.loadAsync` + `castShadow`/`receiveShadow`) and update collision/destination metadata if interactive.
3. Run `npm run typecheck`, `npm test`, `npm run build`, and verify WebGL rendering + zero console errors in Playwright.
