"""FreeCity 003: original stepped AI research campus with glazed central atrium."""
import bpy as b,bmesh,math,random,json
from pathlib import Path
from mathutils import Matrix,Vector
root=Path.cwd();out=root/'blender-assets/realism-v2/ai-research-center';out.mkdir(parents=True,exist_ok=True)
b.ops.wm.read_factory_settings(use_empty=True);sc=b.context.scene
asset=b.data.collections.new('AI Research Center | 28-floor research complex');sc.collection.children.link(asset)
rng=random.Random(305)
def material(name,color,rough=.55,metal=0,em=0,alpha=1,tex=None):
    m=b.data.materials.new(name);m.use_nodes=True;n=m.node_tree.nodes;l=m.node_tree.links;p=n.get('Principled BSDF')
    p.inputs['Base Color'].default_value=(*color,1);p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal
    if em:p.inputs['Emission Color'].default_value=(*color,1);p.inputs['Emission Strength'].default_value=em
    if alpha!=1:p.inputs['Alpha'].default_value=alpha;m.surface_render_method='DITHERED'
    if tex:
        for suffix,socket in [('diffuse','Base Color'),('rough','Roughness'),('nor_gl','Normal')]:
            im=n.new('ShaderNodeTexImage');im.image=b.data.images.load(str(root/'blender-assets/textures'/f'{tex}_{suffix}.jpg'),check_existing=True)
            if suffix!='diffuse':im.image.colorspace_settings.name='Non-Color'
            if suffix=='nor_gl':
                nm=n.new('ShaderNodeNormalMap');nm.inputs['Strength'].default_value=.28;l.new(im.outputs['Color'],nm.inputs['Color']);l.new(nm.outputs['Normal'],p.inputs['Normal'])
            else:l.new(im.outputs['Color'],p.inputs[socket])
    return m
stone=material('Pale structural concrete',(.64,.61,.53),tex='brushed_concrete')
charcoal=material('Ventilated graphite laboratory wall',(.05,.065,.068),.53,.25)
dark=material('Dark steel mullion',(.035,.054,.057),.32,.66)
metal=material('Brushed silver structural frame',(.58,.64,.64),.31,.73)
teal=material('Deep anodised teal accent',(.03,.23,.21),.38,.47)
glass=[material('Research low-e glass '+str(i),c,.21,.4) for i,c in enumerate([(.07,.23,.25),(.095,.28,.29),(.13,.31,.33),(.06,.17,.19)])]
clear=material('Lobby laminated glazing',(.21,.40,.39),.16,.08,alpha=.31)
light=material('Linear warm light',(.92,.76,.52),.28,.04,1.6)
cool=material('Lab telemetry point',(.15,.68,.62),.25,.13,1.1)
sand=material('Honed lobby limestone',(.55,.49,.37),.71)
oak=material('Timber lobby joinery',(.34,.17,.08),.52)
roof=material('Rooftop weathered membrane',(.1,.12,.115),.85)
leaves=material('Roof garden foliage',(.046,.21,.082),.84)
white=material('Porcelain sign lettering',(.88,.9,.84),.43,.06,.16)
parts={}
def bm(label,m):
    key=(label,m.name)
    if key not in parts:parts[key]=(m,bmesh.new())
    return parts[key][1]
def box(label,m,x,y,z,w,d,h):
    bmesh.ops.create_cube(bm(label,m),size=1,matrix=Matrix.Translation((x,y,z))@Matrix.Diagonal((w,d,h,1)))
def beam(label,m,start,end,w,d):
    a,c=Vector(start),Vector(end);axis=c-a
    bmesh.ops.create_cube(bm(label,m),size=1,matrix=Matrix.Translation((a+c)/2)@axis.to_track_quat('Z','Y').to_matrix().to_4x4()@Matrix.Diagonal((w,d,axis.length,1)))
def cone(label,m,x,y,z,r,h):
    bmesh.ops.create_cone(bm(label,m),cap_ends=True,segments=12,radius1=r,radius2=r*.8,depth=h,matrix=Matrix.Translation((x,y,z)))
# Ground level, two functionally distinct laboratory wings flank a visible triple-height atrium.
box('Reinforced foundation',stone,0,0,.25,62,58,.50)
for x in (-20,20):
    box('Laboratory podium rear core',charcoal,x,4,5.7,20.8,46,10.5)
    box('Pale podium perimeter',stone,x,4,10.95,21.0,46.5,.50)
