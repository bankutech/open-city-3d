"""Original FreeCity T1 metro and T2 intercity train model candidates and cinematic renders."""
import bpy as b,bmesh,math,sys,json,random
from pathlib import Path
from mathutils import Matrix,Vector
root=Path.cwd();out=root/'docs/freecity/compact-masterplan/train-models';out.mkdir(parents=True,exist_ok=True)
assets=root/'public/models/blender/compact-region/trains';assets.mkdir(parents=True,exist_ok=True)
mode=sys.argv[sys.argv.index('--')+1] if '--' in sys.argv else 'metro'
metro=mode=='metro';label='T1 LOCAL METRO' if metro else 'T2 INTERCITY EXPRESS';L=18 if metro else 23;W=2.85 if metro else 3.15;bodyTop=3.75
b.ops.wm.read_factory_settings(use_empty=True);sc=b.context.scene
train=b.data.collections.new(label+' | train geometry');sc.collection.children.link(train);stage=b.data.collections.new('Presentation station geometry');sc.collection.children.link(stage)
def mat(name,c,r=.55,metal=0,a=1,e=0):
 m=b.data.materials.new(name);m.use_nodes=True;m.diffuse_color=(*c,a);p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*c,1);p.inputs['Roughness'].default_value=r;p.inputs['Metallic'].default_value=metal;p.inputs['Alpha'].default_value=a
 if a<1:m.surface_render_method='DITHERED'
 if e:p.inputs['Emission Color'].default_value=(*c,1);p.inputs['Emission Strength'].default_value=e
 return m
shell=mat('Brushed silver metro body' if metro else 'Pearl white intercity paint',(.62,.70,.73) if metro else (.89,.91,.87),.29,.50)
stripe=mat('FreeCity teal metro livery' if metro else 'FreeCity navy intercity livery',(.035,.44,.43) if metro else (.04,.13,.24),.36,.35)
accent=mat('Signal turquoise' if metro else 'Warm gold pinstripe',(.08,.75,.71) if metro else (.86,.53,.13),.49,.20)
black=mat('Underbody graphite',(.045,.057,.066),.7,.2);steel=mat('Polished rail and wheel steel',(.43,.47,.48),.35,.75);rubber=mat('Rubber seals',(.022,.026,.028),.88)
window=mat('Passenger laminated glazing',(.24,.49,.56),.13,.15,.32);cabglass=mat('Driver windshield smoked safety glazing',(.055,.12,.16),.17,.30)
seat=mat('Teal passenger upholstery' if metro else 'Woven navy upholstery',(.13,.39,.41) if metro else (.11,.19,.32),.85)
trim=mat('Interior warm ivory',(.80,.77,.69),.64);floor=mat('Textured non-slip carriage floor',(.30,.32,.33),.85)
light=mat('Passenger warm white LED',(.95,.94,.81),.42,e=2);red=mat('Rear indicator lens',(.78,.055,.04),.24,e=.8)
concrete=mat('Station warm concrete',(.43,.46,.45),.88);wall=mat('Station ivory panel',(.70,.71,.68),.76);yellow=mat('Tactile platform strip',(.91,.67,.16),.75);earth=mat('Natural landscape grass',(.24,.36,.16),.94);blue=mat('Skyline vegetation',(.12,.27,.12),.9)
parts={}
def mesh(col,role,m):
 key=(col.name,role,m.name)
 if key not in parts:parts[key]=(col,m,bmesh.new())
 return parts[key][2]
def box(col,role,m,x,y,z,w,d,h):
 if min(w,d,h)<=0:return
 bmesh.ops.create_cube(mesh(col,role,m),size=1,matrix=Matrix.Translation((x,y,z))@Matrix.Diagonal((w,d,h,1)))
def cyl(col,role,m,x,y,z,r,depth,axis='z',n=20):
 rot=Matrix.Rotation(math.pi/2,4,'X') if axis=='y' else Matrix.Rotation(math.pi/2,4,'Y') if axis=='x' else Matrix.Identity(4)
 bmesh.ops.create_cone(mesh(col,role,m),cap_ends=True,cap_tris=False,segments=n,radius1=r,radius2=r,depth=depth,matrix=Matrix.Translation((x,y,z))@rot)
def beam(col,role,m,A,B,w,d):
 a,c=Vector(A),Vector(B);v=c-a
 if v.length<.001:return
 bmesh.ops.create_cube(mesh(col,role,m),size=1,matrix=Matrix.Translation((a+c)/2)@v.to_track_quat('Z','Y').to_matrix().to_4x4()@Matrix.Diagonal((w,d,v.length,1)))
