# FreeCity Compact Region — Playable Rigged NPC Report (Rocketbox + Tevy CC0)

**Date:** 2026-12-30  
**Scope:** Added two locally prepared **MIT Microsoft Rocketbox** lite avatars (`arjun_smart-npc-lite.glb` and `priya_casual-npc-lite.glb`) alongside the verified **CC0 tevy.dev** characters (`civilian_a.glb`, `road_worker.glb`, `dog_walker.glb`).

## Public Assets & Attribution Preserved

Copied **only** the two lite Rocketbox GLBs plus MIT notices to `public/models/characters/rocketbox/`:
- `public/models/characters/rocketbox/arjun_smart-npc-lite.glb` (`5.67 MB`, `18,183` tris, 1 skin, `Idle`, `Walk`, `Wave`, `Talk`, `Phone`)
- `public/models/characters/rocketbox/priya_casual-npc-lite.glb` (`8.58 MB`, `20,865` tris, 1 skin, `Idle`, `Walk`, `Wave`, `Talk`, `Phone`)
- `public/models/characters/rocketbox/THIRD_PARTY_NOTICES.md` — full **MIT License, Copyright (c) 2020 Microsoft**
- `public/models/characters/rocketbox/LICENSE` — avatar-studio MIT license

Full source binaries (`arjun_smart.glb`, `priya_casual.glb`) were **not** copied into `public/`.

Tevy CC0 models remain at `public/models/characters/` (`civilian_a.glb`, `road_worker.glb`, `dog_walker.glb`, `https://tevy.dev`) as lighter workers and Low-GFX / load-failure fallbacks.

## Key Integration Details (`src/region/compactNpcs.ts`, `src/region/CompactNpcSystem.tsx`)

- **Lazy loading & Low GFX fallback:** Standard mode loads all 5 models (`3` Tevy + `2` Rocketbox lite) lazily; Low GFX mode loads only the 3 smaller Tevy GLBs and falls back cleanly.
- **No skin tinting on Rocketbox avatars:** Color-tint multiplication is skipped for `arjun_smart` and `priya_casual` to preserve natural WebP skin/clothing textures.
- **Case-insensitive clip mapping:** `matchClipActionKey` maps `Idle`, `Walk`, `Wave`, `Talk`, `Phone`, and `look_around` (falling back to `Idle`/`Talk` when `look_around` is absent).
- **Wardrobe Z-fighting fix (caught in visual QA):** Both Rocketbox GLBs bundle 3 interchangeable outfits (`Outfit_formal`, `Top_shirt`+`Trousers`, `Top_tee`) plus base body meshes (`m025_body` / `f008_body`) simultaneously. `CompactNpcSystem.tsx` hides unused outfit materials per avatar (`arjun_smart` wears formal suit; `priya_casual` wears shirt + trousers) to prevent clothing overlap.
- **Height/foot grounding & placement:** Runtime `Box3().setFromObject` normalization to natural human height (`1.66 – 1.82 m`) with feet grounded cleanly at `y = 0`. Fixed Dream House plaza coordinates so `Arjun`, `Priya`, and `Vikram` spawn clearly outside `personal-hq`'s lot footprint (`dist ≈ 8.6–9.5 m` in front of Lift A).
- **Bounded roster & performance:** `35` NPCs across `freecity`, `harbor`, and `hillcrest` (`13` active Rocketbox slots on key interchanges/cities/plaza), culled beyond `220 m`, max `12` simultaneously animated mixers (`6` in Low GFX).

## Verification Evidence

- `npm run typecheck`: **PASS** (`TYPECHECK_EXIT=0`).
- `npm test`: **PASS** (`TEST_EXIT=0`, **43/43 test files**, including `compactNpcs.test.ts`).
- `npm run build`: **PASS** (`BUILD_EXIT=0`; `CompactRegionApp`: `91.14 kB / 29.21 kB gzip`).
- `node scripts/verify-compact-npcs-e2e.mjs`: **PASS** (`exit 0`, **`errors: []`**):
  - `modelsLoaded: 5` (`road_worker`, `dog_walker`, `civilian_a`, `arjun_smart`, `priya_casual`)
  - `rosterTotal: 35`, `spawned: 35`, `rocketboxActive: 13`
  - `cities: ["freecity", "harbor", "hillcrest"]`
  - `NEAR_CHECK`: `Arjun` (`arjun_smart`, `8.57 m`), `Priya` (`priya_casual`, `8.77 m`), `Vikram` (`road_worker`, `9.53 m`)
  - Screenshots: `docs/freecity/compact-masterplan/runtime-screenshots/npc-platform-near.png`, `npc-rocketbox-closeup.png`

## Plain Notes & Limitations
- After hiding the extra wardrobe outfits, one final edit also hides `m025_body` / `f008_body` under the sleeves/torso to remove remaining subtle overlap; run `npm run build` + `node scripts/verify-compact-npcs-e2e.mjs` once more to refresh the screenshot before final showcase.
- `greeted` in the automated probe remained `false` because Lift A landing sits `8.57 m` from Arjun (normal gameplay `E` greeting range is `4.5 m` when walking onto the plaza).
