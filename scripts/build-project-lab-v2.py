"""FreeCity 004, original adaptive-reuse developer foundry. Photo references in report."""
import bpy as b,bmesh,math,random,json
from pathlib import Path
from mathutils import Matrix,Vector
root=Path.cwd();out=root/'blender-assets/realism-v2/project-lab';out.mkdir(parents=True,exist_ok=True)
b.ops.wm.read_factory_settings(use_empty=True);sc=b.context.scene
asset=b.data.collections.new('Project Lab | Brick Foundry & Developer studios');sc.collection.children.link(asset)
rng=random.Random(404)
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
# Historic-style shop-house foundry on canonical 54 x 58m local ground footprint.
box('Restored original foundation',stone,0,0,.23,54,58,.46)
# Main brick volume kept to wings; central front area is visibly open behind a glazed entrance.
for x in (-16.1,16.1):
    box('Former foundry masonry wing',brick,x,0,7.25,20.8,51.5,13.7)
    box('Foundry stone base courses',stone,x,-26.0,.76,21.0,.46,1.0)
    box('Cornice',stone,x,-26.0,13.90,21.2,.54,.47)
box('Foundry rear building',brick,0,14,8.4,13.4,23.5,15.7)
box('Workshop hall ground',floor,0,-15,.51,12.5,24,.12)
box('Workshop roof lintel',dark,0,-14.5,12.25,13.0,24.2,.5)
# Actual stone recessed arched industrial steel windows on the front masonry.
for cx in (-23.1,-17.2,-11.3,11.3,17.2,23.1):
    for base in (5.5,11.0):
        # radius 1.7 upper portion arched geometry, not a flat texture.
        ri=1.85;ro=2.13;bottom=base-3.7
        box('Arched window recessed dark reveal',dark,cx,-26.04,(bottom+base)/2,3.7,.14,base-bottom)
        box('Arched industrial glass lower',glass[(int(cx)+int(base))%4],cx,-26.13,(bottom+base)/2,3.42,.13,base-bottom-.18)
        pts=[(cx+ri*.93*math.cos(math.pi*i/14),-26.14,base+ri*.93*math.sin(math.pi*i/14)) for i in range(15)]
        pts+= [(cx-ri*.93,-26.14,base),(cx+ri*.93,-26.14,base)] if False else []
        # semicircle polygon closes across the base edge.
        prism('Arched glazing fanlight',glass[2],pts+[(x,y-.08,z) for x,y,z in pts])
        arch('Individual stone voussoirs',stone,cx,-26.18,base,ri,ro,.22)
        for dx in (-1.72,1.72):box('Brick-window stone jamb',stone,cx+dx,-26.24,(base+bottom)/2,.30,.32,base-bottom)
        for dx in (-.86,0,.86):box('Vertical steel muntins',dark,cx+dx,-26.26,(base+bottom)/2,.065,.21,base-bottom)
        for z in (bottom+.88,base-.95):box('Horizontal steel muntins',dark,cx,-26.26,z,3.48,.21,.075)
        box('Projected window sill',stone,cx,-26.27,bottom,4.0,.63,.24)
# Side elevations preserve the workshop character: clerestory windows, structural brick piers and rainwater drainage.
for side in (-1,1):
    x=side*26.60
    for y in (-20,-14,-8,-2,4,10,16,22):
        box('Side recessed industrial window',glass[int(y)%4],x,y,9.45,.14,3.9,2.55)
        for dy in (-2.05,2.05):box('Side masonry stone jamb',stone,x+side*.12,y+dy,9.45,.30,.27,2.82)
        box('Side projected stone sill',stone,x+side*.15,y,8.04,.42,4.4,.23)
        box('Side stone lintel',stone,x+side*.12,y,10.88,.32,4.4,.25)
        for dy in (-1.3,0,1.3):box('Side steel window divisions',dark,x+side*.13,y+dy,9.45,.16,.07,2.53)
        box('Side steel transom',dark,x+side*.13,y,9.45,.16,3.9,.075)
        box('Workshop vertical brick pilaster',brick,x+side*.16,y-2.83,6.95,.43,.29,13.3)
    for y in (-23.9,0,24.0):box('Metal rainwater downpipe',dark,x+side*.32,y,6.8,.16,.13,12.7)
for x in (-16.0,16.0):
    box('Rear roll-up equipment door',dark,x,26.05,3.5,5.9,.14,5.6)
    for j in range(15):box('Rear shutter horizontal slat',metal,x,26.16,.8+j*.36,5.6,.07,.055)
    box('Rear service lintel',stone,x,26.24,6.23,6.4,.45,.30)
