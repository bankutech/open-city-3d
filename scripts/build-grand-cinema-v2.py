"""FreeCity 007: original Art Deco cinema palace; reference photos used only as architectural inspiration."""
import bpy as b,bmesh,math,random,json
from pathlib import Path
from mathutils import Matrix,Vector
root=Path.cwd();out=root/'blender-assets/realism-v2/grand-cinema';out.mkdir(parents=True,exist_ok=True)
b.ops.wm.read_factory_settings(use_empty=True);sc=b.context.scene;asset=b.data.collections.new('Grand Cinema | Art Deco picture palace');sc.collection.children.link(asset)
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
cream=mat('Ivory cast stone',(.64,.57,.42),.66)
stone=mat('Textured champagne masonry',(.57,.48,.35),tex='brushed_concrete')
gold=mat('Brushed antique brass',(.63,.40,.13),.29,.73)
dark=mat('Black marble plinth',(.025,.026,.031),.30,.23)
burgundy=mat('Oxblood glazed enamel',(.27,.022,.038),.36,.27)
glass=mat('Bronze tinted deco glazing',(.145,.20,.20),.18,.41)
clear=mat('Cinema foyer glass',(.24,.31,.31),.15,.05,a=.27)
bulb=mat('Warm glass marquee bulb',(.98,.71,.29),.22,.07,2.6)
ivory=mat('Illuminated ivory sign',(.98,.91,.72),.27,.05,1.4)
roof=mat('Historic dark zinc roof',(.13,.14,.14),.46,.45)
carpet=mat('Burgundy velvet entrance carpet',(.24,.024,.039),.9)
wood=mat('Walnut ticket booth counter',(.26,.10,.041),.47)
ink=mat('Poster dark indigo',(.065,.09,.16),.67)
amber=mat('Poster sunset amber',(.79,.35,.08),.62)
teal=mat('Poster editorial teal',(.045,.34,.35),.61)
paving=mat('Cinema forecourt paving',(.48,.44,.39),tex='pavement_03')
parts={}
def bm(label,m):
    k=(label,m.name)
    if k not in parts:parts[k]=(m,bmesh.new())
    return parts[k][1]
def box(label,m,x,y,z,w,d,h,angle=0):
    bmesh.ops.create_cube(bm(label,m),size=1,matrix=Matrix.Translation((x,y,z))@Matrix.Rotation(angle,4,'Z')@Matrix.Diagonal((w,d,h,1)))
def beam(label,m,a,c,w,d):
    a,c=Vector(a),Vector(c);v=c-a;bmesh.ops.create_cube(bm(label,m),size=1,matrix=Matrix.Translation((a+c)/2)@v.to_track_quat('Z','Y').to_matrix().to_4x4()@Matrix.Diagonal((w,d,v.length,1)))
def prism(label,m,p1,p2):
    mesh=bm(label,m);v=[mesh.verts.new(p) for p in p1+p2];n=len(p1);mesh.faces.new(v[:n][::-1]);mesh.faces.new(v[n:])
    for i in range(n):mesh.faces.new([v[i],v[(i+1)%n],v[(i+1)%n+n],v[i+n]])
def rounded_box(label,m,w,d,k,x,y,lo,hi):
    p=[(-w/2+k,-d/2),(w/2-k,-d/2),(w/2,-d/2+k),(w/2,d/2-k),(w/2-k,d/2),(-w/2+k,d/2),(-w/2,d/2-k),(-w/2,-d/2+k)]
    prism(label,m,[(x+xx,y+yy,lo)for xx,yy in p],[(x+xx,y+yy,hi)for xx,yy in p])
def cone(label,m,x,y,z,r,h):
    bmesh.ops.create_cone(bm(label,m),cap_ends=True,segments=12,radius1=r,radius2=r,depth=h,matrix=Matrix.Translation((x,y,z)))
