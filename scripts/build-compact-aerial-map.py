"""Original, editable 3D regional aerial concept using the validated 650-place plan.
This is massing/terrain visualization, not completed playable buildings or rail infrastructure.
"""
import bpy as b,bmesh,math,random,json
from pathlib import Path
from mathutils import Vector,Matrix
root=Path.cwd();out=root/'docs/freecity/compact-masterplan'
data=json.loads((out/'compact-world-plan.json').read_text(encoding='utf-8'))
b.ops.wm.read_factory_settings(use_empty=True);sc=b.context.scene
asset=b.data.collections.new('FreeCity Region | Compact aerial map');sc.collection.children.link(asset)
rng=random.Random(1230)
def mat(name,c,rough=.8,metal=0,em=0):
    m=b.data.materials.new(name);m.diffuse_color=(*c,1);m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*c,1);p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal
    if em:p.inputs['Emission Color'].default_value=(*c,1);p.inputs['Emission Strength'].default_value=em
    return m
sea=mat('Deep coastal water',(.052,.24,.32),.34,.08)
riverwater=mat('Fresh estuary water',(.07,.29,.31),.40,.05)
asphalt=mat('Weathered asphalt',(.16,.17,.16),.94)
roadsides=mat('Concrete roadside shoulders',(.43,.42,.37),.93)
railbed=mat('Rail ballast',(.27,.245,.22),.92)
steel=mat('Continuous rail steel',(.49,.52,.54),.37,.65)
sand=mat('Beach and coast sand',(.56,.47,.33),.95)
roofm=[mat('Roof neutral '+str(i),c,.74) for i,c in enumerate([(.41,.39,.35),(.55,.53,.49),(.34,.37,.36),(.31,.26,.22),(.48,.43,.35),(.27,.31,.32),(.53,.47,.40),(.35,.40,.42)])]
wallm=[mat('Wall neutral '+str(i),c,.70) for i,c in enumerate([(.64,.61,.52),(.48,.47,.43),(.45,.30,.23),(.63,.66,.63),(.40,.43,.42),(.55,.49,.38)])]
grassm=[mat('Rural green '+str(i),c,.95) for i,c in enumerate([(.24,.34,.18),(.20,.31,.16),(.32,.42,.24),(.38,.40,.23),(.30,.36,.18),(.45,.43,.24),(.26,.32,.15)])]
trees=[mat('Forest canopy '+str(i),c,.96) for i,c in enumerate([(.085,.19,.075),(.14,.245,.09),(.19,.29,.11),(.24,.32,.13)])]
white=mat('Traffic white line',(.76,.76,.69),.83)
black=mat('Runway',(.12,.13,.14),.95)
glass=mat('Downtown rooftop glass',(.20,.32,.37),.42,.28)
dock=mat('Pier concrete',(.37,.39,.37),.88)
cranes=mat('Freight structure red',(.58,.19,.07),.58,.2)
parts={}
def bm(label,m):
    k=(label,m.name)
    if k not in parts:parts[k]=(m,bmesh.new())
    return parts[k][1]
def box(label,m,x,y,z,w,d,h,rot=0):
    bmesh.ops.create_cube(bm(label,m),size=1,matrix=Matrix.Translation((x,y,z))@Matrix.Rotation(rot,4,'Z')@Matrix.Diagonal((w,d,h,1)))
def prism(label,m,pts):
    mesh=bm(label,m);vs=[mesh.verts.new(p) for p in pts];n=len(vs)//2
    mesh.faces.new(vs[:n][::-1]);mesh.faces.new(vs[n:])
    for i in range(n):mesh.faces.new([vs[i],vs[(i+1)%n],vs[(i+1)%n+n],vs[i+n]])
def ribbon(label,m,points,width,off=.4):
    mesh=bm(label,m);vs=[]
    for i,(x,z) in enumerate(points):
        a=points[max(0,i-1)];c=points[min(len(points)-1,i+1)]
        dx=c[0]-a[0];dz=c[1]-a[1];l=math.hypot(dx,dz) or 1
        h=height(x,z)+off
        for side in (-1,1):vs.append(mesh.verts.new((x-dz/l*width*.5*side,-(z+dx/l*width*.5*side),h)))
    for i in range(len(points)-1):mesh.faces.new([vs[2*i],vs[2*i+1],vs[2*i+3],vs[2*i+2]])