# Glazed double-height central door and workshop display. Center matches canonical entrance.
for x in (-4.8,-1.6,1.6,4.8):
    box('Open workshop front glass',clear,x,-26.37,5.6,3.05,.025,10.0)
    box('Workshop steel column',dark,x-1.6,-26.48,5.55,.15,.28,10.5)
for z in (1.0,4.65,9.0,10.8):box('Workshop horizontal framing',dark,0,-26.50,z,12.8,.32,.16)
for x in (-3.6,-1.2,1.2,3.6):
    box('Entry door frame top',dark,x,-26.68,4.42,2.30,.18,.14)
    for dx in (-1.12,1.12):box('Entry steel door frame',dark,x+dx,-26.68,2.4,.09,.20,4.02)
    box('Entry door handle',metal,x+.81,-26.78,1.7,.065,.12,.92)
# Historic canopy with metal rods rather than billboard.
box('Black steel entrance canopy',dark,0,-27.72,4.85,14.6,2.3,.39)
for x in (-5.5,-2.75,0,2.75,5.5):
    beam('Canopy structural tie rods',metal,(x,-26.35,6.5),(x,-28.80,5.02),.075,.07)
    box('Recessed workshop downlight',light,x,-27.72,4.62,.13,2.1,.04)
# Interior maker floor visually behind the facade, no fake picture.
for x in (-4.2,4.2):
    for y in (-19.2,-12.2):
        for dx in (-1.15,1.15):
            for dy in (-.48,.48):box('Workshop table steel legs',dark,x+dx,y+dy,.86,.10,.10,.72)
        box('Workshop solid timber worktop',wood,x,y,1.27,2.55,1.20,.16)
        box('Workshop prototyping device body',dark,x,y,1.6,.62,.48,.48)
        box('Workshop device indicator',light,x,y-.25,1.65,.14,.025,.12)
for x in (-4,0,4):box('Workshop suspended lights',light,x,-16,10.95,.16,17,.08)
for x in (-5,5):
    box('Front masonry planter',stone,x*2.25,-27.05,.78,4.4,2,1.05)
    for j in range(10):bmesh.ops.create_icosphere(bm('Planter vegetation',plant),subdivisions=1,radius=.21,matrix=Matrix.Translation((x*2.25-1.8+j*.4,-27.05+rng.uniform(-.35,.35),1.42+rng.random()*.16)))
# Sawtooth factory sheds across former front workshop roof (true roof slopes).
for i in range(3):
    y=-22+i*7.4
    for x0,x1 in ((-26,-6.5),(6.5,26)):
        cross=[(x0,y,14.1),(x0,y+7.2,14.1),(x0,y+7.2,18.4)]
        prism('Sawtooth roof sloping zinc',roof,cross+[(x1,yy,z) for _,yy,z in cross])
        for x in [x0+.6+k*2.0 for k in range(int((x1-x0-1)/2))]:
            beam('Standing seam ridge',metal,(x,y,14.16),(x,y+7.2,18.46),.055,.06)
        box('Northlight glazed roof face',glass[3],(x0+x1)/2,y+7.28,16.2,x1-x0,.13,4.2)
        for x in [x0+.8+k*2.25 for k in range(int((x1-x0)/2.25))]:box('Northlight steel division',dark,x,y+7.36,16.25,.075,.20,4.17)
# Contemporary rear studio tower is set back and expressed with terracotta piers.
cx,cy,w,d=1,12,35,28
start=16.0;fl=4.53
box('Upper developer office structure',brick,cx,cy,start+12*fl/2,w-.34,d-.34,12*fl)
for f in range(12):
    z=start+f*fl
    for i in range(10):
        x=cx-w/2+(i+.5)*w/10
        for side in (-1,1):
            box('Upper office window inset',glass[(i+f)%4],x,cy+side*(d/2-.02),z+2.26,w/10-.50,.12,3.58)
            box('Upper masonry piers',brick,x-w/20,cy+side*(d/2+.28),z+2.26,.33,.50,4.38)
    for j in range(9):
        y=cy-d/2+(j+.5)*d/9
        for side in (-1,1):
            box('Upper office side glazing',glass[(j+f+1)%4],cx+side*(w/2-.02),y,z+2.26,.12,d/9-.53,3.58)
            box('Upper side brick piers',brick,cx+side*(w/2+.24),y-d/18,z+2.26,.48,.31,4.38)
    for side in (-1,1):
        box('Upper horizontal sandstone band',stone,cx,cy+side*(d/2+.30),z+.33,w+.40,.50,.42)
        box('Upper side sandstone band',stone,cx+side*(w/2+.30),cy,z+.33,.50,d+.40,.42)
