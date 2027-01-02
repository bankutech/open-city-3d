"""Compact region visual-foundation pass: textured PBR, metric UVs, differentiated facades and identity.
Staged output only; not a final realism/gameplay certification. Detailed authored models are preserved.
"""
import bpy as b,bmesh,math,json,sys,time,hashlib,random
from pathlib import Path
from mathutils import Matrix,Vector
root=Path.cwd();plan=json.loads((root/'docs/freecity/compact-masterplan/compact-world-plan.json').read_text())
base=root/'blender-assets/compact-base';out=root/'blender-assets/compact-realism-foundation';out.mkdir(exist_ok=True)
recdir=out/'records';recdir.mkdir(exist_ok=True)
asset=root/'public/models/blender/compact-region/appearance-sites';asset.mkdir(exist_ok=True)
textures=root/'blender-assets/compact-realism-textures'
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
start=int(args[0]) if args else 0;count=int(args[1]) if len(args)>1 else 25
def mat(name,color,rough=.7,metal=0,tex=None):
 m=b.data.materials.get(name)
 if m:return m
 m=b.data.materials.new(name);m.use_nodes=True;m.diffuse_color=(*color,1);n=m.node_tree.nodes;l=m.node_tree.links;p=n.get('Principled BSDF')
 p.inputs['Base Color'].default_value=(*color,1);p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal
 if tex:
  for suffix,input in [('diffuse','Base Color'),('rough','Roughness'),('nor_gl','Normal')]:
   path=textures/f'{tex}_{suffix}.jpg'
   if not path.exists():continue
   im=n.new('ShaderNodeTexImage');im.image=b.data.images.load(str(path),check_existing=True)
   if suffix!='diffuse':im.image.colorspace_settings.name='Non-Color'
   if suffix=='nor_gl':
    nm=n.new('ShaderNodeNormalMap');nm.inputs['Strength'].default_value=.42;l.new(im.outputs['Color'],nm.inputs['Color']);l.new(nm.outputs['Normal'],p.inputs[input])
   else:l.new(im.outputs['Color'],p.inputs[input])
 return m
def uv(o,scale=2.4):
 me=o.data
 layer=me.uv_layers.active or me.uv_layers.new(name='Metric UV')
 for p in me.polygons:
  axis=max(range(3),key=lambda i:abs(p.normal[i]))
  i,j=[a for a in range(3) if a!=axis]
  for li in p.loop_indices:
   q=me.vertices[me.loops[li].vertex_index].co;layer.data[li].uv=(q[i]/scale,q[j]/scale)
def texture_materials(p,f):
 if f in ['industrial','port','transit','fire','parking','service','airport','raceway']:fac='brushed_concrete'
 elif p['city']=='hillcrest':fac='brick_wall_001' if f in ['civic','medical','education','residential'] else 'wood_floor'
 elif f in ['dining','retail']:fac='wood_floor' if p['city']=='harbor' else 'brick_wall_001'
 else:fac='brushed_concrete' if f in ['office','medical','education','entertainment'] else 'brick_wall_001'
 return {'foundation':('pavement_03',0),'floor':('wood_floor' if f in ['residential','office','education','dining','retail','civic','entertainment'] else 'brushed_concrete',0),'wood':('wood_floor',0),'fabric':('fabric_leather_01',0),'steel':('metal_plate',.5),'roof':('metal_plate',.4),'green':('grass_ground',0),'asphalt':('clean_asphalt',0),'facade':(fac,0),'wall':('brushed_concrete',0)}
