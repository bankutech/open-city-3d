# Fixes: smoothness, lag and collision

## Collision / physics
- Kinematic player and vehicle pushers now set `aabbNeedsUpdate` every frame. cannon-es only
  refreshes a body's broadphase box when that flag is set, so writing `position` alone meant
  the pushers never hit props.
- Physics ground matches the walkable surface: 72 static slabs at SIDEWALK_HEIGHT on fully raised
  blocks. Props no longer sink through sidewalks.
- On-foot movement collides with parked cars, moving traffic, pedestrians, and solid street props
  (palms, oaks, fountains, billboards, bus shelters). Trees don't block the camera.
- Wall resolution runs two passes so corners between obstacles don't leak.
- Inactive traffic agents no longer act as invisible obstacles.

## Smoothness / lag
- Physics, traffic and vehicle exit read per-frame telemetry (`liveMotion.ts`) instead of the
  10 Hz Zustand snapshot.
- Vehicle groups are positioned only by their per-frame loop; stale React props can no longer
  snap them back.
- Exiting a vehicle uses the live pose.
- Pedestrians rendered as four instanced meshes, drawing only walkers in range.
- Collision queries reuse buffers instead of allocating per call.
- Auto day/night time is written to the store about 4 times per second, not every frame.

## Known limitations
- Pedestrians are pushed by the player but don't react to the player beyond that.
- Traffic stops for a player on the road; it does not physically bump them on foot.

## Round 2: interiors and glitches

### Interiors (rebuilt)
- Real rooms built from a wall layout: solid masonry around door and window openings, glass with
  mullions, skirting boards, a floor, a ceiling and light panels (see `interiors/architecture.tsx`).
- Procedural textures (walnut, oak, marble, tile, carpet, plaster, screens, rugs, art) generated
  once on a canvas; no network assets (see `interiors/surfaces.ts`).
- Furniture kit with real parts (desks, chairs, sofas, bookshelves, plants, monitors, server racks,
  elevators, cinema seats, bars, kiosks; see `interiors/furniture.tsx`).
- Contact shadows under furniture so objects sit on the floor, and procedural room reflections.
- Furniture collision: the player walks around every registered footprint (`<Blocker>`).
- Personal HQ floor 1 (lobby) and floor 25 (executive suite with skyline glass) are fully laid out.
- The other eight buildings each have a themed room on the same shell (studio, lab, AI lab,
  gaming, cinema, university, campus, social hub).
- A city backdrop is visible through every window.

### Glitches and lag
- Sun shadows snap to whole shadow-map texels (the old 8 m step made shadows shimmer while moving),
  plus a normal bias to remove acne.
- The environment reflection map is rebuilt only at day/dusk/night changes, not every two hours.
- The render rate drops to 20 fps while a menu, overlay, the map or pause is open.
- Held movement keys are cleared on window blur or tab hide. Previously the character could keep
  running after alt-tabbing.
- Interior shadow frustum fitted to the room; per-frame vector allocations removed.

### Developer
- In development builds, `window.__openCity` exposes the game store (stripped from production).

## Round 3: resume content

- Personal HQ floor 25 kiosk and the Personal HQ website overlay now show Sagnik Mitra's resume:
  experience, skills, projects, education, certifications and achievements (`src/config/destinations.ts`).
- Resume PDF is served from `public/resume.pdf` and downloadable from the Resume & Skills tab.
- GitHub and LinkedIn links point to the profiles from the resume. Project repo links point to the
  GitHub profile until individual repo URLs are added.
- Placeholder content still present for the other buildings (YouTube, AI, gaming, social lists).

## Round 4: full map grouping

- The full map (M) sidebar is split into **Personal** and **Other** sections.
- Personal buildings are listed in `PERSONAL_DESTINATION_IDS` in `src/config/destinations.ts`:
  Personal HQ, YouTube Studio, Project Lab and Social Media Hub. Edit that list to move buildings.

## Round 5: intro flyover, handoff and hero prop cost

### Intro video (landing page)
- The old flyover clipped through towers. About 12% of its camera samples sat inside building
  boxes on the Bayview leg, and the loop reset teleported the camera about 620 m every cycle.
- The flyover is now a closed spline built once in `ui/introPath.ts`. Altitude rises wherever a
  tower would fill the frame, with a capped climb rate, so the lens always clears the roofline.
- `IntroCameraRig` reads precomputed samples and lerps them. No per-frame spline work, no
  `matchMedia` call and no vector allocations.
- `src/__tests__/intro.test.ts` guards against regressions: no samples inside a building, no
  low passes beside towers, a seamless loop wrap and gentle climb rates.

### Intro to street handoff
- Pressing Enter seeds the follow camera from the flyover's final pose and eases it down for
  about 2.6 s, instead of cutting from altitude to the spawn point.

### Lag
- Atmosphere: the sky palette is rebuilt only when the hour moves more than 0.012 h or the weather
  changes. Sun direction, fog and background reuse scratch objects instead of allocating each frame.
- Hero props (gas stations, cranes, benches, bus shelters...): geometry and materials are shared
  through `world/heroKit.ts`. About 26 mesh parts used to mint their own buffers and materials.
- Favicon added, which removes the console 404.

## Round 6: match the city to the Sector 01 map

- Build: `typescript` is now a dev dependency. Before, `npm run build`, `npm run typecheck` and `tsc -b` failed on a clean install because the compiler was not declared.
- Height legend: the Personal Headquarters tower is 184 m (was 215 m), and the shortest houses are 6 m (was 8 m), matching the map's "6 m to 184 m" legend.
- Labels: the Midtown district is named "Midtown" and the east-west highway is "HWY 1 · Coast Line", matching the map.

## Round 7: central landmark layout (no visual change)

- New `src/config/landmarkLayout.ts` is the single source for landmark world positions and atlas pin positions.
- `destinations.ts` and the map pins now read from it. Positions are unchanged.
- Test `landmarkLayout.test.ts` guards against drift.
- Relocating landmarks to the illustration is NOT done. It requires regenerating the road and block grid first (see `stage1_2_audit/landmark_audit.txt`).
