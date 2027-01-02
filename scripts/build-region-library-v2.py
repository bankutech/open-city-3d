"""Create individual original libraries with real rooms and stairs, not opaque masses.
Build each separately from the approved compact world site dimensions.
"""
import sys,math,json
from pathlib import Path
from mathutils import Vector
sys.path.insert(0,str(Path(__file__).resolve().parent))
from realism_kit import Scene
import bpy as b
root=Path.cwd()
plan=json.loads((root/'docs/freecity/compact-masterplan/compact-world-plan.json').read_text())
id=sys.argv[sys.argv.index('--')+1]
p=next(q for q in plan['sites'] if q['id']==id)
s=Scene(id,p['name'],sum(ord(c)*(i+1) for i,c in enumerate(id)))
box=s.box;mat=s.material
W,D,H=p['w'],p['d'],p['h'];harbor=p['city']=='harbor';campus='university' in id or 'campus' in id
floors=3 if W>=35 else 2
valley='valley-library-branch' in id;heritage='oldtown' in id;hillcampus=campus and not harbor
w,d=W-2.0,D-2.1
fh=(H-1.5)/floors
stone=mat('Local coastal stone' if harbor else 'Hillcrest stone',(.56,.53,.48),tex='brushed_concrete')
timber=mat('Reading room oak',(.38,.22,.12),tex='wood_floor')
brick=mat('Local fired brick',(.37,.18,.12),tex='brick_wall_001')
wall=mat('Ivory interior plaster',(.81,.77,.68),.8)
roof=mat('Standing seam roofing',(.12,.18,.21),.44,.4)
metal=mat('Dark anodized metal',(.055,.085,.09),.4,.6)
glass=mat('Clear library glass',(.46,.61,.65),.18,.09,a=.22)
accent=mat('Marine teal facade accent' if harbor else 'Ochre hill town accent',(.045,.24,.26) if harbor else (.48,.23,.065),.52)
floor=mat('Durable oak reading floor',(.57,.40,.23),tex='wood_floor')
green=mat('Small courtyard foliage',(.10,.26,.08),.9)
light=mat('Reading ambient luminaire',(.95,.86,.69),.5,e=.8)
ink=mat('Library wayfinding lettering',(.84,.88,.80),.45,e=.15)
book=[mat('Book cloth '+str(i),c,.85) for i,c in enumerate([(.16,.32,.43),(.39,.14,.105),(.46,.39,.20),(.24,.36,.20),(.30,.22,.39),(.62,.55,.37)])]
box('Continuous accessible foundation',stone,0,0,.15,W,D,.3)
door=2.2 if W<25 else 4.2
doorh=min(2.5,fh-.45)
# Stair well occupies a rear-side strip. Slab pieces leave a genuine vertical opening.
stairw=2.1 if W<25 else 2.8
stairlen=fh*1.68
sx=w*.30;sy=d/2-stairlen*.53-.75
def slab(level):
 z=.36+level*fh
 if level==0:box('Walkable ground floor',floor,0,0,z,w,d,.12);return
 x0=sx-stairw/2;x1=sx+stairw/2;y0=sy-stairlen/2;y1=sy+stairlen/2
 for a,c in [(-w/2,x0),(x1,w/2)]:box('Upper floor slab around actual stair opening',floor,(a+c)/2,0,z,c-a,d,.18)
 for a,c in [(-d/2,y0),(y1,d/2)]:box('Upper floor cross slab',floor,sx,(a+c)/2,z,stairw,c-a,.18)
for level in range(floors):slab(level)
for level in range(floors-1):
 steps=max(12,round(fh/.17));rise=fh/steps;run=stairlen/steps
 for a in range(steps):
  yy=sy-stairlen/2+(a+.5)*run
  box('Walkable staircase tread',timber,sx,yy,.42+level*fh+(a+.5)*rise,stairw,run+.025,rise)
  if a%3==0:
   for side in [-1,1]:box('Stair baluster',metal,sx+side*stairw*.46,yy,.42+level*fh+(a+.5)*rise+.55,.055,.055,1.1)
 for side in [-1,1]:
  s.beam('Sloping stair handrail',timber,(sx+side*stairw*.46,sy-stairlen/2,.42+level*fh+1.04),(sx+side*stairw*.46,sy+stairlen/2,.42+(level+1)*fh+1.04),.075,.09)
