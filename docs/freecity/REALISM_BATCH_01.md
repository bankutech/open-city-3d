# FreeCity realism — checkpoint 01 (2026-12-30, 14:21 IST)

Scope: original individually authored exterior realism passes for the first six registered locations, not a whole-city production or photorealism certification. All baseline assets retained. 300-place status ledger: REALISM_300_TRACKER.json.

| Place | Exterior upgrade | Gameplay evidence |
| --- | --- | --- |
| Developer Dream House | Existing plaza source expanded with real entrance trim, inlaid approach, lighting and labels | Candidate GLB HTTP 200; actual walking 3.07 m; no runtime errors; headless LOW 14 FPS; whole-tower and complete interior refinement remain pending |
| YouTube Studio | 92 m / 18-floor tower and visible glazed media lobby; centered entry correction | Map fast travel, 9.97 m movement, E entry and Esc exit all pass; no runtime errors or failed HTTP responses; MEDIUM headless sample 41 FPS |
| AI Research Center | 138 m stepped twin-wing complex, bracing, skybridges, roof gardens and recessed atrium | Map fast travel, 10.12 m movement, entry/exit and centered door pass; no runtime errors or failed responses; LOW headless sample 25 FPS |
| Project Lab | 72 m / 12-floor foundry-style studio, arched masonry, roof lanterns, workshop | Travel, 10.04 m movement, entry/exit pass; no runtime errors or failed responses; LOW headless sample 29 FPS |
| Tech Innovation Campus | 64 m green terraces, rooftop PV array, visible lobby, optimized GLB | Travel, 9.96 m movement, entry/exit pass; no runtime errors/failed responses; LOW headless sample 30 FPS; GLB reduced 12.56 MB to 9.02 MB |
| Gaming Center | 48 m faceted esports arena, original illuminated venue graphics, visitor lobby | Travel, 9.69 m movement, entry/exit pass; no runtime errors or failed responses; LOW headless sample 24 FPS |

Fresh check after first six: npm run typecheck passed; Vitest 34/34 suites, 119/119 tests passed (14:19 IST run, 66.57s). Existing Three.js/jsdom deprecation and test-environment warnings were observed; no test failures. Gameplay checks use isolated native Edge headless browser at local Vite entry point and are sample FPS, not a performance guarantee. Each actual render and per-place game-qa.json lives under blender-assets/plaza/realism-v2 or blender-assets/realism-v2/<place>. Existing interior assets were preserved, not remade. The 300-place registry remains exactly 300 unique locations.

Next: Grand Cinema original Art Deco exterior. No remote commit/push or deployment performed. Continue one place at a time; do not count baseline models as completed new passes.
