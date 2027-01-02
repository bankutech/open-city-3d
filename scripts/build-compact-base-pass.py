"""Fast systematic base geometry for all 650 approved destinations.
Separate staged outputs; old and detailed models remain untouched.
Each site has individual editable building geometry, semantic interior/area props,
explicit floor/entry data and a collision proxy record for later runtime verification.
"""
import bpy as b,bmesh,math,json,sys,time,hashlib,random
from pathlib import Path
from mathutils import Matrix,Vector
root=Path.cwd();plan=json.loads((root/'docs/freecity/compact-masterplan/compact-world-plan.json').read_text('utf-8'))
base=root/'public/models/blender/compact-region/base-sites';base.mkdir(parents=True,exist_ok=True)
work=root/'blender-assets/compact-base';work.mkdir(parents=True,exist_ok=True)
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
start=int(args[0]) if args else 0;limit=int(args[1]) if len(args)>1 else len(plan['sites'])
batch=25
groups=[('medical','hospital clinic pharmacy dental health healthcare medical'),('transit','station terminal bus-stop metro railway taxi ferry transport air-traffic'),('dining','restaurant café cafe bakery food-court cafeteria fast-food juice-shop tea-stall bar bistro'),('education','school college university academic classroom library research training daycare'),('retail','shop supermarket grocery mall showroom market retail florist boutique store pharmacy'),('residential','villa house apartment residential-tower housing hostel pg-accommodation hotel resort lodge'),('office','office financial bank coworking software data-center it-park headquarters corporate'),('industrial','warehouse factory depot cargo container port industrial utility water-treatment power-station sewage maintenance'),('civic','police fire-station fire station government community museum heritage court post office administration temple church mosque worship'),('entertainment','cinema theater theatre gaming club studio soundstage sports gym auditorium convention entertainment stadium')]
outdoors=['park','garden','playground','beach','viewpoint','camping','cemetery','trailhead','quad','monument','solar-farm','reservoir','dam','race-track','airport','open plaza','public square','bus-stop','taxi-stand','auto-stand','street-food','street-shop','parking-lot','fountain']
def family(p):
 v=(p['kind']+' '+p['name']).lower()
 if 'airport' in p['kind'].lower():return 'airport'
 if 'race-track' in p['kind'].lower():return 'raceway'
 k=p['kind'].lower().strip().replace('_','-')
 if 'fire station' in v or 'fire-station' in v or 'fire house' in v:return 'fire'
 if 'police' in v:return 'civic'
 if 'parking-building' in k or 'parking garage' in k:return 'parking'
 if 'petrol-pump' in k or 'ev-charging' in k or 'fuel station' in k:return 'service'
 if k in outdoors or any(term in k for term in ['public beach','botanical-garden','community garden','public garden','public park','viewpoint','playground','tourist lookout','academic quad']):return 'outdoor'
 if any(k in v for k in ('container terminal','bulk cargo terminal','ferry landing','harbor cargo')):return 'port'
 for name,keys in groups:
  if any(k in v for k in keys.split()):return name
 return 'civic'
palette={'fire':(.59,.42,.35),'parking':(.48,.49,.50),'service':(.38,.46,.51),'medical':(.76,.79,.77),'transit':(.45,.50,.53),'dining':(.62,.38,.24),'education':(.62,.54,.41),'retail':(.52,.60,.57),'residential':(.60,.56,.48),'office':(.47,.56,.60),'industrial':(.46,.48,.45),'civic':(.57,.49,.43),'entertainment':(.48,.42,.56),'outdoor':(.28,.43,.25),'airport':(.37,.42,.45),'raceway':(.37,.41,.37),'port':(.44,.45,.43)}
def material(name,color,rough=.65,metal=0,alpha=1):
 m=b.data.materials.get(name)
 if m:return m
 m=b.data.materials.new(name);m.diffuse_color=(*color,alpha);m.use_nodes=True
 p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*color,1);p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal;p.inputs['Alpha'].default_value=alpha
 if alpha<1:m.surface_render_method='DITHERED'
 return m
