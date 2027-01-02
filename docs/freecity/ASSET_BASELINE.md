# FreeCity asset baseline

Run node scripts/audit-freecity.mjs to refresh this local file inventory. Sizes are on disk, not graphics memory estimates.

387 Blender files and 463 GLB files were found. 29 GLBs lack both a normalized Blender name match and an export manifest entry. Name and manifest matches alone cannot establish provenance, usage rights or whether a model has an editable source.

| Folder | Type | Files | MiB |
|---|---|---:|---:|
| blender-assets/environment | .blend | 1 | 67.09 |
| blender-assets/interiors | .blend | 11 | 4.87 |
| blender-assets/models | .blend | 334 | 90.83 |
| blender-assets/photoreal-showcase | .blend | 1 | 207.08 |
| blender-assets/photoreal-showcase | .png | 2 | 2.05 |
| blender-assets/photoreal-showcase/existing_tree_decoded | .png | 4 | 4.64 |
| blender-assets/photoreal-showcase/source_assets | .blend | 14 | 10.40 |
| blender-assets/photoreal-showcase/source_assets | .png | 57 | 112.13 |
| blender-assets/photoreal-showcase/source_assets | .jpg | 10 | 4.82 |
| blender-assets/photoreal-showcase/source_assets | .exr | 27 | 21.81 |
| blender-assets/photoreal-showcase/source_assets | .hdr | 1 | 6.59 |
| blender-assets/photoreal-showcase/surface_textures | .jpg | 18 | 56.17 |
| blender-assets/realism-expansion/models | .blend | 26 | 7.26 |
| blender-assets/realism-expansion/previews | .png | 4 | 2.07 |
| blender-assets/textures | .jpg | 29 | 19.17 |
| public/models/airport | .glb | 1 | 1.54 |
| public/models/blender | .glb | 389 | 225.77 |
| public/models/buildings | .glb | 17 | 8.09 |
| public/models/cars | .glb | 12 | 45.83 |
| public/models/characters | .glb | 5 | 29.10 |
| public/models | .glb | 4 | 1.57 |
| public/models/props | .glb | 13 | 11.63 |
| public/models/showcase | .glb | 11 | 20.37 |
| public/models/trees | .glb | 5 | 14.29 |
| public/models/vehicles | .glb | 6 | 8.39 |
| public | .jpg | 1 | 0.79 |

## Largest runtime models

- public/models/characters/player.glb (22.88 MiB)
- public/models/blender/locations/personal-hq.glb (7.80 MiB)
- public/models/props/parking_meter.glb (4.82 MiB)
- public/models/cars/boxy-off-roader.glb (4.78 MiB)
- public/models/cars/luxury-suv.glb (4.25 MiB)
- public/models/blender/locations/park--120--240.glb (4.19 MiB)
- public/models/trees/pine_tree.glb (4.14 MiB)
- public/models/trees/oak_tree.glb (4.01 MiB)
- public/models/cars/luxury-limousine.glb (3.91 MiB)
- public/models/cars/muscle-coupe.glb (3.90 MiB)

## Source matches to investigate

- public/models/buildings/air_cargo_terminal.glb
- public/models/buildings/boutique_retail_shop.glb
- public/models/buildings/civic_classical_palace.glb
- public/models/buildings/dining_bistro_corner.glb
- public/models/buildings/grand_mall_atrium.glb
- public/models/buildings/hotel_residential_midrise.glb
- public/models/buildings/industrial_warehouse_hall.glb
- public/models/buildings/medical_hospital_clinic.glb
- public/models/buildings/police_station_cc0.glb
- public/models/buildings/skyline_corporate_tower.glb
- public/models/buildings/suburban_modern_villa.glb
- public/models/buildings/supermarket_pavilion.glb
- public/models/buildings/theatre_cinema_hall.glb
- public/models/buildings/transit_civic_station.glb
- public/models/characters/civilian_a.glb
- public/models/characters/player.glb
- public/models/props/junction_cabinet.glb
- public/models/props/street_lamp_cc0.glb
- public/models/showcase/facade_details.glb
- public/models/showcase/prop_cafe_table_set.glb
- public/models/showcase/prop_coffee_cart.glb
- public/models/showcase/prop_fire_hydrant_ph.glb
- public/models/showcase/prop_planter_box.glb
- public/models/showcase/prop_street_seating.glb
- public/models/showcase/street_surfaces.glb
- public/models/showcase/upper_facades.glb
- public/models/trees/oak_tree.glb
- public/models/trees/palm_tree.glb
- public/models/trees/pine_tree.glb
