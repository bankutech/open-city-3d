"""Individual hospitality buildings for the compact region: original shell and actual dining/service areas."""
import sys,json,math
from pathlib import Path
from mathutils import Matrix,Vector
import bpy as b,bmesh
sys.path.insert(0,str(Path(__file__).resolve().parent))
from realism_kit import Scene
root=Path.cwd()
id=sys.argv[sys.argv.index('--')+1];plan=json.loads((root/'docs/freecity/compact-masterplan/compact-world-plan.json').read_text());p=next(q for q in plan['sites'] if q['id']==id)
s=Scene(id,p['name'],sum((i+1)*ord(c) for i,c in enumerate(id)));box=s.box;mat=s.material
W,D,H=p['w'],p['d'],p['h'];name=p['name'];kind=p['kind'].lower();harbor=p['city']=='harbor'
bakery='bakery' in id;book='book-cafe' in id;cafe='cafe' in id or 'cafeteria' in id;fish='fish' in id or 'seafood' in id;terrace='coastal' in id or 'oceanview' in id or 'hilltop' in id or 'lakeside' in id;roofdeck='rooftop' in id;heritage='oldtown' in id or 'market' in id
rng=s.rng
tones=[(.10,.31,.32),(.40,.16,.08),(.24,.32,.13),(.42,.29,.14),(.12,.20,.34),(.43,.22,.22)]
accent=mat('Original venue identity',tones[rng.randrange(len(tones))],.53)
stone=mat('Architectural stone facade',(.58,.55,.49),tex='brushed_concrete')
wood=mat('Warm hardwood woodwork',(.44,.28,.16),tex='wood_floor')
brick=mat('Local masonry texture',(.37,.16,.12),tex='brick_wall_001')
white=mat('Glazed porcelain tile',(.88,.84,.77),.47)
glass=mat('Clear storefront glass',(.40,.53,.55),.15,.1,a=.18)
steel=mat('Metal joinery and kitchen equipment',(.35,.37,.37),.31,.6)
dark=mat('Dark metal frames',(.07,.08,.075),.45,.4)
roof=mat('Weatherproof roof',(.12,.17,.19),.45,.3)
light=mat('Warm recessed pendant lighting',(.90,.75,.48),.4,e=.85)
green=mat('Indoor planting',(.10,.25,.065),.88)
bread=mat('Fresh baked crust',(.72,.35,.09),.85)
wall=brick if heritage else wood if terrace or book else stone
w=W-1.8;d=D-(4 if terrace else 2.4);front=-d/2+(1.1 if terrace else 0);back=front+d
ceiling=3.55 if roofdeck else min(4.6,H-1.1);door=2.0;z0=.40;top=z0+ceiling
def cyl(lbl,m,x,y,z,r,h,n=18):
 bmesh.ops.create_cone(s.bm(lbl,m),cap_ends=True,cap_tris=False,segments=n,radius1=r,radius2=r,depth=h,matrix=Matrix.Translation((x,y,z)))
box('Level lot foundation',stone,0,0,.15,W,D,.3)
box('Accessible dining floor',wood,0,(front+back)/2,z0-.05,w,d,.12)
# Actual front opening and window apertures.
for side in [-1,1]:
 ax,cx=(-w/2,-door/2) if side<0 else (door/2,w/2);length=cx-ax;xx=(ax+cx)/2
 box('Front low masonry wall',wall,xx,front,z0+.34,length,.28,.68)
 box('Front glazing lintel',wall,xx,front,top-.31,length,.28,.62)
 for k in range(max(1,math.floor(length/2.3))):
  n=max(1,math.floor(length/2.3));x=ax+(k+.5)*length/n
  box('Front glass opening',glass,x,front,z0+ceiling*.52,length/n-.16,.035,ceiling-1.34)
  box('Storefront frame',dark,ax+k*length/n,front,z0+ceiling/2,.11,.28,ceiling)
