r"""
Reproducible Blender 5.3 headless export script for the FreeCity Meridian High Street
showcase slice. Does NOT modify the source .blend file.

Exports split GLB chunks (meters, glTF Y-up, no cameras/lights/collision-only boxes)
into public/models/showcase/ and converts the 59 collision proxies into
collision_proxies.json in Three.js Y-up coordinates (x, z, -y).

Usage:
  "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" --background \
    blender-assets/photoreal-showcase/FreeCity_Meridian_HighStreet_PHOTOREAL.blend \
    --python scripts/export-meridian-showcase.py
r"""
import json
import os
import sys
import bpy
from mathutils import Vector

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
OUT_DIR = os.path.join(REPO_ROOT, "public", "models", "showcase")
os.makedirs(OUT_DIR, exist_ok=True)

# Collections to export as separate runtime GLBs (collection_name -> output_filename)
EXPORT_COLLECTIONS = [
    ("FC | Street surfaces and civil infrastructure", "street_surfaces.glb"),
    ("FC | Walkable storefronts and furnished shop interiors", "storefronts_interiors.glb"),
    ("FC | Upper-floor urban facade architecture", "upper_facades.glb"),
    ("FC | Facade detail, signage, overhead utilities", "facade_details.glb"),
    ("Reusable CC0 | CoffeeCart_01", "prop_coffee_cart.glb"),
    ("Reusable CC0 | concrete_road_barrier_02", "prop_concrete_barrier.glb"),
    ("Reusable CC0 | covered_car", "prop_covered_car.glb"),
    ("Reusable CC0 | fire_hydrant", "prop_fire_hydrant_ph.glb"),
    ("Reusable CC0 | metal_trash_can:rust", "prop_metal_trash_can.glb"),
    ("Reusable CC0 | modular_street_seating", "prop_street_seating.glb"),
    ("Reusable CC0 | outdoor_table_chair_set_01", "prop_cafe_table_set.glb"),
    ("Reusable CC0 | planter_box_01", "prop_planter_box.glb"),
    ("Reusable CC0 | street_lamp_01", "prop_street_lamp_01.glb"),
    ("Reusable CC0 | street_lamp_02", "prop_street_lamp_02.glb"),
    ("Reusable CC0 | trashbag", "prop_trashbag.glb"),
]

COLLISION_COLLECTION = "FC | Collision proxies - invisible render"


def select_collection_meshes(col):
    # Ensure excluded/library collections are linked into the active View Layer
    if col.name not in bpy.context.scene.collection.children:
        try:
            bpy.context.scene.collection.children.link(col)
        except RuntimeError:
            pass
    bpy.context.view_layer.update()
    bpy.ops.object.select_all(action="DESELECT")
    count = 0
    for obj in col.all_objects:
        if obj is not None and obj.type == "MESH":
            obj.hide_viewport = False
            obj.hide_set(False)
            obj.hide_select = False
            try:
                obj.select_set(True)
                count += 1
            except RuntimeError:
                pass
    if count > 0:
        bpy.context.view_layer.objects.active = next(
            (o for o in col.all_objects if o is not None and o.type == "MESH" and o.select_get()), None
        )
    return count