def polygon_inside(x,z,pts):
    inside=False
    for i,p in enumerate(pts):
        q=pts[i-1]
        if (p[1]>z)!=(q[1]>z) and x<(q[0]-p[0])*(z-p[1])/(q[1]-p[1])+p[0]:inside=not inside
    return inside
def segdist(x,z,a,c):
    dx=c[0]-a[0];dz=c[1]-a[1];l=dx*dx+dz*dz or 1;t=max(0,min(1,((x-a[0])*dx+(z-a[1])*dz)/l))
    return math.hypot(x-a[0]-dx*t,z-a[1]-dz*t)
def line_dist(x,z,pts):
    return min(segdist(x,z,a,c) for a,c in zip(pts,pts[1:]))
def zoom_line(points,step=22):
    p=[]
    for a,c in zip(points,points[1:]):
        l=math.hypot(c[0]-a[0],c[1]-a[1]);n=max(1,math.ceil(l/step))
        for j in range(n):t=j/n;p.append((a[0]+(c[0]-a[0])*t,a[1]+(c[1]-a[1])*t))
    p.append(tuple(points[-1]));return p
def smooth_poly(pts,steps=8):
    output=[]
    for i,p in enumerate(pts):
        a=pts[i-1];c=pts[(i+1)%len(pts)]
        s=((a[0]+p[0])/2,(a[1]+p[1])/2);e=((p[0]+c[0])/2,(p[1]+c[1])/2)
        for j in range(steps):
            t=j/steps;u=1-t;output.append((u*u*s[0]+2*u*t*p[0]+t*t*e[0],u*u*s[1]+2*u*t*p[1]+t*t*e[1]))
    return output
mainland=smooth_poly([tuple(p) for p in data['land']])
river=[tuple(p) for p in data['river']]
hills=[(-775,-930,310,205),(415,-930,290,195),(-1280,-770,160,25),(1430,-640,190,26)]
centers=[(-650,245),(835,235),(-150,-680)]
def height(x,z):
    # Low coastal urban land and rising northern ridge.
    h=3.2+1.8*math.sin(x*.012+z*.005)*math.cos(z*.009)
    relief=sum(hh*math.exp(-2*((x-cx)**2+(z-cz)**2)/(rr*rr)) for cx,cz,rr,hh in hills)
    near=min(math.hypot(x-a,z-c) for a,c in centers)
    return max(.4,h+relief*max(.25,min(1,near/700)))
step=14;xs=list(range(-2100,2051,step));zs=list(range(-1450,1351,step));verts=[];faces=[];colors=[]
for j,z in enumerate(zs):
    for i,x in enumerate(xs):
        inside=polygon_inside(x,z,mainland)
        h=height(x,z) if inside else -5
        verts.append((x,-z,h))
        near=min(math.hypot(x-a,z-c) for a,c in centers)
        grain=.5+.5*math.sin(x*.049+z*.035)*math.cos(z*.033-x*.009)
        edge=inside and any(not polygon_inside(x+dx,z+dz,mainland) for dx,dz in ((22,0),(-22,0),(0,22),(0,-22)))
        if not inside:col=(.022,.17,.23,1)
        elif edge:col=(.55,.49,.31,1)
        elif h>58:col=(.24+.09*grain,.30+.09*grain,.19+.07*grain,1) if h<105 else (.43+.08*grain,.40+.08*grain,.33+.06*grain,1)
        elif near<450:col=(.41+.06*grain,.41+.045*grain,.34+.04*grain,1)
        else:col=(.18+.15*grain,.30+.14*grain,.12+.10*grain,1)
        colors.append(col)
nx=len(xs)
for j in range(len(zs)-1):
    for i in range(nx-1):
        a=j*nx+i;faces.append((a,a+nx,a+nx+1,a+1))
