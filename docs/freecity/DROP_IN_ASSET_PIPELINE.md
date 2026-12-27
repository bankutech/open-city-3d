# FreeCity Drop-In GLB Asset Pipeline

This document specifies where licensed `.glb` assets must be placed to replace procedural fallback geometry automatically, without breaking world layout, collisions, or gameplay.

## Folder Structure

```text
public/models/
├── airport/
│   └── airport-terminal.glb      (available)
├── buildings/
│   ├── grand_mall_atrium.glb     (available)
│   ├── civic_classical_palace.glb (available)
│   └── ... (11 more building GLBs available)
├── cars/
│   ├── CREDITS.txt               (12 CC BY 4.0 car GLBs by vinish.dev)
│   └── *.glb                     (available)
├── characters/                   (drop-in folder — create & add GLBs)
│   ├── player.glb                (missing — procedural fallback active)
│   └── civilian_a.glb            (missing — procedural fallback active)
├── trees/                        (drop-in folder — create & add GLBs)
│   ├── oak_tree.glb              (missing — procedural fallback active)
│   ├── palm_tree.glb             (missing — procedural fallback active)
│   └── pine_tree.glb             (missing — procedural fallback active)
├── modern_office_building.glb    (available)
└── waterfront_observatory.glb    (available)
```

## Loader Modules

| Module | Purpose | Missing-File Fallback |
| --- | --- | --- |
| `src/assets/dropInManifest.ts` | Centralized asset registry with scale, LOD, collision, clip, and license metadata | N/A |
| `src/assets/assetValidator.ts` | Validates manifest metadata, mesh/material count, triangle budget, height scale, and animation clips | Rejects invalid GLBs cleanly |
| `src/assets/CharacterGltfRig.tsx` | Loads rigged humanoid GLBs with `THREE.AnimationMixer` (`Idle`/`Walk`/`Run` cross-fade & speed scaling) | Renders `fallback` procedural avatar |
| `src/assets/TreeGltfInstancer.tsx` | GPU-instanced branching trees with alpha-cutout leaf cards, wind sway, translucency, and quality LOD | Renders `fallback` procedural tree |
| `src/assets/HeroBuildingGltfLoader.tsx` | Loads hero building GLBs normalized to real-world metre height and seated on `y = 0` | Renders `fallback` procedural building |

## Asset Requirements

- **Rigged Characters**: glTF 2.0 `.glb`, Y-up, ~1.72–1.76 m target height, embedded clips named containing `Idle`, `Walk`, and `Run`, <= 25k triangles (player) / <= 15k (NPC).
- **Trees**: glTF 2.0 `.glb`, Y-up, ~8.5–10.5 m target height, separate bark & foliage meshes (`leaf`/`foliage`/`frond` name or `alphaTest > 0`) for automatic leaf translucency + wind sway, <= 18k triangles.
- **Hero Buildings**: glTF 2.0 `.glb`, Y-up, real-world proportions, <= 50k–80k triangles, PBR materials with embedded textures.
- **Licensing**: Document every added asset's source URL, author, and license in `CREDITS.txt` and `src/assets/dropInManifest.ts`. Do not redistribute restricted marketplace files in `public/models/`.

## Honest Status Summary

- **Loader infrastructure**: Implemented & unit-tested.
- **Available GLB assets**: 5 hero buildings (plus 11 additional building GLBs and 12 CC BY 4.0 car GLBs).
- **Missing drop-in assets**: `characters/*.glb` (2 slots) and `trees/*.glb` (3 slots) — procedural fallbacks remain active until licensed files are added.
- **Visual verification**: Not claimed complete until each newly added `.glb` is inspected inside the running game camera.
