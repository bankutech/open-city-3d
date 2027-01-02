"""FreeCity 008: original social-creator loft, offset volumes and public cafe."""
import bpy as b,bmesh,math,random,json
from pathlib import Path
from mathutils import Matrix,Vector
root=Path.cwd();out=root/'blender-assets/realism-v2/social-hub';out.mkdir(parents=True,exist_ok=True)
b.ops.wm.read_factory_settings(use_empty=True);sc=b.context.scene;asset=b.data.collections.new('Social Media Hub | creator community tower');sc.collection.children.link(asset);rng=random.Random(808)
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
                no=n.new('ShaderNodeNormalMap');no.inputs['Strength'].default_value=.27;l.new(im.outputs['Color'],no.inputs['Color']);l.new(no.outputs['Normal'],p.inputs['Normal'])
            else:l.new(im.outputs['Color'],p.inputs[k])
    return x
stone=mat('Light warm fairfaced stone',(.60,.55,.46),tex='brushed_concrete')
coral=mat('Muted terracotta ceramic panels',(.43,.18,.13),.62)
cream=mat('Pale colored ceramic louvers',(.76,.67,.53),.57)
charcoal=mat('Dark anodised aluminum frame',(.037,.046,.051),.34,.62)
bronze=mat('Champagne metal trims',(.49,.33,.17),.36,.61)
wood=mat('Warm timber cafe joinery',(.40,.21,.10),.52)
glass=[mat('Creative office tinted glass '+str(i),c,.21,.35) for i,c in enumerate([(.105,.22,.23),(.13,.26,.28),(.075,.16,.19),(.15,.28,.29)])]
clear=mat('Public cafe laminated glass',(.25,.33,.35),.16,.07,a=.30)
leaf=mat('Urban terrace shrubs',(.045,.20,.076),.80)
soil=mat('Roof soil',(.09,.075,.052),.88)
warm=mat('Warm cafe fixtures',(.88,.72,.47),.28,.1,1.6)
rose=mat('Soft rose event accent',(.78,.28,.44),.34,.19,.75)
paving=mat('Public arcade pavers',(.52,.49,.43),tex='pavement_03')
parts={}
def bm(label,m):
    k=(label,m.name)
    if k not in parts:parts[k]=(m,bmesh.new())
    return parts[k][1]
def box(label,m,x,y,z,w,d,h,angle=0):
    bmesh.ops.create_cube(bm(label,m),size=1,matrix=Matrix.Translation((x,y,z))@Matrix.Rotation(angle,4,'Z')@Matrix.Diagonal((w,d,h,1)))
def beam(label,m,a,c,w,d):
    a,c=Vector(a),Vector(c);v=c-a;bmesh.ops.create_cube(bm(label,m),size=1,matrix=Matrix.Translation((a+c)/2)@v.to_track_quat('Z','Y').to_matrix().to_4x4()@Matrix.Diagonal((w,d,v.length,1)))
def cone(label,m,x,y,z,r,h):
    bmesh.ops.create_cone(bm(label,m),cap_ends=True,segments=12,radius1=r,radius2=r,depth=h,matrix=Matrix.Translation((x,y,z)))
def plant(x,y,z):
    for j in range(3):bmesh.ops.create_icosphere(bm('Terrace shrub shapes',leaf),subdivisions=1,radius=rng.uniform(.23,.33),matrix=Matrix.Translation((x+rng.uniform(-.16,.16),y+rng.uniform(-.18,.18),z+rng.uniform(0,.25))))
# Public creative gallery and coworking café on the street.
box('Foundations',stone,0,0,.25,52,52,.50)
for x in (-17,17):
    box('Podium rear creator rooms',stone,x,5.5,5.3,17.7,39,9.7)
    box('Podium brick ceramic base',coral,x,-14.2,.73,17.9,.28,.89)
    for j in range(5):
        xx=x-7.0+j*3.5
        box('Podium creator window',glass[j%4],xx,-14.3,5.4,3.22,.11,8.9)
        box('Podium exterior terracotta upright',coral,xx-1.7,-14.5,5.5,.23,.43,9.4)
    for j in range(10):
        y=-11.9+j*4.0
        box('Podium side gallery glazing',glass[j%4],math.copysign(25.9,x),y,5.5,.12,3.72,8.7)
        box('Side exposed structural pilaster',stone,math.copysign(26.0,x),y-1.96,5.6,.32,.24,9.4)
