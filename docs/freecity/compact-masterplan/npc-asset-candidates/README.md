# Rocketbox NPC candidates (30 Dec 2026)

Source: https://github.com/memoriesrohit/avatar-studio/tree/2fd9ec82fbe1613d40ae38aadcca3f410725f740/models
Original asset library: https://github.com/microsoft/Microsoft-Rocketbox (MIT); the complete copyright and permission text is in THIRD_PARTY_NOTICES.md. Avatar Studio code is also MIT; LICENSE is preserved. Source previews are catalogue thumbnails, not actual FreeCity screenshots.

| Candidate | Original bytes | Lite bytes | Triangles | Rig/animations |
|---|---:|---:|---:|---|
| arjun_smart | 10,984,616 | 5,672,664 | 18,183 | one rig, Idle, Walk, Wave, Talk, Phone |
| priya_casual | 13,471,776 | 8,582,240 | 20,865 | one rig, Idle, Walk, Wave, Talk, Phone |

The original GLBs are downloaded directly from the pinned commit. prepare-npc-lite.cjs conservatively removes unused zero-default facial morphs and extra clips, compacts the remaining buffers, and preserves rig, skin, meshes, and WebP materials. No additional dependencies. These are prepared candidates, not yet game-integrated or visually verified in the game. Source binaries and lite outputs coexist here until the integration is accepted; do not load full assets into the public world. Lazy load only a bounded number of near-range higher-detail actors, keep existing CC0 tevy characters for medium range/fallback, and test successful loading, normal proportions, orientation, foot placement, locomotion speed, game draw-call impact and animation transitions. Map look_around to idle or Talk only if visually appropriate. Preserve MIT notices with public files if distributed.

Original SHA256: arjun 1112221255e1da4da05b5200f314694c98e37988f00937048a5cea1327debd32; priya c56dc61a98d803e9cd30885f77fc05a2285494c0634642084d00b232e99fdb51.
Lite SHA256: arjun b4fde26a32b5eb665d6cf1b150431b3cfe58023b6ff54c7ed5752202e06835c0; priya 0721d56d9c58f847ef6d40f54e5dd1afdacf1ad3966df60013a706e85cce606b.
