"""Dream House individual realism pass. Preserves original file; exports new candidate."""
import bpy as b, bmesh, math, json
from pathlib import Path
from mathutils import Matrix, Vector
root=Path.cwd()
src=root/'blender-assets/plaza/DreamHouse.blend'
folder=root/'blender-assets/plaza/realism-v2'
folder.mkdir(exist_ok=True)
b.ops.wm.open_mainfile(filepath=str(src))
scene=b.context.scene
arcade=b.data.collections['arcade']
detail=b.data.collections.new('Dream House - crafted architectural detail')
scene.collection.children.link(detail)
def material(name,c,rough=.65,metal=0,emission=0):
    m=b.data.materials.new(name);m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value=(*c,1)
    p.inputs['Roughness'].default_value=rough
    p.inputs['Metallic'].default_value=metal
    if emission:
        p.inputs['Emission Color'].default_value=(*c,1)
        p.inputs['Emission Strength'].default_value=emission
    return m
dark=material('DH anodised bronze dark',(.105,.073,.038),.36,.64)
gold=material('DH brushed champagne bronze',(.64,.44,.22),.38,.71)
seam=material('DH stone joint',(.063,.056,.05),.87)
light=material('DH diffused warm LED',(.95,.73,.44),.28,.05,2)
rubber=material('DH vestibule rubber mat',(.027,.026,.023),.85)
white=material('DH porcelain wayfinding',(.75,.72,.62),.4,.1)
bm={}
def mesh(label,mat):
    if (label,mat.name) not in bm:bm[label,mat.name]=(mat,bmesh.new())
    return bm[label,mat.name][1]
def box(label,mat,x,y,z,w,d,h):
    bmesh.ops.create_cube(mesh(label,mat),size=1,matrix=Matrix.Translation((x,y,z))@Matrix.Diagonal((w,d,h,1)))
def cyl(label,mat,x,y,z,r,h):
    bmesh.ops.create_cone(mesh(label,mat),cap_ends=True,segments=16,radius1=r,radius2=r,depth=h,matrix=Matrix.Translation((x,y,z)))
# Recessed threshold mat and flush bronze edge bands; unobstructed pedestrian route.
box('Threshold drainage mat',rubber,0,-31.21,.205,7.8,1.58,.011)
for i in range(54):
    x=-3.81+.144*i
    box('Threshold bronze grooves',dark,x,-31.21,.213,.032,1.49,.004)
for x in (-3.98,3.98):
    box('Threshold edge',gold,x,-31.21,.209,.055,1.63,.012)
# Inlaid approach path in the existing paved courtyard. Keep all geometry flush.
for x in (-3.6,3.6):
    box('Approach bronze edge',gold,x,-43,.208,.043,17,.008)
    box('Approach stone joint',seam,x+.10,-43,.207,.027,17,.008)
for y in (-35.3,-38.2,-41.1,-44.0,-46.9,-49.8):
    box('Approach panel joint',seam,0,y,.207,7.16,.025,.008)
for x in (-3.42,3.42):
    for y in (-36.7,-40,-43.3,-46.6,-49.9):
        cyl('Flush marker ring',dark,x,y,.214,.085,.016)
        cyl('Flush approach lighting',light,x,y,.224,.049,.009)
# Recessed canopy downlights and bronze fitting rings.
for x in (-4.1,-2.05,0,2.05,4.1):
    for y in (-32.1,-35.35):
        cyl('Downlight metal fitting',dark,x,y,4.312,.105,.072)
        cyl('Downlight diffuse lens',light,x,y,4.267,.069,.016)
# Screened entry signage on existing posts; no new obstacle geometry.
for x in (-4.8,4.8):
    box('Arrival plaque',dark,x,-36.0,2.12,.29,.035,.68)
    box('Arrival plaque accent',gold,x,-36.023,2.43,.24,.012,.018)
# Narrow trim at entrance, independent of glazing.
for x in (-3.96,3.96):
    box('Entry frame stone reveal',dark,x,-30.35,2.32,.108,.19,4.21)
    box('Entry frame brass cap',gold,x,-30.47,2.32,.043,.025,4.21)
# Planter edges and warm recessed base lighting: follows existing collider extents.
for x in (-24,-10,10,24):
    for dx in (-1.8,1.8):
        box('Planter bronze corner',gold,x+dx,-37.814,.93,.025,.035,.22)
    box('Planter base fascia',dark,x,-37.814,.25,3.99,.055,.082)
    box('Planter base line light',light,x,-37.851,.30,3.8,.012,.009)
for (label,key),(mat,data_bm) in bm.items():
    data=b.data.meshes.new(label);data_bm.to_mesh(data);data_bm.free()
    obj=b.data.objects.new(label,data);detail.objects.link(obj);data.materials.append(mat)
def text(label,body,pos,size):
    cu=b.data.curves.new(label,'FONT');cu.body=body;cu.size=size;cu.align_x='CENTER';cu.align_y='CENTER';cu.extrude=.001
    o=b.data.objects.new(label,cu);detail.objects.link(o);o.location=pos;o.rotation_euler=(math.pi/2,0,0);cu.materials.append(white)
    b.ops.object.select_all(action='DESELECT');o.select_set(True);b.context.view_layer.objects.active=o;b.ops.object.convert(target='MESH')
text('West arrival label','LOBBY',(-4.8,-36.035,2.18),.059)
text('East arrival label','ENTRY',(4.8,-36.035,2.18),.059)
# Export only the existing near arcade plus new meshes; clean independent candidate.
b.ops.object.select_all(action='DESELECT')
for o in list(arcade.objects)+list(detail.objects):
    if o.type=='MESH':o.select_set(True)
out=root/'public/models/blender/plaza/arcade-realism-v2.glb'
b.ops.export_scene.gltf(filepath=str(out),use_selection=True,export_format='GLB',export_apply=True,export_image_format='JPEG',export_jpeg_quality=74)
b.ops.file.pack_all()
b.context.preferences.filepaths.save_version=0
b.ops.wm.save_as_mainfile(filepath=str(folder/'DreamHouse_realism_v2.blend'))
# Independent render at baseline camera. More samples than the prior preview.
scene.cycles.samples=12
scene.cycles.use_denoising=True
scene.render.resolution_x=960;scene.render.resolution_y=540;scene.render.resolution_percentage=100
scene.render.filepath=str(folder/'street_day.png')
b.ops.render.render(write_still=True)
objects=list(detail.objects)
tri=0
for o in objects:
    if o.type=='MESH':
        o.data.calc_loop_triangles();tri+=len(o.data.loop_triangles)
report={'source':str(src.relative_to(root)),'blend':str((folder/'DreamHouse_realism_v2.blend').relative_to(root)),'glb':str(out.relative_to(root)),'new_mesh_objects':len(objects),'new_triangles':tri,'references':['https://www.som.com/projects/100-mount-street/','https://www.som.com/projects/shanghai-zhenru-china-overseas-center/','https://www.kpf.com/project/one-vanderbilt','https://rexgu9911.github.io/shanghai-city-guide/'],'reference_usage':'Architectural inspiration only; no source photographs copied as texture. Added geometry/materials original; existing CC0 texture provenance in blender-assets/textures/sources.json.','runtime_status':'candidate; pending browser validation'}
(folder/'report.json').write_text(json.dumps(report,indent=2))
print('DREAM_HOUSE_REALISM_V2',json.dumps(report))

