r"""
Exports either:
  1. All exportable meshes in a .blend (mode = 'all')
  2. Only meshes in a named Blender collection (mode = 'collection:<name>')
  3. A segmented subset of 'FC | Walkable storefronts and furnished shop interiors'
     (mode = 'sf:shells' | 'sf:furniture' | 'sf:stock')

Never modifies any original .blend file.
Usage:
  blender.exe --background --python-exit-code 1 <blend_path> \
    --python scripts/export-targeted-blender.py -- <out_glb> <id> <mode> [max_tex]
"""
import json
import os
import sys
import bpy
from mathutils import Vector


def ensure_visible(col):
    col.hide_viewport = False
    for child in col.children:
        ensure_visible(child)


def select_for_mode(mode):
    ensure_visible(bpy.context.scene.collection)
    bpy.context.view_layer.update()
    bpy.ops.object.select_all(action="DESELECT")
    selected = []

    if mode.startswith("collection:"):
        target_name = mode[len("collection:"):]
        col = bpy.data.collections.get(target_name)
        if not col:
            return []
        if col.name not in bpy.context.scene.collection.children:
            try:
                bpy.context.scene.collection.children.link(col)
            except RuntimeError:
                pass
        bpy.context.view_layer.update()
        candidates = [o for o in col.all_objects if o is not None and o.type == "MESH"]
    elif mode.startswith("sf:"):
        sub = mode[3:]
        col = bpy.data.collections.get("FC | Walkable storefronts and furnished shop interiors")
        if not col:
            return []
        if col.name not in bpy.context.scene.collection.children:
            try:
                bpy.context.scene.collection.children.link(col)
            except RuntimeError:
                pass
        bpy.context.view_layer.update()
        candidates = []
        for o in col.all_objects:
            if o is None or o.type != "MESH":
                continue
            low = o.name.lower()
            is_stock = low.startswith("individually stocked")
            is_furn = any(k in low for k in (
                "chair", "cafe pedestal", "round oak", "service counter",
                "polished counter", "stock display shelf", "metal shelf",
                "pendant ",
            ))
            if sub == "stock" and is_stock:
                candidates.append(o)
            elif sub == "furniture" and is_furn:
                candidates.append(o)
            elif sub == "shells" and not is_stock and not is_furn:
                candidates.append(o)
    else:
        candidates = []
        for o in bpy.data.objects:
            if o is None or o.type != "MESH":
                continue
            low = o.name.lower()
            if any(tok in low for tok in ("collision", "collider", "proxy")):
                continue
            in_skip = False
            for c in o.users_collection:
                cl = c.name.lower()
                if any(k in cl for k in ("preview", "camera", "lighting", "collision", "proxy")):
                    in_skip = True
            if in_skip:
                continue
            candidates.append(o)

    for obj in candidates:
        if obj.name not in bpy.context.view_layer.objects:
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
            xs.append(w.x)
            ys.append(w.z)
            zs.append(-w.y)
    if not xs:
        return [0.0, 0.0, 0.0], 0.0
    return (
        [round(max(xs) - min(xs), 3), round(max(ys) - min(ys), 3), round(max(zs) - min(zs), 3)],
        round(min(ys), 3),
    )


def main():
    argv = sys.argv
    if "--" not in argv:
        sys.exit(2)
    extra = argv[argv.index("--") + 1:]
    out_glb, item_id, mode = extra[0], extra[1], extra[2]
    max_tex = int(extra[3]) if len(extra) > 3 else 512

    os.makedirs(os.path.dirname(out_glb), exist_ok=True)
    selected = select_for_mode(mode)
    if not selected:
        print(f"META_JSON={json.dumps({'id': item_id, 'mode': mode, 'status': 'EMPTY', 'meshes': 0})}")
        sys.exit(3)

    dims, min_y = compute_yup_bounds(selected)

    if max_tex > 0:
        for img in bpy.data.images:
            if img is None:
                continue
            try:
                if img.size[0] > 0 and img.size[1] > 0 and max(img.size[0], img.size[1]) > max_tex:
                    s = max_tex / float(max(img.size[0], img.size[1]))
                    img.scale(max(32, int(round(img.size[0] * s))), max(32, int(round(img.size[1] * s))))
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
        export_image_quality=72,
        export_cameras=False,
        export_lights=False,
        export_draco_mesh_compression_enable=False,
    )

    size_kb = round(os.path.getsize(out_glb) / 1024.0, 1)
    meta = {
        "id": item_id,
        "mode": mode,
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
