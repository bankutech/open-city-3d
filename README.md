# Open City 3D

An interactive 3D coastal city built with React, Three.js, React Three Fiber, Drei, Zustand and Tailwind CSS. Explore districts on foot or by car, enter landmark buildings, and meet residents who go about their day.

## Requirements

- Node.js 20.19 or newer, or 22.12 or newer (required by Vite 7)
- A browser with WebGL 2 support

## Getting started

```bash
npm install
npm run dev
```

Open the printed local address. For a production build:

```bash
npm run build
npm run preview
```

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Typecheck and build for production |
| `npm run typecheck` | Typecheck only |
| `npm test` | Run the test suite |

## Controls

On foot: W A S D or arrow keys to move, Shift to sprint, Space to jump, drag to look, scroll to zoom.

Driving: W and S to accelerate and brake, A and D to steer, Space for the handbrake (drift), H horn, L headlights, F to exit.

Global: V changes camera view, E enters buildings and uses terminals, F enters or leaves vehicles, M opens the city map. Esc closes the open website panel or map first, then leaves a building, and otherwise opens the pause menu.

## Project layout

- `src/world` city geometry, buildings, terrain, weather and atmosphere
- `src/player` on-foot character and camera
- `src/vehicles` vehicle models, controls and live motion
- `src/cityLife` traffic and pedestrians
- `src/social` resident dialogue, conversations and speech bubbles
- `src/interiors` building interiors
- `src/navigation` pathfinding and map rendering
- `src/audio` sound engine
- `src/physics` collision and prop simulation
- `src/ui` HUD, map, settings and intro
- `src/store` global game state
- `src/__tests__` unit tests

## Customising destinations

Edit `src/config/destinations.ts` to change portfolio links, project lists, and the building destinations. The list in `PERSONAL_DESTINATION_IDS` controls which buildings appear under Personal on the map.

## Notes

- Settings are saved in local storage. If storage is unavailable the game still runs with defaults.
- The resident Maya remembers how many times you have met in local storage.
- Pedestrian dialogue is generated from templates on the client. No external AI service is required.
- A deprecation warning from React Three Fiber's internal clock is filtered in `src/main.tsx`.

## Known limits

See `docs/ENVIRONMENT_LIMITS.md` for features not yet built and what was not verified.

## Licence

Private project. All rights reserved.