# Recessed central visitor atrium open behind the glazing.
box('Atrium floor',sand,0,-18,.52,18.8,20.8,.10)
box('Atrium rear display wall',teal,0,-8,4.0,18.5,.3,7.0)
box('Atrium roof and upper concourse',stone,0,-18,10.8,19.2,21.5,.48)
for x in (-8.9,8.9):
    box('Atrium stone piers',stone,x,-27.5,5.5,.7,1.2,10.6)
    for y in (-21,-15,-9):box('Inside colonnade',stone,x,y,5.4,.55,.55,9.9)
for x in (-7.4,-4.4,-1.5,1.5,4.4,7.4):
    if abs(x)>5:box('Atrium front clear glass',clear,x,-28.1,4.0,2.7,.024,7.2)
    box('Atrium upper glazing',clear,x,-28.1,8.7,2.7,.024,2.45)
    box('Atrium narrow metal mullion',metal,x-1.35,-28.23,5.5,.075,.3,9.9)
for z in (1.0,7.6,10.0):box('Atrium transoms',metal,0,-28.25,z,17.8,.30,.15)
for x in (-3.75,-1.25,1.25,3.75):
    box('Central entry glazing',clear,x,-28.29,2.42,2.34,.025,4.0)
    for dx in (-1.16,1.16):box('Central entry frames',metal,x+dx,-28.37,2.42,.08,.13,4.12)
    box('Central entry pulls',dark,x+.83,-28.44,1.62,.07,.19,.84)
box('Entry canopy',dark,0,-29,5.05,16.2,1.6,.44)
box('Entry teal fascia',teal,0,-29.87,5.07,16.2,.12,.35)
for x in (-6,-3,0,3,6):box('Entry soffit lighting',light,x,-29,4.79,.12,1.49,.025)
box('Reception desk joinery',oak,0,-13.5,1.19,4.8,1.4,1.34)
box('Reception desk limestone top',sand,0,-13.5,1.92,5.0,1.55,.13)
for x in (-6,6):
    box('Visitor seat',oak,x,-16.5,.95,2.5,.89,.23)
    for z in (1.1,1.8,2.5):box('Visible server exhibit rack',charcoal,x,-10.9,z,1.85,.68,.52)
    for i in range(5):box('Exhibit rack small LEDs',cool,x-.72+.35*i,-11.26,2.5,.035,.03,.055)
for x in (-7,-3.5,0,3.5,7):box('Atrium high ceiling luminaires',light,x,-18,10.48,.14,15,.045)
# Podium façades: glazed showcases flank central atrium; service louvers are real geometry.
for side in (-1,1):
    cx=side*20
    for i in range(7):
        x=cx-9.1+i*3.05
        box('Podium lower research bay',glass[i%4],x,-19.14,3.35,2.94,.16,5.2)
        box('Podium upper research bay',glass[(i+1)%4],x,-19.14,8.4,2.94,.16,3.65)
        box('Podium concrete fins',stone,x-1.5,-19.47,5.7,.23,.61,10.35)
    for y in range(-16,26,3):
        box('Service wing side louvre',dark,side*30.56,y,5.5,.22,.14,10.0)
    for j in range(15):
        box('Rear plant room louvres',metal,cx,27.18,1.7+j*.53,18.3,.19,.07)
# Adaptable lab floor plates and stepped wings; 28-story taller wing, 22 on the other.
floor_h=4.40;start=11.15
def segment(cx,cy,w,d,lo,hi):
    count=hi-lo;bottom=start+lo*floor_h;top=start+hi*floor_h
    box('Structural floorplate core',charcoal,cx,cy,(bottom+top)/2,w-.45,d-.45,top-bottom)
    for f in range(lo,hi):
        z=start+f*floor_h
        nx=max(5,round(w/2.65));ny=max(5,round(d/2.65))
        for i in range(nx):
            x=cx-w/2+(i+.5)*w/nx
            for side in (-1,1):
                box('Lab front rear inset glazing',glass[(f+i+int(cx))%4],x,cy+side*(d/2-.03),z+2.22,w/nx-.16,.10,3.71)
                box('Lab front rear frames',dark,x-w/nx/2,cy+side*(d/2+.06),z+2.22,.095,.30,4.28)
        for j in range(ny):
            y=cy-d/2+(j+.5)*d/ny
            for side in (-1,1):
                box('Lab side recessed glazing',glass[(f+j)%4],cx+side*(w/2-.035),y,z+2.22,.10,d/ny-.16,3.71)
                box('Lab side frames',dark,cx+side*(w/2+.05),y-d/ny/2,z+2.22,.30,.095,4.28)
        for side in (-1,1):
            box('Horizontal concrete spandrel',stone,cx,cy+side*(d/2+.075),z+.28,w+.12,.30,.42)
            box('Horizontal concrete side band',stone,cx+side*(w/2+.075),cy,z+.28,.30,d+.12,.42)
    # Offset external diagonal braces in front of each four-storey group, physical depth.
    for f in range(lo,hi-3,4):
        z0=start+f*floor_h+.2;z1=start+(f+4)*floor_h-.2
        y=cy-d/2-.38
        beam('External triangular bracing',metal,(cx-w*.45,y,z0),(cx+w*.45,y,z1),.32,.47)
    box('Setback cap',metal,cx,cy,top+.15,w+.45,d+.45,.3)
