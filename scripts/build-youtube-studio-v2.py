"""FreeCity landmark 002: original, photo-researched media production studio tower."""
import bpy as b, bmesh, random, math, json
from pathlib import Path
from mathutils import Matrix,Vector
root=Path.cwd(); folder=root/'blender-assets/realism-v2/youtube-studio';folder.mkdir(parents=True,exist_ok=True)
b.ops.wm.read_factory_settings(use_empty=True);scene=b.context.scene
asset=b.data.collections.new('YouTube Studio | architecture and surface details');scene.collection.children.link(asset)
rng=random.Random(20261230)
def mat(name,color,rough=.6,metal=0,em=0,tex=None):
    m=b.data.materials.new(name);m.use_nodes=True
    n=m.node_tree.nodes;ln=m.node_tree.links;p=n.get('Principled BSDF')
    p.inputs['Base Color'].default_value=(*color,1);p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal
    if em:p.inputs['Emission Color'].default_value=(*color,1);p.inputs['Emission Strength'].default_value=em
    if tex:
        for suffix,socket in [('diffuse','Base Color'),('rough','Roughness'),('nor_gl','Normal')]:
            i=n.new('ShaderNodeTexImage');i.image=b.data.images.load(str(root/'blender-assets/textures'/f'{tex}_{suffix}.jpg'),check_existing=True)
            if suffix!='diffuse':i.image.colorspace_settings.name='Non-Color'
            if suffix=='nor_gl':
                normal=n.new('ShaderNodeNormalMap');normal.inputs['Strength'].default_value=.35;ln.new(i.outputs['Color'],normal.inputs['Color']);ln.new(normal.outputs['Normal'],p.inputs[socket])
            else:ln.new(i.outputs['Color'],p.inputs[socket])
    return m
concrete=mat('Satin architectural precast',(.55,.51,.46),tex='brushed_concrete')
charcoal=mat('Perforated acoustic cladding',(.035,.042,.05),.46,.3)
aluminum=mat('Silver anodised aluminium',(.46,.50,.52),.34,.72)
dark=mat('Graphite mullions',(.035,.045,.052),.33,.57)
red=mat('Oxide red enamel',(.28,.023,.026),.36,.37)
roof=mat('Roof service grey',(.12,.14,.16),.82)
glass=[mat('Solar glazing blue '+str(i),c,.19,.57) for i,c in enumerate([(.045,.13,.19),(.075,.19,.25),(.095,.22,.27),(.038,.095,.14),(.15,.26,.29)])]
interior=mat('Warm studio glazing',(.55,.39,.19),.28,.18,.14)
clear=mat('Visitor lobby lightly tinted laminated glass',(.21,.34,.42),.15,.04)
clear_p=clear.node_tree.nodes.get('Principled BSDF');clear_p.inputs['Alpha'].default_value=.28
clear.surface_render_method='DITHERED'
wood=mat('Natural ash lobby joinery',(.36,.22,.12),.51)
lobby_wall=mat('Warm limestone lobby wall',(.53,.48,.39),.72)
led=mat('Opal facade lighting',(.93,.78,.56),.22,.04,2)
letter=mat('Ceramic white letter faces',(.88,.88,.81),.41,.07,.2)
louvre=mat('Dark vent cut-outs',(.014,.018,.022),.65)
stone=mat('Concrete paving',(.5,.48,.46),tex='pavement_03')
parts={}
def bm(label,m):
    key=(label,m.name)
    if key not in parts:parts[key]=(m,bmesh.new())
    return parts[key][1]
def box(label,m,x,y,z,w,d,h):
    bmesh.ops.create_cube(bm(label,m),size=1,matrix=Matrix.Translation((x,y,z))@Matrix.Diagonal((w,d,h,1)))
def cyl(label,m,x,y,z,r,h):
    bmesh.ops.create_cone(bm(label,m),cap_ends=True,segments=12,radius1=r,radius2=r,depth=h,matrix=Matrix.Translation((x,y,z)))
# Realistic scale: 56 x 50 m base, ~92 m roof; structural podium plus offset tower.
box('Base foundation',concrete,0,0,.22,56,50,.44)
box('Acoustic stage volume',charcoal,-17.2,1,6.55,21.0,46.0,12.2)
box('Visitor studio and administration rear core',concrete,10.45,6.8,6.55,33.3,34.4,12.2)
# A real recessed front lobby, visible through glass rather than a solid panel.
box('Lobby ceiling slab',lobby_wall,10.45,-16.4,6.58,33.3,11.7,.35)
box('Lobby limestone floor',lobby_wall,10.45,-16.4,.48,33.3,11.7,.12)
box('Lobby side wall edge',lobby_wall,27.18,-16.4,3.4,.29,11.4,6.05)
box('Lobby feature wall',wood,10.45,-10.9,3.40,33.0,.21,5.7)
for x in (1.4,6.8,12.2,17.6,23.0):
    box('Lobby structural columns',concrete,x,-17.0,3.5,.47,.47,5.95)
    box('Lobby ceiling linear lamps',led,x,-16.4,6.33,.18,9.8,.07)
