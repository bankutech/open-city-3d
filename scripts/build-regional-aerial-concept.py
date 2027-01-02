"""Original, editable 3D regional aerial concept using the validated 650-place plan.
This is massing/terrain visualization, not completed playable buildings or rail infrastructure.
"""
import bpy as b,bmesh,math,random,json
from pathlib import Path
from mathutils import Vector,Matrix
root=Path.cwd();out=root/'docs/freecity/regional-masterplan'
data=json.loads((out/'regional-world-plan.json').read_text(encoding='utf-8'))
b.ops.wm.read_factory_settings(use_empty=True);sc=b.context.scene
asset=b.data.collections.new('FreeCity Region | Aerial concept');sc.collection.children.link(asset)
rng=random.Random(80826)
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
mainland=smooth_poly([(-5700,1700),(-5950,-500),(-4850,-1900),(-3500,-3200),(-2050,-4150),(500,-4290),(2500,-3800),(4300,-3200),(5800,-1700),(6100,400),(4850,2200),(2900,2360),(1800,1600),(500,1400),(-900,1640),(-2200,2450),(-4200,2500)])
cities=[('freecity',data['freecityCenter'],data['freecity']),('harbor',data['harbor']['center'],data['harbor']),('hillcrest',data['hillcrest']['center'],data['hillcrest'])]
globalRoads=[r for r in data['globalRoutes'] if r['kind']=='highway']
# Broad realistic hilly countryside. City terrain is level near the urban districts and rises toward mountain ridges.
hills=[(-2400,-2700,950,290),(400,-3700,1250,500),(1700,-2450,850,380),(-4200,-1100,750,200),(3500,-1500,1100,360),(1200,-950,950,145),(-150,-1450,680,70)]
def height(x,z):
    # Smooth detail at multiple scales; flatten populated zones but retain valley elevation.
    nearest=min(math.hypot(x-c[0],z-c[1])/max(1,(1500 if name=='freecity' else 1250)) for name,c,_ in cities)
    base=8+7*math.sin(x*.0023+z*.0014)*math.cos(z*.0021)+4*math.sin(x*.007+z*.003)
    relief=sum(h*math.exp(-2*((x-cx)**2+(z-cz)**2)/(r*r)) for cx,cz,r,h in hills)
    flatten=max(0,min(1,(nearest-.78)/.75))
    hilltown=25*math.exp(-((x+400)**2+(z+2650)**2)/1400000)
    return max(.4,base*.55+relief*flatten+hilltown)
# Terrain grid with vertex colors, mottled vegetation and urban land. Real elevation and shaded relief.
step=55;xs=list(range(-6400,6501,step));zs=list(range(-4600,3401,step))
verts=[];faces=[];colors=[]
for iz,z in enumerate(zs):
    for ix,x in enumerate(xs):
        land=polygon_inside(x,z,mainland)
        h=height(x,z) if land else -8
        verts.append((x,-z,h))
        near=min(math.hypot(x-c[0],z-c[1])/(1500 if n=='freecity' else 1250) for n,c,_ in cities)
        v=.5+.5*math.sin(x*.018+z*.009)*math.cos(z*.011-x*.003)
        coast=land and any(not polygon_inside(x+dx,z+dz,mainland) for dx,dz in ((75,0),(-75,0),(0,75),(0,-75)))
        if not land:col=(.04,.21,.27,1)
        elif coast:col=(.58,.51,.35,1)
        elif near<.92:col=(.41+.04*v,.43+.035*v,.34+.035*v,1)
        else:col=(.16+.085*v,.25+.115*v,.10+.055*v,1)
        colors.append(col)
nx=len(xs)
for j in range(len(zs)-1):
    for i in range(nx-1):
        a=j*nx+i;faces.append((a,a+nx,a+nx+1,a+1))