# Original theatre massing: auditorium block, flanking foyer wings, tall central Deco crown.
rounded_box('Theatre foundation',stone,58,54,1.4,0,0,0,.48)
rounded_box('Auditorium main enclosure',cream,56,35,2.5,0,8,0.5,27.4)
for x in (-19.5,19.5):
    rounded_box('Flanking cinema foyer wing',cream,18.3,30,2,x,-9,.5,22.5)
    box('Wing plinth dark stone',dark,x,-24.25,.9,18.7,.46,1.32)
    box('Wing art deco cornice',gold,x,-24.30,22.25,18.3,.2,.20)
    box('Wing white cornice cap',cream,x,-24.29,22.65,18.7,.43,.49)
    for j in range(4):
        xx=x-6.5+j*4.35
        # Pressed architectural piers and recessed vertical window apertures.
        box('Wing recessed dark panels',dark,xx,-24.10,15.3,3.65,.12,10.9)
        box('Wing bronze cinema glazing',glass,xx,-24.2,16.1,3.28,.11,8.9)
        for dx in (-1.68,1.68):
            box('Stepped stone jamb outer',cream,xx+dx,-24.36,15.5,.21,.31,11.0)
            box('Marquee brass vertical inlay',gold,xx+dx,-24.55,15.5,.044,.12,10.9)
        for zz in (13.0,16.3,19.7):box('Bronze vertical window transoms',gold,xx,-24.51,zz,3.35,.20,.08)
        box('Masonry projecting window sill',stone,xx,-24.51,10.1,3.8,.65,.27)
    for yy in (-18,-10,-2,6,14,22):
        height=21.4 if yy < -9 else 25.7
        vent=19.1 if yy < -9 else 22.0
        box('Auditorium side stone pilasters',stone,math.copysign(28.45,x),yy,1.0+height/2,.46,.56,height)
        box('Side upper ventilation grille',dark,math.copysign(28.56,x),yy,vent,.14,4.8,1.65)
        for n in range(7):box('Side grille brass louvres',gold,math.copysign(28.68,x),yy,vent-.65+n*.20,.10,4.65,.07)
# Stepped central crown, original Deco verticality.
rounded_box('Central cinema tower lower',cream,20,28,2.1,0,-7,11.5,30.1)
rounded_box('Central cinema tower middle setback',cream,15.6,23,1.6,0,-6,30.0,35.0)
rounded_box('Central cinema tower upper setback',cream,11.5,18,1.25,0,-5,34.9,39.2)
rounded_box('Crown small central cap',cream,7.1,12,1.05,0,-5,39.1,41.7)
for width,y,z in [(20,-21,29.98),(15.6,-17.5,34.98),(11.5,-14,39.18),(7.1,-11,41.68)]:
    box('Crown bronze edge',gold,0,y-.08,z,width+.15,.22,.12)
for x in (-8.5,-6.9,-5.2,5.2,6.9,8.5):
    box('Deco tall fluting',stone,x,-21.1,23,.24,.48,13.9)
    box('Deco fine brass strip',gold,x,-21.37,23,.06,.08,13.7)
# Decorative upper crown pilasters and light recesses respect the stepped roof heights.
for ww,yy,lo,hi in [(15.6,-17.5,30.05,34.9),(11.5,-14,35.05,39.08),(7.1,-11,39.25,41.58)]:
    for factor in (-.39,-.20,.20,.39):
        xx=ww*factor
        box('Crown recessed vertical stone rib',stone,xx,yy-.06,(lo+hi)/2,.22,.22,hi-lo-.1)
        box('Crown brass inlay',gold,xx,yy-.19,(lo+hi)/2,.053,.08,hi-lo-.18)
# Narrow central lit vertical cinema sign, independent original typography.
box('Central vertical surname panel',burgundy,0,-21.40,24.0,4.90,.60,19.4)
for x in (-2.42,2.42):box('Vertical sign brass border',gold,x,-21.74,24.0,.09,.13,19.35)
# Geometric Art Deco relief, not copied ornament.
for x in (-8,-5.4,5.4,8):
    for j in range(3):
        z=24.0+j*1.21
        beam('Original carved chevron',gold,(x-1.0,-21.51,z),(x,-21.51,z+.62),.07,.13)
        beam('Original carved chevron',gold,(x,-21.51,z+.62),(x+1.0,-21.51,z),.07,.13)
# Actual central foyer visible through glass: front opening/door and reception.
box('Lobby marble floor',paving,0,-17,.52,18.2,19.6,.12)
box('Red aisle runner',carpet,0,-18,.60,5.3,17.6,.045)
box('Lobby rear dark walnut',wood,0,-7,5.3,18.2,.22,8.8)
box('Foyer ceiling plaster',cream,0,-17,10.56,18.2,19.5,.42)
for x in (-8.7,8.7):
    for y in (-26,-20,-14,-8):
        box('Art deco foyer square pier',stone,x,y,5.6,.63,.63,10.0)
        box('Pier gold base band',gold,x,y,1.23,.66,.66,.18)