# lower wings taper to upper floorplates, creating actual terraces/roof gardens.
segment(-17,2,22,39,0,11)
segment(-17,4,20,33,11,21)
segment(17,2,23,43,0,13)
segment(17,4,21,37,13,23)
segment(17,5,18,32,23,28)
# Real glazed cross-links over the central recess, at three shared levels.
for k,f in enumerate((5,11,17)):
    z=start+f*floor_h
    box('Skybridge floor',stone,0,0,z+.15,13.2,12,.40)
    box('Skybridge roof',metal,0,0,z+4.1,13.2,12,.4)
    for side in (-1,1):
        for i in range(6):
            x=-5.7+i*2.26
            box('Skybridge window',glass[(i+k)%4],x,side*6,z+2.1,2.12,.10,3.55)
            box('Skybridge framing',dark,x-1.13,side*6.14,z+2.15,.09,.25,3.85)
    beam('Skybridge diagonal brace',metal,(-6.5,-6.35,z+.42),(6.5,-6.35,z+3.95),.19,.27)
# Terrace perimeter guardrails and native roof garden planters.
for cx,cy,w,d,f in [(-17,2,22,39,11),(17,2,23,43,13),(17,4,21,37,23)]:
    z=start+f*floor_h+.38
    box('Terrace parapet',stone,cx,cy-d/2+.2,z+.38,w-.2,.26,.76)
    box('Terrace railing top',metal,cx,cy-d/2+.2,z+1.04,w-.20,.08,.08)
    for x in [cx-w/2+1+j*2.1 for j in range(int((w-2)/2.1))]:
        box('Terrace planter',stone,x,cy-d/2+1.0,z+.25,1.5,.9,.50)
        for k in range(4):
            bmesh.ops.create_icosphere(bm('Terrace foliage',leaves),subdivisions=1,radius=.22,matrix=Matrix.Translation((x+(.33*k-.50),cy-d/2+1,z+.64)))
# Roof HVAC and service grid, full target 138 m height.
for x,y,z in [(-17,4,start+21*floor_h),(17,5,start+28*floor_h)]:
    box('Roof service enclosure',charcoal,x,y+4,z+.9,10,7,1.8)
    for i in range(18):box('Rooftop equipment louvre',metal,x-4.4+i*.52,y+.43,z+.95,.045,.18,1.42)
cone('Rooftop telemetry mast',metal,17,0,136.9,.10,2.06);cone('Rooftop telemetry light',cool,17,0,138,.15,.12)
# Flush landscaping and exhibit signage at the real front.
for x in (-13,13):
    box('Front planter',stone,x,-24.7,.73,5.5,2.0,.92)
    for j in range(12):
        bmesh.ops.create_icosphere(bm('Front ornamental foliage',leaves),subdivisions=1,radius=.24,matrix=Matrix.Translation((x-2.3+j*.42,-24.7+rng.uniform(-.48,.48),1.3+rng.random()*.16)))
# Convert batched per-material geometry; no thousands of individual window objects.
for (label,key),(m,data_bm) in parts.items():
    mesh=b.data.meshes.new(label);data_bm.to_mesh(mesh);data_bm.free();mesh.update()
    uv=mesh.uv_layers.new(name='Metric UV')
    for poly in mesh.polygons:
        axis=max(range(3),key=lambda i:abs(poly.normal[i]))
        for li in poly.loop_indices:
            v=mesh.vertices[mesh.loops[li].vertex_index].co;uv.data[li].uv=(v[1 if axis==0 else 0]/3,v[1 if axis==2 else 2]/3)
    o=b.data.objects.new(label+' | '+m.name,mesh);asset.objects.link(o);mesh.materials.append(m)