me=b.data.meshes.new('Regional elevation mesh');me.from_pydata(verts,[],faces);me.update()
attr=me.color_attributes.new(name='TerrainColor',type='FLOAT_COLOR',domain='POINT')
for i,col in enumerate(colors):attr.data[i].color=col
terrain=mat('Terrain with natural color variation',(.4,.46,.29),.94)
nodes=terrain.node_tree.nodes;links=terrain.node_tree.links
v=nodes.new('ShaderNodeVertexColor');v.layer_name='TerrainColor';p=nodes.get('Principled BSDF');links.new(v.outputs['Color'],p.inputs['Base Color'])
noise=nodes.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=1.8;noise.inputs['Detail'].default_value=2
bump=nodes.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.18;bump.inputs['Distance'].default_value=.25;links.new(noise.outputs['Fac'],bump.inputs['Height']);links.new(bump.outputs['Normal'],p.inputs['Normal'])
ob=b.data.objects.new('Regional relief landscape',me);asset.objects.link(ob);me.materials.append(terrain)
box('Ocean plane',sea,0,0,-4,18000,16000,.10)
# Rural forests and farmland, real geometric crowns and varied fields, outside proposed building lots.
for i in range(9300):
    x=rng.uniform(-5700,5800);z=rng.uniform(-4150,2250)
    if not polygon_inside(x,z,mainland):continue
    if any(math.hypot(x-c[0],z-c[1])<(1650 if n=='freecity' else 1400) for n,c,_ in cities):continue
    if any(line_dist(x,z,r['points'])<35 for r in globalRoads):continue
    f=.5+.5*math.sin(x*.004+z*.0028)*math.cos(z*.0036)
    if rng.random()>.42+f*.5:continue
    r=5+rng.random()*8
    bmesh.ops.create_icosphere(bm('Forest crown clusters',trees[i%4]),subdivisions=1,radius=r,matrix=Matrix.Translation((x,-z,height(x,z)+r*.55)))
for i in range(130):
    x=rng.uniform(-5000,5000);z=rng.uniform(-1300,1300)
    if not polygon_inside(x,z,mainland) or any(math.hypot(x-c[0],z-c[1])<1800 for n,c,_ in cities):continue
    if any(line_dist(x,z,r['points'])<160 for r in globalRoads):continue
    w=rng.uniform(100,280);d=rng.uniform(75,170);ang=rng.uniform(-.4,.5)
    box('Rural agricultural plots',grassm[i%len(grassm)],x,-z,height(x,z)+.2,w,d,.16,ang)
# Real network surfaces in planned cities and regional corridors.
allRoads=[]
for name,c,city in cities:
    for r in city['roads']:
        points=[(p[0]+c[0],p[1]+c[1]) for p in r['pts']]
        allRoads.append(points)
        ribbon('City asphalt shoulders',roadsides,zoom_line(points),r['width']+3,.28)
        ribbon('City street asphalt',asphalt,zoom_line(points),r['width'],.42)
        if r['kind']=='arterial':ribbon('Arterial center stripe',white,zoom_line(points),.65,.50)
    river=[(p[0]+c[0],p[1]+c[1]) for p in city['river' if name=='freecity' else 'water']]
    ribbon('Natural river green bank',grassm[2],zoom_line(river),86,.53)
    ribbon('River water',riverwater,zoom_line(river),55,.64)
    for r in city['roads']:
        pts=[(p[0]+c[0],p[1]+c[1]) for p in r['pts']]
        if any(line_dist(q[0],q[1],river)<35 for q in pts):
            ribbon('Bridge deck across estuary',asphalt,zoom_line(pts),r['width'],.84)
for r in globalRoads:
    points=zoom_line(r['points'],30)
    ribbon('Motorway paved shoulders',roadsides,points,34,.60)
    ribbon('Regional dual carriageway',asphalt,points,27,.76)
    ribbon('Motorway center marking',white,points,.9,.84)
