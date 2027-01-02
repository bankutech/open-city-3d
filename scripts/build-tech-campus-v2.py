"""FreeCity 005: original solar-canopy terraced technology campus."""
import bpy as b,bmesh,math,random,json
from pathlib import Path
from mathutils import Matrix,Vector
root=Path.cwd();out=root/'blender-assets/realism-v2/tech-campus';out.mkdir(parents=True,exist_ok=True)
b.ops.wm.read_factory_settings(use_empty=True);sc=b.context.scene
asset=b.data.collections.new('Tech Innovation Campus | terraced solar roofs');sc.collection.children.link(asset);rng=random.Random(505)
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
                no=n.new('ShaderNodeNormalMap');no.inputs['Strength'].default_value=.25;l.new(im.outputs['Color'],no.inputs['Color']);l.new(no.outputs['Normal'],p.inputs['Normal'])
            else:l.new(im.outputs['Color'],p.inputs[k])
    return x
concrete=mat('Warm architectural limestone concrete',(.69,.66,.56),tex='brushed_concrete')
white=mat('Porcelain white anodised fascia',(.76,.78,.74),.36,.24)
metal=mat('Champagne anodised panel framing',(.49,.42,.29),.36,.61)
dark=mat('Graphite frames and vents',(.041,.052,.053),.40,.52)
wood=mat('Honey timber soffit and lobby',(.43,.23,.10),.53)
glass=[mat('Neutral high-efficiency glazing '+str(i),c,.17,.43) for i,c in enumerate([(.083,.21,.21),(.14,.28,.28),(.17,.31,.31),(.065,.17,.18)])]
clear=mat('Atrium laminated clear glass',(.25,.38,.37),.14,.05,a=.28)
solar=mat('Indigo photovoltaic cells',(.026,.073,.13),.23,.46)
solar_alt=mat('Blue photovoltaic cells',(.035,.095,.17),.24,.43)
light=mat('Warm recessed campus lights',(.94,.79,.54),.22,.04,1.7)
green=mat('Native terrace foliage',(.065,.23,.09),.79);green2=mat('Bright leafy grasses',(.11,.31,.105),.84)
soil=mat('Deep soil and roof membrane',(.083,.074,.049),.89)
paver=mat('Warm promenade pavers',(.48,.46,.39),tex='pavement_03')
parts={}
def bm(label,m):
    k=(label,m.name)
    if k not in parts:parts[k]=(m,bmesh.new())
    return parts[k][1]
def box(label,m,x,y,z,w,d,h,angle=0):
    bmesh.ops.create_cube(bm(label,m),size=1,matrix=Matrix.Translation((x,y,z))@Matrix.Rotation(angle,4,'X')@Matrix.Diagonal((w,d,h,1)))
def beam(label,m,a,c,w,d):
    a,c=Vector(a),Vector(c);v=c-a;bmesh.ops.create_cube(bm(label,m),size=1,matrix=Matrix.Translation((a+c)/2)@v.to_track_quat('Z','Y').to_matrix().to_4x4()@Matrix.Diagonal((w,d,v.length,1)))
def cone(label,m,x,y,z,r,h):
    bmesh.ops.create_cone(bm(label,m),cap_ends=True,segments=12,radius1=r,radius2=r*.82,depth=h,matrix=Matrix.Translation((x,y,z)))
def bush(x,y,z,r=.34):
    for k in range(3):
        v=Vector((x+rng.uniform(-r*.8,r*.8),y+rng.uniform(-r*.65,r*.65),z+rng.uniform(-r*.15,r*.65)))
        bmesh.ops.create_icosphere(bm('Terrace varied foliage',green if k%3 else green2),subdivisions=1,radius=rng.uniform(.24,.36),matrix=Matrix.Translation(v))
