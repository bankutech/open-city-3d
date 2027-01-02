"""FreeCity 009: original sculptural audio rehearsal and performance hall."""
import bpy as b,bmesh,math,json,random
from pathlib import Path
from mathutils import Matrix,Vector
root=Path.cwd();out=root/'blender-assets/realism-v2/soundstage';out.mkdir(parents=True,exist_ok=True)
b.ops.wm.read_factory_settings(use_empty=True);sc=b.context.scene;asset=b.data.collections.new('Audio Soundstage | acoustic shell & sound lounge');sc.collection.children.link(asset);rng=random.Random(909)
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
                no=n.new('ShaderNodeNormalMap');no.inputs['Strength'].default_value=.30;l.new(im.outputs['Color'],no.inputs['Color']);l.new(no.outputs['Normal'],p.inputs['Normal'])
            else:l.new(im.outputs['Color'],p.inputs[k])
    return x
stone=mat('Honed pale concrete base',(.58,.52,.43),tex='brushed_concrete')
bronze=mat('Brushed bronze acoustic trim',(.46,.28,.13),.36,.66)
dark=mat('Graphite iron structure',(.038,.043,.045),.42,.56)
green=mat('Dark sage acoustic metal',(.11,.23,.15),.42,.32)
wood=[mat('Cedar shell board '+str(i),c,.58,.06)for i,c in enumerate([(.42,.19,.075),(.48,.23,.095),(.38,.16,.06),(.54,.29,.12),(.45,.21,.085)])]
shellwood=mat('Weather sealed cedar board grain',(.48,.23,.095),.58,.04,tex='wood_floor')
glass=mat('Warm reflective rehearsal glass',(.12,.25,.25),.21,.45)
clear=mat('Lobby clear laminated glass',(.25,.37,.34),.14,.05,a=.27)
warm=mat('Warm frosted backstage lighting',(.94,.74,.42),.28,.05,1.5)
roof=mat('Standing seam weathering zinc',(.16,.20,.20),.44,.55)
felt=mat('Sound absorbing green felt',(.08,.19,.10),.92)
plant=mat('Street planters foliage',(.045,.22,.08),.83)
paving=mat('Soundstage plaza pavers',(.49,.47,.43),tex='pavement_03')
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
def panel(label,m,points):
    me=bm(label,m);vs=[me.verts.new(p) for p in points];me.faces.new(vs)
# Canonical 52 by 54 m base footprint, visible acoustic mass behind glass.
box('Venue foundation',stone,0,0,.25,52,54,.50)
# Curved cedar-clad auditorium shell built with actual elliptical 3D rings, not image panels.
rings=[(5.4,18.5,16.7),(10.0,22.0,19.2),(18.0,24.0,20.1),(27.0,23.8,20.0),(35.3,22.6,18.7),(41.3,18.4,15.4),(44.6,11.9,10.6),(45.7,2.1,2.0)]
N=96;cy=3.4
def pos(i,k,off=0):
    z,rx,ry=rings[k];a=2*math.pi*i/N
    return ((rx+off)*math.cos(a),cy+(ry+off)*math.sin(a),z)
for k in range(len(rings)-1):
    for i in range(N):
        # Narrow board seams with slightly offset surfaces, visibly real when close.
        panel('Curved cedar cladding',shellwood,[pos(i,k),pos(i+1,k),pos(i+1,k+1),pos(i,k+1)])
# Metallic horizontal belt rails follow true surface curvature.
for k in (1,3,5):
    for i in range(N):
        a=pos(i,k,.08);c=pos(i+1,k,.08)
        beam('Continuous bronze belt course',bronze,a,c,.075,.13)
# Vertical acoustic shell stiffeners rise on the actual profile.
for i in range(0,N,3):
    for k in range(len(rings)-1):
        beam('Expressionist curved timber battens',wood[0],pos(i,k,.12),pos(i,k+1,.12),.085,.16)
# Roof crown sealed by an actual small circular mechanical cap.
cone('Roof acoustic ventilation collar',roof,0,cy,45.74,2.15,.19)
cone('Roof weather cap',bronze,0,cy,45.94,1.65,.12)
# Venue ground wings and acoustic undercroft.
for x in (-20.0,20.0):
    box('Rehearsal room shell',stone,x,4,5.0,11.6,41.5,9.0)
    box('Rehearsal metallic side panels',green,x,4,9.65,11.8,41.7,.34)
    for j in range(9):
        y=-14.4+4.4*j
        box('Rehearsal side slot glazing',glass,math.copysign(25.9,x),y,5.1,.12,4.1,7.8)
        box('Rehearsal side trim',bronze,math.copysign(26.03,x),y-2.10,5.2,.24,.12,8.5)