box('Public social cafe entrance floor',paving,0,-13,.53,16.0,24.9,.10)
box('Cafe rear display joinery',wood,0,-.9,5.1,15.7,.28,8.6)
box('Cafe ceiling slab',stone,0,-13,10.25,16.4,25.5,.43)
for x in (-7.8,7.8):
    for y in (-24.9,-18,-11,-4):box('Cafe structural column',coral,x,y,5.25,.45,.45,9.5)
for x in (-6.3,-4.2,-2.1,0,2.1,4.2,6.3):
    if abs(x)>4.0:box('Cafe lower clear facade',clear,x,-25.88,4.2,1.95,.025,7.4)
    box('Cafe upper clear facade',clear,x,-25.88,8.9,1.95,.025,2.15)
    box('Cafe glazing narrow bronze frame',bronze,x-1.02,-25.98,5.45,.085,.25,9.88)
for z in (.65,7.8,9.98):box('Cafe glazing horizontal trim',bronze,0,-26.00,z,15.0,.22,.106)
for x in (-3.15,-1.05,1.05,3.15):
    box('Main creator entry door',clear,x,-26.16,2.38,2.0,.025,3.92)
    for dx in (-.98,.98):box('Main entry door frames',charcoal,x+dx,-26.22,2.39,.08,.15,4.01)
    box('Main entry pull',bronze,x+.79,-26.34,1.65,.062,.16,.86)
box('Creator entry canopy',wood,0,-26.05,4.96,12.2,1.02,.33)
box('Creator entrance coral fascia',coral,0,-26.61,5.0,12.3,.08,.26)
for x in (-5,-2.5,0,2.5,5):box('Entry line fixture',warm,x,-26.06,4.75,.09,.96,.025)
# Actual cafe tables and seating behind glass; center remains clear for entry.
for x in (-4.8,4.8):
    for y in (-18,-12,-6):
        cone('Cafe circular tabletop',wood,x,y,1.12,.76,.095)
        cone('Steel pedestal base',charcoal,x,y,.83,.12,.59)
        for dx in (-1.03,1.03):
            box('Cafe upholstered guest seat',coral,x+dx,y,.84,.62,.62,.22)
            box('Cafe seat frame',charcoal,x+dx,y,.61,.55,.55,.34)
box('Coffee bar counter',wood,0,-3.2,1.23,5.2,1.44,1.26)
box('Coffee bar stone worktop',stone,0,-3.2,1.91,5.4,1.57,.13)
for x in (-5.8,-2.9,0,2.9,5.8):box('Cafe pendant light rail',warm,x,-14.0,9.96,.14,19.2,.035)
# Three deliberately shifted groups, 15 floors total, roof at 82 m.
start=10.5;fh=4.73
def tower(cx,cy,w,d,lo,hi,accent):
    z0=start+lo*fh;z1=start+hi*fh
    box('Creator office core',charcoal,cx,cy,(z0+z1)/2,w-.38,d-.38,z1-z0)
    for floor in range(lo,hi):
        z=start+floor*fh
        box('Exposed floor slab warm stone',stone,cx,cy,z+.24,w+.34,d+.34,.44)
        nx=max(5,round(w/3.3));ny=max(5,round(d/3.3))
        for j in range(nx):
            xx=cx-w/2+(j+.5)*w/nx
            for side in (-1,1):
                box('Creator front/rear glazed opening',glass[(j+floor)%4],xx,cy+side*(d/2-.04),z+2.47,w/nx-.27,.13,3.94)
                box('Creator front/rear terracotta frame',accent,xx-w/nx/2,cy+side*(d/2+.09),z+2.5,.16,.39,4.4)
        for j in range(ny):
            yy=cy-d/2+(j+.5)*d/ny
            for side in (-1,1):
                box('Side creator office glass',glass[(j+floor+1)%4],cx+side*(w/2-.04),yy,z+2.47,.13,d/ny-.24,3.94)
                box('Side cream metal frames',accent,cx+side*(w/2+.09),yy-d/ny/2,z+2.5,.39,.16,4.4)
        # A narrow shade screen makes the volume read like a shared urban loft instead of uniform glass.
        if floor%4==1:
            for j in range(8):
                xx=cx-w*.42+j*.68
                box('Terracotta shade screen',coral,xx,cy-d/2-.26,z+2.5,.10,.42,4.36)
    box('Top shared balcony structural edge',stone,cx,cy,z1+.12,w+.45,d+.45,.28)
