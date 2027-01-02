"""Purpose-built original civic firehouses, with open physical apparatus bays and staff spaces."""
import sys, json, math
from pathlib import Path
from mathutils import Vector,Matrix
sys.path.insert(0,str(Path(__file__).resolve().parent))
from realism_kit import Scene
import bpy as b
root=Path.cwd();id=sys.argv[sys.argv.index('--')+1]
plan=json.loads((root/'docs/freecity/compact-masterplan/compact-world-plan.json').read_text())
p=next(q for q in plan['sites'] if q['id']==id)
s=Scene(id,p['name'],sum(ord(c)*(i+1) for i,c in enumerate(id)));box=s.box;mat=s.material
W,D,H=p['w'],p['d'],p['h'];big=W>30;old='hillcrest' in id;industrial='industrial' in id
w,d=W-1.2,D-2;h=H-1
red=mat('Firehouse red bay frame',(.61,.035,.025),.5,.25);brick=mat('Traditional brick',(.34,.17,.11),tex='brick_wall_001')
stone=mat('Structural concrete',(.60,.58,.52),tex='brushed_concrete');steel=mat('Graphite structural steel',(.07,.10,.12),.4,.48)
roof=mat('Standing seam roof',(.17,.19,.21),.45,.5);glass=mat('Transparent office glazing',(.34,.49,.56),.18,.15,a=.25)
floor=mat('Apparatus durable concrete slab',(.42,.41,.36),tex='brushed_concrete');wood=mat('Crew dining timber',(.43,.28,.16),tex='wood_floor')
white=mat('Station wayfinding white',(.91,.88,.79),.45,e=.12);yellow=mat('Floor safety paint',(.86,.52,.03),.6)
lights=mat('Apparatus LED fixtures',(.92,.86,.72),.5,e=.9);body=brick if old else steel if industrial else stone
box('Street access foundation',stone,0,0,.15,W,D,.3)
box('Actual open apparatus floor',floor,0,0,.36,w,d,.12)
# Left wing contains open bays; right wing contains crew / public rooms.
crewW=w*.33 if big else w*.35;garageW=w-crewW;left=-w/2;right=w/2;divide=right-crewW
bayN=3 if big else 2;bayW=garageW/bayN;bayH=min(4.4,h-.65)
for i in range(bayN+1):
 x=left+i*bayW
 box('Load-bearing apparatus bay pier',body,x,-d/2,.42+bayH/2,.3,.45,bayH)
 box('Rear apparatus bay pier',body,x,d/2,.42+bayH/2,.3,.45,bayH)
 if i<bayN:
  cx=x+bayW/2
  box('Bay contrasting header',red,cx,-d/2,.42+bayH+.20,bayW-.3,.35,.40)
  box('Raised open overhead shutter',steel,cx,-d/2+.16,.42+bayH+.52,bayW-.35,.37,.28)
  for j in range(4):
   box('Apparatus bay stop line',yellow,cx-bayW*.36,-d*.32+j*d*.16,.441,.075,d*.1,.02)
   box('Apparatus bay stop line',yellow,cx+bayW*.36,-d*.32+j*d*.16,.441,.075,d*.1,.02)
  box('Long bay overhead lighting',lights,cx,0,.42+bayH-.16,.20,d*.66,.075)
  s.sign(str(i+1),(cx,-d/2-.20,.42+bayH+.20),.29,white)
box('Garage side solid masonry',body,left,0,.42+bayH/2,.30,d,bayH)
box('Continuous garage side roof ring beam',body,left,0,.42+bayH+.40,.34,d,.90)
box('Continuous inner garage roof ring beam',stone,divide,0,.42+bayH+.40,.34,d,.90)
for yy in [-d/2,d/2]:box('Structural bay cross header',steel,left+garageW/2,yy,.42+bayH+.50,garageW,.42,.70)

box('Garage crew separator',stone,divide,0,.42+bayH/2,.28,d,bayH)
# Public entrance and crew functions with doorways rather than a sealed shell.
doorW=1.45 if not big else 2.0;crewX=divide+crewW/2
for yy in [-d/2,d/2]:
 for x in [crewX-(crewW+doorW)/4,crewX+(crewW+doorW)/4]:
  box('Crew front masonry sill',body,x,yy,1.0,(crewW-doorW)/2,.28,1.16)
  box('Crew front glazing',glass,x,yy,2.25,(crewW-doorW)/2,.035,1.35)
 box('Crew front upper beam',body,crewX,yy,3.65,crewW,.30,1.10)
