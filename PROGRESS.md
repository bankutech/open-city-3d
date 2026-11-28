# Open City 3D: Progress Checklist

Status key: [W] Already working (confirmed by code reading) · [N] Needs improvement · [X] Not implemented · [B] Blocked by technical limitation

Verification in this pass: typecheck clean, 160/160 unit tests passing, production build run. Nothing has been played in a browser yet. Entries marked [W] are based on code, not on a running session.

## Scene milestones (from the upgrade brief)

### M1 Tower climb
- [W] Ladder climb exists: E at base enters climb state, W/S or Space/C moves along Y, deck reached at 140 m, exit at base.
- [W] Ladder-to-climb-plane alignment covered by regression test (`src/__tests__/towerClimb.test.ts`).
- [N] Climb has no stepped/stair geometry. The brief assumes stairs; this tower is a ladder. Decide: keep ladder or add stairs.
- [N] Reported tower symptom not yet identified. Waiting on exact repro (where it fails).
- [X] Elevator option with "E to climb" prompt.
- [X] Walkable stairs with step-up collision (not applicable while the tower is a ladder).

### M2 Cinema fixes
- [W] 100dvh root (`fixed inset-0 h-dvh`) and pixel ratio capped at 2.
- [N] Seated camera centring, FOV, letterboxing, and sRGB/flip checks: not yet verified in code.
- [N] Yellow slab, ceiling seam, rear-seat rim light, screen glow: not yet inspected.
- [W] Seat count unchanged: 106 (96 standard + 10 VIP).

### M3 University ground floor
- [W] Config-driven university layout exists (`universityConfig.ts`, 1,432 lines).
- [N] Compare against the brief's ground-floor list (lecture hall ~120 seats, classroom, lobby, corridor, stairwell).
- [X] Lecture hall tiered floor, handrails, whiteboard tray, projector screen.

### M4 Floors, rooms, doors
- [X] Upper-floor rooms, seminar, library, offices, restrooms, cafeteria.
- [X] Doors with open/close state and swing animation.
- [X] Floor transitions and room visibility.

### M5 NPCs
- [N] Residents and speech exist (`src/social/`). Full procedural body/face/hair config not built.
- [X] Config-driven NPC appearance, LOD beyond 15 m.

### M6 City facades, LED ads, holograms
- [N] Ads and holograms partially exist (`SagnikHologram.tsx`). LED facade system not built.
- [X] Building list config for facade profiles, content scheduler, interior light boxes.

## Open-world city brief (full scope)

- [W] Existing coastal city with districts, traffic, pedestrians, weather, day/night, audio, map.
- [W] Interiors for landmark buildings, cinema, university, dream house, personal HQ.
- [W] Helicopter, speedboat, tower, vehicles, ferris wheel.
- [N] Airport with aircraft landing and takeoff simulation: not built.
- [W] Grocery store with basket, checkout, and economy (code and tests present; not browser-tested).
- [X] Shop, restaurant, hotel, dealership economy loops.
- [X] Fictional game weapon shop and target range.
- [X] Full 25-district city, 24-category building ecosystem.
- [X] Save system for player state, inventory, and building state.
- [B] Thousands of simulated buildings with full interiors: limited by browser memory and draw-call budget at 60 FPS. Needs a staged instancing and streaming plan.
- [B] Real-world marketplace or firearm acquisition content: out of scope by policy; the weapon shop must stay fictional and gameplay-only.

## Next actions (in order)

1. Get the exact tower symptom and decide ladder vs stairs.
2. Inspect cinema seated camera and screen fit code, then fix in small steps.
3. Commit the uncommitted working tree before large changes.