def export_proxies():
    col = bpy.data.collections.get(COLLISION_COLLECTION)
    if not col:
        print(f"WARN: collision collection not found: {COLLISION_COLLECTION}")
        return []
    proxies = []
    for obj in col.all_objects:
        if obj is None or obj.type != "MESH":
            continue
        corners = [obj.matrix_world @ Vector(c) for c in obj.bound_box]
        # Convert Blender Z-up (x, y, z) -> glTF/Three.js Y-up (x, z, -y)
        tx = [c.x for c in corners]
        ty = [c.z for c in corners]
        tz = [-c.y for c in corners]
        min_v = [round(min(tx), 3), round(min(ty), 3), round(min(tz), 3)]
        max_v = [round(max(tx), 3), round(max(ty), 3), round(max(tz), 3)]
        proxies.append({
            "name": obj.name,
            "min": min_v,
            "max": max_v,
            "center": [
                round((min_v[0] + max_v[0]) * 0.5, 3),
                round((min_v[1] + max_v[1]) * 0.5, 3),
                round((min_v[2] + max_v[2]) * 0.5, 3),
            ],
            "size": [
                round(max_v[0] - min_v[0], 3),
                round(max_v[1] - min_v[1], 3),
                round(max_v[2] - min_v[2], 3),
            ],
        })
    out_json = os.path.join(OUT_DIR, "collision_proxies.json")
    with open(out_json, "w", encoding="utf-8") as f:
        json.dump({"coordinateSystem": "three-y-up", "count": len(proxies), "proxies": proxies}, f, indent=2)
    print(f"EXPORTED collision_proxies.json ({len(proxies)} boxes)")
    return proxies


def downscale_images_in_memory(max_size=1024):
    for img in bpy.data.images:
        if img is None or img.size[0] <= 0 or img.size[1] <= 0:
            continue
        w, h = img.size[0], img.size[1]
        if max(w, h) > max_size:
            scale = max_size / float(max(w, h))
            nw = max(64, int(round(w * scale)))
            nh = max(64, int(round(h * scale)))
            try:
                img.scale(nw, nh)
            except Exception as exc:
                print(f"WARN: could not downscale {img.name}: {exc}")


def main():
    argv = sys.argv
    only = None
    if "--" in argv:
        extra = argv[argv.index("--") + 1:]
        if extra:
            only = extra[0]

    manifest_path = os.path.join(OUT_DIR, "showcase_manifest.json")
    if os.path.exists(manifest_path):
        with open(manifest_path, "r", encoding="utf-8") as f:
            manifest = json.load(f)
    else:
        manifest = {"sourceBlend": "blender-assets/photoreal-showcase/FreeCity_Meridian_HighStreet_PHOTOREAL.blend", "exports": []}

    if only == "proxies":
        proxies = export_proxies()
        manifest["collisionProxyCount"] = len(proxies)
        with open(manifest_path, "w", encoding="utf-8") as f:
            json.dump(manifest, f, indent=2)
        return

    downscale_images_in_memory(512 if (only and only.startswith("prop_")) else 1024)

    for col_name, filename in EXPORT_COLLECTIONS:
        if only and filename != only:
            continue
        col = bpy.data.collections.get(col_name)
        if not col:
            print(f"SKIP missing collection: {col_name}")
            continue
        mesh_count = select_collection_meshes(col)
        if mesh_count == 0:
            print(f"SKIP empty collection: {col_name}")
            continue
        out_path = os.path.join(OUT_DIR, filename)
        bpy.ops.export_scene.gltf(
            filepath=out_path,
            export_format="GLB",
            use_selection=True,
            export_yup=True,
            export_apply=False,
            export_texcoords=True,
            export_normals=True,
            export_tangents=False,
            export_materials="EXPORT",
            export_image_format="JPEG",
            export_image_quality=76,
            export_cameras=False,
            export_lights=False,
            export_draco_mesh_compression_enable=False,
        )
        size_kb = round(os.path.getsize(out_path) / 1024, 1)
        manifest["exports"] = [e for e in manifest["exports"] if e.get("file") != filename]
        manifest["exports"].append({
            "collection": col_name,
            "file": filename,
            "meshCount": mesh_count,
            "sizeKB": size_kb,
        })
        print(f"EXPORTED {filename} | meshes={mesh_count} | {size_kb} KB")

    if not only:
        proxies = export_proxies()
        manifest["collisionProxyCount"] = len(proxies)
    with open(manifest_path, "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=2)
    print(f"DONE exports={len(manifest['exports'])} manifest={manifest_path}")


if __name__ == "__main__":
    main()