box('Crew outside wall',body,right,0,2.27,.28,d,3.70)
box('Crew roof perimeter closure',stone,divide,0,4.03,.30,d,.48)
for yy in [-d/2,d/2]:box('Crew roof cross closure',body,crewX,yy,4.06,crewW,.28,.44)
box('Crew room separator',stone,crewX,d*.08,1.8,crewW*.65,.18,2.7)
box('Public reception counter',wood,crewX,-d*.30,1.05,crewW*.52,.72,1.25)
box('Crew meeting table',wood,crewX,0.0,1.19,crewW*.55,1.40,.1)
for side in [-1,1]:
 for i in range(3):
  xx=crewX-crewW*.22+i*crewW*.22;yy=side*.98
  box('Meeting chair seat',red,xx,yy,.87,.45,.45,.10);box('Meeting chair back',wood,xx,yy+side*.21,1.14,.46,.09,.49)
for j in range(4):
 box('Personal storage locker',steel,crewX-crewW*.28+j*crewW*.18,d*.36,1.30,crewW*.14,.50,1.76)
box('Crew room ceiling',stone,crewX,0,4.16,crewW,d,.22)
if big:
 # True open stair beside crew wing, second storey above crew area.
 stairs=23;stairW=2.0;run=.24;rise=3.8/stairs;sx=right-1.7;sy=-d*.27
 for i in range(stairs):
  box('Crew stair real tread',wood,sx,sy+i*run,.43+(i+.5)*rise,stairW,run+.03,rise)
 box('Upper crew floor behind stair opening',wood,crewX,sy+stairs*run+(d/2-sy-stairs*run)/2,4.26,crewW,d/2-sy-stairs*run,.18)
 for i in range(3):
  y=d*.12+i*2.5
  box('Crew bunk frame',wood,crewX-crewW*.24,y,4.67,1.05,2.0,.34)
  box('Crew bunk mattress',white,crewX-crewW*.24,y,4.92,1.04,1.95,.17)
 for side in [-1,1]:
  for j in range(5):
   yy=-d*.4+j*d*.2
   box('Upper crew side clerestory',glass,right,yy,6.30,.05,3.4,1.9)
 # Upper accommodation wing has actual load-bearing enclosed walls, never a floating roof.
 for side in [-1,1]:
  xx=crewX+side*crewW/2
  box('Upper crew wall sill',body,xx,0,4.65,.30,d,.80)
  box('Upper crew continuous structural lintel',body,xx,0,7.85,.30,d,.70)
  for j in range(5):
   yy=-d*.4+j*d*.2
   box('Upper level window frame',steel,xx,yy-d*.10,6.15,.32,.16,2.5)
   box('Upper level proper transparent window',glass,xx,yy,6.18,.035,d*.18,2.36)
 for yy in [-d/2,d/2]:
  box('Upper elevation masonry sill',body,crewX,yy,4.65,crewW,.30,.80)
  box('Upper elevation lintel',body,crewX,yy,7.86,crewW,.30,.70)
  for j in range(4):
   xx=divide+(j+.5)*crewW/4
   box('Upper elevation glazing',glass,xx,yy,6.16,crewW/4-.16,.04,2.4)
   box('Upper elevation frame',steel,xx-crewW/8,yy,6.16,.13,.28,2.5)
 box('Crew full upper slab to side of staircase',wood,divide+(crewW-2.1)/2,0,4.26,crewW-2.1,d,.18)
 box('Training and wellness upper wing roof',roof,crewX,0,8.21,crewW+.4,d+.35,.32)
 box('Station enclosed training tower',body,right-2.8,d*.31,9.86,4.3,4.1,3.0)
 box('Training tower roof',roof,right-2.8,d*.31,11.48,4.5,4.3,.3)
