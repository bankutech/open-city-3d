"""FreeCity authored compact special-site realism candidates.
Keeps approved placement and original base GLBs. Models in metres, Blender Z-up.
Run Blender 5.3 headless from repo root: -b -t 2 -P scripts/build-special-site-realism.py -- airport|raceway.
All original geometry; only existing documented CC0 Poly Haven textures.
"""
import bpy as b, bmesh, math, sys, json, time, random
from mathutils import Matrix, Vector
from pathlib import Path

ROOT=Path.cwd()
PLAN=json.loads((ROOT/'docs/freecity/compact-masterplan/compact-world-plan.json').read_text(encoding='utf-8'))
MODE=(sys.argv[sys.argv.index('--')+1] if '--' in sys.argv else 'airport')
ID={'airport':'fac-freecity-intl-airport','raceway':'fac-freecity-drift-circuit'}[MODE]
SITE=next(p for p in PLAN['sites'] if p['id']==ID)
W,D,H=SITE['w'],SITE['d'],SITE['h']
OUT=ROOT/'blender-assets/compact-special-realism'/ID
OUT.mkdir(parents=True,exist_ok=True)
TEXTURES=ROOT/'blender-assets/compact-realism-textures'
b.ops.wm.read_factory_settings(use_empty=True)
SC=b.context.scene
COL=b.data.collections.new(ID); SC.collection.children.link(COL)
PARTS={}; COLL=[]; LIGHTS=[]; FEATURES=[]
random.seed(7301)

def material(name,color,rough=.68,metal=0,tex=None,alpha=1,emit=0,scale=2):
    m=b.data.materials.new(name); m.use_nodes=True; m.diffuse_color=(*color,alpha)
    p=m.node_tree.nodes.get('Principled BSDF'); p.inputs['Base Color'].default_value=(*color,1)
    p.inputs['Roughness'].default_value=rough; p.inputs['Metallic'].default_value=metal
    if alpha<1:
        p.inputs['Alpha'].default_value=alpha; m.surface_render_method='DITHERED'
    if emit:
        p.inputs['Emission Color'].default_value=(*color,1); p.inputs['Emission Strength'].default_value=emit
    if tex:
        for suffix,inp in [('diffuse','Base Color'),('nor_gl','Normal'),('rough','Roughness')]:
            f=TEXTURES/f'{tex}_{suffix}.jpg'
            if not f.is_file(): continue
            n=m.node_tree.nodes.new('ShaderNodeTexImage'); n.image=b.data.images.load(str(f),check_existing=True)
            if suffix!='diffuse': n.image.colorspace_settings.name='Non-Color'
            if suffix=='nor_gl':
                nm=m.node_tree.nodes.new('ShaderNodeNormalMap'); nm.inputs['Strength'].default_value=.42
                m.node_tree.links.new(n.outputs['Color'],nm.inputs['Color']); m.node_tree.links.new(nm.outputs['Normal'],p.inputs[inp])
            else: m.node_tree.links.new(n.outputs['Color'],p.inputs[inp])
    m['metric_uv_scale']=scale
    return m

grass=material('Mown grass',(.19,.28,.13),.92,tex='grass_ground',scale=4)
asphalt=material('Weathered asphalt',(.11,.12,.125),.94,tex='clean_asphalt',scale=6)
concrete=material('Apron concrete',(.48,.49,.46),.85,tex='brushed_concrete',scale=5)
paving=material('Walkway pavers',(.44,.45,.43),.83,tex='pavement_03',scale=3)
ivory=material('Warm ivory architectural metal',(.83,.84,.80),.38,.22)
silver=material('Standing seam roof zinc',(.40,.46,.48),.4,.68)
steel=material('Powder coated steel',(.085,.12,.15),.43,.64)
glass=material('Blue grey laminated glass',(.12,.29,.36),.18,.23,alpha=.42)
darkglass=material('Cockpit and passenger glazing',(.035,.092,.13),.24,.28)
black=material('Rubber and graphite',(.024,.028,.03),.86)
white=material('White line marking',(.90,.90,.84),.78)
yellow=material('Ochre safety marking',(.91,.62,.07),.7)
red=material('Racing red / warning',(.72,.045,.035),.57)
navy=material('FreeCity aviation blue',(.032,.15,.27),.37,.25)
teal=material('FreeCity teal lettering',(.045,.38,.39),.53)
fabric=material('Passenger upholstery',(.11,.22,.29),.88,tex='fabric_leather_01',scale=.8)
wood=material('Passenger counter oak',(.56,.36,.21),.71,tex='wood_floor',scale=2)
light=material('Warm fixtures',(.98,.91,.72),.45,emit=2)
blue=material('Taxiway blue markers',(.04,.34,.93),.55,emit=1)
amber=material('Amber guidance lamps',(.92,.38,.045),.5,emit=1.5)
gravel=material('Runoff gravel',(.48,.42,.34),.96)
dirt=material('Earth plinth edge',(.26,.22,.16),.98)
mats={x.name:x for x in b.data.materials}