box('Real entry lintel',wall,0,front,(top+z0+2.4)/2,door,.28,top-z0-2.4)
for x in [-door/2,door/2]:box('Open entry door jamb',dark,x,front,z0+1.20,.12,.26,2.4)
box('Kitchen rear wall',wall,0,back,z0+ceiling/2,w,.30,ceiling)
for side in [-1,1]:
 x=side*w/2
 if terrace or fish:
  box('Panorama glazing sill',wall,x,(front+back)/2,z0+.37,.28,d,.74)
  box('Panorama roof beam',wall,x,(front+back)/2,top-.28,.28,d,.56)
  for k in range(5):
   yy=front+(k+.5)*d/5
   box('Side panoramic windows',glass,x,yy,z0+ceiling*.52,.035,d/5-.19,ceiling-1.3)
   box('Side load bearing frame',dark,x,yy-d/10,z0+ceiling/2,.30,.12,ceiling)
 else:
  box('Lateral brick and service wall',wall,x,(front+back)/2,z0+ceiling/2,.30,d,ceiling)
# Real kitchen/service counter with aisle and equipment.
kitchenDepth=3.8 if cafe or bakery else 5.0;ky=back-kitchenDepth
for x in [-w*.30,w*.30]:box('Kitchen partition',wall,x,ky,z0+ceiling/2,w*.4,.18,ceiling)
box('Counter front',accent,-w*.21,ky-.65,z0+.57,w*.40,.80,1.14)
box('Service countertop',stone,-w*.21,ky-.65,z0+1.16,w*.42,.92,.105)
box('Point of sale display',dark,-w*.34,ky-.64,z0+1.38,.33,.15,.36)
box('Indoor preparation workbench',steel,0,back-.72,z0+.55,w*.63,.94,1.10)
for x in [-w*.27,w*.27]:box('Kitchen refrigeration cabinet',steel,x,back-1.6,z0+1.0,1.1,.85,2.0)
if bakery:
 for x in [-w*.28,-w*.13]:
  for j in range(3):
   box('Bakery bread display shelf',wood,x,ky-.36,z0+.54+j*.32,.9,.55,.07)
   for a in [-.26,0,.26]:s.sphere('Loaf of bread',bread,(x+a,ky-.39,z0+.66+j*.32),.14,2)
 box('Commercial oven',steel,w*.20,back-1,z0+1.06,1.6,1,2.1)
elif cafe:
 box('Espresso machine housing',steel,-w*.24,ky-.67,z0+1.48,.74,.48,.55)
 for x in [-w*.29,-w*.20]:
  cyl('Coffee cup porcelain',white,x,ky-1.04,z0+1.22,.10,.11,14)
else:
 box('Cooking line steel range',steel,w*.16,back-.75,z0+.52,2.7,.8,1)
 for x in [w*.07,w*.16,w*.25]:cyl('Cooking pan',dark,x,back-.76,z0+1.08,.23,.09)
 box('Extractor hood above kitchen',steel,w*.16,back-.75,z0+2.35,3.0,1.14,.55)
if fish:
 box('Seafood display aquarium tank',glass,w*.28,ky-.50,z0+1.0,1.8,.69,1.0)
 box('Aquarium base cabinet',accent,w*.28,ky-.50,z0+.43,1.8,.69,.75)
# Dining pockets with walkable central aisle and spacing.
def dining(x,y,two=False):
 if two:cyl('Round dining table top',wood,x,y,z0+.76,.57,.09)
 else:box('Rectangular dining table top',wood,x,y,z0+.76,1.2,.84,.10)
 cyl('Table central pedestal',steel,x,y,z0+.40,.077,.7)
 for side in [-1,1]:
  cy=y+side*.80
  box('Chair upholstered seat',accent,x,cy,z0+.46,.48,.47,.12)
  box('Chair timber back',wood,x,cy+side*.22,z0+.80,.49,.09,.55)
  for a in [-.19,.19]:
   for c in [-.18,.18]:box('Chair leg',dark,x+a,cy+c,z0+.24,.045,.045,.43)
  cyl('Porcelain place setting',white,x,y+side*.22,z0+.825,.13,.032)
 cyl('Small table pendant',light,x,y,z0+2.62,.25,.14)
 s.beam('Pendant suspension cable',dark,(x,y,z0+2.69),(x,y,top-.05),.025,.025)
rows=max(1,int((ky-front-2.5)/2.6))
for j in range(rows):
 y=front+2.05+j*2.65
 if y>ky-1.25:break
 for side in [-1,1]:dining(side*w*.23,y,cafe or fish or terrace)
if book:
 for j in range(3):
  y=front+1.6+j*1.45
  box('Book cafe wall shelf',wood,-w/2+.32,y,z0+1.1,.5,1.2,1.9)
  for k in range(4):
   for n in range(4):box('Visible books',accent,-w/2+.45,y-.45+n*.25,z0+.32+k*.45,.22,.18,.28)