class Builder:
 def __init__(self,p):
  self.p=p;self.f=family(p);self.name=p['id'];self.parts={};self.coll=[];self.props=[];self.rng=random.Random(int(hashlib.sha256(self.name.encode()).hexdigest()[:12],16))
  self.c=b.data.collections.new(p['id']);b.context.scene.collection.children.link(self.c)
  self.m={k:material('base_'+k,c,r,mt,a) for k,c,r,mt,a in [
   ('foundation',(.49,.49,.44),.9,0,1),('floor',(.64,.53,.39),.7,0,1),('wall',(.83,.81,.74),.8,0,1),('roof',(.13,.17,.20),.65,.15,1),('glass',(.36,.54,.62),.22,.12,.27),('frame',(.11,.15,.17),.45,.35,1),('wood',(.48,.29,.15),.7,0,1),('steel',(.44,.48,.48),.4,.55,1),('fabric',(.18,.34,.40),.85,0,1),('white',(.9,.88,.82),.6,0,1),('green',(.20,.39,.17),.9,0,1),('asphalt',(.14,.16,.17),.92,0,1),('blue',(.10,.30,.47),.6,0,1),('red',(.59,.09,.06),.7,0,1),('yellow',(.83,.58,.10),.75,0,1)]}
  tone=palette[self.f];shade=[.88,1,1.10][self.rng.randrange(3)];col=tuple(min(.95,k*shade) for k in tone)
  self.m['facade']=material('facade_'+self.f+'_'+str(round(shade,2)),col,.72)
  self.accent=self.rng.choice(['blue','red','wood','steel'])
 def mesh(self,role,mat):
  key=(role,mat)
  if key not in self.parts:self.parts[key]=bmesh.new()
  return self.parts[key]
 def box(self,role,mat,x,y,z,w,d,h,solid=False):
  if min(w,d,h)<=.002:return
  bmesh.ops.create_cube(self.mesh(role,mat),size=1,matrix=Matrix.Translation((x,y,z))@Matrix.Diagonal((w,d,h,1)))
  if solid:self.coll.append({'role':role,'center':[round(x,3),round(z,3),round(-y,3)],'size':[round(w,3),round(h,3),round(d,3)]})
 def cylinder(self,role,mat,x,y,z,r,h,n=12):
  bmesh.ops.create_cone(self.mesh(role,mat),cap_ends=True,cap_tris=False,segments=n,radius1=r,radius2=r,depth=h,matrix=Matrix.Translation((x,y,z)))
 def sphere(self,role,mat,x,y,z,r):
  bmesh.ops.create_icosphere(self.mesh(role,mat),subdivisions=1,radius=r,matrix=Matrix.Translation((x,y,z)))
 def path(self,role,mat,points,width,z=.24):
  bm=self.mesh(role,mat)
  for i in range(len(points)-1):
   x,y=points[i];u,v=points[i+1];dx=u-x;dy=v-y;l=math.hypot(dx,dy)
   if l<.01:continue
   bmesh.ops.create_cube(bm,size=1,matrix=Matrix.Translation(((x+u)/2,(y+v)/2,z))@Matrix.Rotation(math.atan2(dy,dx),4,'Z')@Matrix.Diagonal((l+.08,width,.08,1)))
 def furniture(self,level,w,d,z):
  f=self.f;box=self.box;y=d*.24;x=-w*.20
  if min(w,d)<4.4:
   box('Service counter','wood',0,d*.25,z+.55,min(w*.78,2),.65,1.1,True);self.props.append('service-counter');return
  def table(x,y,style='desk'):
   box(style+' top','wood',x,y,z+.76,1.4,.76,.10,True)
   for dx in [-.55,.55]:
    for dy in [-.27,.27]:box(style+' leg','frame',x+dx,y+dy,z+.38,.07,.07,.7)
   box('Chair seat','fabric',x,y-.7,z+.45,.46,.46,.12,True);box('Chair back','wood',x,y-.91,z+.77,.46,.08,.51)
  def shelving(x,y,book=False):
   box('Shelf back','wood',x,y,z+1.0,.12,1.85,2,True)
   for h in [.4,.9,1.4,1.9]:box('Shelf board','wood',x+.25,y,z+h,.55,1.85,.075)
   for j in range(5):box('Stock display' if not book else 'Books','blue' if j%2 else 'red',x+.34,y-.7+j*.34,z+1.06,.2,.23,.29)
  def bed(x,y):
   box('Bed frame','wood',x,y,z+.25,1.15,2,.42,True);box('Mattress','white',x,y,z+.55,1.12,1.95,.2);box('Pillow','fabric',x,y+.65,z+.72,.95,.4,.13)
  if f=='medical':
   box('Reception counter','wood',x,y,z+.58,1.8,.75,1.15,True);bed(w*.19,d*.20);box('Medical cabinet','white',-w*.30,d*.38,z+.9,.65,.55,1.8,True);table(-w*.18,-d*.18,'Consultation desk');self.props+=['reception','patient-bed','medical-storage','consultation']
  elif f=='dining':
   box('Food service counter','wood',x,y,z+.56,2.3,.76,1.12,True);box('Kitchen preparation','steel',0,d*.37,z+.56,w*.5,.70,1.1,True);box('Kitchen appliance','steel',w*.26,d*.32,z+.85,.75,.7,1.7,True)
   for xx in [-w*.24,w*.15]:
    for yy in [-d*.24,0]:table(xx,yy,'Dining table')
   self.props+=['dining','kitchen','service']
  elif f=='education':
   for yy in [-d*.25,d*.05]:table(-w*.20,yy,'Study desk')
   shelving(w*.32,d*.12,True);box('Teaching/reading display','white',0,d*.40,z+1.5,w*.45,.12,1.2);self.props+=['study','books','display']
  elif f=='residential':
   bed(-w*.2,d*.18);bed(w*.2,d*.18);table(-w*.15,-d*.12,'Dining table');box('Wardrobe','wood',-w*.40,d*.38,z+1.0,.8,1.2,2.0,True);box('Kitchen counter','steel',w*.2,-d*.35,z+.54,1.7,.6,1.1,True);self.props+=['beds','living','wardrobe','kitchen']
  elif f=='retail':
   for yy in [-d*.14,d*.18]:shelving(-w*.31,yy)
   box('Checkout counter','wood',w*.14,d*.20,z+.58,1.8,.65,1.15,True);self.props+=['shelves','checkout','stock']
  elif f=='office':
   for xx in [-w*.24,w*.1]:
    for yy in [-d*.17,d*.18]:table(xx,yy,'Office desk');box('Monitor','frame',xx,yy+.18,z+1.02,.52,.08,.36)
   self.props+=['workstations','monitors','office-seats']
  elif f in ['parking','service']:
   for yy in [-d*.20,d*.20]:self.box('Parking or service lane marking','yellow',-w*.28,yy,z+.025,.06,d*.28,.025)
   if f=='service':self.box('Service unit','steel',-w*.24,d*.12,z+.8,.5,.6,1.6,True)
   self.props+=['vehicle-access','service-bay']
  elif f in ['industrial','port']:
   for yy in [-d*.17,d*.18]:
    box('Goods pallet','wood',-w*.25,yy,z+.14,1.25,1.1,.24,True);box('Cargo crate','steel',-w*.25,yy,z+.63,1.1,1,.8,True)
   table(w*.19,d*.25,'Operations desk');self.props+=['cargo','loading-aisle','operations']
  elif f=='entertainment':
   box('Stage or screen wall','frame',0,d*.40,z+1.35,w*.58,.18,2.4,True)
   for yy in [-d*.24,0,d*.18]:
    for xx in [-w*.25,-w*.07,w*.12]:
     box('Audience chair seat','fabric',xx,yy,z+.46,.48,.5,.12,True);box('Audience chair back','wood',xx,yy-.20,z+.82,.48,.08,.62)
   self.props+=['screen-or-stage','audience-seating']
  elif f=='transit':
   for yy in [-d*.22,d*.20]:box('Waiting bench','wood',-w*.25,yy,z+.5,1.8,.5,.14,True)
   box('Ticket or service counter','steel',w*.14,d*.28,z+.56,1.8,.65,1.1,True);box('Departure board','frame',0,d*.40,z+1.8,w*.50,.1,.65);self.props+=['waiting','ticket-counter','departure-board']
  else:
   box('Public reception counter','wood',x,y,z+.57,1.8,.7,1.15,True);table(-w*.22,-d*.15,'Public desk');box('Waiting bench','wood',w*.18,-d*.24,z+.5,1.5,.5,.15,True);self.props+=['reception','public-workspace','waiting']
 def building(self,W,D,H,offset=(0,0),small=False):
  # For site shells, usable floors are physically open, not opaque solid blocks.
  w=max(2.2,W-1.0);d=max(2.3,D-1.3);h=max(2.6,H-.6)
  floors=max(1,min(40,int(h/3.35))) if min(w,d)>7.0 else 1
  fh=h/floors;z0=.26;door=min(2.4,w*.42);doorH=min(2.35,fh-.34)
  self.box('Foundation','foundation',0,0,.10,W,D,.2)
  stair=floors>1;sw=min(2.0,w*.19);sl=min(d*.62,fh*1.65);sx=w*.36;sy=d*.18
  if stair and sl<fh*1.30:floors=1;fh=h;stair=False
  for n in range(floors):
   z=z0+fh*n;top=z+fh
   if n==0 or not stair:self.box('Walkable floor','floor',0,0,z-.05,w,d,.10)
   else:
    x0=sx-sw/2;x1=sx+sw/2;y0=sy-sl/2;y1=sy+sl/2
    for a,c in [(-w/2,x0),(x1,w/2)]:self.box('Upper slab around stair void','floor',(a+c)/2,0,z-.06,c-a,d,.12)
    for a,c in [(-d/2,y0),(y1,d/2)]:self.box('Upper landing around stair void','floor',sx,(a+c)/2,z-.06,sw,c-a,.12)
   if n+1<floors and stair:
    steps=max(10,round(fh/.175));run=sl/steps;rise=fh/steps
    for k in range(steps):self.box('Actual stair tread','wood',sx,sy-sl/2+(k+.5)*run,z+(k+.5)*rise,sw,run+.02,rise,True)
   for y in [-d/2,d/2]:
    front=y<0 and n==0
    for a,c in ([(-w/2,-door/2),(door/2,w/2)] if front else [(-w/2,w/2)]):
     span=c-a
     self.box('Facade sill','facade',(a+c)/2,y,z+.38,span,.23,.76,True)
     self.box('Head beam','facade',(a+c)/2,y,top-.28,span,.25,.56,True)
     bays=max(1,int(span/2.8))
     for j in range(bays):
      x=a+(j+.5)*span/bays
      self.box('Window glazing','glass',x,y,(z+.76+top-.56)/2,max(.1,span/bays-.13),.04,max(.12,fh-1.32),True)
      self.box('Window structural upright','frame',a+j*span/bays,y,z+fh/2,.12,.22,fh,True)
    if front:self.box('Open public doorway lintel','facade',0,y,(z+doorH+top)/2,door,.25,top-z-doorH,True)
   for side in [-1,1]:
    x=side*w/2
    self.box('Side wall sill','facade',x,0,z+.42,.24,d,.84,True);self.box('Side ring beam','facade',x,0,top-.25,.24,d,.5,True)
    bays=max(1,int(d/3.2))
    for j in range(bays):
     y=-d/2+(j+.5)*d/bays
     self.box('Side glazing','glass',x,y,z+fh*.52,.035,d/bays-.16,max(.2,fh-1.34),True)
     self.box('Side pier','facade',x,y-d/bays/2,z+fh/2,.23,.15,fh,True)
   self.furniture(n,w,d,z)
   self.box('Ceiling fixture','white',-w*.15,0,top-.12,.8,.55,.06)
  self.box('Roof slab','roof',0,0,z0+h+.10,w+.3,d+.3,.2)
  if w>3:
   self.box('Entry canopy',self.accent,0,-d/2-.27,z0+doorH+.12,min(w,door+.8),.65,.14)
   self.box('Identity fascia',self.accent,0,-d/2-.16,z0+doorH+.38,min(w,door+2),.16,.42)
  self.entry=[0,z0,d/2];self.floors=floors
 def firehouse(self,W,D,H):
  w=W-1;d=D-1.4;self.entry=[w*.29,.25,d/2];self.floors=1
  self.box('Foundation','foundation',0,0,.1,W,D,.2)
  garage=w*.64;left=-w/2;split=left+garage;bh=max(3.6,min(4.7,H-1));n=3 if W>30 else 2
  self.box('Apparatus floor','floor',0,0,.21,w,d,.12)
  for j in range(n+1):
   x=left+j*garage/n
   for y in [-d/2,d/2]:self.box('Load-bearing bay pier','facade',x,y,bh/2,.28,.36,bh,True)
  for x in [left,split]:self.box('Garage side wall','facade',x,0,bh/2,.23,d,bh,True)
  for y in [-d/2,d/2]:self.box('Bay roof ring beam','red',left+garage/2,y,bh+.13,garage,.30,.28,True)
  self.box('Garage roof','roof',left+garage/2,0,bh+.35,garage+.25,d+.2,.25)
  cx=(split+w/2)/2;cw=w/2-split
  self.box('Public wing side','facade',w/2,0,1.65,.23,d,3.3,True)
  self.box('Public wing rear','facade',cx,d/2,1.65,cw,.24,3.3,True)
  for side in [-1,1]:self.box('Public wing entrance pane','glass',cx+side*cw*.31,-d/2,1.45,cw*.35,.05,2.7,True)
  self.box('Public wing lintel','red',cx,-d/2,3.0,cw,.26,.65,True)
  self.box('Public wing roof','roof',cx,0,3.40,cw+.15,d+.15,.22)
  self.box('Fire station reception','wood',cx,d*.25,.8,cw*.7,.75,1.1,True)
  self.props+=['open-apparatus-bays','vehicle-spawn-markers','public-reception']
 def outdoor(self,W,D,H):
  self.entry=[0,.2,D/2];self.floors=0
  self.box('Site ground','green',0,0,.10,W,D,.20)
  if self.f=='raceway':
   ps=[(-W*.25,-D*.35),(W*.27,-D*.38),(W*.37,-D*.10),(W*.19,D*.2),(W*.30,D*.38),(-W*.25,D*.40),(-W*.36,D*.06),(-W*.25,-D*.35)]
   self.path('Closed drift course','asphalt',ps,min(10,W*.12),.24)
   self.box('Pit garage','steel',0,0,2.3,W*.19,D*.22,4.2,True);self.props+=['closed-track','pit-garage']
  elif self.f=='airport':
   self.box('Runway','asphalt',-W*.23,0,.22,W*.11,D*.85,.08)
   for y in range(-int(D*.38),int(D*.38),max(10,int(D/28))):self.box('Runway marking','white',-W*.23,y,.28,1.2,6,.04)
   self.box('Taxiway','asphalt',-W*.05,0,.24,W*.065,D*.84,.08)
   self.box('Terminal apron','foundation',W*.20,0,.25,W*.42,D*.65,.13)
   # Standalone terminal interior with real entrance and passengers' benches.
   tw,td=W*.28,D*.40;self.box('Terminal floor','floor',W*.22,0,.38,tw,td,.12)
   for x in [W*.22-tw/2,W*.22+tw/2]:self.box('Terminal long glazing','glass',x,0,4,.12,td,7.2,True)
   for y in [-td/2,td/2]:
    for x in [W*.22-tw*.27,W*.22+tw*.27]:self.box('Terminal front glazing','glass',x,y,4,tw*.44,.12,7.2,True)
   self.box('Terminal roof','roof',W*.22,0,7.85,tw+.4,td+.4,.3)
   for yy in range(-int(td*.35),int(td*.35),max(4,int(td/12))):self.box('Terminal waiting bench','wood',W*.22-tw*.20,yy,.8,3,.8,.25,True)
   self.props+=['runway','taxiway','terminal','waiting-hall']
  elif self.f=='port':
   self.box('Quay and cargo apron','foundation',0,0,.23,W*.95,D*.95,.26)
   for x in [-W*.27,0,W*.27]:
    for y in [-D*.22,D*.22]:self.box('Cargo container','steel',x,y,1.65,W*.20,D*.30,2.6,True)
   self.props+=['loading-dock','containers']
  else:
   self.path('Accessible promenade','foundation',[(0,-D*.45),(0,D*.45)],max(.7,min(2.3,W*.15)),.24)
   if W>5 and D>5:
    for side in [-1,1]:
     self.box('Public bench','wood',side*W*.22,0,.67,min(2,W*.27),.46,.15,True)
     self.sphere('Landscaping tree canopy','green',side*W*.30,D*.22,2.3,min(1.1,W*.14))
   self.props+=['path','outdoor-activity','bench']
 def finish(self):
  for (role,mat),part in self.parts.items():
   me=b.data.meshes.new(self.name+'_'+role);part.to_mesh(me);part.free();me.update();o=b.data.objects.new(role,me);self.c.objects.link(o);me.materials.append(self.m[mat])
  self.parts={}
  objs=list(self.c.objects);b.ops.object.select_all(action='DESELECT')
  for o in objs:o.select_set(True)
  file=base/(self.name+'.glb')
  b.ops.export_scene.gltf(filepath=str(file),use_selection=True,export_format='GLB',export_apply=True,export_animations=False,export_cameras=False,export_lights=False)
  tri=0
  for o in objs:o.data.calc_loop_triangles();tri+=len(o.data.loop_triangles)
  if not file.exists() or file.stat().st_size<100 or tri<1:raise RuntimeError(self.name+' empty asset')
  return {'id':self.name,'name':self.p['name'],'city':self.p['city'],'family':self.f,'geometryStage':'initial-purpose-built','asset':'/models/blender/compact-region/base-sites/'+file.name,'bytes':file.stat().st_size,'triangles':tri,'floorCount':self.floors,'entryLocal':self.entry,'features':sorted(set(self.props)),'colliderBoxes':self.coll,'realityStage':'pending detailed realism and actual gameplay collision validation'}
