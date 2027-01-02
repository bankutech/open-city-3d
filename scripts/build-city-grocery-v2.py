"""FreeCity 012, neighborhood City Grocery. Photo references in report."""
import bpy as b,bmesh,math,random,json
from pathlib import Path
from mathutils import Matrix,Vector
root=Path.cwd();out=root/'blender-assets/realism-v2/city-grocery';out.mkdir(parents=True,exist_ok=True)
b.ops.wm.read_factory_settings(use_empty=True);sc=b.context.scene
asset=b.data.collections.new('City Grocery | Neighborhood Produce Market');sc.collection.children.link(asset)
rng=random.Random(1212)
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
# Real neighborhood food market: visible shelves and fresh produce, projected roof, not a generic solid box.
green=mat('Evergreen powder coated market fascia',(.055,.18,.105),.5,.18)
roof2=mat('Warm galvanized standing seam market roof',(.31,.32,.31),.5,.52)
timber=mat('Glulam textured exposed canopy timber',(.45,.28,.14),tex='wood_floor')
red=mat('Produce apple red',(.65,.05,.025),.52)
fruit=mat('Produce orange',(.94,.35,.03),.48)
greenfruit=mat('Produce vegetable green',(.22,.47,.09),.7)
box('Raised market foundation',stone,0,0,.18,56,34,.36)
box('Retail finished floor',floor,0,0,.43,54,31,.16)
# Store side walls and rear pantry enclosure, fully open toward front behind glazing.
for side in (-1,1):
    box('Market red brick side wall',brick,side*26.6,1,3.77,.64,29,6.52)
    for y in (-8,-1,6,13):
        box('Side daylight clerestory',glass[1],side*26.95,y,5.65,.10,4.8,1.6)
        box('Side wall projecting sill',stone,side*27.05,y,4.75,.48,5.0,.19)
box('Market rear masonry wall',brick,0,15.35,3.83,54,.65,6.68)
# Three real shallow gabled roof structures.
for x0,x1 in ((-27,-9),(-9,9),(9,27)):
    cx=(x0+x1)/2
    tri=[(x0,-16.1,7.4),(x1,-16.1,7.4),(cx,-16.1,11.5)]
    prism('Market standing seam gables',roof2,tri+[(x,15.9,z) for x,_,z in tri])
    for j in range(16):
        y=-15+j*2.0
        for xx in (x0,x1):beam('Raised roof seams',metal,(xx,y,7.45),(cx,y,11.55),.06,.07)
    box('Market ridge rain cap',metal,cx,0,11.76,.50,32,.48)
    pts=[(x0+.6,-16.22,7.63),(x1-.6,-16.22,7.63),(cx,-16.22,11.18)]
    if cx!=0:prism('Gable clerestory dark glass',glass[2],pts+[(x,y-.06,z) for x,y,z in pts])
# Deep timber canopy and front glazed sales floor.
box('Market deep green sign band',green,0,-16.35,8.45,17.6,.62,1.8)
for x in range(-25,26,5):
    if x!=0:
        box('Laminated timber front post',timber,x,-15.7,3.85,.36,.46,7.0)
        box('Market low-e shop window',clear,x,-15.5,3.7,4.75,.035,6.6)
        box('Window brass lower rail',metal,x,-15.6,.78,4.8,.14,.16)
for x in (-1.8,1.8):
    box('Main entry sliding glass',clear,x,-15.7,2.85,3.55,.04,4.5)
    for dx in (-1.74,1.74):box('Market door mullion',dark,x+dx,-15.81,2.85,.12,.18,4.6)
box('Accessible market door header',green,0,-15.95,5.32,7.5,.46,.36)
box('Continuous street rain canopy',timber,0,-16.13,6.65,55.2,1.46,.25)
for x in range(-24,25,4):
    box('Canopy glulam beams',timber,x,-15.7,6.52,.17,2.15,.28)
    box('Warm canopy downlight',light,x,-16.5,6.45,.10,.72,.04)
# Front displays with crates of fruit and actual geometry visible through glass.
for x in (-21,-15,-10,10,15,21):
    for y in (-11,-5):
        box('Market display wood crate',wood,x,y,1.08,3.8,1.65,1.02)
        box('Produce angled shelf',timber,x,y,1.68,3.9,1.65,.14)
        for i in range(7):
            for j in range(3):
                bmesh.ops.create_icosphere(bm('Fresh produce items',[red,fruit,greenfruit][(i+j+int(x))%3]),subdivisions=1,radius=.19,matrix=Matrix.Translation((x-1.45+i*.46,y-.52+j*.49,1.90+rng.uniform(-.04,.11))))
