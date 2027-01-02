"""FreeCity 006: original faceted esports event arena, physically modeled lobby and cladding."""
import bpy as b,bmesh,math,random,json
from pathlib import Path
from mathutils import Matrix,Vector
root=Path.cwd();out=root/'blender-assets/realism-v2/gaming-center';out.mkdir(parents=True,exist_ok=True)
b.ops.wm.read_factory_settings(use_empty=True);sc=b.context.scene
asset=b.data.collections.new('Gaming Center | faceted esports arena');sc.collection.children.link(asset);rng=random.Random(606)
def mat(name,c,r=.55,m=0,e=0,a=1,tex=None):
    x=b.data.materials.new(name);x.use_nodes=True;n=x.node_tree.nodes;l=x.node_tree.links;p=n.get('Principled BSDF')
    p.inputs['Base Color'].default_value=(*c,1);p.inputs['Roughness'].default_value=r;p.inputs['Metallic'].default_value=m
    if e:p.inputs['Emission Color'].default_value=(*c,1);p.inputs['Emission Strength'].default_value=e
    if a!=1:p.inputs['Alpha'].default_value=a;x.surface_render_method='DITHERED'
    if tex:
        for s,k in [('diffuse','Base Color'),('rough','Roughness'),('nor_gl','Normal')]:
            im=n.new('ShaderNodeTexImage');im.image=b.data.images.load(str(root/'blender-assets/textures'/f'{tex}_{s}.jpg'),check_existing=True)
            if s!='diffuse':im.image.colorspace_settings.name='Non-Color'
            if s=='nor_gl':
                no=n.new('ShaderNodeNormalMap');no.inputs['Strength'].default_value=.33;l.new(im.outputs['Color'],no.inputs['Color']);l.new(no.outputs['Normal'],p.inputs['Normal'])
            else:l.new(im.outputs['Color'],p.inputs[k])
    return x
concrete=mat('Honed anthracite concrete',(.29,.30,.31),tex='brushed_concrete')
shell=mat('Arena deep graphite enclosure',(.045,.053,.064),.42,.42)
panel=[mat('Anodised titanium panel '+str(i),c,.33,.64) for i,c in enumerate([(.16,.19,.23),(.23,.26,.30),(.11,.14,.19),(.30,.30,.33)])]
purple=mat('Muted violet facade accent',(.14,.045,.27),.36,.50)
dark=mat('Black steel structure',(.026,.032,.042),.40,.62)
silver=mat('Brushed aluminium screen frame',(.46,.49,.55),.36,.67)
glass=[mat('Club lounge glazing '+str(i),c,.20,.43) for i,c in enumerate([(.055,.15,.22),(.07,.19,.25),(.10,.23,.29)])]
clear=mat('Lobby laminated glazing',(.19,.28,.35),.17,.07,a=.29)
warm=mat('Warm white lobby fixture',(.94,.78,.51),.21,.06,1.7)
violet=mat('Diffuse violet event light',(.42,.17,.93),.26,.08,1.7)
white=mat('Translucent custom venue signage',(.89,.90,.95),.25,.10,1.)
wood=mat('Dark oak concession joinery',(.23,.14,.071),.52)
paver=mat('Arena entrance paving',(.45,.44,.41),tex='pavement_03')
parts={}
def bm(label,m):
    k=(label,m.name)
    if k not in parts:parts[k]=(m,bmesh.new())
    return parts[k][1]
def box(label,m,x,y,z,w,d,h,angle=0):
    bmesh.ops.create_cube(bm(label,m),size=1,matrix=Matrix.Translation((x,y,z))@Matrix.Rotation(angle,4,'Z')@Matrix.Diagonal((w,d,h,1)))
def beam(label,m,a,c,w,d):
    a,c=Vector(a),Vector(c);v=c-a;bmesh.ops.create_cube(bm(label,m),size=1,matrix=Matrix.Translation((a+c)/2)@v.to_track_quat('Z','Y').to_matrix().to_4x4()@Matrix.Diagonal((w,d,v.length,1)))