def part(role,m):
    k=(role,m.name)
    if k not in PARTS: PARTS[k]=bmesh.new()
    return PARTS[k]

def collider(role,x,y,z,w,d,h):
    COLL.append({'role':role,'center':[x,z,-y],'size':[w,h,d]})

def box(role,m,x,y,z,w,d,h,solid=None,rotation=0):
    if min(w,d,h)<=0: return
    bm=part(role,m)
    tf=Matrix.Translation((x,y,z))@Matrix.Rotation(rotation,4,'Z')@Matrix.Diagonal((w,d,h,1))
    bmesh.ops.create_cube(bm,size=1,matrix=tf)
    if solid:
        c,s=abs(math.cos(rotation)),abs(math.sin(rotation))
        collider(solid,x,y,z,c*w+s*d,c*d+s*w,h)

def cyl(role,m,x,y,z,r,length,axis='z',n=16,r2=None,solid=None):
    rot=Matrix.Rotation(math.pi/2,4,'X') if axis=='y' else Matrix.Rotation(math.pi/2,4,'Y') if axis=='x' else Matrix.Identity(4)
    bmesh.ops.create_cone(part(role,m),cap_ends=True,cap_tris=False,segments=n,radius1=r,radius2=r if r2 is None else r2,depth=length,matrix=Matrix.Translation((x,y,z))@rot)
    if solid:
        collider(solid,x,y,z,length if axis=='x' else 2*r,length if axis=='y' else 2*r,length if axis=='z' else 2*r)

def beam(role,m,A,B,w,d):
    a,c=Vector(A),Vector(B); v=c-a
    if v.length<1e-5: return
    bmesh.ops.create_cube(part(role,m),size=1,matrix=Matrix.Translation((a+c)/2)@v.to_track_quat('Z','Y').to_matrix().to_4x4()@Matrix.Diagonal((w,d,v.length,1)))

def polygon(role,m,verts,faces):
    bm=part(role,m); pts=[bm.verts.new(v) for v in verts]
    for f in faces:
        try: bm.faces.new([pts[i] for i in f])
        except ValueError: pass

def prism(role,m,poly,z,thick):
    n=len(poly); v=[(*p,z) for p in poly]+[(*p,z+thick) for p in poly]
    polygon(role,m,v,[list(reversed(range(n))),list(range(n,n*2))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)])

def label(txt,loc,size,m=ivory,rot=(math.pi/2,0,0)):
    cu=b.data.curves.new(txt,'FONT'); cu.body=txt; cu.align_x='CENTER'; cu.align_y='CENTER'; cu.size=size;cu.extrude=.012
    ob=b.data.objects.new('Sign: '+txt,cu);COL.objects.link(ob);ob.location=loc;ob.rotation_euler=rot;cu.materials.append(m)
    b.ops.object.select_all(action='DESELECT');ob.select_set(True);b.context.view_layer.objects.active=ob;b.ops.object.convert(target='MESH')

def path_strip(role,m,points,width,z,closed=False,offset=0):
    n=len(points); verts=[]
    for i,(x,y) in enumerate(points):
        a=points[(i-1)%n] if closed else points[max(0,i-1)]
        c=points[(i+1)%n] if closed else points[min(n-1,i+1)]
        dx,dy=c[0]-a[0],c[1]-a[1]; l=max(1e-6,math.hypot(dx,dy));nx,ny=-dy/l,dx/l
        for w in (-width/2+offset,width/2+offset): verts.append((x+nx*w,y+ny*w,z))
    faces=[(2*i,2*((i+1)%n),2*((i+1)%n)+1,2*i+1) for i in range(n if closed else n-1)]
    polygon(role,m,verts,faces)

def sample_loop(points,steps=12):
    return [(0.5*((2*p1[0])+(-p0[0]+p2[0])*u+(2*p0[0]-5*p1[0]+4*p2[0]-p3[0])*u*u+(-p0[0]+3*p1[0]-3*p2[0]+p3[0])*u*u*u),
             0.5*((2*p1[1])+(-p0[1]+p2[1])*u+(2*p0[1]-5*p1[1]+4*p2[1]-p3[1])*u*u+(-p0[1]+3*p1[1]-3*p2[1]+p3[1])*u*u*u))
        for i in range(len(points)) for p0,p1,p2,p3 in [(points[(i-1)%len(points)],points[i],points[(i+1)%len(points)],points[(i+2)%len(points)])] for j in range(steps) for u in [j/steps]]

def offset_point(points,i,d):
    n=len(points);p=points[i];a=points[(i-1)%n];c=points[(i+1)%n];dx,dy=c[0]-a[0],c[1]-a[1];l=max(1e-6,math.hypot(dx,dy))
    return p[0]-dy/l*d,p[1]+dx/l*d

