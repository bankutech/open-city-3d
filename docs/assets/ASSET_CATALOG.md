# OpenCity 3D — Asset Catalog

| File | Bytes | Size | SHA-256 | Meshes | Triangles | Materials | Textures | Bones / Animations | Status |
| --- | ---: | ---: | --- | ---: | ---: | ---: | ---: | --- | --- |
| `models/characters/civilian_a.glb` | 1,789,516 | 1.71 MB | `60f7fec2c35fc46b848d99da4c67f43213eea6d8464aa05ac683ffacf2a576d7` | 1 | 27,997 | 1 (`OPAQUE`) | 3 (KTX2) | 55 bones / `idle`, `look_around`, `walk`, `wave` | PASS (valid glTF 2.0) |
| `models/trees/oak_tree.glb` | 4,209,764 | 4.01 MB | `c32b9fe0ec875a7adaca31fb5e0b5a7a7afb042d5518515c6de5813c7459f2cc` | 3 | 35,238 | 2 (`plane_bark` + `plane_leaves` MASK) | 4 (KTX2) | Static | PASS (valid glTF 2.0) |
| `models/trees/palm_tree.glb` | 3,716,344 | 3.54 MB | `f5ae45200909beb774d19f74acdf2453ab8ff74acff766eae54b559929192e7d` | 3 | 26,578 | 3 (`cypress_bark`, `cypress_twig`, `cypress_leaves` MASK) | 4 (KTX2) | Static | PASS (valid glTF 2.0) |
| `models/trees/pine_tree.glb` | 4,342,348 | 4.14 MB | `937d65ec30f47b72800e684d9cb1c1b4524bcfbb1bcd65bd4532c1e28dd47f7b` | 3 | 46,910 | 4 (`pine_bark`, `pine_branch`, `pine_deadwood`, `pine_needles` MASK) | 4 (KTX2) | Static | PASS (valid glTF 2.0) |

All four assets use `EXT_meshopt_compression`, `KHR_mesh_quantization`, and `KHR_texture_basisu` (KTX2). OpenCity 3D configures `MeshoptDecoder` and local `/basis/` `KTX2Loader` transcoder files in `src/assets/configuredGltfLoader.ts`.
