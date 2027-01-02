"""Sample actual individual base models visually from editable batch files.
Only QA renders; no source modifications.
"""
import bpy as b, math,json,sys
from pathlib import Path
from mathutils import Vector
root=Path.cwd();plan=json.loads((root/'docs/freecity/compact-masterplan/compact-world-plan.json').read_text());out=root/'docs/freecity/compact-masterplan/appearance-samples';out.mkdir(exist_ok=True)
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else ['fac-meridian-rail-junction','fac-palmwood-housing-society']
for id in args:
 p=next(x for x in plan['sites'] if x['id']==id);meta=json.loads((root/'blender-assets/compact-realism-foundation/records'/f'{id}.json').read_text()); original=json.loads((root/'blender-assets/compact-base/records'/f'{id}.json').read_text());meta.update(floorCount=original['floorCount'],family=original['family'])
 b.ops.wm.open_mainfile(filepath=str(root/'blender-assets/compact-realism-foundation'/meta['editableBatch']))
 col=b.data.collections.get(id)
 for o in b.context.scene.objects:o.hide_render=o not in col.objects[:]
 idx=next(i for i,x in enumerate(plan['sites']) if x['id']==id);j=idx%25;offset=Vector((j%5*1000,j//5*1000,0))
 for o in col.objects:o.location-=offset
 sc=b.context.scene;sc.world=b.data.worlds.new('Sample daylight');sc.world.use_nodes=True;sc.world.node_tree.nodes.get('Background').inputs['Color'].default_value=(.72,.81,.95,1);sc.world.node_tree.nodes.get('Background').inputs['Strength'].default_value=.6
 b.ops.object.light_add(type='SUN');sun=b.context.object;sun.rotation_euler=(.63,-.55,-.65);sun.data.energy=3
 W,D,H=p['w'],p['d'],p['h'];b.ops.object.camera_add(location=(W*.90,-D*1.25,max(H*.87,D*.55)))
 cam=b.context.object;sc.camera=cam;cam.rotation_euler=(Vector((0,0,min(H*.4,D*.4)))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.type='ORTHO';cam.data.ortho_scale=max(W,D,H)*1.55
 sc.render.engine='CYCLES';sc.cycles.samples=5;sc.cycles.use_denoising=True;sc.render.resolution_x=800;sc.render.resolution_y=640;sc.render.resolution_percentage=100;sc.render.filepath=str(out/(id+'_exterior.png'));b.ops.render.render(write_still=True)
 if meta['floorCount']>0 and meta['family'] not in ['fire','parking']:
  cam.data.type='PERSP';cam.data.lens=21;cam.location=(0,-D*.25,1.85);cam.rotation_euler=(Vector((0,D*.25,1.6))-cam.location).to_track_quat('-Z','Y').to_euler()
  for x in [-W*.23,W*.23]:
   b.ops.object.light_add(type='AREA',location=(x,0,min(3, H-1)));lamp=b.context.object;lamp.data.energy=950;lamp.data.size=2
  sc.render.resolution_x=800;sc.render.resolution_y=480;sc.render.filepath=str(out/(id+'_interior.png'));b.ops.render.render(write_still=True)
 print('BASE_SAMPLE_RENDERED',id)


