# FreeCity / Open City 3D

![React](https://img.shields.io/badge/React-20232A?style=flat-square&logo=react&logoColor=white) ![Vite](https://img.shields.io/badge/Vite-646CFF?style=flat-square&logo=vite&logoColor=white) ![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white) ![Three.js](https://img.shields.io/badge/Three.js-000000?style=flat-square&logo=threedotjs&logoColor=white)

An interactive 3D coastal-city simulation with explorable urban environments, transport interfaces, React/Three.js scenes and a Node/SQLite backend.

**Hosted website:** [https://open-city-3d.vercel.app](https://open-city-3d.vercel.app)

An interactive 3D coastal metropolis and open-world simulation built with React, TypeScript, Three.js, React Three Fiber, Drei, Postprocessing, Cannon-es, Zustand, Tailwind CSS, Vite, and a Node/SQLite backend. Explore 300 buildings and facilities on foot, by road vehicle, watercraft, express rail, or helicopter, enter interior spaces, and interact with schedule-driven residents and systemic businesses.

## Requirements

- Node.js `>= 22.0.0`
- A modern desktop or mobile browser with WebGL 2 enabled

## Quick Start

```bash
npm install
npm run dev
```

For production verification and serving:

```bash
npm run typecheck
npm test
npm run build
npm run preview
```

To start the API server:

```bash
npm run server
```

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the Vite development server |
| `npm run build` | Compile TypeScript project references and build `dist/` |
| `npm run typecheck` | Run `tsc --noEmit` across the TypeScript sources |
| `npm test` | Run the complete Vitest unit and UI test suite |
| `npm run server` | Run the Node backend server (`server/index.ts`) |
| `npm run preview` | Preview the built production bundle locally |
| `npm run status` | Print JSON codebase, module, and API parity metrics |

## Controls

| Context | Key / Input | Action |
| --- | --- | --- |
| On Foot | `W` `A` `S` `D` / Arrows | Move |
| On Foot | `Shift` | Sprint |
| On Foot | `Space` | Jump |
| On Foot | `C` | Crouch |
| Driving | `W` / `S` | Accelerate / Brake & Reverse |
| Driving | `A` / `D` | Steer |
| Driving | `Space` | Handbrake / Drift |
| Driving | `H` | Horn |
| Driving | `L` | Headlights |
| World & Interiors | `E` | Interact, enter building, shop aisles, join queues, inspect plaques, start car wash |
| World & Interiors | `F` | Enter / exit road vehicle, boat, or helicopter |
| World & Interiors | `V` | Cycle camera perspective |
| World & Interiors | `M` | Open interactive city map & navigation directory |
| World & Interiors | `Esc` | Close active overlay, exit interior, or toggle pause menu |
| Mobile / Touch | On-screen controls | Touch virtual stick, interact, jump, sprint, and driving actions |

## Architecture & Directory Layout

- `src/world` — Terrain chunks, buildings (`CityFacilities.tsx`), the per-building detail and facade layer (`BuildingDetailSystem.tsx`), coastal structures, weather, `CarWashSystem.tsx`, `CarryProps.tsx`, aircraft/harbor systems, and colliders
- `src/player` — Character controller (`PlayerController.tsx`), articulated 3D avatar (`PlayerAvatar.tsx`) with hand carry animations, camera rig, and input handling
- `src/vehicles` — Vehicle physics, clearcoat/dirt materials (`VehicleModels.tsx`), stunt scoring, and vehicle controller
- `src/cityLife` — Instanced pedestrians (`PedestrianSystem.tsx`), traffic simulation (`TrafficSystem.tsx`), sidewalk network, routine walkers, airport living ops, and unified venue simulation (`worldSimulation.ts`)
- `src/interiors` — Interior scene orchestrator (`InteriorScene.tsx`), domain interior rooms (`FacilityInteriors.tsx`, `SpecializedInteriors.tsx`, `PersonalHQInterior.tsx`, `MeridianInterior.tsx`), `InteriorLivingNPCs.tsx`, and interior validator
- `src/config` — Canonical 300-place city registry (`cityPlaces.ts`, `cityPlacesData.ts`), centralized per-building asset registry with LOD and licence provenance (`assetRegistry.ts`), schedules (`citySchedule.ts`), transit routes, building quality audit (`buildingQualityAudit.ts`), and destination definitions
- `src/economy` — Grocery/retail catalog, wallet & ledger, business accounting, and recreation progress
- `src/store` — Zustand global stores (`useGameStore.ts`, `useGroceryStore.ts`, `useServicesStore.ts`, `useBusinessStore.ts`, `useRecreationStore.ts`) and modular slices (`src/store/slices`)
- `src/navigation` — Road/sidewalk pathfinding and canvas map rendering
- `src/audio` — Procedural Web Audio synthesizer (`AudioEngine.ts`)
- `src/physics` — Building collision, vehicle separation, and prop physics (`PhysicsWorld.ts`)
- `src/ui` — Responsive HUD, interactive map modal, place services sheets, and shopping dialogs
- `server` & `api` — Shared Node HTTP handler (`server/core/httpHandler.js`) and Vercel serverless entrypoints
- `src/__tests__` — Automated Vitest unit, layout, integrity, simulation, and UI test suites

## Core Gameplay Systems

- **Living 300-Building City**: Landmarks, civic centers, residential estates, healthcare campuses, transit hubs, shops, cafes, museums, industrial sites, and road-connected entrances managed across open/closed day and night schedules.
- **Full Grocery Lifecycle**: Interactive 3D hand baskets and rolling trolleys, stocked multi-aisle picking, balanced multi-lane checkout queueing (`DynamicQueueManager`), animated cashiers scanning items, payment settlement, physical bag carry animations, and trunk loading on parked vehicles.
- **Interactive Museums**: Themed exhibition halls (`natural`, `maritime`, `aviation`, `railway`, `royal`, `art`), admission ticket & guided curator tour desks, glass vitrines, inspectable info plaques, gift shop, and live docent/visitor simulation.
- **Drive-Through Car Wash & Vehicle Care**: Unobstructed drive-through tunnel collider, animated gantry arch, rotating cloth brushes, foam & high-pressure spray jets, blower dryer, attendant animations, NPC customer cycle, and dynamic grime-to-gloss vehicle clearcoat rendering.
- **Transit, Emergency & Airport Ops**: Express rail circuit, bus/rail/ferry fast-travel, police/ambulance/fire dispatch responses, Western Airport terminal/apron operations, and harbor watercraft/helicopter flight.

## API Endpoints

All serverless handlers in `api/` share `server/core/httpHandler.js` with `server/app.ts`:

- `GET /api/health`
- `GET /api/profile`, `PUT /api/profile`
- `GET /api/inquiries`, `POST /api/inquiries`, `PATCH /api/inquiries/:id`
- `GET /api/stats/landmarks`, `POST /api/stats/landmarks/:id/visit`

## Asset pipeline and licence

Every catalogue building is authored in-repository as parametric geometry with procedural PBR textures; no third-party model files are redistributed. Per-building asset identity, LOD budgets and licence provenance live in `src/config/assetRegistry.ts`. The generated audit (`docs/freecity/ASSET_AUDIT.md`, `docs/freecity/ASSET_INVENTORY.json`) and the sourcing policy (`docs/freecity/ASSET_SOURCING.md`) are regenerated with:

```bash
npx esbuild scripts/generate-asset-inventory.ts --bundle --platform=node --format=esm --outfile=.tmp-assetgen.mjs
node .tmp-assetgen.mjs && rm .tmp-assetgen.mjs
```

## Licence

Private project. All rights reserved.