for x in (-6.6,-3.3,0,3.3,6.6):
    if abs(x)>5.8:box('Foyer clear storefront panels',clear,x,-26.75,4.4,3.15,.03,7.4)
    box('Foyer clear upper fanlight',clear,x,-26.75,9.04,3.15,.03,2.2)
    box('Foyer tall bronze mullion',gold,x-1.60,-26.85,5.5,.11,.25,10.2)
for z in (.75,7.9,10.25):box('Foyer horizontal brass transom',gold,0,-26.86,z,17,.25,.13)
for x in (-4.05,-1.35,1.35,4.05):
    box('Cinema brass entry clear doors',clear,x,-26.92,2.38,2.58,.035,4.0)
    for dx in (-1.29,1.29):box('Cinema door rail',gold,x+dx,-27.0,2.37,.09,.15,4.10)
    box('Cinema door long handle',gold,x+.95,-27.09,1.67,.068,.14,.92)
    box('Cinema brass kick plate',gold,x,-27.0,.83,2.48,.09,.32)
for x in (-5.8,5.8):
    box('Ticket counter dark wood',wood,x,-13,1.22,3.6,1.35,1.32)
    box('Counter gold trim',gold,x,-13.68,1.84,3.66,.06,.16)
    box('Counter stone top',stone,x,-13,1.96,3.80,1.55,.15)
for x in (-7,-3.5,0,3.5,7):
    box('Foyer ceiling luminous strips',bulb,x,-17,10.28,.16,17.8,.035)
# Chamfered projecting marquee with real metal fascia, channels and individually modeled bulbs.
rounded_box('Marquee cantilever bronze deck',dark,24.5,4.50,1.15,0,-25.65,4.78,5.30)
rounded_box('Marquee burgundy face',burgundy,24.68,4.58,1.15,0,-25.65,5.06,5.95)
rounded_box('Marquee gold bottom trim',gold,24.85,4.65,1.12,0,-25.65,4.91,5.06)
rounded_box('Marquee gold top trim',gold,24.85,4.65,1.12,0,-25.65,5.95,6.08)
for x in [-11+i*.44 for i in range(51)]:
    cone('Individual warm marquee bulbs',bulb,x,-27.57,4.70,.08,.11)
for y in (-26.8,-25.65,-24.5):
    for x in [-10.5+i*1.50 for i in range(15)]:cone('Canopy underside lamps',bulb,x,y,4.71,.055,.055)
# Original abstract poster cases, no film/logo imagery.
for x,poster in [(-14.4,ink),(-11.2,teal),(11.2,amber),(14.4,ink)]:
    box('Poster case dark base',dark,x,-24.55,4.7,2.85,.31,4.54)
    box('Poster case original backdrop',poster,x,-24.75,4.7,2.53,.09,4.18)
    for dx in (-1.30,1.30):box('Poster case gold vertical frame',gold,x+dx,-24.84,4.7,.095,.11,4.30)
    for z in (2.52,6.87):box('Poster case gold horizontal frame',gold,x,-24.84,z,2.7,.11,.09)
    box('Original poster geometric element',amber if poster==ink else ink,x,-24.82,5.25,1.25,.025,1.65,angle=.0)
    box('Original poster bottom rule',ivory,x,-24.84,3.24,1.64,.025,.055)
# Backstage service loading and projection ventilation.
for x in (-12,12):
    box('Rear fire exit surround',dark,x,25.51,2.03,2.55,.22,3.52)
    box('Rear emergency door',burgundy,x,25.65,2.04,2.2,.10,3.3)
    box('Door push bar',gold,x,25.73,1.42,1.60,.065,.09)
    box('Rear roof mechanical unit',roof,x,14,28.37,6.4,4.0,1.6)
    for j in range(12):box('Projection HVAC louvre',dark,x-2.85+j*.52,11.92,28.37,.055,.10,1.4)
# Batched geometry with meter-based UVs.
for (label,key),(m,part) in parts.items():
    me=b.data.meshes.new(label);part.to_mesh(me);part.free();me.update();uv=me.uv_layers.new(name='Metric UV')
    for poly in me.polygons:
        axis=max(range(3),key=lambda i:abs(poly.normal[i]))
        for li in poly.loop_indices:
            v=me.vertices[me.loops[li].vertex_index].co;uv.data[li].uv=(v[1 if axis==0 else 0]/2.6,v[1 if axis==2 else 2]/2.6)
    o=b.data.objects.new(label+' | '+m.name,me);asset.objects.link(o);me.materials.append(m)