def bench(x,y,z=.36,rotation=0,count=4):
    for k in range(count):
        off=(k-(count-1)/2)*.62
        px,py=x+math.cos(rotation)*off,y+math.sin(rotation)*off
        box('Airport seat shell',fabric,px,py,z+.47,.54,.52,.13,'Passenger seat',rotation)
        bx,by=px-.23*math.sin(rotation),py+.23*math.cos(rotation)
        box('Airport seat back',fabric,bx,by,z+.82,.54,.13,.62,'Passenger seat back',rotation)
        box('Stanchion & seat frame',steel,px,py,z+.22,.07,.36,.40,None,rotation)
        box('Armrests on seat bank',silver,px+.26*math.cos(rotation),py+.26*math.sin(rotation),z+.64,.07,.40,.055,None,rotation)

def curved_roof(cx,y,cw,length,eave,rise):
    # A shallow vaulted seam roof, individual curved rafters and glass clerestory.
    n=18; xs=[cx-cw/2+cw*i/n for i in range(n+1)]
    zs=[eave+rise*math.sin(math.pi*i/n) for i in range(n+1)]
    v=[(x,y-length/2,z) for x,z in zip(xs,zs)]+[(x,y+length/2,z) for x,z in zip(xs,zs)]
    polygon('Curved standing seam terminal roof',silver,v,[(i,i+1,i+1+n+1,i+n+1) for i in range(n)])
    for yy in [y-length/2+12*i for i in range(1,int(length/12))]+[y-length/2+1,y+length/2-1]:
        for i in range(n):
            beam('Segmented roof supporting ribs',steel,(xs[i],yy,zs[i]-.2),(xs[i+1],yy,zs[i+1]-.2),.23,.23)
    for x,z in zip(xs[1:-1],zs[1:-1]):
        box('Raised longitudinal roof seams',ivory,x,y,z+.06,.10,length,.10)

def aircraft(x,y,heading=0,accent=navy):
    # Original stylised civil regional jet for visual scale; no flight simulation.
    c,s=math.cos(heading),math.sin(heading)
    def P(a,q,z):return(x+a*c-q*s,y+a*s+q*c,z)
    def bx(role,m,a,q,z,w,d,h):
        X,Y,Z=P(a,q,z);box(role,m,X,Y,Z,w,d,h,None,heading)
    # Fuselage rings taper gracefully into nose and tail, no cylinders with flat end.
    rings=[(-14,0.12),(-13,.43),(-11,1.15),(-8,1.46),(-3,1.55),(5,1.55),(10,1.4),(12.5,.88),(14,.08)]
    verts=[]
    for q,r in rings:
        for k in range(20):
            t=2*math.pi*k/20;verts.append(P(r*math.cos(t),q,2.7+r*math.sin(t)))
    faces=[(i*20+k,i*20+(k+1)%20,(i+1)*20+(k+1)%20,(i+1)*20+k) for i in range(len(rings)-1) for k in range(20)]
    faces += [tuple(reversed(range(20))),tuple(range((len(rings)-1)*20,len(rings)*20))]
    polygon('Passenger aircraft smooth tapered fuselage',ivory,verts,faces)
    for direction in (-1,1):
        for q in range(-8,9,2):
            bx('Aircraft passenger windows',darkglass,1.51*direction,q,3.16,.075,.46,.42)
        bx('Aircraft fuselage livery',accent,1.47*direction,0,2.5,.12,19,.30)
        verts=[P(direction*a,q,z) for a,q,z in [(1.3,2,2.40),(14,-3.5,2.15),(14,-5.3,2.10),(1.4,-5.5,2.25),(1.3,2,2.58),(14,-3.5,2.31),(14,-5.3,2.26),(1.4,-5.5,2.41)]]
        polygon('Swept passenger jet wing',ivory,verts,[(0,1,2,3),(4,7,6,5),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)])
        for a,q,z,w,d,h in [(14,-4.4,2.55,.16,1.25,.62),(4.1,-.4,1.75,.28,1.9,.82)]:
            bx('Winglet or engine attachment',accent,direction*a,q,z,w,d,h)
        # Underwing turbofan, original geometry, rims and wheel sets.
        for q,r,depth,m in [(-.2,.77,2.7,ivory),(1.18,.73,.12,silver),(1.26,.54,.08,black),(-1.61,.45,.14,steel)]:
            X,Y,Z=P(direction*4.1,q,1.32);cyl('Passenger jet nacelle',m,X,Y,Z,r,depth,'x' if abs(s)>.5 else 'y',20)
        for q in (-2.5,-3.6):
            X,Y,Z=P(direction*1.25,q,.59);cyl('Landing gear wheels',black,X,Y,Z,.46,.26,'y' if abs(s)>.5 else 'x',18)
        bx('Main landing suspension',steel,direction*1.25,-3.0,1.08,.18,.45,1.18)
    polygon('Aircraft swept vertical tail',accent,[P(a,q,z) for a,q,z in [(-.13,-11,3.9),(-.13,-8,3.9),(-.13,-12.2,8),(.13,-11,3.9),(.13,-8,3.9),(.13,-12.2,8)]],[(0,1,2),(3,5,4),(0,3,4,1),(1,4,5,2),(2,5,3,0)])
    for direction in (-1,1):
        prism_points=[P(direction*a,q,z) for a,q,z in [(0.65,-8.5,3.35),(5.0,-11.5,3.4),(5.0,-12.4,3.35),(.65,-12.25,3.31),(.65,-8.5,3.48),(5.0,-11.5,3.53),(5,-12.4,3.48),(.65,-12.25,3.44)]]
        polygon('Swept horizontal tail stabiliser',ivory,prism_points,[(0,1,2,3),(4,7,6,5),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)])
        for q,r in [(11.3,1.10),(12.1,.87)]:
            bx('Flightdeck window',darkglass,direction*r,q,3.04,.13,.75,.39)
    X,Y,Z=P(0,10,.59);cyl('Nose gear wheels',black,X,Y,Z,.36,.24,'y' if abs(s)>.5 else 'x',16)
    bx('Nose landing gear strut',steel,0,10,1.04,.17,.20,1.1)
    # Conservatively approximate fuselage collision by narrow grounded AABB; wings overhead.
    collider('Parked passenger aircraft barrier',x,y,1.9,27 if abs(s)>.5 else 3.4,3.4 if abs(s)>.5 else 27,3.8)