box('Rear acoustic access core',stone,0,21.4,5.0,29,9.8,9.0)
for x in (-8,8):
    box('Rear equipment loading door',dark,x,26.47,3.1,6.0,.16,5.3)
    for j in range(12):box('Loading shutter strip',roof,x,26.59,.77+j*.42,5.8,.08,.06)
# Distinct full-width glazed public lobby, true interior visible behind glass.
box('Public lobby floor',paving,0,-20.75,.51,47.9,12.2,.11)
box('Warm timber upper lobby slab',wood[0],0,-20.75,10.44,48.5,12.55,.43)
for x in (-22.8,-15.5,-8.1,8.1,15.5,22.8):
    box('Lobby outer structural stanchions',bronze,x,-26.3,5.45,.31,.42,9.75)
    box('Lobby inner cross column',wood[0],x,-15.4,5.45,.42,.42,9.75)
for i in range(15):
    x=-21.7+i*3.1
    if abs(x)>5.8:box('Lobby clear glass lower',clear,x,-26.63,4.45,2.97,.025,7.7)
    box('Lobby clerestory glazing',clear,x,-26.63,9.2,2.97,.025,2.05)
    box('Lobby bronze upright frame',bronze,x-1.53,-26.78,5.6,.085,.26,10.27)
for z in (.65,8.0,10.2):box('Lobby external horizontal rail',bronze,0,-26.80,z,46.4,.25,.12)
for x in (-4.05,-1.35,1.35,4.05):
    box('Main audio venue clear doors',clear,x,-26.87,2.43,2.57,.025,4.0)
    for dx in (-1.25,1.25):box('Main venue door frames',bronze,x+dx,-26.96,2.43,.08,.15,4.07)
    box('Door handle',dark,x+.96,-27.04,1.69,.065,.15,.90)
box('Sculpted entrance canopy',green,0,-26.35,5.03,14.6,1.45,.42)
box('Entrance canopy bronze edge',bronze,0,-27.08,5.05,14.7,.12,.22)
for x in (-6,-3,0,3,6):box('Warm entry canopy slots',warm,x,-26.40,4.8,.15,1.29,.035)
# Visible listening lounge furnishings: original generic racks & seats, no music content.
for x in (-15,-9,9,15):
    box('Felt listening bench base',felt,x,-18,.87,3.8,.98,.28)
    box('Felt listening bench back',felt,x,-17.54,1.3,3.8,.25,.65)
    for dx in (-1.3,1.3):box('Bench supports',bronze,x+dx,-18,.6,.24,.70,.35)
    cone('Wood lounge table',wood[1],x,-20.5,1.10,.70,.10)
    cone('Metal table stem',bronze,x,-20.5,.78,.11,.58)
for x in (-12,12):
    box('Reception joinery',wood[2],x,-15.9,1.20,4.3,1.3,1.35)
    box('Reception countertop',stone,x,-15.9,1.94,4.5,1.55,.13)
for x in range(-21,22,3):box('Lobby ceiling warm lighting',warm,x,-20.75,10.19,.10,11.7,.04)
# Upper lobby fascia complementing the expressive curved shell.
box('Venue dark signboard',dark,0,-27.12,11.02,22.2,.44,1.51)
box('Fine bronze fascia trim',bronze,0,-27.36,10.33,22.4,.085,.08)
# Planters and integrated timber blade details beside the centered entrance.
for x in (-22,-14,14,22):
    box('Front planter',stone,x,-24.0,.78,3.5,1.65,1.05)
    for j in range(7):
        bmesh.ops.create_icosphere(bm('Green planted frontage',plant),subdivisions=1,radius=.24,matrix=Matrix.Translation((x-1.30+j*.43,-24.0+rng.uniform(-.35,.35),1.44+rng.random()*.23)))
# Batch geometry and UV mapping.
for (label,key),(m,part) in parts.items():
    me=b.data.meshes.new(label);part.to_mesh(me);part.free();me.update();uv=me.uv_layers.new(name='Metric UV')
    for poly in me.polygons:
        axis=max(range(3),key=lambda i:abs(poly.normal[i]))
        angles=[math.atan2(me.vertices[me.loops[li].vertex_index].co.y-cy,me.vertices[me.loops[li].vertex_index].co.x) for li in poly.loop_indices]
        seam=max(angles)-min(angles)>math.pi
        for jj,li in enumerate(poly.loop_indices):
            v=me.vertices[me.loops[li].vertex_index].co
            if label=='Curved cedar cladding':
                aa=angles[jj]+(2*math.pi if seam and angles[jj]<0 else 0)
                uv.data[li].uv=(aa/(2*math.pi)*24,v.z/4.0)
            else:uv.data[li].uv=(v[1 if axis==0 else 0]/2.8,v[1 if axis==2 else 2]/2.8)
    o=b.data.objects.new(label+' | '+m.name,me);asset.objects.link(o);me.materials.append(m)