mesh=b.data.meshes.new('Compact city terrain relief mesh');mesh.from_pydata(verts,[],faces);mesh.update()
attr=mesh.color_attributes.new(name='LandColor',type='FLOAT_COLOR',domain='POINT')
for i,c in enumerate(colors):attr.data[i].color=c
terrain=mat('Varied coastal terrain',(.30,.37,.20),.96)
n=terrain.node_tree.nodes;l=terrain.node_tree.links;p=n.get('Principled BSDF');v=n.new('ShaderNodeVertexColor');v.layer_name='LandColor';l.new(v.outputs['Color'],p.inputs['Base Color'])
noise=n.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=1.4;noise.inputs['Detail'].default_value=3;bn=n.new('ShaderNodeBump');bn.inputs['Strength'].default_value=.23;bn.inputs['Distance'].default_value=.33;l.new(noise.outputs['Fac'],bn.inputs['Height']);l.new(bn.outputs['Normal'],p.inputs['Normal'])
o=b.data.objects.new('Finite coastline and raised landscape',mesh);asset.objects.link(o);mesh.materials.append(terrain)
box('Surrounding sea',sea,0,0,-3,9000,9000,.15)
# Roadside land forms and actual real-world network surfaces.
allRoads=[r['pts'] for r in data['roads']]
for r in data['roads']:
    path=zoom_line(r['pts'],8);ribbon('Shoulders',roadsides,path,r['width']+2.8,.20);ribbon('Asphalt streets',asphalt,path,r['width'],.30)
    if r['kind']=='arterial':ribbon('Main boulevard marking',white,path,.38,.38)
ribbon('Green estuary banks',grassm[2],zoom_line(river,8),60,.36)
ribbon('Meandering water',riverwater,zoom_line(river,8),42,.43)
for r in data['roads']:
    if any(line_dist(p[0],p[1],river)<25 for p in r['pts']):
        ribbon('Road bridge deck',asphalt,zoom_line(r['pts'],8),r['width'],.65)
rail=zoom_line(data['rail']['pts'],7);ribbon('Reserved intercity track ballast',railbed,rail,14,.68)
for side in (-1,1):
    q=[]
    for i,(x,z) in enumerate(rail):
        a=rail[max(i-1,0)];c=rail[min(i+1,len(rail)-1)];dx=c[0]-a[0];dz=c[1]-a[1];ll=math.hypot(dx,dz) or 1;q.append((x-dz/ll*side*2.4,z+dx/ll*side*2.4))
    ribbon('Intercity continuous steel track',steel,q,.38,.78)
# Geometrically planned public parkland and realistic variety of 3D massing.
manifest=json.loads((root/'public/models/blender/manifest.json').read_text())
byid={x['id']:x for x in manifest['entries']}
heroids={'personal-hq','youtube-studio','ai-research-center','project-lab','tech-campus','gaming-center','grand-cinema','social-hub','soundstage','open-university','harbor-commerce'}
def import_hero(p):
    e=byid.get(p['id'])
    path=root/'public'/e['url'].lstrip('/') if e else None
    if not path or not path.exists():return False
    try:
        before=set(b.data.objects);b.ops.import_scene.gltf(filepath=str(path))
        obs=[o for o in b.data.objects if o not in before]
        ms=[o for o in obs if o.type=='MESH']
        if not ms:return False
        pts=[o.matrix_world@Vector(v) for o in ms for v in o.bound_box]
        mi=Vector(tuple(min(v[i] for v in pts) for i in range(3)));ma=Vector(tuple(max(v[i] for v in pts) for i in range(3)));d=ma-mi
        if min(d)<.0001:return False
        center=Vector(((mi.x+ma.x)/2,(mi.y+ma.y)/2,mi.z))
        scale=Matrix.Diagonal((p['w']/d.x,p['d']/d.y,max(1,p['h'])/d.z,1))
        t=Matrix.Translation((p['cx'],-p['cz'],height(p['cx'],p['cz'])))@Matrix.Rotation(-p['rot'],4,'Z')@scale@Matrix.Translation(-center)
        for o in obs:
            if o.parent not in obs:o.matrix_world=t@o.matrix_world
        return True
    except Exception as e:
        print('Hero fallback',p['id'],str(e));return False