def add_details(p,rec,col):
 W,D,H=p['w'],p['d'],p['h'];f=rec['family'];w=max(2.2,W-1);d=max(2.3,D-1.3)
 parts={};extra=[]
 mats={'metal':mat('detail_dark_metal',(.09,.13,.15),.46,.65),'stone':mat('detail_stone',(.67,.64,.57),.82,0,'brushed_concrete'),'warm':mat('detail_oak',(.55,.32,.17),.60,0,'wood_floor'),'white':mat('detail_white',(.92,.90,.84),.45),'light':mat('detail_ceiling_luminaire',(.94,.90,.80),.44),'red':mat('detail_red',(.65,.07,.045),.54),'teal':mat('detail_teal',(.055,.29,.31),.55),'roof':mat('detail_roof',(.15,.19,.22),.4,.35,'metal_plate'),'fabric':mat('detail_fabric',(.23,.38,.41),.85,0,'fabric_leather_01'),'plaster':mat('detail_wall_plaster',(.72,.69,.61),.83),'steel':mat('detail_satin_steel',(.48,.49,.49),.38,.5),'screen':mat('detail_dark_screen',(.04,.055,.07),.4)}
 lamp=mats['light'].node_tree.nodes.get('Principled BSDF');lamp.inputs['Emission Color'].default_value=(.94,.90,.80,1);lamp.inputs['Emission Strength'].default_value=2.0
 lighting=[]
 def box(role,m,x,y,z,ww,dd,hh,solid=False):
  if min(ww,dd,hh)<.006:return
  key=(role,m)
  if key not in parts:parts[key]=bmesh.new()
  bmesh.ops.create_cube(parts[key],size=1,matrix=Matrix.Translation((x,y,z))@Matrix.Diagonal((ww,dd,hh,1)))
  if m=='light':lighting.append([x,z-.08,-y])
  if solid:extra.append({'role':role,'center':[x,z,-y],'size':[ww,hh,dd]})
 if rec['floorCount']>0 and f not in ['fire','airport','parking','service']:
  n=rec['floorCount'];z0=.26;h=max(2.6,H-.6);fh=h/n;top=z0+h
  # Façade reveals and recessed corner columns bring massing depth. Side elements are kept within reserved lot.
  for side in [-1,1]:
   x=side*(w/2-.11)
   for y in [-d/2,d/2]:box('Facade corner masonry pier','stone',x,y,z0+h/2,.24,.30,h,True)
  for level in range(n):
   z=z0+fh*level;ceil=z+fh
   for y in [-d/2,d/2]:
    for side in [-1,1]:
     span=w/2-min(1.35,w*.21)
     if span>.65:box('Floor band and window reveal','stone',side*(w/2-span/2),y,z+.80,span,.29,.09)
    box('Structural continuous horizontal cornice','metal',0,y,ceil-.14,w,.24,.075)
   for side in [-1,1]:
    box('Side window sill projection','stone',side*w/2,0,z+.82,.29,d,.10)
  for side in [-1,1]:
   box('Roof parapet supported by slab','stone',side*(w/2-.10),0,top+.32,.20,d,.29,True)
   box('Roof coping','metal',0,side*(d/2-.10),top+.32,w,.20,.29,True)
  if min(w,d)>8:
   box('Supported rooftop HVAC plant','roof',w*.27,d*.22,top+.49,min(2.2,w*.18),min(1.5,d*.15),.54,True)
  # Fit sign to actual entry fascia (not floating in midair).
  doorH=min(2.35,fh-.34);door=min(2.4,w*.42)
  signZ=z0+doorH+.38
  box('Entrance signage backing','teal' if f!='medical' else 'red',0,-d/2-.28,signZ,min(w-.2,max(door+2,6.0)),.20,.46)
  short=p['name'].replace(' & ',' ').split()
  text=' '.join(short[-4:]).upper()[:34]
  curve=b.data.curves.new(p['id']+'_identity','FONT');curve.body=text;curve.align_x='CENTER';curve.align_y='CENTER';curve.size=max(.11,min(.31,(min(w-.2,max(door+2,6.0)))/max(7,len(text)*.65)));curve.extrude=.009
  obj=b.data.objects.new('Readable destination signage',curve);col.objects.link(obj);obj.location=(0,-d/2-.40,signZ);obj.rotation_euler=(math.pi/2,0,0);curve.materials.append(mats['white'])
  b.ops.object.select_all(action='DESELECT');obj.select_set(True);b.context.view_layer.objects.active=obj;b.ops.object.convert(target='MESH')
  # Real room pods for large shared interiors: open door, corridor and furnished use.
  # Preserve central walking aisle and the stair strip on the right rear.
  if f in ['residential','medical','education','office','civic'] and min(w,d)>13:
   stairx=w*.36;stairy=d*.18;stairspan=min(d*.62,fh*1.65);stairw=min(2.0,w*.19)
   for lvl in range(n):
    z=z0+lvl*fh
    podW=min(6.8,max(4.8,w*.19));podD=min(6.2,max(4.5,d*.17))
    xs=[-w*.33,w*.19] if w<27 else [-w*.36,-w*.17,w*.18,w*.36]
    ys=[-d*.19,d*.17] if d<28 else [-d*.34,-d*.10,d*.16,d*.35]
    for x in xs:
     for y in ys:
      if abs(x)<2.2+podW/2 or abs(x)+podW/2>w/2-.45 or abs(y)+podD/2>d/2-.45:continue
      if n>1 and abs(x-stairx)<(podW+stairw)/2+.65 and abs(y-stairy)<(podD+stairspan)/2+.65:continue
      if abs(x+w*.20)<podW/2+1.25 and abs(y-d*.24)<podD/2+1.15:continue
      doorWidth=1.15;wallH=max(2.1,fh-.12)
      for side in [-1,1]:box('Room side partition','plaster',x+side*podW/2,y,z+wallH/2,.13,podD,wallH,True)
      box('Room rear partition','plaster',x,y+podD/2,z+wallH/2,podW,.13,wallH,True)
      for side in [-1,1]:box('Room door side partition','plaster',x+side*(podW+doorWidth)/4,y-podD/2,z+wallH/2,(podW-doorWidth)/2,.13,wallH,True)
      if wallH>2.18:box('Room doorway lintel','plaster',x,y-podD/2,z+(wallH+2.08)/2,doorWidth,.13,wallH-2.08,True)
      box('Actual door jamb','warm',x-doorWidth/2,y-podD/2,z+1.03,.075,.18,2.06,True)
      box('Actual door jamb','warm',x+doorWidth/2,y-podD/2,z+1.03,.075,.18,2.06,True)
      box('Room overhead luminaire','light',x,y,z+fh-.14,.62,.50,.075)
      if f in ['residential','medical']:
       box('Room bed frame','warm',x-podW*.24,y+podD*.16,z+.30,1.05,1.95,.45,True)
       box('Room mattress','white',x-podW*.24,y+podD*.16,z+.65,1.02,1.9,.23,True)
       box('Room pillow','fabric',x-podW*.24,y+podD*.16+.62,z+.82,.85,.43,.14)
       box('Room bedside table','warm',x+podW*.12,y+podD*.26,z+.45,.63,.55,.85,True)
       box('Room storage wardrobe','warm',x+podW*.29,y+podD*.30,z+1,.61,.75,1.95,True)
      else:
       box('Room work table','warm',x,y+podD*.21,z+.76,min(2.0,podW*.53),.78,.11,True)
       for side in [-1,1]:box('Room table support','steel',x+side*.60,y+podD*.21,z+.37,.075,.60,.69)
       box('Room task seating','fabric',x,y+podD*.21-.70,z+.45,.48,.48,.14,True)
       box('Room task seating back','warm',x,y+podD*.21-.94,z+.76,.48,.075,.54,True)
       box('Room work surface display','screen',x,y+podD*.21+.18,z+1.03,.55,.09,.34)
   # Distinct shared area fixtures remain outside room pods.
  elif f in ['dining','transit','entertainment','retail'] and min(w,d)>10:
   for lvl in range(n):
    z=z0+lvl*fh
    for y in [-d*.34,-d*.11,d*.14]:
     x=-w*.34
     if f=='retail':
      for j in range(3):box('Retail display rack shelf','warm',x,y,z+.44+j*.48,.62,1.65,.082,True)
      for j in range(4):box('Visible retail item','teal',x+.1,y-.55+j*.34,z+1.1,.20,.19,.28)
     elif f=='dining':
      box('Restaurant banquette bench','fabric',x,y,z+.48,.64,1.65,.23,True);box('Banquette back rest','fabric',x-.27,y,z+.86,.17,1.65,.72,True)
      box('Side dining table','warm',x+.86,y,z+.77,.83,.96,.12,True);box('Table pedestal','steel',x+.86,y,z+.38,.12,.55,.7,True)
     else:
      box('Passenger or audience bench','warm',x,y,z+.51,.55,1.75,.15,True);box('Bench seating back','fabric',x-.25,y,z+.88,.14,1.75,.60,True)
    if f=='transit':
     for x in [-w*.23,w*.23]:box('Departure information board upright','metal',x,d*.40,z+1.05,.10,.10,2.0,True)
  # Architectural interior wall accents and trim, preserve walking space.
  for level in range(n):
   z=z0+level*fh
   for side in [-1,1]:box('Interior baseboard','warm',side*(w/2-.19),0,z+.12,.08,d-.45,.19)
   if min(w,d)>8:
    # Add visible wall-height functional details without occupying central aisle.
    if f in ['education','office','civic','medical','residential','retail','dining']:
     y=d*.38
     box('Purposeful rear wall joinery','warm',-w*.24,y,z+1.0,min(w*.25,2.0),.18,1.8)
     box('Wall task surface','white',w*.16,y,z+1.40,min(w*.22,1.6),.07,.85)
 elif f=='port':
  # Container terminal form gets operational equipment rather than an empty pad.
  for i in range(3):
   x=-W*.32+i*W*.3
   for side in [-1,1]:box('Container gantry support','metal',x,side*D*.28,3.0,.6,.6,5.6,True)
   box('Quay handling crossbeam','metal',x,0,5.83,.65,D*.56,.46,True)
  box('Dock operations booth','stone',W*.32,-D*.36,1.7,W*.18,D*.14,3.35,True)
 elif f=='outdoor':
  if min(W,D)>6:
   for x in [-W*.30,W*.30]:box('Grounded wayfinding post','metal',x,-D*.31,1.0,.10,.10,2,True)
 # Existing airport/raceway/firehouse views receive materials here; specialized authored geometry is prioritized later.
 for (role,m),bm in parts.items():
  me=b.data.meshes.new(p['id']+'_'+role);bm.to_mesh(me);bm.free();me.update();o=b.data.objects.new(role,me);col.objects.link(o);me.materials.append(mats[m]);uv(o)
 return extra,lighting
