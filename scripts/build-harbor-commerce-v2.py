"""FreeCity 011, original harbor logistics terminal. Photo references in report."""
import bpy as b,bmesh,math,random,json
from pathlib import Path
from mathutils import Matrix,Vector
root=Path.cwd();out=root/'blender-assets/realism-v2/harbor-commerce';out.mkdir(parents=True,exist_ok=True)
b.ops.wm.read_factory_settings(use_empty=True);sc=b.context.scene
asset=b.data.collections.new('Harbor Commerce | Logistics Terminal');sc.collection.children.link(asset)
rng=random.Random(1111)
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
                no=n.new('ShaderNodeNormalMap');no.inputs['Strength'].default_value=.43;l.new(im.outputs['Color'],no.inputs['Color']);l.new(no.outputs['Normal'],p.inputs[k])
            else:l.new(im.outputs['Color'],p.inputs[k])
    return x
brick=mat('Reclaimed masonry brick',(.34,.13,.08),tex='brick_wall_001')
stone=mat('Cut sandstone architectural trim',(.57,.48,.36),tex='brushed_concrete')
dark=mat('Blackened foundry steel',(.035,.032,.028),.38,.65)
metal=mat('Aged steel window frames',(.22,.24,.23),.42,.52)
roof=mat('Standing seam zinc roof',(.14,.15,.15),.42,.62)
glass=[mat('Industrial low-e glass '+str(i),c,.23,.38) for i,c in enumerate([(.085,.13,.15),(.105,.17,.19),(.13,.20,.21),(.15,.21,.22)])]
clear=mat('Ground floor workshop glazing',(.23,.31,.33),.16,.08,a=.31)
wood=mat('Oiled workshop timber',(.39,.19,.085),.5)
floor=mat('Polished workshop slab',(.48,.45,.38),.62)
light=mat('Warm industrial lamp shade',(.88,.68,.39),.25,.1,1.1)
yellow=mat('Safety ochre accent',(.59,.32,.04),.46,.28)
plant=mat('Native terrace shrubs',(.055,.20,.065),.78)
white=mat('Porcelain industrial signage',(.9,.86,.73),.42,.06,.13)
parts={}
def bm(label,m):
    k=(label,m.name)
    if k not in parts:parts[k]=(m,bmesh.new())
    return parts[k][1]
def box(label,m,x,y,z,w,d,h):bmesh.ops.create_cube(bm(label,m),size=1,matrix=Matrix.Translation((x,y,z))@Matrix.Diagonal((w,d,h,1)))
def beam(label,m,a,c,w,d):
    a,c=Vector(a),Vector(c);v=c-a;bmesh.ops.create_cube(bm(label,m),size=1,matrix=Matrix.Translation((a+c)/2)@v.to_track_quat('Z','Y').to_matrix().to_4x4()@Matrix.Diagonal((w,d,v.length,1)))
def prism(label,m,pts):
    mesh=bm(label,m);vs=[mesh.verts.new(p) for p in pts];n=len(vs)//2
    mesh.faces.new(vs[:n][::-1]);mesh.faces.new(vs[n:])
    for i in range(n):mesh.faces.new([vs[i],vs[(i+1)%n],vs[(i+1)%n+n],vs[i+n]])
def arch(label,m,cx,y,base,ri,ro,d):
    for k in range(18):
        a=math.pi*k/18+.005;c=math.pi*(k+1)/18-.005
        p=[(cx+ri*math.cos(a),y,base+ri*math.sin(a)),(cx+ro*math.cos(a),y,base+ro*math.sin(a)),(cx+ro*math.cos(c),y,base+ro*math.sin(c)),(cx+ri*math.cos(c),y,base+ri*math.sin(c))]
        prism(label,m,p+[(x,yy+d,z) for x,yy,z in p])