box('Reception counter plinth',dark,17.9,-15.7,.67,5.8,1.55,.30)
box('Reception counter fascia',wood,17.9,-15.7,1.03,5.8,1.45,.72)
box('Reception counter top',lobby_wall,17.9,-15.7,1.45,6.05,1.65,.12)
for x in (3.6,7.5):
    box('Lobby bench base',dark,x,-13.5,.65,2.5,.9,.27)
    box('Lobby bench seat',wood,x,-13.5,.88,2.5,.9,.22)
    box('Lobby bench back',wood,x,-13.09,1.25,2.5,.15,.52)
box('Lobby information panel frame',dark,12.2,-11.0,3.2,4.8,.15,2.4)
box('Lobby information panel display',glass[4],12.2,-11.09,3.2,4.55,.055,2.18)
box('Podium roof fascia',aluminum,0,1,12.88,55.1,46.5,.56)
box('Service deck',roof,0,1,13.24,54.8,46.3,.24)
# Realistic contrasting stage walls: panelized cladding with deep ribs and perforation-inspired vent relief.
for x in [-26.9,-23.7,-20.5,-17.3,-14.1,-10.9,-7.7]:
    box('Acoustic front panels',charcoal,x,-22.25,7.1,2.95,.28,10.2)
    box('Vertical aluminium seam',aluminum,x-1.52,-22.48,7.1,.045,.14,10.4)
    for z in (4.0,7.2,10.4):box('Acoustic horizontal relief',dark,x,-22.45,z,2.88,.09,.035)
for side in (-1,1):
    # left side of stage and its rear service facade
    for y in range(-19,24,4):
        box('Stage side ribs',dark,-27.75,y,6.4,.3,.13,11.6)
    for x in (-24,-18,-12,-6):
        box('Rear industrial panel seams',aluminum,x,24.15,6.8,.06,.15,10.9)
# Access for stage equipment and service doors.
box('Loading door recessed dark',dark,-18.6,24.37,3.45,7.4,.16,6.2)
for i in range(14):
    box('Loading door corrugation',aluminum,-18.6,24.49,.7+i*.42,7.0,.07,.035)
box('Service door',dark,-7.8,24.30,1.65,1.6,.14,2.8)
# Aluminium-coloured media screen frame, dark non-image display made from geometry.
box('Red architectural fin',red,-25.85,-22.66,6.7,1.5,.45,10.2)
box('Reflective studio highlight strip',aluminum,-24.99,-22.86,6.7,.1,.12,10.1)
box('Studio badge base',dark,-16.6,-22.65,9.6,16.4,.25,2.6)
box('Studio badge inner accent',red,-16.6,-22.82,8.39,16.25,.06,.08)
# Double-height visitor lobby in the right podium.
for i in range(13):
    x=-5.1+i*2.58
    if abs(x)>5.0:box('Ground floor glazing',clear,x,-22.25,3.45,2.42,.025,6.0)
    else:box('Door transom clear glazing',clear,x,-22.25,5.30,2.42,.025,2.20)
    box('Mezzanine glazing',glass[(i+1)%5],x,-22.25,9.3,2.42,.13,4.15)
    box('Podium vertical mullion',dark,x-1.29,-22.47,6.15,.115,.35,11.5)
for h in (.52,6.49,11.5):
    box('Podium spandrel and transom',aluminum,10.45,-22.50,h,33.8,.40,.18)
for y in range(-19,24,4):
    for z in (3.3,9.2):
        box('Podium east side glazing',glass[int(y)%5],27.33,y,z,.13,3.5,4.80)
    box('Podium east side frame',dark,27.52,y-1.95,6.4,.31,.13,10.9)
# Recessed entrance doors, handles and a restrained cantilever canopy.
for x in (-3.6,-1.2,1.2,3.6):
    box('Entrance door header',dark,x,-22.58,4.08,2.31,.20,.15)
    box('Entrance clear glazing',clear,x,-22.72,2.15,2.04,.025,3.68)
    for d in (-1.02,1.02):box('Entry door frame',aluminum,x+d,-22.77,2.2,.065,.11,3.82)
    box('Door vertical handle',aluminum,x+.80,-22.9,1.48,.06,.18,.8)