def prism(label,m,p1,p2):
    mesh=bm(label,m);vs=[mesh.verts.new(p) for p in p1+p2];n=len(p1)
    mesh.faces.new(vs[:n][::-1]);mesh.faces.new(vs[n:])
    for i in range(n):mesh.faces.new([vs[i],vs[(i+1)%n],vs[(i+1)%n+n],vs[i+n]])
def poly(w,d,k):
    return [(-w/2+k,-d/2),(w/2-k,-d/2),(w/2,-d/2+k),(w/2,d/2-k),(w/2-k,d/2),(-w/2+k,d/2),(-w/2,d/2-k),(-w/2,-d/2+k)]
def mass(label,m,w,d,k,lo,hi):
    p=poly(w,d,k);prism(label,m,[(x,y,lo) for x,y in p],[(x,y,hi) for x,y in p])
# Base not a cuboid: chamfered event arena plan.
mass('Octagonal venue foundation',concrete,56,52,5.6,0,.48)
# Ground level flank halls and rear stage service core. Front-middle recess remains open behind entry.
for x in (-16.2,16.2):
    box('Flank public arcade halls',shell,x,1,5.6,22,44,10.1)
    box('Ground facade dark sill',concrete,x,-21.31,.85,22,.35,1.02)
    for i in range(7):
        xx=x-9.5+i*3.16
        box('Flank arcade window',glass[i%3],xx,-21.30,5.7,2.95,.12,8.35)
        box('Flank metal vertical blade',silver,xx-1.53,-21.43,5.7,.12,.27,9.10)
box('Rear backstage service volumes',shell,0,14.6,5.6,14.5,20.4,10.1)
box('Ground level lobby stone',paver,0,-13.8,.51,10.6,24.3,.13)
box('Lobby rear wall',dark,0,-1.6,5.2,10.6,.2,9.5)
for x in (-4.95,4.95):
    for y in (-24,-18,-11,-5):box('Lobby black steel supports',dark,x,y,5.5,.36,.36,9.6)
box('Lobby front triple-height roof',silver,0,-14,10.75,11.0,24.6,.45)
for x in (-4.8,-2.4,0,2.4,4.8):
    if abs(x)>3.9:box('Front side clear lobby glass',clear,x,-25.5,4.5,2.28,.025,7.8)
    box('Front upper clear lobby glass',clear,x,-25.5,8.9,2.28,.025,2.55)
    box('Tall lobby steel frame',silver,x-1.18,-25.65,5.6,.07,.28,10.2)
for z in (.63,7.6,10.26):box('Lobby steel transom',silver,0,-25.68,z,11.9,.22,.11)
for x in (-3.45,-1.15,1.15,3.45):
    box('Main entry glass door',clear,x,-25.78,2.27,2.18,.03,3.78)
    for dx in (-1.05,1.05):box('Main door frames',dark,x+dx,-25.84,2.35,.08,.14,3.86)
    box('Door handle',silver,x+.85,-25.94,1.62,.065,.18,.86)
box('Event entry canopy',dark,0,-25.64,4.72,13.8,1.35,.55)
box('Canopy purple edge',purple,0,-26.37,4.72,13.8,.11,.29)
for x in (-5.7,-3.8,-1.9,0,1.9,3.8,5.7):box('Canopy warm downlight',warm,x,-25.84,4.42,.075,1.06,.025)
# Visible concession and spectator lounge furniture against front windows.
for x in (-3.6,3.6):
    box('Ticket desk oak',wood,x,-11.2,1.12,2.5,1.1,1.2)
    box('Ticket desk steel counter',silver,x,-11.2,1.78,2.72,1.24,.13)
    for y in (-18,-14):
        box('Spectator bench seat',wood,x,y,.83,2.1,.83,.23)
        box('Spectator bench legs',dark,x,y,.55,1.72,.62,.25)