# Open-frame envelope, actual window apertures and doors rather than glass pasted onto cubes.
for level in range(floors):
 z=.42+level*fh;top=z+fh
 wallm=stone if harbor or hillcampus else timber if valley else brick
 for yy in [-d/2,d/2]:
  isfront=yy<0
  for side in [-1,1]:
   if isfront and level==0:
    a,c=(door/2,w/2) if side>0 else (-w/2,-door/2)
   else:a,c=(0,w/2) if side>0 else (-w/2,0)
   cx=(a+c)/2;span=c-a
   box('Solid exterior sill',wallm,cx,yy,z+.42,span,.29,.84)
   box('Load bearing facade head',wallm,cx,yy,top-.35,span,.30,.7)
   n=max(1,int(span/2.85))
   for j in range(n):
    x=a+(j+.5)*span/n
    box('Large weather-sealed reading window',glass,x,yy,z+fh*.55,span/n-.20,.035,fh-1.54)
    box('Structural mullion',metal,a+j*span/n,yy,z+fh*.55,.13,.35,fh-1.47)
    if harbor:box('Solar shading blade',accent,x,yy+(-.24 if isfront else .24),top-.55,span/n-.20,.54,.11)
    if (harbor and campus or hillcampus) and j%2==0 and (not isfront or abs(a+j*span/n)>max(2.8,door/2+1.7)):box('University facade timber solar fin',timber,a+j*span/n,yy+(-.31 if isfront else .31),z+fh*.52,.13,.50,fh-.27)
  if isfront and level==0:
   box('Accessible entry lintel',metal,0,yy,(top+z+doorh)/2,door,.3,top-z-doorh)
   for x in [-door/2,door/2]:box('Door jamb',metal,x,yy,z+doorh/2,.13,.28,doorh)
  else:box('Facade center beam',wallm,0,yy,z+fh/2,.19,.3,fh)
 for side in [-1,1]:
  xx=side*w/2
  box('Exterior side lower masonry',wallm,xx,0,z+.62,.28,d,1.24)
  box('Exterior side ring beam',wallm,xx,0,top-.35,.28,d,.7)
  n=max(3,int(d/3.7))
  for j in range(n):
   yy=-d/2+(j+.5)*d/n
   box('Long side daylight glazing',glass,xx,yy,z+fh*.56,.035,d/n-.25,fh-1.92)
   box('Side masonry pier',wallm,xx,yy-d/n/2,z+fh*.5,.33,.23,fh)
 # Functional library interior with shelves, worktables, chairs, reception point.
 shelfh=min(2.0,fh-.45)
 for j in range(max(2,int(d/3.6))):
  yy=-d/2+2.2+j*3.15
  if yy>d/2-2:break
  for side in [-1,1]:
   x=side*(w*.32)
   if side>0 and abs(yy-sy)<stairlen*.6:continue
   box('Bookcase back',timber,x,yy,z+shelfh/2,.14,2.25,shelfh)
   for ay in [-1.07,1.07]:box('Bookcase end',timber,x-side*.33,yy+ay,z+shelfh/2,.66,.12,shelfh)
   for row in range(4):
    zz=z+.25+row*shelfh/4
    box('Shelf board',timber,x-side*.33,yy,zz,.66,2.17,.075)
    for k in range(8):
     box('Individual book',book[(k+j+row+level)%6],x-side*.45,yy-.89+k*.24,zz+.17,.23,.17,.27)
 for j in range(max(2,int(d/4.8))):
  yy=-d/2+4+j*4.2
  if yy>d/2-2:break
  x=-w*.09
  box('Accessible reading table',timber,x,yy,z+.77,2.1,1.2,.095)
  for a in [-.88,.88]:
   for c in [-.46,.46]:box('Table support',metal,x+a,yy+c,z+.39,.07,.07,.72)
  for side in [-1,1]:
   cy=yy+side*1.04
   box('Reader chair seat',accent,x,cy,z+.47,.48,.46,.10)
   box('Reader chair back',timber,x,cy+side*.22,z+.77,.49,.08,.54)
   for a in [-.20,.20]:
    for c in [-.18,.18]:box('Chair leg',metal,x+a,cy+c,z+.24,.04,.04,.43)
 for xx in [-w*.22,w*.22]:
  for yy in [-d*.25,0,d*.25]:box('Broad recessed LED ceiling panel',light,xx,yy,top-.17,1.4,1.0,.055)
 if level==0:
  box('Library reception counter',timber,-w*.31,-d*.29,z+.61,2.7,.70,1.22)
  box('Self-service kiosk',metal,w*.28,-d*.31,z+.59,.55,.56,1.18)
# Roof geometry distinct from coastal modern roofs and hill timber gables.
top=.42+floors*fh
if harbor or hillcampus:
 box('Flat insulated roof',roof,0,0,top+.12,w+.6,d+.55,.24)
 for yy in [-d/2,d/2]:box('Roof parapet',accent,0,yy,top+.54,w+.55,.19,.72)
 if campus:box('University library rooftop skylight',glass,0,0,top+.53,w*.42,d*.30,.7)
elif valley:
 rise=max(.4,min(.95,H-top-.1));s.prism('Valley library asymmetric shed roof',roof,[(-w/2-.25,-d/2-.28,top), (w/2+.25,-d/2-.28,top),(w/2+.25,-d/2-.28,top+rise),(-w/2-.25,d/2+.28,top),(w/2+.25,d/2+.28,top),(w/2+.25,d/2+.28,top+rise)])