# Station character: traditional gables, industrial sawtooth canopy or modern civic tower.
if old:
 rise=.83
 s.prism('Old town pitched apparatus roof',roof,[(left-.23,-d/2-.2,.42+bayH+.7),(divide+.23,-d/2-.2,.42+bayH+.7),(left+garageW/2,-d/2-.2,.42+bayH+.7+rise),(left-.23,d/2+.2,.42+bayH+.7),(divide+.23,d/2+.2,.42+bayH+.7),(left+garageW/2,d/2+.2,.42+bayH+.7+rise)])
elif industrial:
 box('Industrial deep roof and ventilation',roof,left+garageW/2,0,.42+bayH+.8,garageW+.5,d+.5,.25)
 for j in range(3):box('Industrial roof ventilation lantern',steel,left+garageW/2,-d*.3+j*d*.3,.42+bayH+1.05,garageW*.5,1.2,.55)
else:
 box('Modern apparatus roof',roof,left+garageW/2,0,.42+bayH+.83,garageW+.45,d+.4,.26)
 box('Signal red civic tower',red,crewX,d*.32,min(h-.35,4.85),crewW*.5,2.1,1.1)
if not big:box('Crew wing weather roof',roof,crewX,0,4.28,crewW+.3,d+.3,.23)
box('Readable station name band',red,crewX,-d/2-.23,4.05,crewW,.25,.54)
title='STATION 4 FIRE HOUSE' if big else 'INDUSTRIAL FIRE STATION' if industrial else 'HILLCREST FIRE STATION' if old else 'CIVIC FIRE STATION'
s.sign(title,(crewX,-d/2-.38,4.05),max(.15,min(.45,crewW/(len(title)*.61))),white)
refs=['https://dev.perkinswill.com/project/fire-station-27/','https://perkinswill.com/project/south-division-firehouse/','https://www.hok.com/projects/view/san-francisco-public-safety-campus/']
s.export(id+'_original_firehouse',refs,'Original open apparatus bays and public/crew spaces, actual doors and floor levels, interiors and runtime collision pending verification',(W*.86,-D*1.2,H*.95),(W*.12,-D*.92,1.8),look=(0,0,H*.35),street_look=(0,-d*.22,2.8),samples=7)

# A separate existing vehicle model remains movable in the eventual game.
vehicleSpawns=[{'id':f'{id}-engine-{i+1}','model':'/models/vehicles/fire_engine.glb','localPosition':[left+(i+.5)*bayW,.42,0],'localYaw':math.pi,'interaction':'drive emergency response vehicle'} for i in range(bayN)]
(s.out/'vehicle-spawns.json').write_text(json.dumps(vehicleSpawns,indent=2))
# Preview actual separate fire engine assets in open bays; the static structure export remains vehicle-free.
before=set(b.data.objects)
b.ops.import_scene.gltf(filepath=str(root/'public/models/blender/catalog/305_fire_engine.glb'))
objs=[o for o in b.data.objects if o not in before];meshes=[o for o in objs if o.type=='MESH']
if meshes:
 coords=[o.matrix_world@Vector(v) for o in meshes for v in o.bound_box]
 mi=Vector(tuple(min(v[i] for v in coords) for i in range(3)));ma=Vector(tuple(max(v[i] for v in coords) for i in range(3)))
 dims=ma-mi;center=Vector(((mi.x+ma.x)/2,(mi.y+ma.y)/2,mi.z))
 rot=Matrix.Rotation(math.pi/2,4,'Z') if dims.x>dims.y else Matrix.Identity(4)
 scale=min(2.45/min(dims.x,dims.y),6.8/max(dims.x,dims.y),3.1/dims.z)
 trans=Matrix.Translation((left+bayW*.5,0,.42))@rot@Matrix.Scale(scale,4)@Matrix.Translation(-center)
 for o in objs:
  if o.parent not in objs:o.matrix_world=trans@o.matrix_world
 for x in [left+garageW*.25,left+garageW*.75]:
  b.ops.object.light_add(type='AREA',location=(x,0,.42+bayH-.25));lamp=b.context.object;lamp.data.energy=1200;lamp.data.shape='RECTANGLE';lamp.data.size=2;lamp.data.size_y=3
 cam=s.scene.camera;cam.location=(left+garageW*.55,-d*.87,1.8);cam.rotation_euler=(Vector((left+garageW*.45,0,1.8))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.lens=26
 s.scene.render.filepath=str(s.out/'apparatus_bay_preview.png');b.ops.render.render(write_still=True)


