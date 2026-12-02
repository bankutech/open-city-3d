# FreeCity — Asset Sourcing and Licence Policy

This document records how building assets are obtained, what was rejected, and why the
catalogue is built from code-authored geometry. It is the reference for anyone adding
assets to FreeCity later.

## 1. What this workspace can actually do

| Capability | Status in this workspace |
| --- | --- |
| Blender MCP (import, retopology, PBR, GLB export) | **Not connected.** No Blender MCP tool is available to this agent, so no model was imported into or exported from Blender. |
| Paid marketplace downloads (Sketchfab store, CGTrader, TurboSquid, BlenderKit premium) | **Not usable.** Requires a purchaser account and a per-asset licence; checkout cannot be completed automatically. |
| CC0 texture libraries (Poly Haven, ambientCG) | Usable in principle. FreeCity already generates its PBR maps procedurally, so no download was needed. |
| Free model kits (Kenney, Quaternius) | Usable, but they are deliberately low-poly and stylised — importing them would lower the realism of the existing procedural city, not raise it. |
| Code-authored geometry, materials and lighting | **Used for every building.** This is the pipeline the city actually runs on. |

## 2. Licence findings that shaped the decision

FreeCity is a source repository that also publishes its `public/` directory, so any
`.glb` placed there is downloadable as a stand-alone file. Marketplace licences do not
allow that:

- **TurboSquid** — "Giving away the 3D Model file itself is not allowed"; the model must be
  embedded in a proprietary format that users cannot extract. A public `.glb` fails that test.
  <https://www.turbosquid.com/licensing>
- **Sketchfab** — "You may not use the 3D asset in a way that allows others to use or access
  the 3D asset as a stand-alone file." <https://sketchfab.com/licenses>
- **CGTrader** — royalty-free licences cover use inside a project but not stand-alone
  redistribution of the source model. <https://help.cgtrader.com/hc/en-us/articles/360015124517>
- **Editorial-only models** (all three marketplaces) may not be used in a game at all.

Downloading a model and committing it to `public/models` would therefore breach the
licence of nearly everything a search would surface — exactly the "do not use stolen,
pirated or unlicensed models" rule. The only models that could be committed safely are
CC0 kits, which are stylistically wrong for this project.

## 3. Decision

Every catalogue building is authored inside this repository as parametric Three.js
geometry with procedural PBR textures:

- Geometry: `src/world/CityFacilities.tsx`, `src/world/LandmarkBuildings.tsx`,
  `src/world/CivicKinds.tsx`, `src/world/ProceduralCity.tsx`,
  `src/world/BuildingDetailSystem.tsx`.
- Materials: `src/world/textures.ts` (albedo + normal + roughness + emissive maps for
  concrete, brick, glass, travertine, asphalt, timber, stone and metal).
- Identity, LOD and provenance: `src/config/assetRegistry.ts`.
- Audit: `ASSET_AUDIT.md` and `ASSET_INVENTORY.json` in this folder.

Recorded provenance for every building is `externalModel: false` with a project-owned
licence, enforced by `src/__tests__/assetRegistry.test.ts`.

## 4. Pipeline the registry enforces

1. **Inventory** — `ALL_CITY_PLACES` (300 places) is the single source of truth. The
   registry maps each `buildingId` to exactly one asset; the test fails if a place is
   missing or duplicated.
2. **Identity** — FNV-1a hash of the building ID selects a massing variant, crown, roof
   signature, entrance treatment, facade rhythm and accent colour. Rebuilds are stable.
3. **Geometry** — bespoke per-arch-kind massing plus the detail layer's entrance
   forecourt and (for placeholder shell towers) a full authored facade.
4. **Materials** — vertex-coloured geometry sharing a small set of PBR materials, merged
   per district to keep draw calls low.
5. **LOD** — every asset records `near / mid / far` distances and a triangle budget.
   Chunks toggle on distance and are frustum culled by three.js.
6. **Audit** — `scripts/generate-asset-inventory.ts` regenerates the JSON and Markdown
   audit from the registry, so scores can never drift from the data.

Regenerate the audit after changing the catalogue:

```bash
npx esbuild scripts/generate-asset-inventory.ts --bundle --platform=node --format=esm --outfile=.tmp-assetgen.mjs
node .tmp-assetgen.mjs && rm .tmp-assetgen.mjs
```

## 5. Adding a licensed model later

If a real GLB is licensed for this project later:

1. Record `sourceUrl`, `author`, `licence` and `attribution` in the asset's `provenance`
   block, and set `externalModel: true`.
2. Store the `.glb` under `public/models/<buildingId>/` and load it through the existing
   loader path with `GLTFLoader`, `DracoLoader` where compressed.
3. Keep the collision AABB from the registry, or supply a simplified collision mesh; do
   **not** change the building ID, position or entrance — interactions depend on them.
4. Add an entry to the licence table below and keep the attribution string in the UI or
   credits file if the licence requires it.
5. Re-run the audit generator and the registry test.

## 6. Licence register

| Asset group | Files | Licence | Attribution |
| --- | --- | --- | --- |
| All catalogue buildings | Code-authored geometry + procedural textures | FreeCity project, all rights reserved | None required |
| `public/models/airport/airport-terminal.glb` | Pre-existing project asset (present before this work) | Project-owned per repository README | None required |
| Third-party models | None | — | — |

> Note: `public/models/airport/airport-terminal.glb` was already in the repository before
> this task and is not re-licensed here. It is the only binary model in the project.