def airport():
    # The game uses a compressed 390 x 760 m aviation district, not a real aerodrome engineering plan.
    box('Grounded reclaimed-land earth edge',dirt,0,0,-.52,W,D,1.10)
    box('Mown airport field',grass,0,0,.09,W,D,.18,'Airport ground floor slab')
    runway_x=-113; taxi_x=-53
    box('Sealed asphalt runway',asphalt,runway_x,0,.22,46,668,.08,'Runway floor slab')
    box('Runway shoulders',concrete,runway_x-25,0,.201,4,668,.04)
    box('Runway shoulders',concrete,runway_x+25,0,.201,4,668,.04)
    for y in range(-310,311,26):
        box('Runway centreline dashes',white,runway_x,y,.27,.55,13,.013)
    for x in (runway_x-21.8,runway_x+21.8):
        box('Runway edge stripes',white,x,0,.27,.26,655,.015)
        for y in range(-318,319,25):
            cyl('Runway edge light stems',steel,x+math.copysign(1.1,x-runway_x),y,.34,.12,.32)
            cyl('Runway edge lamps',light,x+math.copysign(1.1,x-runway_x),y,.54,.16,.08)
    for sy in (-1,1):
        for k in range(-4,5):
            box('Threshold markings',white,runway_x+k*4.35,sy*314,.27,2.25,13,.013)
        label('09' if sy==-1 else '27',(runway_x,sy*285,.291),9,white,(0,0,0 if sy==-1 else math.pi))
        for k in range(-5,6):
            box('Threshold lights',light,runway_x+k*4,sy*329,.31,.28,.28,.08)
    box('Parallel taxi corridor',asphalt,taxi_x,0,.23,19,652,.09,'Taxiway floor slab')
    box('Taxi centreline paint',yellow,taxi_x,0,.285,.23,652,.012)
    for y in (-268,-133,132,268):
        box('Runway and taxi link',asphalt,(taxi_x+runway_x)/2,y,.229,taxi_x-runway_x,17,.09)
        box('Taxi link guidance line',yellow,(taxi_x+runway_x)/2,y,.291,taxi_x-runway_x,.22,.012)
    for x in (-63,-43):
        for y in range(-315,316,20):
            cyl('Taxiway edge marker',blue,x,y,.31,.12,.20)
    # Terminal apron kept separate from runway, two rows of stands and passage.
    box('Aircraft handling apron',concrete,18,0,.235,120,345,.11,'Apron floor slab')
    box('Airside service corridor',asphalt,45,0,.29,9,340,.04)
    for y in range(-150,151,12):box('Apron joint',steel,18,y,.293,117,.035,.014)
    for y in [-116,-38,40,118]:
        box('Stand boundary left',yellow,-6,y-21,.301,53,.28,.012)
        box('Stand boundary right',yellow,-6,y+21,.301,53,.28,.012)
        box('Printed guidance line',yellow,-8,y,.301,54,.25,.012)
        box('Stand lead-in safety stripe',white,25,y,.301,.4,38,.012)
    # Four grounded parked regional passenger jets, facing the terminal.
    for j,y in enumerate([-116,-38,40,118]):
        aircraft(4,y,-math.pi/2,navy if j%2==0 else teal)
        label('A'+str(j+1),(20,y+15,.315),4,navy,(0,0,0))
    # Terminal at former location with structural detail, real entrance at south, wide airside glazing.
    cx,tw,td=89,98,292
    bx0,bx1=cx-tw/2,cx+tw/2
    box('Terminal walkable floor slab',paving,cx,0,.31,tw,td,.25,'Terminal floor slab')
    # Keep door voids in both short front sides: slab, columns, mullions, glass panels.
    for x in (bx0,bx1):
        for y in range(-144,145,8):
            box('Terminal load-bearing facade pier',steel,x,y,4.7,.42,.42,8.6,'Terminal structural pillar')
        for y in range(-140,141,8):
            box('Terminal glass facade panes',glass,x,y,4.7,.075,7.53,7.50,'Terminal facade glazing')
            box('Architectural low sill',silver,x,y,.72,.19,7.6,.67,'Terminal glazing sill')
            box('Horizontal glazing transom',steel,x,y,4.65,.10,7.68,.12)
    for y in (-td/2,td/2):
        for x in range(int(bx0),int(bx1)+1,7):
            if abs(x-cx)<6: continue
            box('Endwall window frame pillar',steel,x,y,4.5,.35,.42,8.2,'Terminal end wall pillar')
        for x in range(int(bx0)+3,int(bx1)-1,7):
            if abs(x-cx)<7.5: continue
            box('Endwall glazing panel',glass,x,y,4.5,6.6,.09,7.75,'Terminal endwall glazing')
        box('Endwall lintel above entrance',ivory,cx,y,7.95,15,.50,1.3)
        for x in (cx-5.5,cx+5.5):box('Recessed entrance jamb',silver,x,y,2.4,.30,.42,4.6,'Terminal door jamb')
    curved_roof(cx,0,tw+2.4,td+3.2,9.1,6.1)
    for y in (-134,-108,-82,-56,-30,-4,22,48,74,100,126):
        for x in (cx-32,cx+32):
            cyl('Interior sculpted supporting columns',ivory,x,y,4.8,.36,8.8,n=12,solid='Terminal supporting column')
            box('Terminal luminous suspended light',light,x,y,8.45,4.8,.8,.11)
            LIGHTS.append([x,8.3,-y])
        box('Roof supporting cross beam',steel,cx,y,8.82,tw,.34,.30)
    # Landside terminal plaza and departure canopy, connected to actual original entrance.
    box('Terminal entry paved concourse',paving,89,-172,.25,108,45,.18,'Terminal entry floor')
    box('Entry canopy supported above doors',ivory,89,-161,7.05,106,23,.35)
    for x in (44,65,110,133):
        cyl('Canopy column',steel,x,-169,3.55,.30,6.8,n=16,solid='Entrance support column')
    box('Entrance sign fascia',navy,cx,-173,6.6,34,.28,1.8)
    label('FREECITY INTERNATIONAL',(cx,-173.19,6.62),1.33,ivory)
    label('DEPARTURES  /  ARRIVALS',(cx,-146.6,6.3),.88,teal)
    # Passenger routes: main wide aisle from south entrance; check-in counters on right, seating left.
    for y in (-120,-106,-92,-78,-64):
        for x in [cx+12,cx+24]:
            box('Check-in counter body',wood,x,y,1.02,5.7,1.75,1.12,'Check-in counter')
            box('Stone counter top',ivory,x,y,1.62,5.95,1.91,.12)
            box('Counter terminal monitor',darkglass,x+1.3,y+.35,1.95,.78,.12,.56)
            box('Counter flight number panel',navy,x,y+.25,3.2,2.6,.18,.60)
        for k in range(4):
            cyl('Queue stanchions',steel,cx+5.0+k*2.4,y-3.7,.87,.07,1.0,n=10,solid='Queue pillar')
    for y in range(-120,125,23):
        bench(cx-26,y,count=5)
        bench(cx-17,y+4,rotation=math.pi,count=4)
    for y,gate in [(-113,'A1'),(-35,'A2'),(43,'A3'),(121,'A4')]:
        box('Gate boarding counter',wood,bx0+5.5,y,1.03,4,1.8,1.19,'Gate counter')
        box('Gate monitor',darkglass,bx0+5.5,y,2.35,2.5,.08,.70)
        label(gate,(bx0+5.5,y-.07,2.35),.4,ivory)
        # Airport side of portal corridor, visual only static glass bridge; no claim boarding gameplay.
        box('Jet bridge enclosed deck',steel,bx0-6,y,3.8,12,3,.32)
        for side in (-1,1): box('Jet bridge glazing',glass,bx0-6,y+side*1.4,5.1,12,.075,2.3,'Jet bridge side glazing')
        box('Jet bridge roof',silver,bx0-6,y,6.35,12,3.15,.24)
        cyl('Bridge floor supporting pier',steel,bx0-8,y,1.94,.34,3.55,solid='Jet bridge pillar')
    # Terminal services, parking bays and wayfinding separated from aircraft apron.
    box('Airport dropoff travel lane',asphalt,89,-217,.23,110,38,.08)
    box('Airport access road to original plot edge',asphalt,0,-303,.23,16,154,.08)
    box('Land-side turn-in link',asphalt,44,-232,.23,96,14,.08)
    for y in range(-367,-236,14):box('Access road lane paint',white,0,y,.285,.20,6,.012)
    for x in range(32,139,6):
        box('Marked parking stalls',white,x,-222,.287,.14,7.5,.012)
        box('Parking curb',concrete,x,-227,.31,5.55,.38,.22)
    label('DROP-OFF',(88,-214,.292),4,white,(0,0,0))
    # Modest air-traffic control tower built of tapered solid rings; not modelled operationally.
    tx,ty=155,275
    cyl('Control tower foundation',concrete,tx,ty,.35,8,.35,n=24,solid='Tower floor slab')
    cyl('Control tower taper shaft',concrete,tx,ty,13,3.9,25,n=20,r2=3.15,solid='Control tower wall')
    cyl('Control room platform',steel,tx,ty,25.8,7.6,1.15,n=20)
    cyl('Control room panoramic glazing',glass,tx,ty,28.5,6.8,4.2,n=20)
    for k in range(12):
        t=2*math.pi*k/12;cyl('Tower mullions',steel,tx+6.75*math.cos(t),ty+6.75*math.sin(t),28.5,.11,4.25)
    cyl('Tower roof',silver,tx,ty,30.9,7.4,.65,n=24)
    cyl('Tower antenna mast',steel,tx,ty,34,.12,5.7,n=12)
    cyl('Tower beacon',red,tx,ty,37,.25,.3,n=12)
    # Maintenance hangar with true open central lane.
    hx,hy=85,257
    box('Maintenance hangar floor slab',concrete,hx,hy,.27,72,56,.24,'Hangar floor')
    for x in (hx-36,hx+36):box('Hangar side wall',ivory,x,hy,5.9,.35,56,11,'Hangar side wall')
    box('Hangar rear wall',ivory,hx,hy+28,5.9,72,.28,11,'Hangar rear wall')
    for x in (hx-36,hx+36,hx-12,hx+12):box('Hangar portal column',steel,x,hy-28,5.6,.55,.55,10.5,'Hangar portal column')
    curved_roof(hx,hy,73,57,11.8,3.6)
    box('Maintenance sign',navy,hx,hy-28.4,10.4,29,.3,1.4);label('MAINTENANCE',(hx,hy-28.61,10.4),1.0)
    FEATURES.extend(['graded reclaimed airport land','runway markings and edge lighting','parallel taxiway and four connections','four original detailed regional passenger jets','four gate stands and jet bridges','vaulted terminal and actual structural support','glazed entrance with intentional doorway gap','waiting seats, check-in counters and lighting','landside drop-off, parking and causeway connection','maintenance hangar and control tower'])