# Street-level building base remains inside existing 66 x 68 metre plot.
box('Campus foundation',concrete,0,0,.24,66,68,.48)
for x in (-22,22):
    box('Flanking exhibition and collaboration wings',concrete,x,3.2,5.7,21.3,52,10.5)
    box('Exterior stone plinth',concrete,x,-23.1,.68,21.5,.3,1.0)
    box('Wing roof white edge',white,x,3.2,11.02,21.7,52.4,.42)
    for j in range(7):
        xp=x-9.2+j*3.08
        for z in (3.45,8.8):
            box('Wing glazed windows',glass[j%4],xp,-23.0,z,2.96,.13,4.15)
        box('Wing timber sunshade fin',wood,xp-1.49,-23.3,5.8,.17,.49,10.15)
    for j in range(12):
        y=-19+j*4
        box('Wing exterior side glass',glass[j%4],math.copysign(32.75,x),y,5.8,.14,3.65,9.75)
        box('Wing facade side vertical blades',white,math.copysign(32.96,x),y-1.96,5.8,.38,.15,10.1)
# Open central entry pavilion in front, room volumes truly recessed.
box('Visitor entrance floor',paver,0,-20,.51,22.1,26,.10)
box('Atrium rear joinery wall',wood,0,-7,4.8,21.5,.24,8.3)
box('Atrium ceiling slab',white,0,-20,10.65,22.2,26.2,.40)
for x in (-10.6,10.6):
    for y in (-31,-21,-11):box('Lobby timber column',wood,x,y,5.45,.58,.58,9.9)
for x in (-8.65,-5.75,-2.85,0,2.85,5.75,8.65):
    if abs(x)>5:box('Atrium lower clear glazing',clear,x,-33.02,4.25,2.76,.024,7.7)
    box('Atrium upper clear glazing',clear,x,-33.02,9.05,2.76,.024,2.65)
    box('Atrium vertical metal frame',metal,x-1.44,-33.16,5.8,.082,.26,10.5)
for z in (.65,8.0,10.36):box('Atrium transom',metal,0,-33.18,z,21.8,.25,.12)
for x in (-3.9,-1.3,1.3,3.9):
    box('Central entrance glass door',clear,x,-33.30,2.41,2.47,.028,4.0)
    for dx in (-1.2,1.2):box('Entrance door mullions',metal,x+dx,-33.40,2.42,.08,.14,4.07)
    box('Door pull',dark,x+.9,-33.47,1.65,.06,.14,.86)
box('Entrance laminated canopy',white,0,-33.05,5.21,16.6,1.9,.40)
for x in (-6,-3,0,3,6):box('Entrance recessed linear lighting',light,x,-33.20,4.98,.09,1.55,.03)
box('Entrance canopy front fascia',wood,0,-33.98,5.21,16.3,.08,.28)
box('Lobby reception wood',wood,2,-15,1.10,5.9,1.4,1.20);box('Lobby reception limestone top',concrete,2,-15,1.77,6.1,1.56,.14)
for x in (-7,7):
    box('Lobby visitor bench',wood,x,-15.9,.86,3.0,.92,.27)
    box('Bench backrest',wood,x,-15.48,1.3,3.0,.13,.7)
    box('Lobby bench legs',dark,x,-15.9,.51,2.65,.64,.22)