# Port architecture: 74 x 58m site, 44m five-level logistics control building.
panel=mat('Marine grade ribbed aluminum',(.36,.40,.42),.42,.56,tex='metal_plate')
navy=mat('Ocean blue coated corrugated siding',(.06,.16,.22),.48,.40)
orange=mat('Safety orange steel',(.83,.25,.04),.44,.30)
whitecap=mat('Off-white insulated marine cladding',(.67,.70,.66),.64,.15)
asphalt=mat('Loading apron asphalt',(.12,.13,.13),tex='clean_asphalt')
box('Reinforced industrial slab',stone,0,0,.20,74,58,.40)
box('Loading apron and approach',asphalt,0,-21,.45,72.0,14,.10)
# Freight wings separated by visitor lobby. True loading bay recesses between columns.
for sign in (-1,1):
    cx=sign*24
    box('Main logistics shed enclosure',navy,cx,6,8.3,23.7,40.3,15.8)
    box('Service building flat roof',panel,cx,6,16.43,24.6,41.4,.58)
    for x in [cx-11.5+i*1.0 for i in range(24)]:
        box('Rear corrugated siding seam',panel,x,26.25,8.4,.065,.24,15.7)
    for side in (-1,1):
        xx=cx+side*11.97
        for y in (-10,-2,6,14,22):
            box('Cargo hall clerestory glass',glass[int(y)%4],xx,y,12.6,.18,5.65,2.25)
            box('Cargo clerestory sunshade',panel,xx+side*.30,y,13.85,.60,5.95,.24)
        for y in range(-13,27):
            box('Cladding side rib',panel,xx+side*.07,y,5.5,.21,.07,9.2)
    for x in (cx-7.8,cx,cx+7.8):
        box('Loading bay shadow reveal',dark,x,-14.25,4.4,6.85,.40,7.5)
        box('Recessed industrial sectional door',metal,x,-14.48,4.45,6.4,.14,7.0)
        for k in range(20):box('Sectional door horizontal panel joint',dark,x,-14.58,1.12+k*.34,6.35,.07,.048)
        box('Heavy loading dock concrete bumper',stone,x,-15.07,.66,6.85,1.65,.65)
        for dx in (-3.63,3.63):
            box('Loading dock steel upright',orange,x+dx,-14.90,4.1,.24,.36,7.55)
            box('Rubber loading dock guard',dark,x+dx,-15.28,.83,.30,.45,1.12)
            box('Safety bollard',yellow,x+dx,-16.25,.72,.26,.26,1.3)
        box('Bay overhead steel lintel',panel,x,-14.80,8.22,7.2,.47,.38)
        box('Bay warm indicator',light,x,-14.96,8.49,.27,.15,.20)
    box('Truck bay shelter canopy',panel,cx,-16.2,9.7,23.9,4.2,.45)
    for x in (cx-10,cx,cx+10):beam('Canopy steel tie rod',metal,(x,-14.25,13),(x,-18.1,9.84),.11,.11)
    # Rooftop mechanical plant and PV bank, no fake roof graphics.
    for y in (-7,1,9,17):
        box('Warehouse raised daylight monitor',glass[1],cx,y,17.4,18,2.0,1.4)
        for x in range(int(cx-8),int(cx+9),2):box('Rooflight glazing mullion',panel,x,y,18.12,.12,2.05,.08)
    for j in range(3):
        box('Roof HVAC equipment cabinets',panel,cx-5+j*5,23,17.16,3.0,2.1,1.0)
# Five floors of marine trade command center: transparent strip windows and orange recessed sun fins.
box('Command center central core',whitecap,0,6,22.1,23.6,37,43.4)
for f in range(5):
    z=5.0+f*8.05
    for x in (-9.4,-4.7,0,4.7,9.4):
        for side in (-1,1):
            yy=6+side*18.58
            box('Command deep punched glazing',glass[(f+int(x))%4],x,yy,z,4.10,.21,5.65)
            box('Marine colored aluminum fins',orange,x-2.23,yy+side*.24,z,.26,.65,7.25)
            box('Glazing center mullion',dark,x,yy+side*.13,z,.09,.24,5.65)
    for side in (-1,1):
        xx=side*11.88
        for y in (-9,-3,3,9,15,21):
            box('Command side vision glass',glass[(f+int(y))%4],xx,y,z,.15,5.2,5.65)
            box('Side marine aluminum blade',panel,xx+side*.32,y-2.8,z,.72,.32,7.1)
        box('Command tower band',panel,0,6+side*18.66,z-3.3,24.2,.53,.48)
