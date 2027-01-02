"""FreeCity 010, original sandstone and brick academic quadrangle. Photo references in report."""
import bpy as b,bmesh,math,random,json
from pathlib import Path
from mathutils import Matrix,Vector
root=Path.cwd();out=root/'blender-assets/realism-v2/open-university';out.mkdir(parents=True,exist_ok=True)
b.ops.wm.read_factory_settings(use_empty=True);sc=b.context.scene
asset=b.data.collections.new('Open University | Academic Quadrangle');sc.collection.children.link(asset)
rng=random.Random(1010)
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
# 68 x 58m asset, 7-floor academic commons with a raised central library.
box('Foundation sandstone podium',stone,0,0,.20,68,58,.40)
# Four wings form a genuine open quadrangle; center is not filled with a box.
for x in (-25.0,25.0):
    box('Brick faculty wing',brick,x,0,15.45,17,55.4,30.1)
    box('Sandstone faculty coping',stone,x,0,30.6,17.4,55.7,.40)
    for y in (-24,-18,-12,-6,0,6,12,18,24):
        for f in range(5):
            z=3.7+f*5.65
            for side in (-1,1):
                wall=x+side*8.52
                box('Faculty recessed glass',glass[(int(y)+f)%4],wall,y,z,.18,3.75,3.48)
                box('Sandstone projecting sill',stone,wall+side*.20,y,z-1.82,.48,4.10,.23)
                for dy in (-1.97,1.97):box('Faculty masonry jamb',stone,wall+side*.12,y+dy,z,.35,.24,3.70)
                box('Faculty stone lintel',stone,wall+side*.14,y,z+1.82,.36,4.15,.23)
                box('Deep window mullion',dark,wall+side*.17,y,z,.27,.075,3.47)
        for z in (1.0,12.7,24.0):box('Faculty structural pier',brick,x+(-1 if x>0 else 1)*8.58,y,z+2,.55,.50,4.0)
    for side in (-1,1):
        yy=side*27.80
        for k in range(3):
            xx=x+(k-1)*5.15
            for f in range(5):
                z=3.7+f*5.65
                box('Front faculty glazed bay',glass[(k+f)%4],xx,yy,z,3.85,.17,3.46)
                for dx in (-2,2):box('Front bay stone jamb',stone,xx+dx,yy+side*.15,z,.30,.38,3.78)
                box('Front bay sill',stone,xx,yy+side*.22,z-1.82,4.30,.47,.24)
                box('Front faculty window transom',dark,xx,yy+side*.14,z,3.80,.23,.07)
        for z in (6.2,17.5,28.8):box('Masonry facade cornice',stone,x,yy+side*.13,z,17.1,.42,.30)
# Rear seven-floor compact library tower with vertical fin windows and articulated roof.
box('Main library rear block',brick,0,17.6,25.95,32.6,20.5,51.1)
for f in range(7):
    z=4.5+f*6.75
    for i in range(7):
        xx=(i-3)*4.47
        for s in (-1,1):
            y=17.6+s*10.30
            box('Library shaded glazing',glass[(i+f)%4],xx,y,z,3.35,.17,4.5)
            box('Library vertical external sandstone fin',stone,xx-1.97,y+s*.30,z,.43,.71,6.50)
            box('Library window transom',dark,xx,y+s*.10,z,3.35,.16,.10)
    for s in (-1,1):
        y=17.6+s*10.45
        box('Library horizontal floor band',stone,0,y,z-2.62,33,.50,.36)
        for j in range(4):
            yy=9.4+j*5.45
            box('Library side window',glass[(j+f)%4],s*16.38,yy,z,.17,4.08,4.5)
            box('Library side vertical shading fin',stone,s*16.57,yy-2.18,z,.70,.42,6.4)
box('Library rooftop crown',stone,0,17.6,51.68,33.2,21.0,.64)
# Front gateway, a transparent colonnaded reading-room bridge across the court entrance.
for x in (-14,-9,-4.5,4.5,9,14):
    box('Load bearing sandstone portico columns',stone,x,-27.15,5.30,.75,.86,9.8)
    box('Portico stone column base',stone,x,-27.15,.72,1.05,1.15,.64)
    box('Portico capital',stone,x,-27.15,10.00,1.08,1.10,.48)