def finish():
 for key,(col,m,part) in list(parts.items()):
  me=b.data.meshes.new(key[1]);part.to_mesh(me);part.free();me.update();o=b.data.objects.new(key[1],me);col.objects.link(o);me.materials.append(m)
 parts.clear()
def sign(col,text,loc,size,m,rot=(math.pi/2,0,0)):
 c=b.data.curves.new(text,'FONT');c.body=text;c.size=size;c.align_x='CENTER';c.align_y='CENTER';c.extrude=.008
 o=b.data.objects.new(text,c);col.objects.link(o);o.location=loc;o.rotation_euler=rot;c.materials.append(m)
 b.ops.object.select_all(action='DESELECT');o.select_set(True);b.context.view_layer.objects.active=o;b.ops.object.convert(target='MESH')
def coach():
 col=train;half=W/2;end=L/2
 box(col,'Structural underfloor body',black,0,0,.77,L-.7,W*.92,.43)
 box(col,'Accessible passenger floor',floor,0,0,1.09,L-.4,W-.12,.18)
 box(col,'Rounded roof main slab',shell,0,0,bodyTop-.10,L-.35,W-.20,.23)
 box(col,'Raised curved roof crown',shell,0,0,bodyTop+.04,L-.65,W-.44,.18)
 box(col,'Interior ceiling',trim,0,0,3.50,L-.7,W-.24,.09)
 for yy in [-half,half]:
  box(col,'Side body sill',shell,0,yy,1.43,L-.55,.13,.66)
  box(col,'Continuous distinctive livery band',stripe,0,yy*1.005,1.60,L-.55,.055,.28)
  box(col,'Gold or teal waist accent',accent,0,yy*1.007,1.80,L-.56,.04,.055)
  box(col,'Side roof fascia',shell,0,yy,3.49,L-.55,.13,.45)
  # Wide side door at two distinct positions; body posts and fully open window apertures.
  slots=[-end+.45+i*(L-.9)/10 for i in range(11)]
  doorIndices=[2,7] if metro else [0,9]
  for i in range(10):
   x=(slots[i]+slots[i+1])/2;span=slots[i+1]-slots[i]
   if i in doorIndices:
    for dx in [-span/2,span/2]:box(col,'Door threshold structural jamb',stripe,x+dx,yy,2.41,.10,.15,2.05)
    for dx in [-span*.25,span*.25]:
     box(col,'Sliding passenger door lower leaf',shell,x+dx,yy*1.006,1.93,span*.46,.09,.38)
     box(col,'Sliding door upper frame',shell,x+dx,yy*1.006,3.23,span*.46,.09,.24)
     box(col,'Passenger sliding door glazing',window,x+dx,yy*1.006,2.61,span*.43,.038,.94)
    box(col,'Door leaf separation seal',rubber,x,yy*1.011,2.51,.045,.11,1.9)
   else:
    box(col,'Actual separate panoramic window pane',window,x,yy,2.61,span-.16,.044,1.38)
    box(col,'Window divider and structural mullion',stripe,slots[i],yy,2.62,.12,.13,1.72)
   box(col,'Exterior window gasket',rubber,x,yy*1.008,1.91,span-.14,.065,.055)
  box(col,'End cab wall pillar',shell,end-.38,yy,2.60,.55,.14,1.85)
  box(col,'Rear cab wall pillar',shell,-end+.38,yy,2.60,.55,.14,1.85)
 for side in [-1,1]:
  x=side*end
  box(col,'Sloped cab front lower panel',stripe,x-side*.11,0,1.56,.24,W*.87,.82)
  box(col,'Cab front black vision panel',cabglass,x-side*.09,0,2.72,.18,W*.71,1.02)
  box(col,'Cab front upper crown',shell,x-side*.17,0,3.48,.32,W*.84,.44)
  for y in [-W*.34,W*.34]:
   box(col,'Cab end framing pillar',shell,x-side*.12,y,2.72,.22,.21,1.4)
   box(col,'White forward lamp',light,x+side*.025,y,1.91,.07,.31,.14)
  box(col,'Cab destination display',black,x+side*.03,0,3.20,.07,W*.55,.24)
  box(col,'Coupler and bumper',steel,x+side*.18,0,.84,.35,.34,.20)
  if not metro:
   # Sculpted aerodynamic chamfered nose on front car, connected to body.
   for k in range(3):
    z=1.15+k*.19;box(col,'Tapered intercity nose fascia',shell,x+side*(.12+.07*k),0,z,.32,W*(.88-.06*k),.20)
 for x in [-L*.30,L*.30]:
  box(col,'Bogie frame',black,x,0,.69,2.65,W*.70,.35)
  for dx in [-.73,.73]:
   for side in [-1,1]:
    y=side*.75;cyl(col,'Actual rail wheel',steel,x+dx,y,.43,.42,.20,'y',28);cyl(col,'Wheel hub',black,x+dx,y+side*.13,.43,.23,.10,'y')
   cyl(col,'Axle',steel,x+dx,0,.43,.09,1.5,'y')
 for x in [-L*.22,L*.22]:
  box(col,'Rooftop HVAC unit',shell,x,0,bodyTop+.20,2.25,1.25,.18)
  for k in range(6):box(col,'HVAC ventilation grille',black,x-.84+k*.32,0,bodyTop+.30,.16,1.10,.03)
 # Actual seat geometry and aisle.
 if metro:
  for side in [-1,1]:
   for x in [-L*.34,-L*.09,L*.15,L*.33]:
    y=side*(half-.34);box(col,'Metro longitudinal seat cushion',seat,x,y,1.54,2.35,.49,.14)
    box(col,'Metro upholstered seat back',seat,x,y+side*.19,1.91,2.35,.13,.70)
    box(col,'Metal seat support',steel,x,y,1.30,2.05,.36,.28)
  for x in [-L*.32,-L*.12,L*.12,L*.33]:
   cyl(col,'Passenger grab pole',steel,x,0,2.21,.039,2.10)
   beam(col,'Overhead rail',(steel),(x,-half+.2,3.24),(x,half-.2,3.24),.046,.046)
 else:
  for x in [-L*.34,-L*.25,-L*.16,-L*.07,L*.03,L*.13,L*.22,L*.31]:
   for side in [-1,1]:
    for yy in [side*.68,side*1.05]:
     box(col,'Intercity reclining seat cushion',seat,x,yy,1.57,.46,.40,.15)
     box(col,'Intercity seat back',seat,x-.20,yy,1.99,.16,.42,.81)
     box(col,'Passenger head rest',trim,x-.20,yy,2.36,.14,.33,.19)
     box(col,'Seat support',steel,x,yy,1.31,.30,.26,.29)
   for side in [-1,1]:box(col,'Window table ledge',trim,x+.27,side*(half-.20),1.76,.34,.28,.08)
 for yy in [-.75,.75]:box(col,'Cabin LED light strip',light,0,yy,3.43,L-.85,.09,.045)