else:
 rise=min(1.2,H-top-.1);rise=max(.45,rise)
 s.prism('Pitched standing seam roof',roof,[(-w/2-.3,-d/2-.25,top),(w/2+.3,-d/2-.25,top),(0,-d/2-.25,top+rise),(-w/2-.3,d/2+.25,top),(w/2+.3,d/2+.25,top),(0,d/2+.25,top+rise)])
# Architecture unique to each location; these are not palette-only clones.
if heritage:
 for x in [-w*.37,w*.37]:
  box('Heritage dressed stone corner quoin',stone,x,-d/2-.14,top*.47,.64,.26,top*.91)
 for x in [-door/2-0.25,door/2+0.25]:box('Old town recessed masonry entrance pier',stone,x,-d/2-.26,1.5,.36,.5,2.45)
 s.arch('Original decorative brick portal',brick,0,-d/2-.33,2.25,door*.5,door*.5+.32,.28)
 box('Local history exhibition display',stone,w*.20,-d*.12,.77,2.2,.7,1.5)
elif valley:
 for x in [-w*.42,-w*.31,w*.31,w*.42]:
  box('Valley timber facade screen',timber,x,-d/2-.14,top*.50,.18,.27,top*.87)
 for x in [-1.2,0,1.2]:box('Childrens reading bench',accent,x,d*.34,.48,1.1,.68,.29)
 box('Children reading low table',timber,0,d*.22,.50,1.5,.78,.12)
elif hillcampus:
 for x in [-w*.34,w*.34]:box('Tall campus entry blade',accent,x,-d/2-.17,top*.53,.4,.34,top*.9)
 for x in [-w*.22,w*.22]:box('Campus group study partition',glass,x,d*.25,1.15,.06,2.7,2.1)
elif harbor and not campus:
 for x in [-w*.35,-w*.26,w*.26,w*.35]:box('Civic waterfront wave screen fin',accent,x,-d/2-.14,top*.50,.16,.36,top*.82)
 box('Public digital catalogue desk',timber,w*.2,d*.19,.63,2.1,.76,1.15)
elif harbor and campus:
 for x in [-w*.35,w*.35]:box('Marine campus entry column',stone,x,-d/2-.10,top*.49,.48,.44,top*.94)
 for x in [-w*.2,w*.2]:
  box('University research reading booth',timber,x,d*.31,.70,3.2,1.4,1.4)
# Entrance and physical bench/plantings.
box('Weather protected entry canopy',accent,0,-d/2-.35,.42+doorh+.22,door+1.0,.85,.17)
box('Clearly legible entry signage band',accent,0,-d/2-.43,(4.0 if heritage else .42+doorh+.65),min(w*.8,max(5.2,door+3.5)),.20,.65)
for x in [-w*.34,w*.34]:
 box('Outdoor stone planter',stone,x,-D/2+.4,.65,1.8,.6,.62)
 for j in range(4):s.sphere('Planter shrub',green,(x-.58+j*.38,-D/2+.4,.98),.22)
s.sign('MARINE UNIVERSITY LIBRARY' if campus and harbor else 'CIVIC LIBRARY' if harbor else 'HILLCREST LIBRARY' if campus else 'VALLEY LIBRARY' if 'valley' in id else 'OLD TOWN LIBRARY',(0,-d/2-.56,(4.0 if heritage else .42+doorh+.65)),min(.42,door/8),ink)
refs=['https://perkinswill.com/project/oak-ridges-library/','https://perkinswill.com/project/tenley-friendship-neighborhood-library/','https://perkinswill.com/project/dokk1-aarhus-denmark/' if harbor else 'https://perkinswill.com/project/aaniin-community-centre-and-library/']
s.export(id+'_original_library',refs,'Original library architecture with accessible entrance, actual upper-floor stair voids, reading tables, bookshelves, chairs and service point; dynamic interactions pending', (W*.85,-D*1.2,H*.98),(W*.16,-D*.95,1.72),look=(0,0,H*.38),street_look=(0,-d*.25,2.7),samples=7)
# Additional genuine inside view.
for level in range(floors):
 for xx in [-w*.22,w*.22]:
  for yy in [-d*.25,0,d*.25]:
   b.ops.object.light_add(type='AREA',location=(xx,yy,.42+(level+1)*fh-.27)); lamp=b.context.object;lamp.name='Reading room area fixture';lamp.data.energy=650 if W<25 else 1800;lamp.data.shape='RECTANGLE';lamp.data.size=1.4;lamp.data.size_y=1.0
cam=s.scene.camera;cam.location=(0,-d*.29,1.82);cam.rotation_euler=(Vector((-w*.15,d*.12,1.65))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.lens=21
s.scene.render.filepath=str(s.out/'interior_reading_room.png');b.ops.render.render(write_still=True)



