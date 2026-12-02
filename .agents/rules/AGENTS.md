# FreeCity 3D Game & Asset Rules (Isolated Workspace)

- This workspace configuration applies **only** to FreeCity (`open-city-3d-project`). Never mix ResearcX or external website rules/memories here.
- Preserve existing procedural city districts (`src/freecity/`), collision boxes (`civicCollisionBoxes.ts`), and gameplay physics (`cannon-es`) when adding new `.glb` assets.
- All Blender exports targeting FreeCity must use `1 Blender unit = 1 meter`, ground base at `Z=0` in Blender (`minY == 0` in Three.js), `+Y Up` (`export_yup=True`), packed PBR textures, and stay under 50,000 triangles per landmark building for smooth CPU/Adreno WebGL rendering.
- Follow the project's existing `GLTFLoader` pattern (`src/world/AirportTerminalAnnex.tsx`, `src/vehicles/carModels.ts`), placing runtime models under `public/models/<category>/`.
- Verify every change with `npm run typecheck`, `npm test`, `npm run build`, and headless WebGL/Playwright inspection.