box('Entry canopy steel',dark,0,-23.78,4.89,13.7,2.35,.42)
box('Entry canopy red edge',red,0,-25.03,5.0,13.8,.11,.25)
for x in (-5.4,-2.7,0,2.7,5.4):box('Entry canopy luminous recess',led,x,-23.9,4.65,.11,2.12,.025)
mat_leaf=mat('Landscaping foliage',(.04,.14,.05),.8)
# Address plinth signage aligns with entry; planter volumes remain inside building footprint.
for x in (-8.5,10.9):
    box('Planter stone',concrete,x,-23.42,.76,3.8,1.9,1.08)
    box('Planter soil dark',roof,x,-23.42,1.33,3.52,1.63,.06)
    for k in range(5):
        x0=x-1.4+k*.72
        cyl('Ornamental grass stalks',roof,x0,-23.42,1.54,.012,.44)
        for l in range(4):
            bmesh.ops.create_icosphere(bm('Low ornamental plants',mat_leaf),subdivisions=1,radius=.17,matrix=Matrix.Translation((x0+rng.uniform(-.14,.14),-23.42+rng.uniform(-.28,.28),1.49+rng.random()*.19)))
# Tower set back from front, facade is physically layered.
tx,ty,tw,td=10,4,32,32
box('Tower structural core',charcoal,tx,ty,51.2,tw-.52,td-.52,76.0)
floor_height=4.1
for f in range(18):
    z=13.45+f*floor_height
    # facade each floor has real separate glass inset, frames and structural horizontal fins
    for i in range(12):
        v=-tw/2+(i+.5)*tw/12
        base=glass[rng.randrange(len(glass))]
        if (f+i)%17==0:base=interior
        for side in (-1,1):
            box('Tower front rear glazing',base,tx+v,ty+side*(td/2-.04),z+1.93,tw/12-.17,.135,3.46)
            box('Tower front rear mullions',dark,tx+v-tw/24,ty+side*(td/2+.065),z+1.93,.095,.30,4.0)
        u=-td/2+(i+.5)*td/12
        for side in (-1,1):
            box('Tower side glazing',glass[(f+2*i)%5],tx+side*(tw/2-.04),ty+u,z+1.93,.135,td/12-.17,3.46)
            box('Tower side mullion',dark,tx+side*(tw/2+.065),ty+u-td/24,z+1.93,.30,.095,4.0)
    for side in (-1,1):
        box('Floor horizontal spandrels',aluminum,tx,ty+side*(td/2+.05),z+.31,tw+.10,.23,.37)
        box('Floor side spandrels',aluminum,tx+side*(tw/2+.05),ty,z+.31,.23,td+.10,.37)
    if f%3==1:
        for x in (tx-10.7,tx+.02,tx+10.7):
            box('Vertical sun shading segment',aluminum,x,ty-td/2-.30,z+1.95,.19,.44,3.6)
# Distinct crown, inset rooftop plant system and antenna (within 92m).
box('Tower roof slab',aluminum,tx,ty,88.28,32.5,32.5,.60)
box('Roof parapet',charcoal,tx,ty-15.8,89.1,32.25,.34,1.05)
box('Roof rear parapet',charcoal,tx,ty+15.8,89.1,32.25,.34,1.05)
for side in (-1,1):box('Rooftop side parapet',charcoal,tx+side*15.8,ty,89.1,.34,32.3,1.05)
box('Rooftop equipment enclosure',dark,tx+5,ty+7,90.0,11,8.2,2.8)
for i in range(19):box('Mechanical grille',aluminum,tx+.1+i*.54,ty+2.84,90.02,.038,.13,2.35)
cyl('Broadcast mast',aluminum,tx-9,ty+6,90.4,.13,3.0)
cyl('Mast aviation light',led,tx-9,ty+6,91.95,.16,.14)
# Roof deck assistant equipment and podium HVAC. Distinct industrial silhouette.
for x,y in [(-21,5),(-13,12),(-6,-5),(18,17)]:
    box('HVAC housing',dark,x,y,14.02,3.4,2.6,1.25)
    for i in range(8):box('HVAC vent',aluminum,x-1.4+i*.4,y-1.34,14.02,.08,.12,.84)