for x in (-4,-2,0,2,4):box('Lobby linear ceiling lighting',warm,x,-13.8,10.46,.12,19.9,.045)
# Arena audience/competition volume with real octagonal perimeter and acoustic metal cladding.
mass('Six-storey arena acoustic bowl',shell,55.5,51.0,6.7,10.85,35.8)
p=poly(55.6,51.1,6.7)
# Each facet broken into cassettes with alternately sloped diagonals.
for edge in range(len(p)):
    a=Vector((*p[edge],0));c=Vector((*p[(edge+1)%len(p)],0));v=c-a;length=v.length;u=v.normalized();n=Vector((u.y,-u.x,0));theta=math.atan2(u.y,u.x)
    bays=max(2,int(length/3.75))
    for j in range(bays):
        center=a+u*(length*(j+.5)/bays)+n*.08
        for row in range(5):
            zz=13.35+row*4.5
            box('Geometric arena cladding cassette',panel[(edge+j+row)%4],center.x,center.y,zz,length/bays-.12,.24,4.34,theta)
            # Reflective staggered diagonal seams give the cladding real depth.
            q0=center-u*(length/bays*.48)+n*.15; q1=center+u*(length/bays*.48)+n*.15
            if (j+row)%2==0:beam('Raised aluminum diagonal panel seam',silver,(q0.x,q0.y,zz-2.08),(q1.x,q1.y,zz+2.08),.055,.10)
            else:beam('Raised aluminum diagonal panel seam',dark,(q0.x,q0.y,zz+2.08),(q1.x,q1.y,zz-2.08),.055,.10)
    for z in (11.20,21.5,30.2,35.53):
        q0=a+n*.18;q1=c+n*.18
        beam('Arena perimeter fascia',purple if z==21.5 else silver,(q0.x,q0.y,z),(q1.x,q1.y,z),.17,.34)
    if edge in (0,1,7):
        q0=a+n*.24;q1=c+n*.24
        beam('Integrated venue light ribbon',violet,(q0.x,q0.y,21.50),(q1.x,q1.y,21.50),.043,.07)
# Non-copy, understated signage and original architectural display wall on front facet.
box('Event display dark backing',dark,0,-25.87,16.6,24,.40,6.4)
box('Event display upper reveal',silver,0,-26.11,19.80,24.1,.09,.11)
box('Event display lower purple trim',purple,0,-26.11,13.38,24.1,.095,.14)
# Upper two club levels: inset polygon and vertical glazing framed on each faceted side.
mass('Upper club and broadcast accommodation',shell,48,43,6,35.9,46.2)
p=poly(48,43,6)
for edge in range(len(p)):
    a=Vector((*p[edge],0));c=Vector((*p[(edge+1)%len(p)],0));v=c-a;ln=v.length;u=v.normalized();n=Vector((u.y,-u.x,0));theta=math.atan2(u.y,u.x);bays=max(2,int(ln/3.0))
    for j in range(bays):
        pos=a+u*(ln*(j+.5)/bays)+n*.08
        for z in (38.5,43.65):
            box('Upper gallery glazing panels',glass[(j+edge)%3],pos.x,pos.y,z,ln/bays-.15,.13,4.45,theta)
        pos2=a+u*(ln*j/bays)+n*.16
        box('Club floor vertical mullions',dark,pos2.x,pos2.y,41.2,.09,.27,10.32,theta)
    for z in (36.18,41.02,46.18):
        q0=a+n*.16;q1=c+n*.16
        beam('Club exterior floor edge',silver,(q0.x,q0.y,z),(q1.x,q1.y,z),.14,.2)
mass('Arena roof parapet',dark,48.6,43.7,6,46.27,46.85)
for x in (-12,0,12):
    box('Rooftop packaged HVAC',dark,x,9,47.26,5.8,3.8,1.10)
    for j in range(11):box('Rooftop HVAC vent fins',silver,x-2.5+j*.5,7.02,47.27,.055,.09,.90)
# Rear service and loading door for actual event operations.
for x in (-11,11):
    box('Rear loading bay',dark,x,25.66,3.43,6.2,.22,5.8)
    for j in range(13):box('Rear roll-up shutter',silver,x,25.79,.7+j*.42,5.9,.055,.04)
# Batched UV mapped geometry reduces draw calls.
for (label,key),(m,part) in parts.items():
    mesh=b.data.meshes.new(label);part.to_mesh(mesh);part.free();mesh.update();uv=mesh.uv_layers.new(name='Metric UV')
    for poly0 in mesh.polygons:
        axis=max(range(3),key=lambda i:abs(poly0.normal[i]))
        for li in poly0.loop_indices:
            vv=mesh.vertices[mesh.loops[li].vertex_index].co;uv.data[li].uv=(vv[1 if axis==0 else 0]/3,vv[1 if axis==2 else 2]/3)
    o=b.data.objects.new(label+' | '+m.name,mesh);asset.objects.link(o);mesh.materials.append(m)