for x in (-11.5,-6.75,0,6.75,11.5):
    radius=2.0 if x else 3.8
    arch('Individual sandstone gate voussoirs',stone,x,-27.65,7.2,radius,radius+.45,.78)
box('Academic bridge lintel',stone,0,-24.5,12.9,32.7,7.0,1.24)
box('Academy reading room upper slab',stone,0,-24.5,19.3,32.7,7.0,.60)
for x in (-13.5,-9,-4.5,0,4.5,9,13.5):
    box('Upper reading gallery glass facade',clear,x,-27.65,16.2,4.28,.04,5.5)
    box('Reading room vertical bronze mullion',dark,x-2.23,-27.72,16.2,.12,.24,5.6)
    box('Reading room stone fin',stone,x+1.72,-27.92,16.25,.26,.48,5.65)
    box('Reading room rear glass',clear,x,-21.2,16.2,4.28,.04,5.5)
    box('Reading room timber circulation bench',wood,x,-24,14.05,3.3,1,.45)
    box('Bookshelf timber carcass',wood,x,-22.0,15.25,2.9,.78,3.0)
    for z in (14.1,14.85,15.6,16.35):box('Library shelves',floor,x,-22.48,z,2.65,.34,.10)
    for z in (14.45,15.2,15.95,16.7):
        for j in range(7):box('Individual book spines', [yellow,white,dark,metal,brick][(j+int(z))%5],x-1.1+j*.34,-22.65,z,.24,.15,.49)
# Open arcade entry is a genuine sheltered pedestrian passage, not a freestanding door.
# Bronze portal provides signage and an accessible unobstructed courtyard opening.
for x in (-3.3,3.3):
    box('Central portal bronze upright',dark,x,-27.25,2.8,.17,.34,4.9)
box('Central portal canopy beam',dark,0,-27.3,5.26,6.84,.43,.23)
box('Central portal warm light',light,0,-27.4,5.1,6.2,.11,.05)
# Main courtyard with lawn, sandstone walks, benches, low planted beds and trees.
grass=mat('Courtyard natural lawn',(.11,.22,.08),tex='grass_ground')
box('Courtyard grass lawn',grass,0,-4,.46,29,24,.12)
box('Central axial walkway',stone,0,-3,.55,4,35,.16)
box('Transverse courtyard walkway',stone,0,-5,.56,29,3,.17)
for x in (-10.8,10.8):
    for y in (-12,2):
        box('Courtyard raised stone planter',stone,x,y,.75,5.5,5.1,.65)
        box('Courtyard soil',dark,x,y,1.095,5.05,4.65,.08)
        for j in range(12):
            bmesh.ops.create_icosphere(bm('Courtyard low green planting',plant),subdivisions=1,radius=.36,matrix=Matrix.Translation((x+rng.uniform(-2,2),y+rng.uniform(-1.8,1.8),1.36)))
        beam('Courtyard tree trunk',wood,(x,y,1),(x,y,6),.48,.48)
        for k in range(8):
            angle=k*math.pi/4;end=(x+2.15*math.cos(angle),y+2.15*math.sin(angle),5+rng.random()*1.5)
            beam('Tree fork branches',wood,(x,y,3.6),end,.20,.20)
            bmesh.ops.create_icosphere(bm('Courtyard tree crowns',plant),subdivisions=2,radius=1.55,matrix=Matrix.Translation(end))
    for y in (-8,6):
        box('Sandstone garden seat plinth',stone,x,y,.67,3.5,.68,.35)
        box('Courtyard seat timber slats',wood,x,y,.89,3.5,.72,.12)
# Library courtyard entrance with glazed lower floor, front side faces open quad.
for x in (-10,-5,0,5,10):
    box('Library atrium portal glazing',clear,x,7.20,4.9,4.75,.04,8.75)
    box('Atrium canopy steel columns',dark,x-2.4,7.05,4.8,.22,.35,9.2)