def text(label,body,pos,size,m=warm):
    c=b.data.curves.new(label,'FONT');c.body=body;c.size=size;c.align_x='CENTER';c.align_y='CENTER';c.extrude=.018
    o=b.data.objects.new(label,c);asset.objects.link(o);o.location=pos;o.rotation_euler=(math.pi/2,0,0);c.materials.append(m)
    b.ops.object.select_all(action='DESELECT');o.select_set(True);b.context.view_layer.objects.active=o;b.ops.object.convert(target='MESH')
text('Original audio venue sign','AUDIO SOUNDSTAGE',(0,-27.40,11.02),1.0)
text('Entrance lettering','LISTENING LOUNGE  /  STUDIO ENTRY',(0,-27.19,5.05),.32)
b.ops.object.select_all(action='DESELECT')
for o in asset.objects:o.select_set(True)
dest=root/'public/models/blender/locations/soundstage-realism-v2.glb';b.ops.export_scene.gltf(filepath=str(dest),use_selection=True,export_format='GLB',export_apply=True,export_image_format='JPEG',export_jpeg_quality=80)
objs=[o for o in asset.objects if o.type=='MESH'];tri=0;pts=[]
for o in objs:o.data.calc_loop_triangles();tri+=len(o.data.loop_triangles);pts.extend(o.matrix_world@Vector(v) for v in o.bound_box)
mi=[min(p[i] for p in pts) for i in range(3)];ma=[max(p[i] for p in pts) for i in range(3)]
b.ops.mesh.primitive_plane_add(size=380,location=(0,0,-.02));b.context.object.name='Preview ground only';b.context.object.data.materials.append(paving)
sc.world=b.data.worlds.new('Warm day');sc.world.use_nodes=True;p=sc.world.node_tree.nodes.get('Background');p.inputs['Color'].default_value=(.65,.76,.91,1);p.inputs['Strength'].default_value=.68
b.ops.object.light_add(type='SUN');sun=b.context.object;sun.rotation_euler=(.72,-.51,-.65);sun.data.energy=3.3;sun.data.angle=.06
b.ops.object.camera_add(location=(68,-100,42));cam=b.context.object;sc.camera=cam;cam.rotation_euler=(Vector((0,1,22))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.lens=34
sc.render.engine='CYCLES';sc.cycles.samples=12;sc.cycles.use_denoising=True;sc.render.resolution_x=960;sc.render.resolution_y=880;sc.render.resolution_percentage=100
b.ops.file.pack_all();b.context.preferences.filepaths.save_version=0;b.ops.wm.save_as_mainfile(filepath=str(out/'009_soundstage_realism_v2.blend'))
sc.render.filepath=str(out/'tower_overview.png');b.ops.render.render(write_still=True)
cam.location=(11,-60,1.8);cam.rotation_euler=(Vector((0,-20,9.0))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.lens=26;sc.render.resolution_x=960;sc.render.resolution_y=540;sc.render.filepath=str(out/'street_entrance.png');b.ops.render.render(write_still=True)
report={'id':'soundstage','references':['https://grimshaw.global/projects/culture-and-exhibition/experimental-media-and-performing-arts-center-%28empac%29/','https://grimshaw.global/projects/culture-and-exhibition/le-baillet-cultural-centre/','https://populous.com/article/ocvibe-design-reveal','https://rexgu9911.github.io/shanghai-city-guide/'],'sourceUsage':'Original elliptical acoustic hall and warm entrance; reference architecture only. No copyrighted music, screenshots, logos or images included; original geometry and CC0 textures.','meshObjects':len(objs),'triangles':tri,'blenderBounds':[mi,ma],'runtimeDims':[ma[0]-mi[0],ma[2]-mi[2],ma[1]-mi[1]],'glb':str(dest.relative_to(root)),'runtimeStatus':'candidate, not integrated'}
(out/'report.json').write_text(json.dumps(report,indent=2));print('SOUNDSTAGE_REALISM',json.dumps(report))