# Start with named sites, using actual prior landmark assets on the new plan when possible.
for i,p in enumerate(data['sites']):
    x,z,w,d,h,rot=p['cx'],p['cz'],p['w'],p['d'],p['h'],-p['rot'];kind=p['kind'].lower();ground=height(x,z)
    if p['id']=='fac-freecity-intl-airport' or 'drift-circuit' in p['id']:continue
    if p['id'] in heroids and import_hero(p):continue
    if any(k in kind for k in ('park','garden','playground','beach','viewpoint','camping','cemetery','trailhead','quad')):
        box('Accessible named park lawn',grassm[i%len(grassm)],x,-z,ground+.1,w,d,.14,rot)
        for j in range(10):
            xx=x+rng.uniform(-w*.39,w*.39);zz=z+rng.uniform(-d*.39,d*.39);rr=1.8+rng.random()*3.6
            bmesh.ops.create_icosphere(bm('Park canopies',trees[j%4]),subdivisions=2,radius=rr,matrix=Matrix.Translation((xx,-zz,height(xx,zz)+rr*.75)))
        continue
    # Floor detail, angled roof shapes and tone variation per block.
    matw=glass if h>55 else wallm[i%len(wallm)]
    box('Named facility',matw,x,-z,ground+h/2,w,d,max(h,2),rot)
    if h>35:
        box('Contemporary rooftop setback',roofm[i%len(roofm)],x,-z,ground+h+.70,w*.74,d*.72,1.4,rot)
        box('Penthouse rooftop equipment',wallm[3],x,-z,ground+h+1.55,w*.28,d*.30,1.7,rot)
    elif any(k in kind for k in ('warehouse','terminal','depot','factory','station','industrial')):
        box('Metal warehouse roof',roofm[(i+2)%len(roofm)],x,-z,ground+h+.4,w+.65,d+.65,.80,rot)
        for k in range(3):box('Rooftop strip daylight panels',glass,x-w*.25+k*w*.25,-z,ground+h+.97,w*.12,d*.70,.40,rot)
    else:box('Named building roof',roofm[i%len(roofm)],x,-z,ground+h+.18,w+.35,d+.35,.36,rot)
# Lightweight real shape rooftops for infill blocks, not counted as named buildings.
for i,p in enumerate(data['infill']):
    x,z,w,d,rot=p['cx'],p['cz'],p['w'],p['d'],-p['rot'];ground=height(x,z)
    near=math.hypot(x+650,z-245);h=rng.uniform(6,12)+(max(0,220-near)/30)
    box('Residential contextual massing',wallm[(i+3)%len(wallm)],x,-z,ground+h/2,w,d,h,rot)
    rr=roofm[(i+2)%len(roofm)]
    if i%5:
        c,s=math.cos(rot),math.sin(rot);pts=[]
        for xx in (-w/2-.25,w/2+.25):
            for yy,zz in ((-d/2-.25,h),(0,h+d*.17),(d/2+.25,h)):pts.append((x+xx*c-yy*s,-z+xx*s+yy*c,ground+zz))
        prism('Context pitched rooftops',rr,pts)
    else:box('Modern flat contextual roof',rr,x,-z,ground+h+.3,w+.4,d+.4,.60,rot)
# Public landscape trees near roads and woodland slopes. Only place at approved clearance from named or contextual roofs.
occupied=data['sites']+data['infill']
for i in range(5800):
    x=rng.uniform(-1730,1700);z=rng.uniform(-1210,960)
    if not polygon_inside(x,z,mainland) or line_dist(x,z,river)<29:continue
    if any(abs(x-p['cx'])<p['w']/2+3 and abs(z-p['cz'])<p['d']/2+3 for p in occupied):continue
    if any(line_dist(x,z,q)<9 for q in allRoads):continue
    if line_dist(x,z,data['rail']['pts'])<10:continue
    rr=2.1+rng.random()*4.8
    bmesh.ops.create_icosphere(bm('Neighborhood and ridge tree canopy',trees[i%len(trees)]),subdivisions=1,radius=rr,matrix=Matrix.Translation((x,-z,height(x,z)+rr*.6)))