box('Stepped roof parapet',stone,cx,cy,70.62,w+.5,d+.5,.62)
box('Rooftop mechanical enclosure',roof,cx+5,cy+7,71.40,9.5,5.6,1.28)
for i in range(17):box('Rooftop vent slat',metal,cx+1+i*.50,cy+4.1,71.43,.05,.11,1.16)
# Foundry's narrow preserved chimney, safely within footprint and main tower height.
box('Historic brick chimney',brick,-23,21,22,3.3,3.3,24)
box('Chimney stone cap',stone,-23,21,34.25,3.7,3.7,.5)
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
text('Foundry marque','PROJECT LAB',(0,-26.59,10.12),.88)
text('Left studio name','PROTOTYPE WORKSHOP',(-16.1,-26.42,13.48),.47)
text('Right studio name','DEVELOPER STUDIOS',(16.1,-26.42,13.48),.47)
b.ops.object.select_all(action='DESELECT')
for o in asset.objects:o.select_set(True)
dest=root/'public/models/blender/locations/project-lab-realism-v2.glb'
b.ops.export_scene.gltf(filepath=str(dest),use_selection=True,export_format='GLB',export_apply=True,export_image_format='JPEG',export_jpeg_quality=80)
objs=[o for o in asset.objects if o.type=='MESH'];tri=0;pts=[]
for o in objs:o.data.calc_loop_triangles();tri+=len(o.data.loop_triangles);pts.extend(o.matrix_world@Vector(v) for v in o.bound_box)
mi=[min(p[i] for p in pts) for i in range(3)];ma=[max(p[i] for p in pts) for i in range(3)]
ground=mat('Preview concrete pavers',(.5,.48,.44),tex='pavement_03')
b.ops.mesh.primitive_plane_add(size=360,location=(0,0,-.02));b.context.object.name='Preview ground only';b.context.object.data.materials.append(ground)
sc.world=b.data.worlds.new('Soft daylight');sc.world.use_nodes=True;p=sc.world.node_tree.nodes.get('Background');p.inputs['Color'].default_value=(.65,.78,.93,1);p.inputs['Strength'].default_value=.64
b.ops.object.light_add(type='SUN');sun=b.context.object;sun.rotation_euler=(.72,-.54,-.66);sun.data.energy=3.6;sun.data.angle=.055
b.ops.object.camera_add(location=(63,-108,34));cam=b.context.object;sc.camera=cam;cam.rotation_euler=(Vector((0,2,34))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.lens=34
sc.render.engine='CYCLES';sc.cycles.samples=10;sc.cycles.use_denoising=True;sc.render.resolution_x=900;sc.render.resolution_y=1050;sc.render.resolution_percentage=100
b.ops.file.pack_all();b.context.preferences.filepaths.save_version=0;b.ops.wm.save_as_mainfile(filepath=str(out/'004_project_lab_realism_v2.blend'))
sc.render.filepath=str(out/'tower_overview.png');b.ops.render.render(write_still=True)
cam.location=(13,-63,1.8);cam.rotation_euler=(Vector((0,-20,7.5))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.lens=26
sc.render.resolution_x=960;sc.render.resolution_y=540;sc.render.filepath=str(out/'street_entrance.png');b.ops.render.render(write_still=True)
report={'id':'project-lab','references':['https://www.gensler.com/projects/the-engine-at-mit','https://www.gensler.com/blog/houstons-first-innovation-district-with-adaptive-reuse','https://www.gensler.com/projects/reverb-headquarters','https://rexgu9911.github.io/shanghai-city-guide/'],'sourceUsage':'Original adaptive-reuse foundry; architecture photography inspiration only. CC0 texture sources are recorded in existing sources.json.','meshObjects':len(objs),'triangles':tri,'blenderBounds':[mi,ma],'runtimeDims':[ma[0]-mi[0],ma[2]-mi[2],ma[1]-mi[1]],'glb':str(dest.relative_to(root)),'runtimeStatus':'candidate, not integrated'}
(out/'report.json').write_text(json.dumps(report,indent=2));print('PROJECT_LAB_REALISM',json.dumps(report))

