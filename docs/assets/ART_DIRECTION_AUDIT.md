# FreeCity — Coherent Art Direction Audit (6 Representative Districts)

Verified against actual rendered screenshots (`final_step_38.png`, `final_step_114.png`, `final_step_130.png`, `final_step_148.png`) and live source modules. All assets are original or verified CC0/CC BY 4.0; zero GTA assets used.

| District | Identity & Street Hierarchy | Verified Live Art Systems | Unresolved / Next Polish |
| --- | --- | --- | --- |
| **Downtown Core** (`Plaza Grand Blvd`) | Corporate glass skyline, wide arterial boulevard, raised concrete sidewalks | `player.glb` + 4 rigged CC0 walkers, CC0 benches/planters/bollards/bins/lamps/ATM kiosks, `traffic_light`, `walk_signal`, `fire_hydrant`, `parking_meter`, double-amber centerlines & zebra crossings, soft shadows (`final_step_38.png`) | Further reduce `1,398` draw calls via prop batching |
| **Harbor Industrial** (`North Freight Rd` & `Meridian High Street`) | Industrial perimeter + human-scale high-street retail corridor | Tiled sidewalks, storm drain grates, `polygonOffset` crosswalks, softened puddle opacity, striped awnings, transparent glazing, brick interiors, 12 `SignBoard` shop signs (*Harbor Kitchen*, *City Grocery*, *Corner Coffee*, *Midnight Lounge*, *Meridian Books*, *Meridian Market*, *Artisan Optics*, *Studio Atelier*, *Boardwalk Cafe*, *Apex Stationery*, *Meridian Pharmacy*, *South Plaza Bakery*), east-end south storefront upgrades (`final_step_130.png`, `final_step_148.png`) | Capture day/night same-camera diff after south bay upgrade |
| **Midtown** | Brick apartments, corner cafes, green residential streets | Streamed Blender location GLBs (`blenderFitOverrides.json`, `≤ 2.0×` XZ stretch), `clipped_hedge.glb` & `juniper_shrub.glb`, PBR normal/roughness/AO maps | Replace remaining parametric facades with higher-LOD scanned brick |
| **Tech Corridor** | Modern IT parks, glass labs, EV charging | `ev_charging_kiosk.glb`, `modern_office_building.glb`, `HeroInteriorGltfLayer.tsx` lazy interior streaming | Add more Indian-inspired bilingual directional signage |
| **Neon Mile & Arts** | Cinema palace, gaming center, soundstages, night life | `Grand Cinema` stepped 9-tier auditorium (`heroInteriorsAudit.test.ts` PASS), emissive night bands & dynamic golden-hour/night lighting | Verify night-time bloom & storefront glow in native Edge screenshot |
| **Oceanfront & Marina** | Coastal boardwalk, beach slides, resort hotels | Fresnel ocean + rain ripples, `waterfront_observatory.glb`, `palm_tree.glb` (*Italian Cypress* sub), verified `59.9 FPS` stream-out (`task-1192`) | Source a true CC0 pinnate palm GLB to replace the cypress substitute |

## Core Art-Direction Guardrails Verified
- Consistent real-world metre scale (`SIDEWALK_HEIGHT = 0.2 m`, `ROAD_WIDTH = 15 m`, characters `~1.74–1.78 m`).
- No excessive neon bloom or artificial filters disguising weak geometry.
- Original Indian-urban naming & signage (*Chai & Tea Stall*, *Passport Seva Kendra*, *Municipal Corporation*, *Chaat & Grill Cart*, *Biryani Express*, *RTO & Vehicle Licensing*).