def text(label,body,pos,size,m=white):
    c=b.data.curves.new(label,'FONT');c.body=body;c.size=size;c.align_x='CENTER';c.align_y='CENTER';c.extrude=.017
    o=b.data.objects.new(label,c);asset.objects.link(o);o.location=pos;o.rotation_euler=(math.pi/2,0,0);c.materials.append(m)
    b.ops.object.select_all(action='DESELECT');o.select_set(True);b.context.view_layer.objects.active=o;b.ops.object.convert(target='MESH')
text('Venue marquee lettering','GAMING CENTER',(0,-26.13,17.1),1.8)
text('Venue subline','ESPORTS  /  ARCADE  /  LIVE EVENTS',(0,-26.13,15.0),.53)
text('Public entrance fascia lettering','PLAYER  ENTRANCE',(0,-26.45,4.72),.37)
b.ops.object.select_all(action='DESELECT')
for o in asset.objects:o.select_set(True)
dest=root/'public/models/blender/locations/gaming-center-realism-v2.glb'
b.ops.export_scene.gltf(filepath=str(dest),use_selection=True,export_format='GLB',export_apply=True,export_image_format='JPEG',export_jpeg_quality=80)
objs=[o for o in asset.objects if o.type=='MESH'];tri=0;pts=[]
for o in objs:o.data.calc_loop_triangles();tri+=len(o.data.loop_triangles);pts.extend(o.matrix_world@Vector(v) for v in o.bound_box)
mi=[min(p[i] for p in pts) for i in range(3)];ma=[max(p[i] for p in pts) for i in range(3)]
b.ops.mesh.primitive_plane_add(size=360,location=(0,0,-.02));b.context.object.name='Preview context only';b.context.object.data.materials.append(paver)
sc.world=b.data.worlds.new('Daylight');sc.world.use_nodes=True;bg=sc.world.node_tree.nodes.get('Background');bg.inputs['Color'].default_value=(.65,.77,.93,1);bg.inputs['Strength'].default_value=.66
b.ops.object.light_add(type='SUN');sun=b.context.object;sun.rotation_euler=(.73,-.53,-.66);sun.data.energy=3.1;sun.data.angle=.05
b.ops.object.camera_add(location=(67,-100,37));cam=b.context.object;sc.camera=cam;cam.rotation_euler=(Vector((0,0,22))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.lens=32
sc.render.engine='CYCLES';sc.cycles.samples=12;sc.cycles.use_denoising=True;sc.render.resolution_x=960;sc.render.resolution_y=880;sc.render.resolution_percentage=100
b.ops.file.pack_all();b.context.preferences.filepaths.save_version=0;b.ops.wm.save_as_mainfile(filepath=str(out/'006_gaming_center_realism_v2.blend'))
sc.render.filepath=str(out/'tower_overview.png');b.ops.render.render(write_still=True)
cam.location=(12,-60,1.8);cam.rotation_euler=(Vector((0,-21,10))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.lens=26;sc.render.resolution_x=960;sc.render.resolution_y=540;sc.render.filepath=str(out/'street_entrance.png');b.ops.render.render(write_still=True)
report={'id':'gaming-center','references':['https://populous.com/projects/localhost-in-philly','https://populous.com/showcases/esports-stadium-arlington','https://populous.com/projects/fortress-melbourne','https://populous.com/article/qiddiya-city-esports-arena-creates-immersive-gaming-and-esports-experience','https://rexgu9911.github.io/shanghai-city-guide/'],'sourceUsage':'Original event arena, design research inspiration only, no copied logos/screens/photos; CC0 repo textures retained.','meshObjects':len(objs),'triangles':tri,'blenderBounds':[mi,ma],'runtimeDims':[ma[0]-mi[0],ma[2]-mi[2],ma[1]-mi[1]],'glb':str(dest.relative_to(root)),'runtimeStatus':'candidate, not integrated'}
(out/'report.json').write_text(json.dumps(report,indent=2));print('GAMING_CENTER_REALISM',json.dumps(report))