# Turn grouped geometry into efficient, UV mapped mesh objects.
for (label,key),(material,mesh) in parts.items():
    data=b.data.meshes.new(label);mesh.to_mesh(data);mesh.free();data.update()
    uv=data.uv_layers.new(name='Meter based UV')
    for poly in data.polygons:
        axis=max(range(3),key=lambda i:abs(poly.normal[i]))
        for li in poly.loop_indices:
            v=data.vertices[data.loops[li].vertex_index].co
            uv.data[li].uv=(v[1 if axis==0 else 0]/2.8,v[1 if axis==2 else 2]/2.8)
    object=b.data.objects.new(label+' | '+material.name,data);asset.objects.link(object);data.materials.append(material)
def title(label,body,pos,size):
    c=b.data.curves.new(label,'FONT');c.body=body;c.size=size;c.align_x='CENTER';c.align_y='CENTER';c.extrude=.014
    o=b.data.objects.new(label,c);asset.objects.link(o);o.location=pos;o.rotation_euler=(math.pi/2,0,0);c.materials.append(letter)
    b.ops.object.select_all(action='DESELECT');o.select_set(True);b.context.view_layer.objects.active=o;b.ops.object.convert(target='MESH')
title('Studio signage','YOUTUBE STUDIO',(-16.6,-22.85,9.7),1.13)
title('Entrance signage','CREATOR ENTRANCE',(0,-25.105,5.00),.28)
b.ops.object.select_all(action='DESELECT')
for o in asset.objects:o.select_set(True)
glb=root/'public/models/blender/locations/youtube-studio-realism-v2.glb'
b.ops.export_scene.gltf(filepath=str(glb),use_selection=True,export_format='GLB',export_apply=True,export_image_format='JPEG',export_jpeg_quality=80)
mesh_objects=[o for o in asset.objects if o.type=='MESH']
tri=0;points=[]
for o in mesh_objects:
    o.data.calc_loop_triangles();tri+=len(o.data.loop_triangles);points.extend(o.matrix_world@Vector(v) for v in o.bound_box)
mins=[min(p[i] for p in points) for i in range(3)];maxs=[max(p[i] for p in points) for i in range(3)]
# Preview scene only (not exported). Street context and physical sun.
b.ops.mesh.primitive_plane_add(size=500,location=(0,0,-.03));b.context.object.name='Preview ground only';b.context.object.data.materials.append(stone)
world=b.data.worlds.new('Daylight sky');scene.world=world;world.use_nodes=True
bg=world.node_tree.nodes.get('Background');bg.inputs['Color'].default_value=(.55,.70,.90,1);bg.inputs['Strength'].default_value=.65
b.ops.object.light_add(type='SUN',location=(30,-60,110));sun=b.context.object;sun.rotation_euler=(.72,-.55,-.7);sun.data.energy=3.2;sun.data.angle=.055
b.ops.object.camera_add(location=(62,-106,36));cam=b.context.object;scene.camera=cam;cam.rotation_euler=(Vector((3,1,42))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.lens=31
scene.render.engine='CYCLES';scene.cycles.samples=12;scene.cycles.use_denoising=True
scene.render.resolution_x=900;scene.render.resolution_y=1050;scene.render.resolution_percentage=100
b.ops.file.pack_all();b.context.preferences.filepaths.save_version=0
b.ops.wm.save_as_mainfile(filepath=str(folder/'002_youtube_studio_realism_v2.blend'))
scene.render.filepath=str(folder/'tower_overview.png');b.ops.render.render(write_still=True)
cam.location=(22,-53,1.75);cam.rotation_euler=(Vector((3,-20,7.2))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.lens=28
scene.render.resolution_x=960;scene.render.resolution_y=540;scene.render.filepath=str(folder/'street_entrance.png');b.ops.render.render(write_still=True)
report={'id':'youtube-studio','references':['https://veechxveech.com/project/broadcast-studios/al-jazeera-network-studio-doha/','https://www.steimle-architekten.com/en/projects/south_west_broadcasting_studio_mannheim','https://www.gensler.com/projects/the-fields-studios','https://rexgu9911.github.io/shanghai-city-guide/'],'sourceUsage':'Original design; architecture photos reference only. CC0 textured surfaces reuse repository provenance, no copied imagery.','meshObjects':len(mesh_objects),'triangles':tri,'blenderBounds':[mins,maxs],'runtimeDims':[maxs[0]-mins[0],maxs[2]-mins[2],maxs[1]-mins[1]],'glb':str(glb.relative_to(root)),'runtimeStatus':'candidate, not integrated yet'}
(folder/'report.json').write_text(json.dumps(report,indent=2))
print('YOUTUBE_STUDIO_REALISM',json.dumps(report))