coach();finish()
# Export the coach alone at origin; consists can place coaches along arc-length track.
objs=list(train.objects);b.ops.object.select_all(action='DESELECT')
for o in objs:o.select_set(True)
b.ops.export_scene.gltf(filepath=str(assets/(mode+'-coach.glb')),use_selection=True,export_format='GLB',export_apply=True,export_animations=False,export_cameras=False,export_lights=False)
# actual three-car consist, linked copies for presentation.
spacing=L+.55
for i in [-1,1]:
 for o in objs:
  n=o.copy();n.data=o.data;train.objects.link(n);n.location.x+=i*spacing
# turn the cab side into a recognizable livery
for off in [-spacing,0,spacing]:
 sign(train,'FREECITY  '+('METRO' if metro else 'INTERCITY'),(off,-W/2-.082,1.61),.20,trim)
# Station scene, rails, sleepers, platform with real dimensions
for yy in [-.72,.72]:box(stage,'Continuous running rail',steel,0,yy,.12,95,.07,.13)
for x in range(-47,48):box(stage,'Track sleeper',concrete,x,0,.025,.27,2.55,.16)
box(stage,'Rail ballast base',black,0,0,-.04,96,3.5,.18)
for side in [-1,1]:
 py=side*4.15
 box(stage,'Walkable station platform',concrete,0,py,.48,88,5.2,.96)
 box(stage,'Safety tactile strip',yellow,0,side*1.82,1.005,87,.35,.07)
 for x in range(-39,40,2):box(stage,'Tactile strip raised surface',yellow,x,side*1.82,1.052,.09,.32,.025)
 for x in range(-36,37,12):
  for y in [py+side*1.4]:box(stage,'Station canopy structural column',wall,x,y,3.30,.35,.38,4.6)
  box(stage,'Station visitor bench',stripe,x+2,py+side*.56,1.47,1.65,.57,.18)
  for dx in [-.62,.62]:box(stage,'Bench metal supports',steel,x+2+dx,py+side*.56,1.21,.075,.42,.48)
 if metro:
  box(stage,'Underground back wall',wall,0,side*7.0,3.65,95,.34,5.4)
  box(stage,'Metro ceiling slab',concrete,0,side*3.6,6.10,95,7.2,.38)
  for x in range(-38,39,10):
   box(stage,'Station ceiling luminaire',light,x,py,5.83,4.2,.32,.075)
  box(stage,'Underground line colour strip',stripe,0,side*6.81,3.58,94,.10,.45)
 else:
  box(stage,'Intercity station roof canopy',wall,0,py+side*.55,5.65,88,5.6,.28)
  box(stage,'Platform canopy shade accent',stripe,0,py+side*.55,5.82,88,5.7,.08)