# Finite airport terminal and runway on reserved western shore.
a=next(p for p in data['sites'] if p['id']=='fac-freecity-intl-airport');ax,az,rot=a['cx'],a['cz'],-a['rot'];g=max(height(ax+dx,az+dz) for dx in range(-215,216,40) for dz in range(-395,396,40))+1.5
def airbox(label,m,dx,dz,z,w,d,h):
    c,s=math.cos(rot),math.sin(rot);box(label,m,ax+dx*c-dz*s,-az+dx*s+dz*c,g+z,w,d,h,rot)
airbox('Airport coastal revetment',sand,0,0,-(g+4)/2,426,796,g+5)
airbox('Airport reclaimed coastal land',grassm[1],0,0,0,420,790,3)
airbox('Airport apron concrete',dock,57,0,1.66,227,719,.26)
airbox('Runway strip',black,-85,0,1.7,46,715,.27)
for k in range(-330,331,43):airbox('Runway stripe',white,-85,k,1.88,1.8,22,.05)
airbox('Airport taxiway',asphalt,-5,0,1.9,31,690,.22)
for k in (-305,-143,143,305):airbox('Taxiway connector',asphalt,-42,k,1.93,76,20,.22)
for k in range(-320,321,35):airbox('Taxiway centre marking',white,-5,k,2.05,.8,12,.08)
for k in (-330,330):
    for j in range(6):airbox('Runway threshold marking',white,-102+j*6,k,1.98,2.9,18,.06)
airbox('Airport terminal',glass,92,0,13,118,300,23)
airbox('Terminal landside parking',asphalt,174,0,1.93,48,310,.16)
for k in range(-140,141,10):airbox('Parking stalls',white,174,k,2.05,20,.55,.04)
airbox('Airport landside arrival road',asphalt,190,0,1.94,14,340,.22)
for k in (-130,130):
    c,s=math.cos(rot),math.sin(rot);px=ax+205*c-k*s;pz=az-(205*s+k*c);near=min((q for road in data['roads'] for q in road['pts']),key=lambda q:math.hypot(q[0]-px,q[1]-pz));ex,ez=near;dx=ex-px;dz=ez-pz;length=math.hypot(dx,dz);box('Airport access causeway base',dock,(px+ex)/2,-(pz+ez)/2,(g+1.7-4)/2,length+5,14,g+5.7,-math.atan2(dz,dx));box('Airport city access roadway',asphalt,(px+ex)/2,-(pz+ez)/2,g+1.86,length+3,11,.25,-math.atan2(dz,dx))
for j in range(-122,123,48):
    airbox('Airport jetbridge',wallm[3],36,j,6,31,5,6)
    airbox('Plane fuselage',white,8,j,4,28,7,6);airbox('Plane wing',white,8,j,4,7,29,1.2)
# Physical racing circuit and maritime quays.
p=next(p for p in data['sites'] if p['id']=='fac-freecity-drift-circuit');cx,cz=p['cx'],p['cz'];r=-p['rot'];cr,sr=math.cos(r),math.sin(r)
gg=max(height(cx+dx,cz+dz) for dx in range(-80,81,20) for dz in range(-140,141,20))+1.2
def rwpos(x,z):
    return cx+x*cr+z*sr,-cz+x*sr-z*cr
def rwbox(label,m,x,z,y,w,d,h,rr=0):
    px,py=rwpos(x,z);box(label,m,px,py,gg+y,w,d,h,r+rr)
def catclosed(points,n=10):
    def cat(a,b,c,d,t):return .5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t)
    result=[]
    for i in range(len(points)):
        a,b,c,d=[points[(i+j)%len(points)] for j in (-1,0,1,2)]
        for j in range(n):
            t=j/n;result.append((cat(a[0],b[0],c[0],d[0],t),cat(a[1],b[1],c[1],d[1],t)))
    return result+[result[0]]