t=time.perf_counter();total=0
for offset in range(start,min(start+count,650),25):
 b.ops.wm.open_mainfile(filepath=str(base/f'base_{offset:03d}_{offset+24:03d}.blend'))
 for j,p in enumerate(plan['sites'][offset:min(offset+25,start+count,650)]):
  rec=json.loads((base/'records'/f"{p['id']}.json").read_text());f=rec['family'];col=b.data.collections.get(p['id'])
  if col is None:raise RuntimeError(p['id']+' missing editable collection')
  oldoffset=Vector((j%5*1000,j//5*1000,0))
  for o in col.objects:o.location=(0,0,0)
  ts=texture_materials(p,f)
  for o in list(col.objects):
   if o.type!='MESH' or not o.data.materials:continue
   old=o.data.materials[0].name;k='facade' if old.startswith('facade_') else old.removeprefix('base_')
   uv(o)
   if k=='steel' and f not in ['industrial','port','fire','airport','raceway','service','parking']:
    o.data.materials[0]=mat('satin_stainless_steel',(.43,.46,.47),.37,.45)
   elif k in ts:
    tex,metal=ts[k]
    o.data.materials[0]=mat('pbr_'+tex+'_'+str(metal),(.6,.6,.56),.70,metal,tex)
   if 'Glazing' in o.name or 'glazing' in o.name:
    # More solid walls and windows for privacy / context; actual geometry remains collision-matched.
    if f in ['medical','residential','civic','industrial','education','office'] and 'Side' in o.name:
     facade=mat('pbr_'+ts['facade'][0]+'_0',(.6,.6,.56),.72,0,ts['facade'][0])
     o.data.materials.append(facade)
     rand=random.Random(int(hashlib.sha256((p['id']+o.name).encode()).hexdigest()[:9],16))
     for k,poly in enumerate(o.data.polygons):
      if k%6==0:solid=rand.random()<.34
      if solid:poly.material_index=1
  extra,lighting=add_details(p,rec,col);objs=list(col.objects)
  b.ops.object.select_all(action='DESELECT')
  for o in objs:o.select_set(True)
  path=asset/(p['id']+'.glb')
  b.ops.export_scene.gltf(filepath=str(path),use_selection=True,export_format='GLB',export_apply=True,export_animations=False,export_cameras=False,export_lights=False,export_image_format='JPEG',export_jpeg_quality=82)
  tri=0
  for o in objs:
   if o.type=='MESH':o.data.calc_loop_triangles();tri+=len(o.data.loop_triangles)
  info={'id':p['id'],'city':p['city'],'family':f,'appearanceStage':'textured architectural foundation; needs detailed site-specific visual and gameplay review','asset':'/models/blender/compact-region/appearance-sites/'+path.name,'bytes':path.stat().st_size,'triangles':tri,'texturedMaterials':sorted({m.name for o in objs if o.type=='MESH' for m in o.data.materials if m and m.name.startswith('pbr_')}),'extraCollisionBoxes':extra,'interiorLightingAnchors':lighting,'editableBatch':f'appearance_{offset:03d}_{offset+24:03d}.blend','editableCollection':p['id']}
  (recdir/f"{p['id']}.json").write_text(json.dumps(info,separators=(',',':')))
  for o in objs:o.location+=oldoffset
  total+=1;print('APPEARANCE_SITE',offset+j,p['id'],tri,path.stat().st_size,flush=True)
 b.ops.file.pack_all();b.context.preferences.filepaths.save_version=0;b.ops.wm.save_as_mainfile(filepath=str(out/f'appearance_{offset:03d}_{offset+24:03d}.blend'))
 print('APPEARANCE_BATCH_SAVED',offset,total,round(time.perf_counter()-t,2),flush=True)
print('APPEARANCE_FOUNDATION_PASS',total,round(time.perf_counter()-t,2))

