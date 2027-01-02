import bpy as b
from pathlib import Path
from mathutils import Vector
root=Path.cwd();out=root/'docs/freecity/compact-masterplan/train-models'
for mode in ['metro','intercity']:
 f=out/(mode+'-station-candidate.blend');b.ops.wm.open_mainfile(filepath=str(f));sc=b.context.scene;cam=sc.camera
 if mode=='metro':
  cam.location=(35,-6.35,3.35);target=(13,0,2.1);cam.data.lens=26
 else:
  cam.location=(52,-21,4.6);target=(12,0,2.1);cam.data.lens=29
 cam.rotation_euler=(Vector(target)-cam.location).to_track_quat('-Z','Y').to_euler()
 sc.render.engine='CYCLES';sc.cycles.samples=5;sc.cycles.max_bounces=5;sc.cycles.use_denoising=True;sc.render.resolution_x=1100;sc.render.resolution_y=640;sc.render.resolution_percentage=100
 b.context.preferences.filepaths.save_version=0;b.ops.wm.save_as_mainfile(filepath=str(f));sc.render.filepath=str(out/(mode+'-station-view.png'));b.ops.render.render(write_still=True)