box('Library entrance canopy',stone,0,5.9,9.8,28,3.7,.50)
for x in (-10,-5,0,5,10):box('Warm library entry downlight',light,x,5.8,9.5,.11,2.1,.04)
for x in (-25,25):
    for y in (-18,-6,6,18):
        box('Faculty rooftop ventilation housing',roof,x,y,31.0,3.5,4,1.0)
for x in (-10,10):
    for y in (-25,-20):
        box('Arcade lantern pole',dark,x,y,2.5,.12,.12,4.3)
        box('Arcade lantern head',light,x,y,4.8,.45,.45,.48)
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
text('Library stone inscription','OPEN UNIVERSITY',(0,-28.12,13.0),1.10)
text('Library reading room','LIBRARY & RESEARCH',(0,-28.12,12.32),.48)
text('West faculty plaque','FACULTY OF COMPUTING',(-25,-28.1,6.1),.36)
text('East faculty plaque','ACADEMIC COMMONS',(25,-28.1,6.1),.36)
b.ops.object.select_all(action='DESELECT')
for o in asset.objects:o.select_set(True)
dest=root/'public/models/blender/locations/open-university-realism-v2.glb'
b.ops.export_scene.gltf(filepath=str(dest),use_selection=True,export_format='GLB',export_apply=True,export_image_format='JPEG',export_jpeg_quality=80)
objs=[o for o in asset.objects if o.type=='MESH'];tri=0;pts=[]
for o in objs:o.data.calc_loop_triangles();tri+=len(o.data.loop_triangles);pts.extend(o.matrix_world@Vector(v) for v in o.bound_box)
mi=[min(p[i] for p in pts) for i in range(3)];ma=[max(p[i] for p in pts) for i in range(3)]
ground=mat('Preview concrete pavers',(.5,.48,.44),tex='pavement_03')
b.ops.mesh.primitive_plane_add(size=360,location=(0,0,-.02));b.context.object.name='Preview ground only';b.context.object.data.materials.append(ground)
sc.world=b.data.worlds.new('Soft daylight');sc.world.use_nodes=True;p=sc.world.node_tree.nodes.get('Background');p.inputs['Color'].default_value=(.65,.78,.93,1);p.inputs['Strength'].default_value=.64
b.ops.object.light_add(type='SUN');sun=b.context.object;sun.rotation_euler=(.72,-.54,-.66);sun.data.energy=3.6;sun.data.angle=.055
b.ops.object.camera_add(location=(72,-100,75));cam=b.context.object;sc.camera=cam;cam.rotation_euler=(Vector((0,2,22))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.lens=34
sc.render.engine='CYCLES';sc.cycles.samples=10;sc.cycles.use_denoising=True;sc.render.resolution_x=900;sc.render.resolution_y=1050;sc.render.resolution_percentage=100
b.ops.file.pack_all();b.context.preferences.filepaths.save_version=0;b.ops.wm.save_as_mainfile(filepath=str(out/'010_open_university_realism_v2.blend'))
sc.render.filepath=str(out/'tower_overview.png');b.ops.render.render(write_still=True)
cam.location=(12,-59,2.0);cam.rotation_euler=(Vector((0,-22,8.5))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.lens=26
sc.render.resolution_x=960;sc.render.resolution_y=540;sc.render.filepath=str(out/'street_entrance.png');b.ops.render.render(write_still=True)
report={'id':'open-university','references':['https://iima.ac.in/the-institute/campus/iima-Restoration','https://www.som.com/projects/university-of-illinois-urbana-champaign-campus-instructional-facility/','https://www.som.com/projects/elizabeth-academic-high-school/','https://rexgu9911.github.io/shanghai-city-guide/'],'sourceUsage':'Original academic quadrangle and reading hall; architecture photography inspiration only. CC0 texture sources are recorded in existing sources.json.','meshObjects':len(objs),'triangles':tri,'blenderBounds':[mi,ma],'runtimeDims':[ma[0]-mi[0],ma[2]-mi[2],ma[1]-mi[1]],'glb':str(dest.relative_to(root)),'runtimeStatus':'candidate, not integrated'}
(out/'report.json').write_text(json.dumps(report,indent=2));print('UNIVERSITY_REALISM',json.dumps(report))