def raceway():
    box('Grounded circuit earth',dirt,0,0,-.47,W,D,.98)
    box('Circuit landscape and runoff',grass,0,0,.072,W,D,.14,'Circuit ground floor slab')
    # Original closed loop fitted to approved lot, varied sweeping corners and an S transition.
    control=[(-39,-110),(30,-110),(49,-86),(32,-46),(15,-10),(43,27),(42,74),(18,109),(-28,104),(-49,72),(-35,28),(-48,-12),(-40,-59)]
    pts=sample_loop(control,14)
    # Slightly grade-level strip, real shoulders, readable track boundary and kerbs.
    path_strip('Wide circuit runoff shoulder',gravel,pts,17.4,.183,True)
    path_strip('Seamless continuous closed asphalt racing surface',asphalt,pts,12.0,.221,True)
    for side in (-1,1):
        path_strip('Clean continuous edge line',white,pts,.16,.242,True,side*5.63)
        for i in range(len(pts)):
            if i%2==0:
                a=offset_point(pts,i,side*6.45);c=offset_point(pts,(i+1)%len(pts),side*6.45)
                dx,dy=c[0]-a[0],c[1]-a[1];le=math.hypot(dx,dy)
                box('Kerb alternating paint',red if (i//2)%2==0 else white,(a[0]+c[0])/2,(a[1]+c[1])/2,.259,le+.04,.54,.082,None,math.atan2(dy,dx))
        # Real visible tire barriers on selected bending segments, keep entrance clear.
        for i in range(0,len(pts),4):
            x,y=offset_point(pts,i,side*8.35)
            if i<13 or i>len(pts)-11 or y<-94:continue
            if abs(x)>66 or abs(y)>134:continue
            cyl('Rubber buffer tire barriers',black,x,y,.44,.59,.43,n=12,solid='Tire barrier')
            cyl('Interlocked upper tire barrier',black,x,y,.87,.59,.43,n=12,solid='Tire barrier')
            if i%8==0:
                cyl('Tire sidewall hub opening',steel,x,y,1.10,.22,.045,n=12)
    # Start/finish line, numbered grid and pit access. A reserved open joining road at original entry.
    box('Paved entry apron',asphalt,0,-126,.224,14,28,.09)
    for x in range(-18,19,2):
        for j in range(2):
            box('Start finish checkered paint',white if (x//2+j)%2==0 else black,x,-110+j*1.0,.248,1.9,.92,.022)
    for y in [-112,-108]:
        for x in range(-27,27,8):
            box('Grid race vehicle line marking',white,x,y,.249,.12,2.7,.012)
    # Pit lane parallels the main straight with clear entrances and exits.
    pit=[(-35,-108),(-30,-98),(-16,-91),(0,-90),(20,-90),(32,-97),(39,-104)]
    path_strip('Pit lane paved branch',asphalt,pit,7.8,.241)
    path_strip('Pit lane limit white stripe',white,pit,.15,.257,False,-3.6)
    path_strip('Pit lane limit yellow stripe',yellow,pit,.18,.257,False,3.6)
    box('Pit garage walkable slab',concrete,0,-71,.27,48,19,.17,'Pit garage floor slab')
    for x in (-24,-12,0,12,24):
        box('Pit portal front columns',steel,x,-80,2.1,.38,.44,3.9,'Pit structural column')
        box('Pit portal rear columns',steel,x,-62,2.1,.38,.44,3.9,'Pit structural column')
    for x in (-24,24):box('Pit garage side wall',ivory,x,-71,2.1,.25,18.3,3.8,'Pit side wall')
    box('Pit garage rear wall',ivory,0,-62,2.1,48,.35,3.8,'Pit rear wall')
    curved_roof(0,-71,49,20,4.15,1.2)
    for i,x in enumerate([-18,-6,6,18]):
        box('Pit garage fascia',navy,x,-80.3,3.78,11.2,.18,.53)
        label('PIT 0'+str(i+1),(x,-80.42,3.79),.34)
        box('Pit workbench',steel,x,-64,1.0,5.8,.78,1.31,'Pit workbench')
        for j in range(3):
            box('Tools cabinet door',red,x-2.0+2*j,-64.46,.86,1.78,.10,.95)
        box('Pit hanging lighting strip',light,x,-72,3.9,4.5,.24,.10)
        LIGHTS.append([x,3.8,72.0])
    # Stand located safely outside a wide straight-edge with steps, railings and covered spectators.
    sx=-58; sy=-48
    box('Spectator approach paving',paving,sx,sy,.22,15,36,.1,'Spectator floor')
    rows=5
    for row in range(rows):
        x=sx-4.4+row*1.18;zz=.35+row*.42
        box('Grandstand seating tread',concrete,x,sy,zz,1.0,34,.24,'Grandstand stair tread')
        for yy in range(-15,16):
            box('Individual grandstand seat',navy if row%2 else ivory,x,sy+yy,zz+.41,.46,.74,.14,'Grandstand seat')
            box('Grandstand seat back',navy if row%2 else ivory,x-.25,sy+yy,zz+.65,.10,.72,.42,'Grandstand seat back')
    for yy in (-64,-49,-32):
        box('Covered grandstand support column',steel,-65,yy,3.5,.27,.27,6.7,'Grandstand pillar')
    box('Lightweight supported canopy',silver,-59.4,sy,6.83,13,37,.22)
    for sy2 in (-66,-30):
        box('Grandstand side rail',steel,-58,sy2,2.7,12,.10,.11,'Spectator railing')
        for x in range(-64,-51,2):box('Grandstand railing post',steel,x,sy2,2.1,.11,.11,1.2,'Spectator railing post')
    # Start timing structure across main straight. Supports outside racing surface.
    for x in (-24,24):box('Start gate structural pillar',steel,x,-121,3,.34,.34,5.8,'Timing gate pillar')
    box('Raceway overhead timing gantry',steel,0,-121,5.9,48,.40,.50)
    box('Raceway timing sign backing',navy,0,-121,5.50,13,.31,1.1)
    label('FREECITY DRIFT CIRCUIT',(0,-121.19,5.5),.64)
    for x in (-3,-1.5,0,1.5,3):box('Timing start light',red,x,-121.24,4.85,.45,.38,.4)
    # Infield skid pad/driver classroom with no intersection to main route.
    box('Infield handling pad',asphalt,0,46,.215,35,48,.075)
    for i in range(16):
        t=2*math.pi*i/16; x,y=12*math.cos(t),46+12*math.sin(t)
        cyl('Training marker base',black,x,y,.32,.38,.16,n=12)
        cyl('Training marker cone',red,x,y,.72,.25,.68,n=12,r2=.04)
    # Entrant information board and genuine walkway, raceway name appears on place.
    box('Entrance wayfinding pillar',steel,10,-132,1.45,.16,.16,2.7,'Wayfinding pillar')
    box('Entrance wayfinding board',navy,10,-132,2.5,3.8,.22,1.0)
    label('PITS / SPECTATORS',(10,-132.14,2.5),.27)
    FEATURES.extend(['closed smooth 13-control-point drift track','wide paved shoulders and gravel runoff','red-white curbs, painted boundary and start finish','selected physical tire barrier segments','connected pit branch and open four-bay garage','workbenches and tool cabinets','covered grandstand with seating and rails','timing gantry and clear entry apron','separate skid pad and original site connection'])
    (OUT/'race-line.json').write_text(json.dumps({'widthM':12,'closed':True,'localGLBYUpXZ':[[round(x,3),round(-y,3)] for x,y in pts]},indent=2),'utf-8')

def finalize():
    for (role,mn),bm in list(PARTS.items()):
        bm.normal_update(); m=mats[mn];me=b.data.meshes.new(role);bm.to_mesh(me);bm.free();me.update()
        o=b.data.objects.new(role,me);COL.objects.link(o);me.materials.append(m)
        # For large ground surfaces world-metric unwrapped UVs preserve realistic texture scale.
        layer=me.uv_layers.new(name='Metric UV');scale=float(m.get('metric_uv_scale',2))
        for pol in me.polygons:
            ax=max(range(3),key=lambda i:abs(pol.normal[i]));aa,bb=[i for i in range(3) if i!=ax]
            for li in pol.loop_indices:
                co=me.vertices[me.loops[li].vertex_index].co;layer.data[li].uv=(co[aa]/scale,co[bb]/scale)
        if 'fuselage' in role.lower() or 'nacelle' in role.lower():
            for pol in me.polygons:pol.use_smooth=True
    PARTS.clear()
    b.ops.object.select_all(action='DESELECT');objs=list(COL.objects)
    for ob in objs:
        ob.select_set(True)
    if objs:b.context.view_layer.objects.active=objs[0]
    glb=OUT/(ID+'-realism-v3.glb')
    b.ops.export_scene.gltf(filepath=str(glb),use_selection=True,export_format='GLB',export_apply=True,export_animations=False,export_cameras=False,export_lights=False)
    b.context.preferences.filepaths.save_version=0
    b.ops.file.pack_all()
    b.ops.wm.save_as_mainfile(filepath=str(OUT/(ID+'-realism-v3.blend')))
    tris=0;points=[]
    for ob in objs:
        if ob.type!='MESH':raise RuntimeError('Unexpected non mesh '+ob.name)
        ob.data.calc_loop_triangles();tris+=len(ob.data.loop_triangles)
        points.extend(ob.matrix_world@Vector(v) for v in ob.bound_box)
    mn=[min(p[i] for p in points) for i in range(3)];mx=[max(p[i] for p in points) for i in range(3)]
    if mn[0]<-W/2-.05 or mx[0]>W/2+.05 or mn[1]<-D/2-.05 or mx[1]>D/2+.05 or mx[2]>H+.05:
        raise RuntimeError('Model extends beyond approved lot: '+str([mn,mx,[W,D,H]]))
    if tris>120000 or glb.stat().st_size>6*1024*1024:raise RuntimeError('Detailed model exceeds budget')
    report={'id':ID,'city':SITE['city'],'lot':[W,D,H],'originalPlacement':[SITE['cx'],SITE['cz'],SITE['rot']],
            'triangles':tris,'meshObjects':len(objs),'materialCount':len({m.name for ob in objs for m in ob.data.materials}),
            'bytes':glb.stat().st_size,'blenderBounds':[mn,mx], 'features':FEATURES,
            'colliderBoxes':COLL,'interiorLightingAnchors':LIGHTS,
            'source':'Original Blender geometry; existing local CC0 Poly Haven material maps, see compact-realism-textures/sources.json',
            'status':'editable detailed candidate; imagery and actual game checks still pending'}
    (OUT/'report.json').write_text(json.dumps(report,indent=2),'utf-8')
    print('SPECIAL_SITE_CANDIDATE',json.dumps({k:report[k] for k in ['id','lot','triangles','meshObjects','bytes','blenderBounds']}),flush=True)
    # Preview camera must remain outside exported GLB; light and camera only in separate render scene.
    camera=b.data.cameras.new('QA Camera'); cam=b.data.objects.new('QA Camera',camera);SC.collection.objects.link(cam);SC.camera=cam
    def set_camera(pos,target,lens=46):
        cam.location=pos;cam.rotation_euler=(Vector(target)-Vector(pos)).to_track_quat('-Z','Y').to_euler();camera.lens=lens
        camera.clip_start=2.5 if (Vector(pos)-Vector(target)).length>240 else .35; camera.clip_end=4000
    SC.render.engine='BLENDER_WORKBENCH'
    disp=SC.display.shading
    disp.light='STUDIO';disp.studio_light='paint.sl';disp.color_type='MATERIAL'
    disp.show_shadows=True;disp.show_cavity=True;disp.cavity_type='BOTH'
    disp.show_specular_highlight=True;disp.show_object_outline=False
    disp.background_type='WORLD';SC.world=SC.world or b.data.worlds.new('QA world');SC.world.color=(.12,.17,.22)
    SC.render.resolution_x=1100;SC.render.resolution_y=850;SC.render.resolution_percentage=100
    SC.render.image_settings.file_format='PNG'
    if MODE=='airport':
        poses=[('aerial',(-560,-660,540),(0,0,0),36),('terminal-entry',(89,-234,9),(89,-144,5),36),('apron',(-77,-188,19),(20,-82,3),42)]
    else:
        poses=[('aerial',(205,-330,235),(0,0,0),46),('raceway-entrance',(18,-137,5),(0,-87,2),32),('pit-and-stands',(6,-97,5),(-29,-55,2),38)]
    for name,pos,target,lens in poses:
        set_camera(pos,target,lens);SC.render.filepath=str(OUT/(name+'.png'))
        try:b.ops.render.render(write_still=True)
        except Exception as e:print('VISUAL_RENDER_BLOCKED',name,str(e),flush=True)

if MODE=='airport':airport()
else:raceway()
finalize()