tower(-3.7,1,43.4,41.4,0,5,coral)
tower(3.0,3,42.0,35.4,5,10,cream)
tower(-2.0,5,35.8,31.2,10,15,coral)
# Open terraces at actual stepped offsets; balustrades, benches and planters.
for cx,cy,w,d,f in [(-3.7,1,43.4,41.4,5),(3,3,42,35.4,10)]:
    z=start+f*fh+.33
    box('Shared terrace slab',paving,cx,cy,z-.10,w+.5,d+.5,.23)
    box('Terrace transparent front safety rail',clear,cx,cy-d/2-.12,z+.59,w+.4,.04,1.0)
    box('Terrace front rail coping',bronze,cx,cy-d/2-.14,z+1.10,w+.44,.09,.08)
    for j in range(int(w/3.7)):
        xx=cx-w/2+1.85+j*3.7
        box('Terrace seat-height planter',coral,xx,cy-d/2+.85,z+.33,2.9,.9,.65)
        box('Terrace soil',soil,xx,cy-d/2+.85,z+.69,2.73,.75,.055)
        for k in range(4):plant(xx-1.02+k*.68,cy-d/2+.85,z+.83)
    for side in (-1,1):box('Terrace side railing',bronze,cx+side*w/2,cy,z+1.02,.07,d,.07)
# Cantilevered offset decks are supported by explicit transfer structure.
# Diagonals positively connect the actual lower envelope to the offset above, on the overhang side only.
z=start+5*fh
for y in (-11.5,0,11):
    beam('Transfer structure diagonal support',charcoal,(17.6,y,z-4.0),(23.7,y,z+.12),.50,.50)
    box('Transfer deep girder',charcoal,20.6,y,z-.21,6.4,.68,.62)
z=start+10*fh
for y in (-8,4,14):
    beam('Transfer structure diagonal support',charcoal,(-17.7,y,z-3.0),(-19.9,y,z+.12),.50,.50)
    box('Transfer deep girder',charcoal,-18.9,y,z-.21,2.6,.68,.62)
# Rooftop creator terrace and concealed service.
z=start+15*fh
box('Roof communal deck',stone,-2,5,z+.19,36.5,32.0,.38)
box('Roof service enclosure',charcoal,5,10,z+.62,9.4,7.2,1.18)
for j in range(15):box('Concealed service louvres',bronze,.7+j*.6,6.30,z+.63,.045,.14,1.0)
for x in (-17,13):box('Roof parapet',coral,x,5,z+.42,.20,31.4,.83)
# Entrance-side seating and planters avoid entrance route.
for x in (-10.2,10.2):
    box('Ground level ceramic planters',coral,x,-25.0,.75,4.1,1.85,.99)
    for j in range(6):plant(x-1.6+j*.62,-25.0,1.36)
# A small original abstract wall medallion above cafe, no external social logos.
box('Creator gallery sign panel',charcoal,0,-26.25,10.88,17.2,.32,1.38)
for x in (-7.0,-5.9,5.9,7.0):
    box('Medallion colored accent',rose,x,-26.44,10.90,.61,.09,.61,angle=math.pi/4)
# Batched surfaces and UV textures.
for (label,key),(m,part) in parts.items():
    me=b.data.meshes.new(label);part.to_mesh(me);part.free();me.update();uv=me.uv_layers.new(name='Metric UV')
    for poly in me.polygons:
        ax=max(range(3),key=lambda i:abs(poly.normal[i]))
        for li in poly.loop_indices:
            v=me.vertices[me.loops[li].vertex_index].co;uv.data[li].uv=(v[1 if ax==0 else 0]/2.8,v[1 if ax==2 else 2]/2.8)
    o=b.data.objects.new(label+' | '+m.name,me);asset.objects.link(o);me.materials.append(m)
