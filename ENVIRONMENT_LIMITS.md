# Environment Limits: What Could Not Be Done or Verified Here

**Status:** Work completed in this session was tested in an environment with no GPU, no audio, and no real device. This file lists what that environment could not prove, and what remains unbuilt. Read it before trusting any claim about visuals, speed, or sound.

## 1. Environment constraints

| Constraint | Effect on this work |
| --- | --- |
| Software rendering only (SwiftShader, no GPU) | Frame rate measured at roughly 0.3 to 1 fps. Real performance on a laptop or phone is unknown. Lag fixes were made by removing per-frame work, not measured against a real GPU. |
| No audio output | Sound effects, footsteps, traffic and ambience were not heard or tested. |
| No real touch device | Touch controls and mobile layout were not tested on a phone or tablet. |
| One browser (Chromium) | Safari and Firefox were not tested. WebGL behaviour and CSS `clip-path` can differ. |
| No IDE access | Antigravity and other IDEs were not opened. Their error output could not be reproduced. A clean install, build and test run were done instead. |
| Limited network | Only package registries and GitHub are reachable. Commercial 3D asset stores are not reachable. |
| No visual judgement of animation | Walking, gestures and facial expressions cannot be judged for realism without viewing them on a real display at real speed. |
| Session-only browser state | Local storage was tested in unit tests, not across real browser restarts. |

## 2. Verified in this environment

- TypeScript typecheck, including strict unused-code checks: passes.
- Unit tests: 36 pass.
- Production build: passes.
- Clean install from the shipped zip, then build and tests: passes.
- Dev server in Chromium, intro through map: zero console errors and zero warnings.
- Top control buttons: normal and hover states captured and checked on screen.
- Intro flyover: camera samples checked against building colliders by test, and frames checked on screen.
- Conversation bubbles: rendered with the built stylesheet on a neutral background. Full bubbles beside live conversations were not captured in the live city.

## 3. Not built (requested, not delivered)

These are not in the project. They are not partially hidden or stubbed.

| Feature | Why it is not built | What it needs |
| --- | --- | --- |
| Group conversations of three or more NPCs | The conversation director only pairs two people. Generalising needs a refactor of turn logic and bubble ownership. | One focused build pass plus tests. |
| NPCs walking over to start a conversation | Pedestrians only pair when they happen to be within about 3 m. Walking to a target needs a steering layer that does not exist yet. | Navigation target handling and a stop distance. |
| Gestures, head nods, facial expressions in talk | Requires rigged character models with facial controls. The current pedestrians are simple figures. | Rigged human models (see below). |
| Conversation history panel | Not started. | A UI panel and a per-NPC history store. |
| Daily schedules and needs for NPCs | Not started. Only one resident (Maya) has any personal behaviour. | A schedule system and a needs model. |
| Rigged realistic human models | The three.js example models are reachable (Xbot, Soldier, Michelle) but were not integrated. Integrating them means changing the pedestrian renderer and performance budget. | A decision on model licence and on how distant pedestrians are drawn. |
| Audio: footsteps, traffic, conversation sound | Audio engine exists, but no sounds were added or tested. | Sound assets and spatial audio work. |
| Persistent NPC lives across reloads | Only Maya's meeting count persists. | A persistence model for all NPCs. |
| Player reactions beyond Maya's greeting | Not started. | Perception of player actions. |

## 4. Things the user should check on their own machine

1. Frame rate on a typical laptop, with the city fully loaded.
2. Sound, once audio assets are added.
3. Layout and touch controls on a phone.
4. Safari and Firefox.
5. Whether Maya's greeting appears on screen when you walk up to her.
6. Whether the speech bubbles are readable at the distances you actually see.