box('Trade hub crown',panel,0,6,43.67,24.25,37.5,.66)
# Broad forward public vestibule is physically separate from freight apron.
box('Visitor vestibule lobby floor',floor,0,-21.0,.64,21.6,15.3,.26)
box('Lobby glazed roof',panel,0,-21.0,12.55,22.4,15.7,1.0)
box('Lobby signage band',navy,0,-28.6,12.20,22.6,.55,1.75)
for x in (-9,-6,-3,0,3,6,9):
    box('Vestibule full height glazing',clear,x,-28.35,6.45,2.86,.04,10.7)
    box('Lobby bronze columns',metal,x-1.48,-28.40,6.45,.15,.35,11.0)
for z in (1.1,5.0,11.7):box('Maritime lobby long transom',dark,0,-28.47,z,21.5,.24,.15)
for x in (-1.5,1.5):
    box('Command lobby entrance glass door',clear,x,-28.72,2.55,2.8,.045,3.85)
    for dx in (-1.4,1.4):box('Door aluminum jamb',panel,x+dx,-28.81,2.55,.12,.20,3.95)
    box('Door pull handle',dark,x+.83,-28.95,2.50,.08,.14,.94)
box('Visitor access canopy',panel,0,-28.65,5.35,9,.60,.26)
for x in (-7,7):
    for y in (-23,-18):
        box('Reception seating cushion',navy,x,y,1.27,2.9,1.02,.31)
        box('Reception seat back',navy,x,y+.4,1.8,2.9,.23,.88)
        box('Reception seating frame',metal,x,y,1.00,2.9,1.0,.22)
box('Trade reception desk',wood,0,-16.5,1.40,7,.85,1.35)
for j in range(4):box('Reception equipment',dark,-2.75+j*1.80,-16.3,2.10,.5,.15,.45)
for x in (-6,0,6):box('Lobby suspended lighting',light,x,-21,10.8,.13,12.8,.07)
# Physical shipping containers: corrugated sides, corners, steel locks. Stay inside parcel.
for x,y,color in [(-30,-23,navy),(-22,-23,orange),(30,-23,metal),(22,-23,navy)]:
    box('Freight ISO container shell',color,x,y,1.60,5.9,2.44,2.58)
    for k in range(18):
        for side in (-1,1):box('Container external rib',color,x-2.75+k*.32,y+side*1.24,1.60,.09,.10,2.35)
    for dx in (-2.93,2.93):
        for dy in (-1.22,1.22):box('Container corner castings',dark,x+dx,y+dy,1.60,.13,.14,2.58)
    for dy in (-.67,.67):box('Container locking bars',dark,x+2.99,y+dy,1.60,.10,.08,2.25)
# Painted truck lane edges and pedestrian crossing.
for x in (-17.5,17.5):
    for k in range(5):box('Safety road line',yellow,x,-26+k*2.2,.54,.16,1.2,.025)
for x in (-3.7,-2.1,-.5,1.1,2.7):box('Pedestrian safety stripes',white,x,-28.45,.57,1.05,.85,.025)
# Surface UVs and compact batches.
for (label,key),(m,part) in parts.items():
    me=b.data.meshes.new(label);part.to_mesh(me);part.free();me.update();uv=me.uv_layers.new(name='Metric surface UV')
    for poly in me.polygons:
        axis=max(range(3),key=lambda i:abs(poly.normal[i]))
        for li in poly.loop_indices:
            v=me.vertices[me.loops[li].vertex_index].co;uv.data[li].uv=(v[1 if axis==0 else 0]/2.1,v[1 if axis==2 else 2]/2.1)
    o=b.data.objects.new(label+' | '+m.name,me);asset.objects.link(o);me.materials.append(m)
