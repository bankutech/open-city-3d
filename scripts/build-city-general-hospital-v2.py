"""FreeCity 013, City General Hospital. Photo references in report."""
import bpy as b,bmesh,math,random,json
from pathlib import Path
from mathutils import Matrix,Vector
root=Path.cwd();out=root/'blender-assets/realism-v2/hospital--480--480';out.mkdir(parents=True,exist_ok=True)
b.ops.wm.read_factory_settings(use_empty=True);sc=b.context.scene
asset=b.data.collections.new('City General Hospital | Civic Healthcare');sc.collection.children.link(asset)
rng=random.Random(1313)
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
# Compact municipal hospital, 56 x 34m plot. Human-scale three storeys.
ivory=mat('Warm white medical ceramic rainscreen',(.75,.74,.68),.57,.1)
blue=mat('Healthcare blue metal fascia',(.035,.20,.30),.44,.2)
red=mat('Emergency red sign band',(.58,.035,.03),.52)
tinted=mat('Soft patient privacy glazing',(.25,.34,.35),.26,.16)
asphalt=mat('Hospital drop off lane',(.13,.14,.14),tex='clean_asphalt')
box('Hospital foundation',stone,0,0,.18,56,34,.36)
box('Access apron',asphalt,0,-14.6,.42,54.5,4.6,.12)
# Rear inpatient wing with offset glass daylight spine.
for x in (-14.0,14.0):
    box('Patient room masonry wing',ivory,x,3,5.65,25.4,25.8,10.55)
    box('Hospital roof parapet',ivory,x,3,11.16,25.8,26.2,.47)
    for f in range(3):
        z=2.1+f*3.36
        for i in range(6):
            xx=x-10.5+i*4.2
            for s in (-1,1):
                y=3+s*12.94
                box('Patient room privacy window',tinted,xx,y,z,3.3,.14,2.40)
                box('Patient window vertical shading fin',metal,xx-1.76,y+s*.17,z,.14,.38,2.75)
                box('Patient window projecting sill',stone,xx,y+s*.18,z-1.25,3.5,.42,.18)
                box('Patient glazing split',dark,xx+.54,y+s*.12,z,.06,.17,2.39)
        for s in (-1,1):
            xx=x+s*12.77
            for y in (-7,-1,5,11):
                box('Patient side window',glass[f%4],xx,y,z,.14,3.3,2.4)
                box('Patient side shade',ivory,xx+s*.25,y-1.8,z,.56,.22,2.75)
    for y in (-4,5,12):box('Rooftop hospital HVAC',roof,x,y,11.53,4.0,3.0,.94)
# Central glass atrium and three independent arrivals.
box('Central lobby roof',blue,0,-12.5,6.20,15.4,8.2,.84)
box('Central reception floor',floor,0,-12.5,.53,15.1,8.3,.13)
for x in (-6,-3,0,3,6):
    box('Hospital lobby glazed front',clear,x,-16.55,3.2,2.85,.035,5.0)
    box('Lobby mullion',metal,x-1.45,-16.64,3.2,.12,.25,5.1)
box('Hospital main sign plate',blue,0,-16.73,5.72,15.5,.30,.96)
for x in (-1.4,1.4):
    box('Hospital sliding entry glazing',clear,x,-16.68,2.18,2.7,.035,3.25)
    for dx in (-1.37,1.37):box('Hospital automatic sliding door guide',metal,x+dx,-16.77,2.18,.10,.18,3.36)
box('Main door lintel',blue,0,-16.79,3.87,5.8,.20,.18)
box('Glass daylight stair spine',glass[2],0,3,6.33,2.7,26,11.1)
# Emergency and outpatient arrival wings: supporting columns, glazing and sheltered lanes.
for side in (-1,1):
    x=side*18
    box('Arrival porch roof',ivory,x,-13.35,5.13,18.4,6.9,.56)
    box('Arrival sign fascia',red if side<0 else blue,x,-16.75,4.82,18.5,.24,.78)
    for dx in (-8.2,8.2):
        box('Arrival reinforced porch column',stone,x+dx,-16.2,2.5,.63,.70,4.5)
    for dx in (-6,-2,2,6):
        box('Clinic consultation facade',clear,x+dx,-10.0,2.68,3.85,.04,4.2)
        box('Consultation front frame',metal,x+dx-1.9,-10.09,2.68,.11,.22,4.25)
    for dx in (-5,0,5):box('Canopy recessed light',light,x+dx,-14.7,4.82,.13,3.1,.03)
