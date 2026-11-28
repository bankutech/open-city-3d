# Open City 3D: Project Status and Verification Checklist

**Status:** Core city is complete and tested. Several advanced NPC features are partially built. See "Not yet built" before relying on any feature.

Snapshot: 99 source modules, about 45,000 lines of TypeScript, 25 test files, 160 unit tests.

## 1. Quick start

```bash
node -v          # must be 20.19+ or 22.12+
npm install
npm test         # expect: 160 passed
npm run build    # expect: built with no errors
npm run dev      # open the printed local address
```

## 2. Feature status

| Area | Feature | Status |
| --- | --- | --- |
| Intro | Flyover that stays above towers, closed loop, skip with Enter, Space or Esc | Built and tested |
| Intro | Smooth handoff from flyover to street | Built, code-checked (not browser-tested) |
| City | Procedural city, roads, terrain, weather, day/night | Built |
| City | Landmark buildings with entry prompts | Built |
| Player | Third-person, first-person, aerial and cinematic cameras | Built |
| Player | Walking, sprinting, jumping, collision with props and cars | Built and tested |
| Vehicles | Parked and driveable cars, traffic | Built and tested |
| Interiors | Personal HQ (floors 1 and 25) and themed rooms | Built |
| Map | Full map (M) with GPS route | Built |
| HUD | Top bar, minimap, prompts, game-style buttons | Built. Button styling not screenshot-verified |
| Settings | Graphics, audio, weather, time, pause menu | Built |
| Pedestrians | Walking pedestrians, knock-down physics | Built and tested |
| Conversations | Two NPCs pair up and talk in turns, floating bubbles | Built and tested (logic). Bubbles verified in styled preview only |
| Conversations | Memory of past meetings per pair (session only) | Built and tested |
| Resident | Maya the barista greets you, remembers meetings in local storage | Built and tested (logic). Not seen on screen |
| Persistence | Settings saved in local storage | Built |

## 3. Not yet built

See `docs/ENVIRONMENT_LIMITS.md` for the reason each item is missing.

These were requested but are not in this version. Do not expect them.

- Group conversations of three or more NPCs
- NPCs walking over to start a conversation
- Gestures, head nods and facial expressions during talk
- NPCs reacting to the player beyond Maya's greeting
- Conversation history panel
- Daily schedules and needs for NPCs
- Rigged human character models (pedestrians are still box figures)
- Audio for footsteps, traffic and conversations
- Persistent NPC lives across reloads (only Maya's meeting count persists)

## 4. Verification checklist

Mark each item PASS or FAIL.

### Setup
- [ ] `node -v` shows 20.19+ or 22.12+
- [ ] `npm install` finishes with no errors
- [ ] `npm run typecheck` finishes with no errors
- [ ] `npm test` reports 160 passed
- [ ] `npm run build` finishes with no errors

### Browser, no errors
- [ ] Open the dev address. The intro flyover plays without the camera passing through buildings
- [ ] Press Enter (or Space or Esc) to skip the intro. The camera drops into the street smoothly
- [ ] Walk with W A S D. Movement is smooth and the character stops at walls
- [ ] Press E at a building entrance. The prompt appears and entering works
- [ ] Press F near a parked car. You can drive it
- [ ] Press V. The camera cycles through its modes
- [ ] Press M. The map opens and closes
- [ ] Press Esc. The pause menu opens and closes
- [ ] Browser console shows no red errors while doing all of the above

### NPC features
- [ ] Walk around for 2 minutes. Pedestrians walk and some pause to talk
- [ ] When two pedestrians talk, their text bubbles appear above the correct heads
- [ ] Walk up to Maya (barista, walks the sidewalks near the start). She greets you
- [ ] Reload the page and approach Maya. Her greeting changes after several visits

### Known limits to accept
- [ ] Pedestrians are simple figures, not human models
- [ ] Conversations only pair two people

## 5. Check prompt

Paste this into an AI assistant along with the project files, or follow it yourself:

> You are auditing the Open City 3D project. Using the checklist in section 4, verify each item. For each item, state PASS or FAIL and the evidence. Run `npm test`, `npm run typecheck` and `npm run build` and report the exact results. Search `src/` for `console.log`, `debugger`, `TODO`, and `placeholder` and list any found. Confirm that every item in section 3 is absent from the code before reporting it as missing. Do not mark a feature as working unless it has been tested. End with a short list of the failures and the file each one points to.

## 6. Full file inventory

Source files under `src/`:

- `src/App.tsx`
- `src/__tests__/collision.test.ts`
- `src/__tests__/conversation.test.ts`
- `src/__tests__/intro.test.ts`
- `src/__tests__/layout.test.ts`
- `src/__tests__/pedestrians.test.ts`
- `src/__tests__/physics.test.ts`
- `src/__tests__/resident.test.ts`
- `src/audio/AudioEngine.ts`
- `src/cityLife/PedestrianSystem.tsx`
- `src/cityLife/TrafficSystem.tsx`
- `src/cityLife/trafficSignals.ts`
- `src/config/cityLayout.ts`
- `src/config/destinations.ts`
- `src/index.css`
- `src/interiors/InteriorScene.tsx`
- `src/interiors/PersonalHQInterior.tsx`
- `src/interiors/SpecializedInteriors.tsx`
- `src/interiors/architecture.tsx`
- `src/interiors/furniture.tsx`
- `src/interiors/layout.ts`
- `src/interiors/surfaces.ts`
- `src/main.tsx`
- `src/navigation/mapRenderer.ts`
- `src/navigation/pathfinder.ts`
- `src/physics/PhysicsWorld.tsx`
- `src/physics/cityCollision.ts`
- `src/physics/propSim.ts`
- `src/player/PlayerAvatar.tsx`
- `src/player/PlayerController.tsx`
- `src/social/SpeechBubbles.tsx`
- `src/social/conversationDirector.ts`
- `src/social/persona.ts`
- `src/social/resident.ts`
- `src/store/useGameStore.ts`
- `src/ui/FullMapModal.tsx`
- `src/ui/HUD.tsx`
- `src/ui/IntroCinematic.tsx`
- `src/ui/SettingsMenu.tsx`
- `src/ui/TouchControls.tsx`
- `src/ui/WebsiteBrowserModal.tsx`
- `src/ui/introPath.ts`
- `src/vehicles/VehicleController.tsx`
- `src/vehicles/VehicleModels.tsx`
- `src/vehicles/liveMotion.ts`
- `src/vite-env.d.ts`
- `src/world/AtmosphereSystem.tsx`
- `src/world/LandmarkBuildings.tsx`
- `src/world/NavigationRibbon.tsx`
- `src/world/PostEffects.tsx`
- `src/world/ProceduralCity.tsx`
- `src/world/SignBoard.tsx`
- `src/world/TerrainAndRoads.tsx`
- `src/world/WeatherSystem.tsx`
- `src/world/architectureGeo.ts`
- `src/world/cityData.ts`
- `src/world/heroKit.ts`
- `src/world/textures.ts`

Other files: `public/favicon.svg`, `public/resume.pdf`, `index.html`, `vite.config.ts`, `tsconfig.json`, `package.json`, `package-lock.json`, `README.md`, `FIXES.md`, `.gitignore`.