if terrace:
 for x in [-w*.31,w*.31]:
  if front>-D/2+1.7:dining(x,front-1.2,True)
 for x in [-w*.42,w*.42]:box('Terrace canopy support',wood,x,front-.9,z0+1.5,.13,.13,3.0)
 box('Outdoor shaded awning',accent,0,front-.80,z0+3.02,w*.86,1.75,.13)
# Roof type is specific to venue character and use.
if roofdeck:
 sx=w*.37;sy=front+1.2;steps=23;rise=ceiling/steps;run=.25;stairW=1.4
 for i in range(steps):box('Rooftop stair treads',wood,sx,sy+i*run,z0+(i+.5)*rise,stairW,run+.02,rise)
 for side in [-1,1]:s.beam('Stair rail',steel,(sx+side*.66,sy,z0+1),(sx+side*.66,sy+steps*run,z0+ceiling+1),.055,.055)
 x0=sx-stairW/2;x1=sx+stairW/2
 for a,c in [(-w/2,x0),(x1,w/2)]:box('Rooftop dining floor around staircase',wood,(a+c)/2,(front+back)/2,top,c-a,d,.18)
 for yy in [front,back]:box('Rooftop guard rail',glass,0,yy,top+.52,w,.08,1.02)
 for xx in [-w/2,w/2]:box('Rooftop side guard rail',glass,xx,(front+back)/2,top+.52,.08,d,1.02)
 for x in [-w*.26,0,w*.26]:
  for y in [front+2,back-2]:
   cyl('Rooftop tables',wood,x,y,top+.78,.52,.1);cyl('Rooftop pedestal',steel,x,y,top+.42,.07,.75)
   for side in [-1,1]:box('Rooftop outdoor chair',accent,x,y+side*.81,top+.46,.48,.49,.13)
elif terrace or heritage:
 rise=max(.55,min(1.35,H-top-.2))
 s.prism('Distinct pitched venue roof',roof,[(-w/2-.25,front-.24,top),(w/2+.25,front-.24,top),(0,front-.24,top+rise),(-w/2-.25,back+.24,top),(w/2+.25,back+.24,top),(0,back+.24,top+rise)])
else:
 box('Insulated contemporary flat roof',roof,0,(front+back)/2,top+.13,w+.5,d+.5,.26)
 if bakery:box('Roof exhaust hood',steel,w*.22,back-.8,top+.51,1.2,.92,.58)
# Unique storefront sign and trim.
textname=name.split(' & ')[-1].split(' ');title=' '.join(textname[-3:]).upper()
box('Branded venue fascia',accent,0,front-.34,z0+2.95,min(w*.9,max(6.2,len(title)*.28)),.25,.52)
s.sign(title,(0,front-.49,z0+2.95),min(.33,(w*.86)/(len(title)*.65)),white)
for x in [-w*.35,w*.35]:
 box('Exterior planted pot',stone,x,front-.4,z0+.3,.55,.55,.6);s.sphere('Living foliage',green,(x,front-.4,z0+.79),.32,2)
refs=['https://www.rockwellgroup.com/projects/daily-provisions','https://www.rockwellgroup.com/projects/union-square-cafe','https://www.rockwellgroup.com/projects/din-tai-fung-nyc' if fish else 'https://www.rockwellgroup.com/projects/cafe-boulud']
s.export(id+'_original_dining',refs,'Original individual hospitality venue, open storefront, service counter, kitchen, seating and venue-specific furnishings; live interaction/collision pending',(W*.9,-D*1.15,H*1.1),(W*.13,-D*.96,1.7),look=(0,0,H*.34),street_look=(0,front*.4,2.2),samples=6)
for x in [-w*.24,w*.24]:
 for y in [front+2.6,ky-1.4]:
  b.ops.object.light_add(type='AREA',location=(x,y,top-.20));lamp=b.context.object;lamp.data.energy=950;lamp.data.shape='DISK';lamp.data.size=1.6
cam=s.scene.camera;cam.location=(0,front+1.0,1.82);cam.rotation_euler=(Vector((0,ky,1.60))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.lens=23;s.scene.render.filepath=str(s.out/'interior_dining_room.png');b.ops.render.render(write_still=True)