def run():
 allsites=plan['sites'];records=work/'records';records.mkdir(exist_ok=True)
 t=time.perf_counter();total=0
 for offset in range(start,min(start+limit,len(allsites)),batch):
  b.ops.wm.read_factory_settings(use_empty=True)
  for j,p in enumerate(allsites[offset:min(start+limit,offset+batch,len(allsites))]):
   startSite=time.perf_counter()
   gen=Builder(p)
   if gen.f=='fire':gen.firehouse(p['w'],p['d'],p['h'])
   elif gen.f in ['outdoor','airport','raceway','port']:gen.outdoor(p['w'],p['d'],p['h'])
   else:gen.building(p['w'],p['d'],p['h'])
   info=gen.finish()
   # Park individual objects far apart in editable batch scene after local export.
   row,col=divmod(j,5);off=Vector((col*1000,row*1000,0))
   for o in gen.c.objects:o.location+=off
   info['editableCollection']=p['id'];info['editableBatch']=f'base_{offset:03d}_{offset+batch-1:03d}.blend'
   (records/(p['id']+'.json')).write_text(json.dumps(info,separators=(',',':')),'utf-8');total+=1
   print('BASE_SITE',offset+j,p['id'],info['floorCount'],info['triangles'],round(time.perf_counter()-startSite,2),flush=True)
  b.context.preferences.filepaths.save_version=0
  b.ops.wm.save_as_mainfile(filepath=str(work/f'base_{offset:03d}_{offset+batch-1:03d}.blend'))
  print('BASE_BATCH_SAVED',offset,total,round(time.perf_counter()-t,2),flush=True)
 print('BASE_PASS_COMPLETE',total,round(time.perf_counter()-t,2),flush=True)
run()