# Reception desks and patient seating visible in the lobby.
box('Reception desk',wood,0,-10.15,1.17,5.2,.88,1.18)
for x in (-5.5,5.5):
    for y in (-14.5,-12.4):
        box('Clinic waiting seating',tinted,x,y,1.0,2.4,.7,.28)
        box('Waiting chair backs',tinted,x,y+.3,1.40,2.4,.18,.60)
        box('Waiting chair support',metal,x,y,.72,2.4,.55,.18)
for x in (-11,11):
    box('Hospital visitor garden planter',stone,x,-14.4,.68,3.5,1.4,.58)
    for j in range(7):bmesh.ops.create_icosphere(bm('Hospital healing garden',plant),subdivisions=1,radius=.28,matrix=Matrix.Translation((x-1.3+j*.43,-14.4,1.18)))
for i in range(5):
    box('Pedestrian crossing markings',white,-2.4+i*1.1,-16.6,.56,.72,.55,.025)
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
text('Healthcare center name','CITY GENERAL HOSPITAL',(0,-16.92,5.75),.77)
text('Emergency entrance sign','EMERGENCY',(-18,-16.91,4.8),.56)
text('Patient services sign','OUTPATIENT CARE',(18,-16.91,4.8),.46)
b.ops.object.select_all(action='DESELECT')
for o in asset.objects:o.select_set(True)
dest=root/'public/models/blender/locations/hospital--480--480-realism-v2.glb'
b.ops.export_scene.gltf(filepath=str(dest),use_selection=True,export_format='GLB',export_apply=True,export_image_format='JPEG',export_jpeg_quality=80)
objs=[o for o in asset.objects if o.type=='MESH'];tri=0;pts=[]
for o in objs:o.data.calc_loop_triangles();tri+=len(o.data.loop_triangles);pts.extend(o.matrix_world@Vector(v) for v in o.bound_box)
mi=[min(p[i] for p in pts) for i in range(3)];ma=[max(p[i] for p in pts) for i in range(3)]
ground=mat('Preview concrete pavers',(.5,.48,.44),tex='pavement_03')
b.ops.mesh.primitive_plane_add(size=360,location=(0,0,-.02));b.context.object.name='Preview ground only';b.context.object.data.materials.append(ground)
sc.world=b.data.worlds.new('Soft daylight');sc.world.use_nodes=True;p=sc.world.node_tree.nodes.get('Background');p.inputs['Color'].default_value=(.65,.78,.93,1);p.inputs['Strength'].default_value=.64
b.ops.object.light_add(type='SUN');sun=b.context.object;sun.rotation_euler=(.72,-.54,-.66);sun.data.energy=3.6;sun.data.angle=.055
b.ops.object.camera_add(location=(45,-65,30));cam=b.context.object;sc.camera=cam;cam.rotation_euler=(Vector((0,0,5))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.lens=34
sc.render.engine='CYCLES';sc.cycles.samples=8;sc.cycles.use_denoising=True;sc.render.resolution_x=900;sc.render.resolution_y=1050;sc.render.resolution_percentage=100
b.ops.file.pack_all();b.context.preferences.filepaths.save_version=0;b.ops.wm.save_as_mainfile(filepath=str(out/'013_city_general_hospital_realism_v2.blend'))
sc.render.filepath=str(out/'tower_overview.png');b.ops.render.render(write_still=True)
cam.location=(12,-42,1.7);cam.rotation_euler=(Vector((0,-14,4.5))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.lens=26
sc.render.resolution_x=960;sc.render.resolution_y=540;sc.render.filepath=str(out/'street_entrance.png');b.ops.render.render(write_still=True)
report={'id':'hospital--480--480','references':['https://www.hok.com/projects/view/u-s-department-of-veterans-affairs-lee-county-healthcare-center/','https://www.som.com/projects/the-christ-hospital-joint-and-spine-center/','https://www.hok.com/projects/view/dr-d-y-patil-university-multispecialty-hospital/','https://rexgu9911.github.io/shanghai-city-guide/'],'sourceUsage':'Original compact civic medical center, shaded portico and patient wing; architecture photography inspiration only. CC0 texture sources are recorded in existing sources.json.','meshObjects':len(objs),'triangles':tri,'blenderBounds':[mi,ma],'runtimeDims':[ma[0]-mi[0],ma[2]-mi[2],ma[1]-mi[1]],'glb':str(dest.relative_to(root)),'runtimeStatus':'candidate, not integrated'}
(out/'report.json').write_text(json.dumps(report,indent=2));print('HOSPITAL_REALISM',json.dumps(report))