for x in (-9,-6,-3,0,3,6,9):box('Atrium suspended ceiling lighting',light,x,-20,10.39,.15,19,.035)
# Broad floorplates stepped into genuine terraces, not a skinny glass skyscraper.
start=11.25;fh=4.92
def floors(cx,cy,w,d,lo,hi):
    for f in range(lo,hi):
        z=start+f*fh
        box('Core floor volume',dark,cx,cy,z+fh/2,w-.34,d-.34,fh)
        box('Projecting balcony white slab',white,cx,cy,z+.26,w+1.35,d+1.35,.48)
        box('Timber soffit band',wood,cx,cy,z+.05,w+.88,d+.88,.19)
        nx=int(w/3.2);ny=int(d/3.2)
        for i in range(nx):
            x=cx-w/2+(i+.5)*w/nx
            for side in (-1,1):
                box('Recessed office glazing',glass[(i+f)%4],x,cy+side*(d/2-.035),z+2.65,w/nx-.22,.12,4.04)
                box('Office facade framing',metal,x-w/nx/2,cy+side*(d/2+.07),z+2.65,.08,.27,4.57)
        for j in range(ny):
            y=cy-d/2+(j+.5)*d/ny
            for side in (-1,1):
                box('Recessed side glazing',glass[(j+f+1)%4],cx+side*(w/2-.035),y,z+2.65,.12,d/ny-.22,4.04)
                box('Side window framing',metal,cx+side*(w/2+.07),y-d/ny/2,z+2.65,.27,.08,4.57)
        # Exterior front balconies have alternating planters; physically separate from facade.
        for x in (cx-w*.35,cx+w*.35):
            box('Cantilever shallow planter',white,x,cy-d/2-.47,z+.57,4.0,.52,.56)
            for k in range(7):bush(x-1.65+k*.55,cy-d/2-.47,z+.93,.24)
floors(0,4,60,54,0,4)
floors(0,7,51,45,4,7)
floors(0,10,39,34,7,10)
# Terraced usable planted decks and balustrades on the broad setbacks.
for w,d,cy,f in [(60,54,4,4),(51,45,7,7)]:
    z=start+f*fh
    box('Terrace walking deck',paver,0,cy,z+.2,w+.8,d+.8,.36)
    for side in (-1,1):
        box('Terrace parapet rail',white,0,cy+side*(d/2+.38),z+.77,w+.8,.18,.9)
        for k in range(int(w/4.5)):
            x=-w/2+2.35+k*4.5
            box('Large landscaped terrace planter',white,x,cy+side*(d/2-1.35),z+.62,3.7,1.25,1.0)
            for i in range(6):bush(x-1.4+.56*i,cy+side*(d/2-1.35),z+1.19,.33)
    for side in (-1,1):box('Side terrace parapet',white,side*(w/2+.38),cy,z+.77,.18,d+.8,.9)
# Original rooftop PV canopy: tilted modular panels on real steel supports (not a copied roof).
roofz=start+10*fh+.2
box('Rooftop slab and technical deck',white,0,10,roofz,40,35,.40)
box('Rooftop service block',dark,11,19,61.5,9,5,1.9)
for i in range(14):box('Service enclosure ventilation slit',metal,7.4+i*.55,16.44,61.51,.045,.12,1.61)
for x in (-17,-9,0,9,17):
    for y in (-4,4,13,22):
        box('Solar canopy columns',metal,x,y,62.0,.25,.25,2.6)
for x in (-17,-9,0,9,17):beam('Solar canopy supporting truss',dark,(x,-5,63.0),(x,24,63.8),.20,.29)
for i in range(18):
    for j in range(14):
        x=-16.75+i*1.97;y=-4.3+j*2.03
        z=63.05+(y+4.3)*.027
        box('PV metal panel frame',metal,x,y,z,1.9,1.96,.075,angle=.027)
        box('PV silicon surface',solar if (i+j)%5 else solar_alt,x,y,z+.046,1.78,1.84,.025,angle=.027)
        for off in (0,):box('PV slender busbar',metal,x+off,y,z+.061,.011,1.83,.008,angle=.027)
# Landscaped low courtyard and entry planters within canonical bounds.
for side in (-1,1):
    for x in (side*12.8,side*20.5,side*28):
        box('Street level planter',concrete,x,-30.6,.81,4.2,2.6,1.12)
        box('Planter soil',soil,x,-30.6,1.38,3.96,2.35,.045)
        for j in range(7):bush(x-1.65+j*.55,-30.6,1.49,.32)
# Emit efficient grouped mesh assets with tiled PBR UVs.
for (label,key),(m,part) in parts.items():
    me=b.data.meshes.new(label);part.to_mesh(me);part.free();me.update();uv=me.uv_layers.new(name='Metric UV')
    for poly in me.polygons:
        axis=max(range(3),key=lambda i:abs(poly.normal[i]))
        for li in poly.loop_indices:
            v=me.vertices[me.loops[li].vertex_index].co;uv.data[li].uv=(v[1 if axis==0 else 0]/3,v[1 if axis==2 else 2]/3)
    o=b.data.objects.new(label+' | '+m.name,me);asset.objects.link(o);me.materials.append(m)