for r in data['globalRoutes']:
    if r['kind']!='regional rail' or r['grade']=='underground':continue
    points=zoom_line(r['points'],25)
    ribbon('Dedicated regional rail ballast',railbed,points,12,.8)
    # Distinct steel rails on both sides of centerline, visible aerially.
    for side in (-1,1):
        offset=[]
        for k,(x,z) in enumerate(points):
            a=points[max(0,k-1)];c=points[min(len(points)-1,k+1)];dx=c[0]-a[0];dz=c[1]-a[1];l=math.hypot(dx,dz) or 1
            offset.append((x-dz/l*2.6*side,z+dx/l*2.6*side))
        ribbon('Regional rail steel',steel,offset,.75,.98)
# All registered massing footprints and all planned background scenery.
for name,c,city in cities:
    for i,p in enumerate(city['parcels' if name=='freecity' else 'places']):
        x=p['cx']+c[0];z=p['cz']+c[1];w=p['w'];d=p['d'];h=p.get('height',p.get('h',8));rot=-p['rot'];kind=p.get('kind',p.get('subType','')).lower()
        ground=height(x,z);idx=(i+len(name))%len(roofm)
        if 'mega-airport' in p['id'] or 'drift-circuit' in p['id']:continue
        if any(k in kind for k in ('park','garden','playground','beach','viewpoint','camping','cemetery','trailhead','quad')):
            box('Named park grass',grassm[2],x,-z,ground+.12,w,d,.15,rot)
            for k in range(14):
                xx=x+rng.uniform(-w*.4,w*.4);zz=z+rng.uniform(-d*.4,d*.4);r=2+rng.random()*4
                bmesh.ops.create_icosphere(bm('Park tree crowns',trees[k%4]),subdivisions=1,radius=r,matrix=Matrix.Translation((xx,-zz,height(xx,zz)+r*.55)))
            continue
        # Distinct original massing: tall towers, brick/residential blocks, industrial sheds.
        matw=glass if h>62 else wallm[i%len(wallm)]
        box('Registered building base',matw,x,-z,ground+h/2,w,d,h,rot)
        if h>48:
            box('Registered highrise stepped crown',roofm[idx],x,-z,ground+h+1,w*.70,d*.66,2,rot)
            box('Rooftop mechanical unit',wallm[3],x,-z,ground+h+3,w*.24,d*.25,3,rot)
        elif any(k in kind for k in ('warehouse','terminal','factory','depot','station','plant')):
            box('Industrial ridge roof',roofm[idx],x,-z,ground+h+.65,w+1,d+1,1.3,rot)
            for k in (-1,0,1):box('Warehouse rooflight',glass,x+k*w*.23,-z,ground+h+1.45,w*.15,d*.72,.65,rot)
        else:box('Roof cap',roofm[idx],x,-z,ground+h+.32,w+.7,d+.7,.60,rot)
    for i,p in enumerate(city.get('infill',[])):
        x=p['cx']+c[0];z=p['cz']+c[1];w=p['w'];d=p['d'];rot=-p['rot'];h=rng.uniform(5,11);ground=height(x,z)
        box('Background residential massing',wallm[(i+3)%len(wallm)],x,-z,ground+h/2,w,d,h,rot)
        # Actual pitched roof geometry rotated to road frontage; not flat squares.
        rr=roofm[(i+2)%len(roofm)];cosa=math.cos(rot);sina=math.sin(rot)
        pts=[]
        for xx in (-w/2-.4,w/2+.4):
            for yy,zz in ((-d/2-.4,h),(0,h+d*.21),(d/2+.4,h)):
                pts.append((x+xx*cosa-yy*sina,-z+xx*sina+yy*cosa,ground+zz))
        prism('Pitched neighborhood roofs',rr,pts)