def text(name,body,pos,size):
    c=b.data.curves.new(name,'FONT');c.body=body;c.size=size;c.align_x='CENTER';c.align_y='CENTER';c.extrude=.012
    o=b.data.objects.new(name,c);asset.objects.link(o);o.location=pos;o.rotation_euler=(math.pi/2,0,0);c.materials.append(white)
    b.ops.object.select_all(action='DESELECT');o.select_set(True);b.context.view_layer.objects.active=o;b.ops.object.convert(target='MESH')
text('Harbor name','HARBOR COMMERCE CENTER',(0,-28.98,12.40),.98)
text('Reception name','TRADE & LOGISTICS',(0,-28.94,5.75),.53)
text('Dock sign','FREIGHT OPERATIONS',(-24,-14.52,11.3),.62)
b.ops.object.select_all(action='DESELECT')
for o in asset.objects:o.select_set(True)
dest=root/'public/models/blender/locations/harbor-commerce-realism-v2.glb'
b.ops.export_scene.gltf(filepath=str(dest),use_selection=True,export_format='GLB',export_apply=True,export_image_format='JPEG',export_jpeg_quality=80)
objs=[o for o in asset.objects if o.type=='MESH'];tri=0;pts=[]
for o in objs:o.data.calc_loop_triangles();tri+=len(o.data.loop_triangles);pts.extend(o.matrix_world@Vector(v) for v in o.bound_box)
mi=[min(p[i] for p in pts) for i in range(3)];ma=[max(p[i] for p in pts) for i in range(3)]
ground=mat('Preview concrete pavers',(.5,.48,.44),tex='pavement_03')
b.ops.mesh.primitive_plane_add(size=360,location=(0,0,-.02));b.context.object.name='Preview ground only';b.context.object.data.materials.append(ground)
sc.world=b.data.worlds.new('Soft daylight');sc.world.use_nodes=True;p=sc.world.node_tree.nodes.get('Background');p.inputs['Color'].default_value=(.65,.78,.93,1);p.inputs['Strength'].default_value=.64
b.ops.object.light_add(type='SUN');sun=b.context.object;sun.rotation_euler=(.72,-.54,-.66);sun.data.energy=3.6;sun.data.angle=.055
b.ops.object.camera_add(location=(79,-108,57));cam=b.context.object;sc.camera=cam;cam.rotation_euler=(Vector((0,2,18))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.lens=34
sc.render.engine='CYCLES';sc.cycles.samples=10;sc.cycles.use_denoising=True;sc.render.resolution_x=900;sc.render.resolution_y=1050;sc.render.resolution_percentage=100
b.ops.file.pack_all();b.context.preferences.filepaths.save_version=0;b.ops.wm.save_as_mainfile(filepath=str(out/'011_harbor_commerce_realism_v2.blend'))
sc.render.filepath=str(out/'tower_overview.png');b.ops.render.render(write_still=True)
cam.location=(15,-62,2.2);cam.rotation_euler=(Vector((0,-24,9))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.lens=26
sc.render.resolution_x=960;sc.render.resolution_y=540;sc.render.filepath=str(out/'street_entrance.png');b.ops.render.render(write_still=True)
report={'id':'harbor-commerce','references':['https://www.som.com/projects/long-beach-city-hall-and-port-headquarters/','https://www.som.com/projects/jiuzhou-bay/','https://www.som.com/projects/jingyuan-road-riverfront-district/','https://rexgu9911.github.io/shanghai-city-guide/'],'sourceUsage':'Original intermodal logistics hall and port command center; architecture photography inspiration only. CC0 texture sources are recorded in existing sources.json.','meshObjects':len(objs),'triangles':tri,'blenderBounds':[mi,ma],'runtimeDims':[ma[0]-mi[0],ma[2]-mi[2],ma[1]-mi[1]],'glb':str(dest.relative_to(root)),'runtimeStatus':'candidate, not integrated'}
(out/'report.json').write_text(json.dumps(report,indent=2));print('HARBOR_REALISM',json.dumps(report))