for x in (-18,-10,-3,4,12,20):
    box('Pantry shelves structure',timber,x,6.5,2.15,4.2,.80,3.4)
    for z in (1.05,1.92,2.80,3.60):
        box('Pantry shelf levels',floor,x,6,z,4.25,.50,.12)
        for j in range(7):box('Packaged food on shelf',[yellow,white,green,red,metal][(j+int(z))%5],x-1.65+j*.51,5.8,z+.26,.35,.25,.42)
for x in (-20,-10,0,10,20):
    box('Market suspended pendant lighting',light,x,-3,6.35,.15,19,.06)
for x in (-22,22):
    box('Street planter',stone,x,-16.25,.72,4.5,1.2,.7)
    for j in range(8):bmesh.ops.create_icosphere(bm('Market entrance greenery',plant),subdivisions=1,radius=.36,matrix=Matrix.Translation((x-1.7+j*.47,-16.2,1.25)))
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
text('Neighborhood market sign','CITY GROCERY',(0,-16.85,8.7),.94)
text('Market produce sign','FRESH PRODUCE',(-15,-15.61,4.3),.43)
text('Market bakery sign','BAKERY & PANTRY',(15,-15.61,4.3),.43)
b.ops.object.select_all(action='DESELECT')
for o in asset.objects:o.select_set(True)
dest=root/'public/models/blender/locations/city-grocery-realism-v2.glb'
b.ops.export_scene.gltf(filepath=str(dest),use_selection=True,export_format='GLB',export_apply=True,export_image_format='JPEG',export_jpeg_quality=80)
objs=[o for o in asset.objects if o.type=='MESH'];tri=0;pts=[]
for o in objs:o.data.calc_loop_triangles();tri+=len(o.data.loop_triangles);pts.extend(o.matrix_world@Vector(v) for v in o.bound_box)
mi=[min(p[i] for p in pts) for i in range(3)];ma=[max(p[i] for p in pts) for i in range(3)]
ground=mat('Preview concrete pavers',(.5,.48,.44),tex='pavement_03')
b.ops.mesh.primitive_plane_add(size=360,location=(0,0,-.02));b.context.object.name='Preview ground only';b.context.object.data.materials.append(ground)
sc.world=b.data.worlds.new('Soft daylight');sc.world.use_nodes=True;p=sc.world.node_tree.nodes.get('Background');p.inputs['Color'].default_value=(.65,.78,.93,1);p.inputs['Strength'].default_value=.64
b.ops.object.light_add(type='SUN');sun=b.context.object;sun.rotation_euler=(.72,-.54,-.66);sun.data.energy=3.6;sun.data.angle=.055
b.ops.object.camera_add(location=(45,-65,35));cam=b.context.object;sc.camera=cam;cam.rotation_euler=(Vector((0,0,5))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.lens=34
sc.render.engine='CYCLES';sc.cycles.samples=8;sc.cycles.use_denoising=True;sc.render.resolution_x=900;sc.render.resolution_y=1050;sc.render.resolution_percentage=100
b.ops.file.pack_all();b.context.preferences.filepaths.save_version=0;b.ops.wm.save_as_mainfile(filepath=str(out/'012_city_grocery_realism_v2.blend'))
sc.render.filepath=str(out/'tower_overview.png');b.ops.render.render(write_still=True)
cam.location=(10,-43,1.7);cam.rotation_euler=(Vector((0,-14,5))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.lens=26
sc.render.resolution_x=960;sc.render.resolution_y=540;sc.render.filepath=str(out/'street_entrance.png');b.ops.render.render(write_still=True)
report={'id':'city-grocery','references':['https://www.archdaily.com/924481/temporary-site-of-shengli-market-luo-studio','https://www.archdaily.com/950635/the-assembled-market-star-fresh-mart-lukstudio','https://www.archdaily.com/406984/faux-pli-spar-gmunden-archinauten-dworschak-muhlbachler-zt-gmbh','https://rexgu9911.github.io/shanghai-city-guide/'],'sourceUsage':'Original modern community market with timber canopy and furnished display windows; architecture photography inspiration only. CC0 texture sources are recorded in existing sources.json.','meshObjects':len(objs),'triangles':tri,'blenderBounds':[mi,ma],'runtimeDims':[ma[0]-mi[0],ma[2]-mi[2],ma[1]-mi[1]],'glb':str(dest.relative_to(root)),'runtimeStatus':'candidate, not integrated'}
(out/'report.json').write_text(json.dumps(report,indent=2));print('GROCERY_REALISM',json.dumps(report))



