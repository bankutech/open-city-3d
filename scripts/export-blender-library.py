r"""
Batch headless Blender 5.3 exporter for the complete FreeCity Blender library:
  - All 300 mapped runtime locations from runtime_asset_mapping.csv
  - All 11 standalone hero interiors (blender-assets/interiors/)
  - All 6 environment kits (blender-assets/realism-expansion/models/355..360)

Never modifies any original .blend file. Exports each target in its own clean
Blender invocation (avoids Blender 5.3 multi-export crashes), omits cameras,
lights, empties, and preview rigs, outputs Y-up meter-scale GLBs with JPEG
quality 74 textures, and records real dimensions & sizes into manifest.json.

Usage (called via scripts/run-blender-batch.mjs or directly):
  blender.exe --background --python-exit-code 1 <blend_path> \
    --python scripts/export-blender-library.py -- <out_glb> <id> <kind>
"""
import json
import os
import sys
import bpy
from mathutils import Vector

SKIP_NAME_TOKENS = ("camera", "light", "lamp", "sun", "preview", "rig", "backdrop", "sky", "hdri")


def is_exportable_mesh(obj):
    if obj is None or obj.type != "MESH":
        return False
    low = obj.name.lower()
    for tok in ("collision", "collider", "proxy"):
        if tok in low:
            return False
    if obj.hide_render and not any(k in low for k in ("door", "wall", "floor", "roof", "glass", "window")):
        return False
    return True


def select_asset_meshes():
    # Ensure all scene collections are linked and visible in View Layer
    def ensure_visible(col):
        col.hide_viewport = False
        for child in col.children:
            ensure_visible(child)
    ensure_visible(bpy.context.scene.collection)
    bpy.context.view_layer.update()

    bpy.ops.object.select_all(action="DESELECT")
    selected = []
    for obj in bpy.data.objects:
        if not is_exportable_mesh(obj):
            continue
        if obj.name not in bpy.context.view_layer.objects:
            continue
        # Skip objects belonging strictly to preview/camera/light collections
        in_preview_col = False
        for c in obj.users_collection:
            cl = c.name.lower()
            if any(k in cl for k in ("preview", "camera", "lighting", "collision", "proxy")):
                in_preview_col = True
        if in_preview_col:
            continue
        obj.hide_viewport = False
        obj.hide_set(False)
        obj.hide_select = False
        try:
            obj.select_set(True)
            selected.append(obj)
        except RuntimeError:
            pass
    if selected:
        bpy.context.view_layer.objects.active = selected[0]
    return selected


def compute_yup_bounds(objs):
    xs, ys, zs = [], [], []
    for obj in objs:
        for corner in obj.bound_box:
            w = obj.matrix_world @ Vector(corner)
            # Blender Z-up (x, y, z) -> glTF/Three.js Y-up (x, z, -y)
            xs.append(w.x)
            ys.append(w.z)
            zs.append(-w.y)
    if not xs:
        return [0.0, 0.0, 0.0], 0.0
    dims = [round(max(xs) - min(xs), 3), round(max(ys) - min(ys), 3), round(max(zs) - min(zs), 3)]
    min_y = round(min(ys), 3)
    return dims, min_y


def main():
    argv = sys.argv
    if "--" not in argv:
        print("ERROR: missing args after --")
        sys.exit(2)
    extra = argv[argv.index("--") + 1:]
    if len(extra) < 3:
        print("ERROR: expected <out_glb> <id> <kind>")
        sys.exit(2)

    out_glb, item_id, kind = extra[0], extra[1], extra[2]
    os.makedirs(os.path.dirname(out_glb), exist_ok=True)

    selected = select_asset_meshes()
    if not selected:
        print(f"META_JSON={json.dumps({'id': item_id, 'kind': kind, 'status': 'EMPTY', 'meshes': 0})}")
        sys.exit(3)

    dims, min_y = compute_yup_bounds(selected)

    # Downscale embedded textures in memory (never modifies source .blend)
    # so 300+ streamed GLBs stay Adreno X1-45 & web-bundle friendly.
    max_tex = 512 if kind in ("interior", "kit") else 256
    for img in bpy.data.images:
        if img is None:
            continue
        try:
            if img.size[0] > 0 and img.size[1] > 0 and max(img.size[0], img.size[1]) > max_tex:
                scale = max_tex / float(max(img.size[0], img.size[1]))
                img.scale(max(32, int(round(img.size[0] * scale))), max(32, int(round(img.size[1] * scale))))
        except Exception:
            pass

    bpy.ops.export_scene.gltf(
        filepath=out_glb,
        export_format="GLB",
        use_selection=True,
        export_yup=True,
        export_apply=False,
        export_texcoords=True,
        export_normals=True,
        export_tangents=False,
        export_materials="EXPORT",
        export_image_format="JPEG",
        export_image_quality=65,
        export_cameras=False,
        export_lights=False,
        export_draco_mesh_compression_enable=False,
    )

    size_kb = round(os.path.getsize(out_glb) / 1024.0, 1)
    meta = {
        "id": item_id,
        "kind": kind,
        "status": "OK",
        "file": os.path.basename(out_glb),
        "meshes": len(selected),
        "sizeKB": size_kb,
        "dims": dims,
        "minY": min_y,
    }
    print(f"META_JSON={json.dumps(meta)}")


if __name__ == "__main__":
    main()