# Intercity highway villages, roadside service buildings and woodland. Extra massing not part of named registry.
for r in globalRoads:
    pts=zoom_line(r['points'],100)
    for i,(x,z) in enumerate(pts):
        if any(math.hypot(x-c[0],z-c[1])<1700 for n,c,_ in cities) or i%4:continue
        if not polygon_inside(x,z,mainland):continue
        for side in (-1,1):
            for j in range(3):
                xx=x+side*(40+j*24);zz=z+rng.uniform(-50,50);h=rng.uniform(6,13)
                box('Roadside service village',wallm[(i+j)%len(wallm)],xx,-zz,height(xx,zz)+h/2,15+j*3,17,h)
                box('Village roof',roofm[(i+j)%len(roofm)],xx,-zz,height(xx,zz)+h+.5,16+j*3,18,1)
# Airport and raceway recognizable infrastructure.
fc=data['freecityCenter'];f=data['freecity']
air=next(p for p in f['parcels'] if p['id']=='fac-freecity-intl-airport');ax=air['cx']+fc[0];az=air['cz']+fc[1];g=height(ax,az)+1
box('Airport platform',dock,ax,-az,g,440,840,2)
box('Airport runway',black,ax-82,-az,g+1.25,44,750,.25)
for k in range(-340,341,45):box('Runway center markings',white,ax-82,-az+k,g+1.46,1.2,22,.04)
box('Airport taxiway',asphalt,ax+5,-az,g+1.32,33,700,.30)
box('Airport passenger terminal',glass,ax+95,-az,g+13,120,330,24)
for k in range(-145,146,48):
    box('Airport jet bridge',wallm[3],ax+40,-az+k,g+5,33,7,7)
    box('Aircraft fuselage',white,ax+10,-az+k,g+3.3,9,32,7,math.pi/2)
    box('Aircraft wings',white,ax+10,-az+k,g+3.3,30,6,1,math.pi/2)
# Real harbor quay and colored container stacks alongside industrial district.
hc=data['harbor']['center'];px=hc[0]-1050;pz=hc[1]-460
for i in range(4):
    box('Harbor quay',dock,px+i*65,-pz+i*25,height(px+i*65,pz-i*25)+1,43,125,2,-.38)
    for j in range(9):
        c=roofm[(i+j)%len(roofm)]
        box('Marine cargo containers',c,px+i*65-12+(j%3)*12,-pz+i*25-40+(j//3)*14,height(px+i*65,pz-i*25)+4,9,5,4,-.38)
for (label,m),(matl,part) in parts.items():
    mesh=b.data.meshes.new(label);part.to_mesh(mesh);part.free();mesh.update()
    ob=b.data.objects.new(label+' | '+matl.name,mesh);asset.objects.link(ob);mesh.materials.append(matl)
# Warm realistic aerial shadows and diffuse outdoor lighting.
sc.world=b.data.worlds.new('Aerial sky light');sc.world.use_nodes=True
p=sc.world.node_tree.nodes.get('Background');p.inputs['Color'].default_value=(.63,.76,.87,1);p.inputs['Strength'].default_value=.70
b.ops.object.light_add(type='SUN');sun=b.context.object;sun.rotation_euler=(.58,-.52,-.8);sun.data.energy=2.7;sun.data.angle=.055
b.ops.object.camera_add(location=(0,620,18200));cam=b.context.object;sc.camera=cam;cam.rotation_euler=(0,0,0);cam.data.type='ORTHO';cam.data.ortho_scale=13200
sc.render.engine='CYCLES';sc.cycles.samples=8;sc.cycles.use_denoising=True
sc.render.resolution_x=1920;sc.render.resolution_y=1280;sc.render.resolution_percentage=100
sc.view_settings.view_transform='AgX';sc.view_settings.look='AgX - Medium High Contrast'
b.context.preferences.filepaths.save_version=0
b.ops.wm.save_as_mainfile(filepath=str(out/'FreeCity_Regional_Aerial_Concept.blend'))
sc.render.filepath=str(out/'FreeCity_Regional_Aerial_Concept.png');b.ops.render.render(write_still=True)
print('AERIAL_CONCEPT_RENDERED',len(data['freecity']['parcels'])+len(data['harbor']['places'])+len(data['hillcrest']['places']))