def rwribbon(label,m,pts,width,h):
    me=bm(label,m);vs=[]
    for i,(x,z) in enumerate(pts):
        a=pts[max(0,i-1)];c=pts[min(len(pts)-1,i+1)];dx=c[0]-a[0];dz=c[1]-a[1];ll=math.hypot(dx,dz) or 1
        for sign in (-1,1):
            px,py=rwpos(x-dz/ll*width*.5*sign,z+dx/ll*width*.5*sign);vs.append(me.verts.new((px,py,gg+h)))
    for i in range(len(pts)-1):me.faces.new([vs[2*i],vs[2*i+1],vs[2*i+3],vs[2*i+2]])
rwbox('Circuit reclaimed base',dock,0,0,-1,148,288,2)
rwbox('Raceway lawn and runoffs',grassm[2],0,0,.15,144,282,.3)
control=[(-42,-94),(-7,-118),(36,-111),(51,-78),(51,-28),(51,35),(45,83),(23,111),(-18,112),(-50,81),(-51,50),(-29,25),(-8,4),(-22,-20),(-46,-50)]
pts=catclosed(control,12)
rwribbon('Raceway gravel runoff',wallm[1],pts,18,.35)
rwribbon('Closed drift circuit asphalt',asphalt,pts,11,.43)
red=mat('Raceway red curbing',(.76,.065,.036),.65)
for i in range(len(pts)-1):
    x,z=pts[i];u,v=pts[i+1];dx=u-x;dz=v-z;ll=math.hypot(dx,dz) or 1
    for side in (-1,1):
        rwbox('Alternating FIA curbing',red if (i//2)%2==0 else white,(x+u)/2-dz/ll*6*side,(z+v)/2+dx/ll*6*side,.51,ll+.12,1,.18,-math.atan2(dz,dx))
rwribbon('Paddock pit lane',asphalt,[(49,-58),(32,-46),(32,22),(46,42)],6,.44)
rwbox('Pit garage block',wallm[2],16,-15,3,18,55,5.6)
rwbox('Pit garage roof',dock,16,-15,6,21,58,.5)
for z in range(-38,9,10):rwbox('Pit bay shutter',black,25,z,2.2,.6,7,3.2)
for i in range(4):
    rwbox('Grandstand stepped rows',wallm[3],-6-i*3,76,1+i*.58,3.6,29,1.3+i*1.1)
rwbox('Grandstand covered canopy',glass,-13,76,7,21,32,.7)
rwbox('Race control tower',glass,17,47,5,13,13,10)
for j in range(6):
    rwbox('Start finish checker',white,51-4+1.6*j,-27,.54,1.25,1.8,.05)
    rwbox('Start grid marking',white,49,-13+j*6,.54,.8,2,.05)
# Working eastern port: deep-water quays, container yard, ship-to-shore cranes and two visible cargo vessels.
portX,portZ=1620,-300;pg=max(height(1600,-300),height(1660,-240))+1.2
box('Harbor coastal reclamation and quay',dock,portX,-portZ,(pg-5)/2,280,380,pg+5)
box('Harbor loading apron',roadsides,portX,-portZ,pg+.2,260,356,.4)
box('Harbor cargo truck loop',asphalt,1540,-portZ,pg+.45,17,348,.2)
for z in (-450,-150):
    box('Harbor cargo access street',asphalt,1507,-z,pg+.48,100,15,.2)
for i in range(4):
    for j in range(9):
        x=1560+i*34;z=-440+j*21
        for k in range(1+(i+j)%3):
            box('Intermodal cargo container',roofm[(i+j+k)%len(roofm)],x,-z,pg+2.0+3.2*k,27,8,3.0)
for z in (-425,-340,-255,-170):
    x=1715
    for dx in (-12,12):
        for dz in (-8,8):box('Port crane steel leg',cranes,x+dx,-z+dz,pg+18,3.5,3.5,36)
    box('Gantry crane upper girder',cranes,x,-z,pg+35,80,6,5)
    box('Gantry crane boom over cargo ship',cranes,x+43,-z,pg+32,52,3.5,4)
    box('Gantry crane trolley',black,x+59,-z,pg+28,5,5,4)
for z in (-420,-340,-265,-185):
    box('Dock lorry cab',white,1540,-z,pg+2,3.8,5,3.5)
    box('Dock lorry trailer',roofm[3],1540,-z-10,pg+2,4,14,4)
def vessel(x,z,length,w,heading,load=True):
    ca,sa=math.cos(heading),math.sin(heading)
    def local(dx,dz,h):return (x+dx*ca-dz*sa,-z+dx*sa+dz*ca,h)
    def vb(name,m,dx,dz,h,ww,dd,hh):
        px,py,pz=local(dx,dz,h);box(name,m,px,py,pz,ww,dd,hh,heading)
    outline=[(-w*.46,-length*.5),(w*.46,-length*.5),(w*.5,length*.28),(w*.25,length*.43),(0,length*.51),(-w*.25,length*.43),(-w*.5,length*.28)]
    hull=mat('Cargo vessel hull '+str(x),(.08,.14,.19),.55,.1)
    prism('Ocean cargo ship hull',hull,[local(a,b,-3.7) for a,b in outline]+[local(a,b,4.0) for a,b in outline])
    prism('Cargo ship weather deck',roofm[3],[local(a*.96,b*.99,4.0) for a,b in outline]+[local(a*.96,b*.99,4.5) for a,b in outline])
    vb('Cargo ship bridge superstructure',white,0,-length*.36,10,w*.83,19,11)
    vb('Bridge navigation glazing',glass,0,-length*.30,13,w*.76,2,3)
    vb('Cargo ship funnel',cranes,0,-length*.43,15,w*.25,6,8)
    if load:
        for i in range(3):
            for j in range(6):
                for k in range(1+(i+j)%2):
                    vb('Containers secured on moving ship',roofm[(i+j)%len(roofm)],(i-1)*w*.26,-length*.17+j*length*.079,6.2+k*3,w*.22,length*.067,2.8)
    vb('Cargo vessel bow forecastle',white,0,length*.38,5.7,w*.42,10,2)
vessel(1791,-345,155,26,0,True)
vessel(1855,-90,143,24,-.38,True)
vessel(1785,-145,40,12,.65,False)
for (label,key),(m,part) in parts.items():
    mesh=b.data.meshes.new(label);part.to_mesh(mesh);part.free();mesh.update()
    ob=b.data.objects.new(label+' | '+m.name,mesh);asset.objects.link(ob);mesh.materials.append(m)
sc.world=b.data.worlds.new('Ocean daylight');sc.world.use_nodes=True;p=sc.world.node_tree.nodes.get('Background');p.inputs['Color'].default_value=(.66,.81,.96,1);p.inputs['Strength'].default_value=.63
b.ops.object.light_add(type='SUN');sun=b.context.object;sun.rotation_euler=(.62,-.60,-.55);sun.data.energy=3.0;sun.data.angle=.055
b.ops.object.camera_add(location=(0,0,4500));cam=b.context.object;sc.camera=cam;cam.rotation_euler=(0,0,0);cam.data.type='ORTHO';cam.data.ortho_scale=4320;cam.data.clip_end=20000
sc.render.engine='CYCLES';sc.cycles.samples=9;sc.cycles.use_denoising=True;sc.render.resolution_x=2240;sc.render.resolution_y=1480;sc.render.resolution_percentage=100
sc.view_settings.view_transform='AgX';sc.view_settings.look='AgX - Medium High Contrast'
b.ops.file.pack_all();b.context.preferences.filepaths.save_version=0
b.ops.wm.save_as_mainfile(filepath=str(out/'CompactCity_Aerial_Concept.blend'))
sc.render.filepath=str(out/'CompactCity_Aerial_Base.png');b.ops.render.render(write_still=True)
print('COMPACT CITY CONCEPT',len(data['sites']),len(data['metro']['stops']))
