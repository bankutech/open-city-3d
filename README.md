# FreeCity / Open City 3D

![React](https://img.shields.io/badge/React-20232A?style=flat-square&logo=react&logoColor=white) ![Vite](https://img.shields.io/badge/Vite-646CFF?style=flat-square&logo=vite&logoColor=white) ![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white) ![Three.js](https://img.shields.io/badge/Three.js-000000?style=flat-square&logo=threedotjs&logoColor=white)

**A city built to explore, from the street network to the places inside it.**

FreeCity is an interactive browser urban simulation that connects a coastal environment, transport, pedestrian movement, explorable buildings and player-controlled interaction. Rather than presenting a single architectural render, it explores how many systems can share an evolving virtual city.

[Live Demo](https://open-city-3d.vercel.app)

### The design problem

A believable city simulation is more than geometry. Roads need a navigable structure, buildings need meaningful entrances and interiors, and pedestrians, vehicles and player input need to coexist in the same environment. FreeCity separates those concerns into reusable world, transport, interaction and state modules.

### Explore the experience

**Connected urban environment.** Explore terrain, roads, coastal areas, landmark buildings and facility-specific scenes. The city registry, layout and asset configuration keep location definitions separate from rendering.

**Player and camera interaction.** A dedicated player controller, avatar and input handling coordinate movement through the world. The shared HUD and touch-control interface provide browser interaction paths.

**City life.** Traffic, pedestrian, ambient-life and airport systems simulate activity as separate components rather than treating every visible actor as a static prop.

**Transport and navigation.** Roads, sidewalks, transport services and navigation ribbon provide a foundation for moving between places and inspecting routes.

**Explorable interiors.** Interior scene orchestration keeps the building's domain-specific rooms and interior activity separate from outdoor terrain. Facility systems support different place-specific interactions.

**Asset and game state.** Configured GLTF loaders, instanced props and building/vehicle modules separate asset loading from simulation. Shared Zustand stores connect world, grocery, service, business and recreation state.

### System Architecture

![System Architecture](docs/portfolio-architecture.svg)

[View Mermaid source](docs/portfolio-architecture.mmd)

React, TypeScript and React Three Fiber coordinate the canvas and interface. Three.js world and asset-loading modules, physics, player and vehicle controllers, city-life modules and interior scenes each have separate responsibilities. Zustand stores connect interactive state. Node/SQLite-backed application services are separate from the world renderer.

### A typical journey

Enter the environment → move with player controls → navigate streets or a transport interface → explore a facility interior or interactive place → return to the shared world and HUD.

### Product boundaries and design evidence

The repository includes asset catalogues, asset-license documentation, release and world-asset audit records. These explain the authoring and rendering pipeline without treating a development checkpoint as a guarantee of complete visual coverage or real-world navigation correctness. This is an interactive portfolio simulation; actual cities and service availability are not represented as operational data.

### Explore the implementation

- [`src/App.tsx`](src/App.tsx)
- [`src/world/CityFacilities.tsx`](src/world/CityFacilities.tsx)
- [`src/player/PlayerController.tsx`](src/player/PlayerController.tsx)
- [`src/cityLife/TrafficSystem.tsx`](src/cityLife/TrafficSystem.tsx)
- [`src/interiors/InteriorScene.tsx`](src/interiors/InteriorScene.tsx)
- [`src/store/useGameStore.ts`](src/store/useGameStore.ts)
- [`docs/assets/ASSET_LICENSES.md`](docs/assets/ASSET_LICENSES.md)