def text(label,body,pos,size):
    c=b.data.curves.new(label,'FONT');c.body=body;c.size=size;c.align_x='CENTER';c.align_y='CENTER';c.extrude=.013
    o=b.data.objects.new(label,c);asset.objects.link(o);o.location=pos;o.rotation_euler=(math.pi/2,0,0);c.materials.append(white)
    b.ops.object.select_all(action='DESELECT');o.select_set(True);b.context.view_layer.objects.active=o;b.ops.object.convert(target='MESH')
text('Campus entrance signage','TECH INNOVATION CAMPUS',(0,-34.03,5.22),.52)
b.ops.object.select_all(action='DESELECT')
for o in asset.objects:o.select_set(True)
dest=root/'public/models/blender/locations/tech-campus-realism-v2.glb';b.ops.export_scene.gltf(filepath=str(dest),use_selection=True,export_format='GLB',export_apply=True,export_image_format='JPEG',export_jpeg_quality=80)
objs=[o for o in asset.objects if o.type=='MESH'];tri=0;pts=[]
for o in objs:o.data.calc_loop_triangles();tri+=len(o.data.loop_triangles);pts.extend(o.matrix_world@Vector(v) for v in o.bound_box)
mi=[min(p[i] for p in pts) for i in range(3)];ma=[max(p[i] for p in pts) for i in range(3)]
b.ops.mesh.primitive_plane_add(size=400,location=(0,0,-.02));b.context.object.name='Preview context';b.context.object.data.materials.append(paver)
sc.world=b.data.worlds.new('Daylight');sc.world.use_nodes=True;p=sc.world.node_tree.nodes.get('Background');p.inputs['Color'].default_value=(.65,.77,.92,1);p.inputs['Strength'].default_value=.73
b.ops.object.light_add(type='SUN');sun=b.context.object;sun.rotation_euler=(.68,-.55,-.6);sun.data.energy=3.4;sun.data.angle=.05
b.ops.object.camera_add(location=(88,-120,102));cam=b.context.object;sc.camera=cam;cam.rotation_euler=(Vector((0,2,29))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.lens=32
sc.render.engine='CYCLES';sc.cycles.samples=10;sc.cycles.use_denoising=True;sc.render.resolution_x=960;sc.render.resolution_y=900;sc.render.resolution_percentage=100
b.ops.file.pack_all();b.context.preferences.filepaths.save_version=0;b.ops.wm.save_as_mainfile(filepath=str(out/'005_tech_campus_realism_v2.blend'))
sc.render.filepath=str(out/'tower_overview.png');b.ops.render.render(write_still=True)
cam.location=(9,-70,1.8);cam.rotation_euler=(Vector((0,-25,7.5))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.lens=26;sc.render.resolution_x=960;sc.render.resolution_y=540;sc.render.filepath=str(out/'street_entrance.png');b.ops.render.render(write_still=True)
report={'id':'tech-campus','references':['https://big.dk/projects/google-bay-view-3070','https://big.dk/projects/google-gradient-canopy-16167','https://rexgu9911.github.io/shanghai-city-guide/'],'sourceUsage':'Original terraced sustainable campus and rectangular modular PV roof, inspired by photo research, no copied imagery. Existing CC0 texture provenance preserved.','meshObjects':len(objs),'triangles':tri,'blenderBounds':[mi,ma],'runtimeDims':[ma[0]-mi[0],ma[2]-mi[2],ma[1]-mi[1]],'glb':str(dest.relative_to(root)),'runtimeStatus':'candidate, not integrated'}
(out/'report.json').write_text(json.dumps(report,indent=2));print('TECH_CAMPUS_REALISM',json.dumps(report))