def text(label,body,pos,size,m=ivory):
    c=b.data.curves.new(label,'FONT');c.body=body;c.size=size;c.align_x='CENTER';c.align_y='CENTER';c.extrude=.025
    o=b.data.objects.new(label,c);asset.objects.link(o);o.location=pos;o.rotation_euler=(math.pi/2,0,0);c.materials.append(m)
    b.ops.object.select_all(action='DESELECT');o.select_set(True);b.context.view_layer.objects.active=o;b.ops.object.convert(target='MESH')
for i,s in enumerate('CINEMA'):text('Original vertical sign '+str(i),s,(0,-21.79,32.0-i*2.9),2.35)
text('Cinema marquee title','GRAND CINEMA',(0,-27.97,5.55),.76)
text('Cinema upper entrance title','THE PICTURE PALACE',(0,-26.98,10.0),.58)
for x,body in [(-14.4,'MARINA DUSK'),(-11.2,'CITY OF GLASS'),(11.2,'AFTER HOURS'),(14.4,'COASTAL SKY')]:text('Original fictional poster '+body,body,(x,-24.88,2.97),.20)
b.ops.object.select_all(action='DESELECT')
for o in asset.objects:o.select_set(True)
dest=root/'public/models/blender/locations/grand-cinema-realism-v2.glb';b.ops.export_scene.gltf(filepath=str(dest),use_selection=True,export_format='GLB',export_apply=True,export_image_format='JPEG',export_jpeg_quality=80)
objs=[o for o in asset.objects if o.type=='MESH'];tri=0;pts=[]
for o in objs:o.data.calc_loop_triangles();tri+=len(o.data.loop_triangles);pts.extend(o.matrix_world@Vector(v) for v in o.bound_box)
mi=[min(p[i] for p in pts) for i in range(3)];ma=[max(p[i] for p in pts) for i in range(3)]
b.ops.mesh.primitive_plane_add(size=380,location=(0,0,-.02));b.context.object.name='Preview context only';b.context.object.data.materials.append(paving)
sc.world=b.data.worlds.new('Warm late afternoon');sc.world.use_nodes=True;bg=sc.world.node_tree.nodes.get('Background');bg.inputs['Color'].default_value=(.64,.74,.9,1);bg.inputs['Strength'].default_value=.65
b.ops.object.light_add(type='SUN');sun=b.context.object;sun.rotation_euler=(.77,-.59,-.6);sun.data.energy=2.9;sun.data.angle=.05
b.ops.object.camera_add(location=(62,-96,35));cam=b.context.object;sc.camera=cam;cam.rotation_euler=(Vector((0,0,20))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.lens=32
sc.render.engine='CYCLES';sc.cycles.samples=12;sc.cycles.use_denoising=True;sc.render.resolution_x=960;sc.render.resolution_y=850;sc.render.resolution_percentage=100
b.ops.file.pack_all();b.context.preferences.filepaths.save_version=0;b.ops.wm.save_as_mainfile(filepath=str(out/'007_grand_cinema_realism_v2.blend'))
sc.render.filepath=str(out/'tower_overview.png');b.ops.render.render(write_still=True)
cam.location=(10,-60,1.8);cam.rotation_euler=(Vector((0,-22,10))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.lens=25
sc.render.resolution_x=960;sc.render.resolution_y=540;sc.render.filepath=str(out/'street_entrance.png');b.ops.render.render(write_still=True)
# Dusk cinema atmosphere to verify real emissive modeled bulbs.
bg.inputs['Color'].default_value=(.29,.36,.56,1);bg.inputs['Strength'].default_value=.32;sun.data.energy=.85;sun.rotation_euler=(1.2,-.35,-.5)
sc.render.filepath=str(out/'street_dusk.png');b.ops.render.render(write_still=True)
report={'id':'grand-cinema','references':['https://historicengland.org.uk/listing/the-list/list-entry/1254263','https://historicengland.org.uk/listing/the-list/list-entry/1259501','https://historicengland.org.uk/images-books/photos/item/NWC01/01/1396','https://rexgu9911.github.io/shanghai-city-guide/'],'sourceUsage':'Original Art Deco geometry, original abstract posters and fictional poster text; reference architecture photos inspiration only, CC0 repo textures.','meshObjects':len(objs),'triangles':tri,'blenderBounds':[mi,ma],'runtimeDims':[ma[0]-mi[0],ma[2]-mi[2],ma[1]-mi[1]],'glb':str(dest.relative_to(root)),'runtimeStatus':'candidate, not integrated'}
(out/'report.json').write_text(json.dumps(report,indent=2));print('GRAND_CINEMA_REALISM',json.dumps(report))