def text(name,body,x,y,z,size,mat=white):
    c=b.data.curves.new(name,'FONT');c.body=body;c.size=size;c.align_x='CENTER';c.align_y='CENTER';c.extrude=.015
    o=b.data.objects.new(name,c);asset.objects.link(o);o.location=(x,y,z);o.rotation_euler=(math.pi/2,0,0);c.materials.append(mat)
    b.ops.object.select_all(action='DESELECT');o.select_set(True);b.context.view_layer.objects.active=o;b.ops.object.convert(target='MESH')
text('Central visitor sign','AI RESEARCH CENTER',0,-29.97,5.07,.45)
text('Left laboratory sign','RESEARCH LABS',-20,-19.54,10.13,.47)
text('Right laboratory sign','COMPUTE FACILITY',20,-19.54,10.13,.47)
b.ops.object.select_all(action='DESELECT')
for o in asset.objects:o.select_set(True)
dest=root/'public/models/blender/locations/ai-research-center-realism-v2.glb';b.ops.export_scene.gltf(filepath=str(dest),use_selection=True,export_format='GLB',export_apply=True,export_image_format='JPEG',export_jpeg_quality=80)
objs=[o for o in asset.objects if o.type=='MESH'];tri=0;pts=[]
for o in objs:o.data.calc_loop_triangles();tri+=len(o.data.loop_triangles);pts.extend(o.matrix_world@Vector(v) for v in o.bound_box)
mins=[min(p[i] for p in pts) for i in range(3)];maxs=[max(p[i] for p in pts) for i in range(3)]
# Render only context excluded from GLB.
paving=material('Preview pavers',(.5,.48,.46),tex='pavement_03')
b.ops.mesh.primitive_plane_add(size=450,location=(0,0,-.03));b.context.object.name='Preview context';b.context.object.data.materials.append(paving)
sc.world=b.data.worlds.new('Soft daylight');sc.world.use_nodes=True;bg=sc.world.node_tree.nodes.get('Background');bg.inputs['Color'].default_value=(.63,.78,.97,1);bg.inputs['Strength'].default_value=.66
b.ops.object.light_add(type='SUN');sun=b.context.object;sun.rotation_euler=(.72,-.52,-.6);sun.data.energy=3.5;sun.data.angle=.045
b.ops.object.camera_add(location=(105,-169,65));cam=b.context.object;sc.camera=cam;cam.rotation_euler=(Vector((0,0,67))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.lens=31
sc.render.engine='CYCLES';sc.cycles.samples=10;sc.cycles.use_denoising=True;sc.render.resolution_x=900;sc.render.resolution_y=1050;sc.render.resolution_percentage=100
b.ops.file.pack_all();b.context.preferences.filepaths.save_version=0;b.ops.wm.save_as_mainfile(filepath=str(out/'003_ai_research_center_realism_v2.blend'))
sc.render.filepath=str(out/'tower_overview.png');b.ops.render.render(write_still=True)
cam.location=(10,-66,1.75);cam.rotation_euler=(Vector((0,-22,8.0))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.lens=25
sc.render.resolution_x=960;sc.render.resolution_y=540;sc.render.filepath=str(out/'street_entrance.png');b.ops.render.render(write_still=True)
report={'id':'ai-research-center','references':['https://www.hok.com/projects/view/university-of-glasgow-research-hub/','https://www.som.com/projects/biopolis-phase-6-at-one-north/','https://www.som.com/projects/nc-research-development-innovation-rdi-center/','https://rexgu9911.github.io/shanghai-city-guide/'],'sourceUsage':'Original stepped twin-wing lab architecture; reference photos inspiration only. Existing CC0 materials source registry retained.','meshObjects':len(objs),'triangles':tri,'blenderBounds':[mins,maxs],'runtimeDims':[maxs[0]-mins[0],maxs[2]-mins[2],maxs[1]-mins[1]],'glb':str(dest.relative_to(root)),'runtimeStatus':'candidate, not integrated'}
(out/'report.json').write_text(json.dumps(report,indent=2));print('AI_RESEARCH_CENTER_REALISM',json.dumps(report))