def text(label,body,pos,size,m=warm):
    c=b.data.curves.new(label,'FONT');c.body=body;c.size=size;c.align_x='CENTER';c.align_y='CENTER';c.extrude=.02
    o=b.data.objects.new(label,c);asset.objects.link(o);o.location=pos;o.rotation_euler=(math.pi/2,0,0);c.materials.append(m)
    b.ops.object.select_all(action='DESELECT');o.select_set(True);b.context.view_layer.objects.active=o;b.ops.object.convert(target='MESH')
text('Original community hub marquee','SOCIAL MEDIA HUB',(0,-26.45,10.88),.86)
text('Creator entry typography','CREATOR CAFE  /  SOCIAL LOFT',(0,-26.67,5.0),.33)
b.ops.object.select_all(action='DESELECT')
for o in asset.objects:o.select_set(True)
dest=root/'public/models/blender/locations/social-hub-realism-v2.glb';b.ops.export_scene.gltf(filepath=str(dest),use_selection=True,export_format='GLB',export_apply=True,export_image_format='JPEG',export_jpeg_quality=80)
objs=[o for o in asset.objects if o.type=='MESH'];tri=0;pts=[]
for o in objs:o.data.calc_loop_triangles();tri+=len(o.data.loop_triangles);pts.extend(o.matrix_world@Vector(v) for v in o.bound_box)
mi=[min(p[i] for p in pts) for i in range(3)];ma=[max(p[i] for p in pts) for i in range(3)]
b.ops.mesh.primitive_plane_add(size=380,location=(0,0,-.02));b.context.object.name='Preview ground only';b.context.object.data.materials.append(paving)
sc.world=b.data.worlds.new('Soft daylight');sc.world.use_nodes=True;p=sc.world.node_tree.nodes.get('Background');p.inputs['Color'].default_value=(.64,.76,.93,1);p.inputs['Strength'].default_value=.66
b.ops.object.light_add(type='SUN');sun=b.context.object;sun.rotation_euler=(.73,-.53,-.60);sun.data.energy=3.4;sun.data.angle=.055
b.ops.object.camera_add(location=(67,-110,40));cam=b.context.object;sc.camera=cam;cam.rotation_euler=(Vector((0,1,38))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.lens=30
sc.render.engine='CYCLES';sc.cycles.samples=10;sc.cycles.use_denoising=True;sc.render.resolution_x=900;sc.render.resolution_y=1050;sc.render.resolution_percentage=100
b.ops.file.pack_all();b.context.preferences.filepaths.save_version=0;b.ops.wm.save_as_mainfile(filepath=str(out/'008_social_hub_realism_v2.blend'))
sc.render.filepath=str(out/'tower_overview.png');b.ops.render.render(write_still=True)
cam.location=(11,-57,1.8);cam.rotation_euler=(Vector((0,-20,7.8))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.lens=26;sc.render.resolution_x=960;sc.render.resolution_y=540;sc.render.filepath=str(out/'street_entrance.png');b.ops.render.render(write_still=True)
report={'id':'social-hub','references':['https://www.gensler.com/projects/true-digital-park','https://www.gensler.com/projects/meta-park-tower','https://js.big.dk/projects/edge-east-side-berlin-23193','https://big.dk/projects/the-spiral-4456','https://rexgu9911.github.io/shanghai-city-guide/'],'sourceUsage':'Original offset creator loft with shared cafe and terraces; references architectural inspiration only, no external logos/photographs as textures. CC0 repo textures.','meshObjects':len(objs),'triangles':tri,'blenderBounds':[mi,ma],'runtimeDims':[ma[0]-mi[0],ma[2]-mi[2],ma[1]-mi[1]],'glb':str(dest.relative_to(root)),'runtimeStatus':'candidate, not integrated'}
(out/'report.json').write_text(json.dumps(report,indent=2));print('SOCIAL_HUB_REALISM',json.dumps(report))

