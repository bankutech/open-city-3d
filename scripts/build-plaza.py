"""Run from repository root with blender -b -P scripts/build-plaza.py. Units are metres."""
import bpy as b, bmesh, random, math
from pathlib import Path
from mathutils import Matrix, Vector
root=Path.cwd()
out=root/'blender-assets/plaza'
out.mkdir(exist_ok=True)
tiles=root/'public/models/blender/plaza'
tiles.mkdir(exist_ok=True)
b.ops.wm.read_factory_settings(use_empty=True)
s=b.context.scene
with b.data.libraries.load(str(root/'blender-assets/models/001_developer_dream_house.blend')) as (src,dst):
    dst.objects=[n for n in src.objects if n.startswith('Hero_')]
assert dst.objects
for o in dst.objects:
    s.collection.objects.link(o)
    o.matrix_world=Matrix.Translation((0,0,.349248)) @ Matrix.Diagonal((.7561,.94,.4664,1)) @ o.matrix_world
def mat(name,c,r=.65,m=0,tex=None,light=0):
    a=b.data.materials.new(name)
    a.use_nodes=True
    t=a.node_tree
    p=t.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value=(*c,1)
    p.inputs['Roughness'].default_value=r
    p.inputs['Metallic'].default_value=m
    if light:
        p.inputs['Emission Color'].default_value=(*c,1)
        p.inputs['Emission Strength'].default_value=light
    if tex:
        for i,(suffix,key) in enumerate([('diffuse','Base Color'),('rough','Roughness'),('nor_gl','Normal')]):
            n=t.nodes.new('ShaderNodeTexImage')
            n.location=(-900,-340*i)
            n.image=b.data.images.load(str(root/f'blender-assets/textures/{tex}_{suffix}.jpg'))
            if n.image.size[0]>1024:n.image.scale(1024,1024)
            if i:n.image.colorspace_settings.name='Non-Color'
            if i==2:
                normal=t.nodes.new('ShaderNodeNormalMap')
                normal.location=(-500,-600)
                normal.inputs['Strength'].default_value=.43
                t.links.new(n.outputs[0],normal.inputs['Color'])
                n=normal
            t.links.new(n.outputs[0],p.inputs[key])
    return a
stone=mat('Honed stone',(.6,.51,.4),tex='brushed_concrete')
brass=mat('Satin bronze',(.55,.29,.09),.31,.76)
steel=mat('Blackened steel',(.031,.038,.042),.35,.54)
glass=mat('Solar glazing',(.046,.124,.17),.17,.52)
oak=mat('Cedar',(.32,.119,.042))
lamp=mat('Amber LED',(1,.62,.27),light=4)
parts={}
def mesh(label,material):
    return parts.setdefault((label,material),bmesh.new()) if (label,material) not in parts else parts[label,material]
def box(label,a,x,z,h,w,d,y):
    bm=mesh(label,a)
    bmesh.ops.create_cube(bm,size=1,matrix=Matrix.Translation((x,-z,h)) @ Matrix.Diagonal((w,d,y,1)))
def flush(tile):
    coll=b.data.collections.new(tile)
    s.collection.children.link(coll)
    for (label,a),bm in parts.items():
        data=b.data.meshes.new(label)
        bm.to_mesh(data)
        bm.free()
        if label in ('Laurel','Distant crowns'):
            for polygon in data.polygons:polygon.use_smooth=True
        uv=data.uv_layers.new()
        for f in data.polygons:
            axis=max(range(3),key=lambda i:abs(f.normal[i]))
            for i in f.loop_indices:
                v=data.vertices[data.loops[i].vertex_index].co
                uv.data[i].uv=(v[1 if axis==0 else 0]/3,v[1 if axis==2 else 2]/3)
        o=b.data.objects.new(label+' '+a.name,data)
        coll.objects.link(o)
        data.materials.append(a)
    parts.clear()
    return coll
def export(coll):
    b.ops.object.select_all(action='DESELECT')
    for o in coll.objects:o.select_set(True)
    b.ops.export_scene.gltf(filepath=str(tiles/(coll.name+'.glb')),use_selection=True,export_format='GLB',export_apply=True,export_image_format="JPEG",export_jpeg_quality=74)
