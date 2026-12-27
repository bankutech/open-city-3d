# OpenCity 3D — Download & Validation Report

## Summary

- **Candidate 1 (`civilian_a.glb`)**: Downloaded directly from `https://tevy.dev/models/casual-walker/v1/lod0.glb`. Exact byte size (`1,789,516 B`) and SHA-256 matched the source schema.org metadata. Verified CC0 1.0, 27,997 triangles, 55 bones, 3 KTX2 textures, 4 animations (`idle`, `look_around`, `walk`, `wave`).
- **Original Candidates 2, 3, 4 (Innerscene)**: The `/api/library/<slug>/download` endpoints returned HTTP 200 valid `glTF` binaries (~230 KB each), **but technical inspection caught that all three were notice-slab stub plaques** (materials `slab` and `notice`, 0 textures, bounding box `[0.19, 0.04, 0]`), NOT actual tree models. All three stubs were **deleted and rejected**.
- **Verified CC0 Replacements Downloaded from `tevy.dev`**:
  - `oak_tree.glb` ← `plane-tree` (`4,209,764 B`, 35,238 tris, `plane_bark` + alpha-mask `plane_leaves`, 4 KTX2 textures, CC0 1.0)
  - `palm_tree.glb` ← `italian-cypress-mature` (`3,716,344 B`, 26,578 tris, `cypress_bark` + `cypress_twig` + alpha-mask `cypress_leaves`, 4 KTX2 textures, CC0 1.0 — noted honestly as coastal cypress because `tevy.dev` has no palm model)
  - `pine_tree.glb` ← `scots-pine` (`4,342,348 B`, 46,910 tris, `pine_bark` + `pine_branch` + `pine_deadwood` + alpha-mask `pine_needles`, 4 KTX2 textures, CC0 1.0)
- **Decoder Support**: Copied Three.js `basis_transcoder.js` and `basis_transcoder.wasm` into `public/basis/` and wired `MeshoptDecoder` + `KTX2Loader` into `src/assets/configuredGltfLoader.ts`.