# Landscape is original simple backdrop for T2.
if not metro:
 box(stage,'Coastal ground',earth,0,0,-.5,180,115,.65)
 for j in range(20):
  x=-60+j*6;y=10+(j%3)*4
  cyl(stage,'Landscape tree trunk',black,x,y,1.5,.17,3)
  bmesh.ops.create_icosphere(mesh(stage,'Native foliage canopy',blue),subdivisions=2,radius=2.2,matrix=Matrix.Translation((x,y,4.0)))
 for x,y,r in [(-34,37,22),(16,43,24),(53,37,16)]:
  bmesh.ops.create_icosphere(mesh(stage,'Hillcrest ridge landscape',earth),subdivisions=2,radius=r,matrix=Matrix.Translation((x,y,-7))@Matrix.Diagonal((1.5,1,.64,1)))
finish()
for x in [-22,9,32]:
 sign(stage,label+'  ·  '+('FREECITY CENTRAL' if metro else 'HILLCREST CENTRAL'),(x,6.77 if metro else 5.9,3.65 if metro else 4.92),.38,trim)
# Camera across front platform looking diagonally along the three-car train.
sc.world=b.data.worlds.new('Station ambience');sc.world.use_nodes=True;sc.world.node_tree.nodes.get('Background').inputs['Color'].default_value=(.64,.76,.90,1);sc.world.node_tree.nodes.get('Background').inputs['Strength'].default_value=.15 if metro else .68
def area(name,loc,power,size,look):
 b.ops.object.light_add(type='AREA',location=loc);o=b.context.object;o.name=name;o.data.energy=power;o.data.shape='DISK';o.data.size=size;o.rotation_euler=(Vector(look)-o.location).to_track_quat('-Z','Y').to_euler()
if metro:
 for x in [-24,-12,0,12,24]:area('Station platform lighting',(x,-4.1,5.6),1300,4,(x,0,2.2));area('Far platform lighting',(x,4.1,5.6),850,3,(x,0,2.2))
else:
 b.ops.object.light_add(type='SUN');sun=b.context.object;sun.rotation_euler=(.62,-.65,-.52);sun.data.energy=3.0;sun.data.angle=.06
b.ops.object.camera_add(location=(35,-6.35,4.85) if metro else (45,-24,8.5));cam=b.context.object;sc.camera=cam;cam.rotation_euler=(Vector((10,0,2.2) if metro else (-3,0,2.0))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.lens=25 if metro else 37
sc.render.engine='CYCLES';sc.cycles.samples=5;sc.cycles.max_bounces=5;sc.cycles.use_denoising=True;sc.render.resolution_x=1100;sc.render.resolution_y=640;sc.render.resolution_percentage=100
b.context.preferences.filepaths.save_version=0;b.ops.wm.save_as_mainfile(filepath=str(out/(mode+'-station-candidate.blend')))
sc.render.filepath=str(out/(mode+'-station-view.png'));b.ops.render.render(write_still=True)
cam.location=(0,-.28,2.12);cam.rotation_euler=(Vector((L*.35,0,2.25))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.lens=24
area('Interior cabin fill',(0,0,3.33),240,2,(0,0,1.4));sc.render.filepath=str(out/(mode+'-passenger-view.png'));b.ops.render.render(write_still=True)
print('TRAIN_CANDIDATE',mode,'coach GLB bytes',(assets/(mode+'-coach.glb')).stat().st_size,'separate stage render and interior; not live compact route')