s.world=b.data.worlds.new('Plaza daylight')
s.world.use_nodes=True
s.world.node_tree.nodes['Background'].inputs[0].default_value=(.63,.78,1,1)
b.ops.object.light_add(type='SUN',location=(0,-50,50))
sun=b.context.object
sun.rotation_euler=(.86,-.53,-.25)
sun.data.energy=4
sun.data.angle=.045
b.ops.object.camera_add(location=(-12,-55,1.72))
cam=s.camera=b.context.object
cam.rotation_euler=(Vector((1,-30,4.6))-cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.lens=25
s.render.engine='CYCLES'
s.cycles.samples=5
s.cycles.use_denoising=True
s.render.resolution_x=960
s.render.resolution_y=540
s.render.resolution_percentage=100
def render(name):
    s.render.filepath=str(out/(name+'.png'))
    b.ops.render.render(write_still=True)
road=mat('Street',(.1,.1,.1),tex='clean_asphalt')
walk=mat('Pavers',(.5,.5,.5),tex='pavement_03')
paint=mat('Lane paint',(.8,.77,.65))
box('Boulevard',road,0,60,-.1,160,15,.2)
box('Promenade',walk,0,26,.098,160,52,.196)
for i in range(-60,60):
    box('Kerb',stone,i*1.25,52.25,.1,1.24,.5,.2)
    if i%5==0:box('Lane',paint,i*1.25,56.25,.004,3,.16,.008)
    if i%12==0:
        for j in range(14):box('Drain',steel,i*1.25+j*.07,52.72,.005,.044,.34,.01)
export(flush('boulevard'))
render('before')
import json
colliders=[]
def solid(x,z,w,d,h):
    colliders.append(dict(id='plaza-'+str(len(colliders)),minX=x-w/2,maxX=x+w/2,minZ=z-d/2,maxZ=z+d/2,maxY=h,blocksCamera=h>4))
rng=random.Random(43)
leaf=[mat('Laurel '+str(i),c) for i,c in enumerate([(.033,.112,.026),(.107,.235,.051),(.194,.32,.072)])]
def tree(x,z):
    bm=mesh('Trunks',oak)
    for i in range(9):
        angle=2.4*i
        v=Vector((x,-z,.84 if not i else 2+i*.14))
        end=Vector((x,-z,4.65)) if not i else Vector((x+1.3*math.cos(angle),-z+1.3*math.sin(angle),4+rng.random()*1.7))
        axis=end-v
        bmesh.ops.create_cone(bm,cap_ends=True,segments=9,radius1=.14 if not i else .062,radius2=.04,depth=axis.length,matrix=Matrix.Translation((end+v)/2) @ axis.to_track_quat('Z','Y').to_matrix().to_4x4())
        for j in range(32):
            pos=end+Vector([rng.uniform(-.85,.85) for k in range(3)])
            a=leaf[rng.choice([0,0,1,1,2]) if pos.z>4.65 else 0]
            bmesh.ops.create_icosphere(mesh('Laurel',a),subdivisions=1,radius=rng.uniform(.12,.29),matrix=Matrix.Translation(pos) @ Matrix.Diagonal((1,1,.67,1)))
            for k in range(12):
                centre=pos+Vector([rng.uniform(-.32,.32) for _ in range(3)])
                direction=Vector((rng.uniform(-1,1),rng.uniform(-1,1),rng.uniform(-.6,.6))).normalized()*.17
                across=Vector((-direction.y,direction.x,.04))*.52
                foliage=mesh('Leaf sprays',rng.choice(leaf))
                foliage.faces.new([foliage.verts.new(centre+delta) for delta in (direction,across,-direction,-across)])
for side in [-1,1]:
    for i in range(6):
        x=side*(4.1+5*i)
        solid(x,31,1,2,7)
        box('Reveal',steel,x,31,3.65,.95,1.98,6.9)
        for j in range(9):
            box('Ashlar',stone,x,31, .59+j*.76,1,2,.741)
        box('Plinth',steel,x,31,.39,1.08,2.08,.38)
        if i==5:continue
        x+=side*2.5
        box('Bay',glass,x,30.19,3.6,4.1,.2,6.8)
        for k in range(5):
            box('Mullions',steel,x+k-2,30.44,3.62,.092,.36,6.84)
            box('Caps',brass,x+k-2,30.64,3.62,.051,.05,6.84)
        for h in [.42,2.86,4.22,6.85]:
            box('Transoms',steel,x,30.52,h,4.08,.26,.15)
        for j in range(8):
            box('Brise soleil',oak,x+side*(.47+j*.19),30.91,3.65,.084,.67,6.43)
        box('Lintel',steel,x,31.16,4,4.12,1.88,.4)
        box('Wash',lamp,x,31.68,3.79,3.8,.055,.04)
        for j in range(6):
            box('Head grille',brass,x,31.52,6.39+j*.105,4,.14,.044)
    box('Parapet',stone,side*17,31,7.64,26,2,.94)
    box('Cap',brass,side*17,31,8.14,26.2,2.25,.09)
    for i in range(3):
        x=side*(21+i*2.6)
        box('Plant enclosure',steel,x,27,8.48,2.4,3,1.82)
        for j in range(9):box('Vent',brass,x,28.58,7.9+j*.15,2.29,.21,.05)
    for x in [side*10,side*24]:
        z=36.7
        solid(x,z,4,2.2,1)
        box('Planter',stone,x,z,.64,4,2.2,.88)
        box('Soil',steel,x,z,1.09,3.7,1.9,.03)
        tree(x,z)
        for j in range(5):box('Seat',oak,x,z+1.16+j*.102,.71,4,.089,.107)
        for dx in [-1.6,1.6]:box('Bracket',steel,x+dx,z+1.3,.45,.12,.54,.51)
        solid(x,z+1.35,4,.5,.78)
box('Porte cochere',steel,0,32.85,4.73,12,7.7,.61)
for h in [4.46,4.98]:box('Fascia',brass,0,32.86,h,12.1,7.79,.066)
for j in range(60):
    box('Soffit',lamp if j in [8,22,37,51] else oak,-5.9+.2*j,32.85,4.371,.135,7.62,.1)
for x in [-4.8,4.8]:
    box('Post',brass,x,35.8,2.31,.32,.32,4.22)
    solid(x,35.8,.32,.32,4.42)
for x in [-3,-1,1,3]:
    box('Lobby doors',glass,x,30.1,2.31,1.98,.11,4.22)
    for dx in [-.96,.96]:box('Door frames',steel,x+dx,30.24,2.31,.07,.22,4.22)
    box('Pulls',brass,x-math.copysign(.77,x),30.48,1.6,.06,.09,1.42)
arcade=flush('arcade')
b.ops.object.text_add(location=(0,-36.74,4.73),rotation=(math.pi/2,0,0))
sign=b.context.object
sign.name='Dream House channel letters'
sign.data.body='D R E A M   H O U S E'
sign.data.align_x=sign.data.align_y='CENTER'
sign.data.size=.5
sign.data.extrude=.024
sign.data.materials.append(lamp)
b.ops.object.convert(target='MESH')
s.collection.objects.unlink(sign)
arcade.objects.link(sign)
for obj in arcade.objects:
    if obj.name.startswith('Leaf sprays'):
        obj.data.materials[0].use_backface_culling=False
export(arcade)
for x in [-24,-10,10,24]:
    bmesh.ops.create_icosphere(mesh('Distant crowns',leaf[0]),subdivisions=2,radius=2.14,matrix=Matrix.Translation((x,-36.7,4.88)))
mid=flush('Distance proxies')
for obj in mid.objects:obj.select_set(True)
for obj in arcade.objects:
    obj.select_set(obj.name.startswith(('Bay ','Porte ','Parapet ','Reveal ','Post ','Lintel ','Planter ','Trunks ')))
b.ops.export_scene.gltf(filepath=str(tiles/'arcade-mid.glb'),use_selection=True,export_image_format='NONE')
(root/'src/world/plazaCollision.json').write_text(json.dumps(colliders,indent=2)+'\n')
mid.hide_render=True
mid.hide_viewport=True
b.ops.file.pack_all()
b.context.preferences.filepaths.save_version=0
b.ops.wm.save_as_mainfile(filepath=str(out/'DreamHouse.blend'))
render('after')
