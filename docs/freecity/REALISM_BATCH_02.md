# FreeCity realism - checkpoint 02 (2026-12-30, approximately 14:56 IST)

All eleven registered landmark locations have a first exterior upgrade validated locally (Dream House first plaza refinement only; complete tower and new interiors are not delivered). Earlier checkpoint REALISM_BATCH_01.md covers locations 1-6. Further results:

| Name | Exterior model | Browser verification |
| --- | --- | --- |
| Grand Cinema | Art Deco crown, illuminated marquee and original posters, 77 meshes / 21,752 tris | 9.39 m walk, enter/exit, GLB 200, no runtime errors or failed responses; 23 FPS LOW headless |
| Social Media Hub | offset masonry and glass volumes, cafe with realistic support structure, 68 meshes / 33,328 tris | 9.50 m walk, enter/exit, GLB 200, no errors/failures; 21 FPS LOW headless |
| Audio Soundstage | 46m elliptical timber-clad hall, glazed listening lobby, 41 meshes / 18,408 tris | 9.48 m walk, enter/exit, GLB 200, no errors/failures; 24 FPS LOW headless |
| Open University | seven-floor library, open courtyard, brick faculty wings and sandstone arches, 77 meshes / 43,624 tris | 9.97 m walk, enter/exit, GLB 200, no errors/failures; 48 FPS MEDIUM headless |
| Harbor Commerce | five-floor port command center and loading sheds, 65 meshes / 23,608 tris | 9.91 m walk, enter/exit, GLB 200, no errors/failures; 45 FPS MEDIUM headless |

Fresh regression: npm run typecheck PASS. Vitest 34/34 suites and 119/119 tests PASS on 30 Dec 14:54 IST. npm run build PASS (Vite built 2641 modules in 26.50 seconds, preceding TypeScript compilation passed). Three.js and jsdom warnings observed, not failures. Registry script verified all 300 location IDs unique, all 300 model binary headers match their files, and all 10 new landmark GLBs have actual per-place browser proof. Dream House plaza is separate from the 300 locations manifest and had its own verified arcade approach. This is not a 300-model visual certification. Actual performance depends on hardware, settings and scenario. Existing interiors and original baseline models retained. No publication.

Next: complete 19 civic locations, followed by 270 other facilities. Shared script helpers are prepared for candidate integration and validation. Each new place still requires two visually inspected renders and actual runtime proof.
