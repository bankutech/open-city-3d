"""Export the approved compact region as an isolated, editable staging world."""
import bpy
from pathlib import Path
root=Path.cwd()
source=root/'docs/freecity/compact-masterplan/CompactCity_Aerial_Concept.blend'
target=root/'public/models/blender/compact-region'
target.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.open_mainfile(filepath=str(source))
bpy.ops.object.select_all(action='DESELECT')
mesh=[o for o in bpy.context.scene.objects if o.type=='MESH']
for o in mesh:
    o.select_set(True)
if not mesh:raise RuntimeError('Approved compact region has no mesh objects')
path=target/'approved-world-stage.glb'
bpy.ops.export_scene.gltf(filepath=str(path),export_format='GLB',use_selection=True,export_yup=True,export_apply=True,export_meshopt_compression_enable=True,export_animations=False,export_cameras=False,export_lights=False)
print('COMPACT_REGION_STAGE',len(mesh),path.stat().st_size)

