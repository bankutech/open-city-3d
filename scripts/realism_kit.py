"""Reusable metric geometry and original/licensed materials for distinct FreeCity places.
Call new_scene once per place; create architecture before export. No original asset mutations.
"""
import bpy as b
import bmesh, math, json, random
from pathlib import Path
from mathutils import Matrix, Vector

root=Path.cwd()
class Scene:
    def __init__(self, id, name, seed):
        self.id=id
        self.name=name
        self.out=root/'blender-assets'/'realism-v2'/id
        self.out.mkdir(parents=True, exist_ok=True)
        b.ops.wm.read_factory_settings(use_empty=True)
        self.scene=b.context.scene
        self.asset=b.data.collections.new(name)
        self.scene.collection.children.link(self.asset)
        self.rng=random.Random(seed)
        self.parts={}
        self.signs=[]
    def material(self,name,c,r=.55,m=0,e=0,a=1,tex=None):
        x=b.data.materials.new(name);x.use_nodes=True
        n=x.node_tree.nodes;l=x.node_tree.links;p=n.get('Principled BSDF')
        p.inputs['Base Color'].default_value=(*c,1)
        p.inputs['Roughness'].default_value=r;p.inputs['Metallic'].default_value=m
        if e:p.inputs['Emission Color'].default_value=(*c,1);p.inputs['Emission Strength'].default_value=e
        if a!=1:p.inputs['Alpha'].default_value=a;x.surface_render_method='DITHERED'
        if tex:
            for s,k in [('diffuse','Base Color'),('rough','Roughness'),('nor_gl','Normal')]:
                im=n.new('ShaderNodeTexImage');im.image=b.data.images.load(str(root/'blender-assets/textures'/f'{tex}_{s}.jpg'),check_existing=True)
                if s!='diffuse':im.image.colorspace_settings.name='Non-Color'
                if s=='nor_gl':
                    no=n.new('ShaderNodeNormalMap');no.inputs['Strength'].default_value=.43
                    l.new(im.outputs['Color'],no.inputs['Color']);l.new(no.outputs['Normal'],p.inputs[k])
                else:l.new(im.outputs['Color'],p.inputs[k])
        return x
    def bm(self,label,mat):
        key=(label,mat.name)
        if key not in self.parts:self.parts[key]=(mat,bmesh.new())
        return self.parts[key][1]
    def box(self,label,mat,x,y,z,w,d,h):
        if min(w,d,h)<=0:raise ValueError('Nonpositive geometry '+label)
        bmesh.ops.create_cube(self.bm(label,mat),size=1,matrix=Matrix.Translation((x,y,z))@Matrix.Diagonal((w,d,h,1)))
    def beam(self,label,mat,a,c,w,d):
        a,c=Vector(a),Vector(c);v=c-a
        if v.length<=0:raise ValueError('Zero length beam '+label)
        bmesh.ops.create_cube(self.bm(label,mat),size=1,matrix=Matrix.Translation((a+c)/2)@v.to_track_quat('Z','Y').to_matrix().to_4x4()@Matrix.Diagonal((w,d,v.length,1)))
    def prism(self,label,mat,pts):
        mesh=self.bm(label,mat);vs=[mesh.verts.new(p) for p in pts];n=len(vs)//2
        mesh.faces.new(vs[:n][::-1]);mesh.faces.new(vs[n:])
        for i in range(n):mesh.faces.new([vs[i],vs[(i+1)%n],vs[(i+1)%n+n],vs[i+n]])
    def sphere(self,label,mat,pos,r,sub=1):
        bmesh.ops.create_icosphere(self.bm(label,mat),subdivisions=sub,radius=r,matrix=Matrix.Translation(pos))
    def arch(self,label,mat,cx,y,base,ri,ro,d):
        for i in range(18):
            a=math.pi*i/18+.004;c=math.pi*(i+1)/18-.004
            p=[(cx+ri*math.cos(a),y,base+ri*math.sin(a)),(cx+ro*math.cos(a),y,base+ro*math.sin(a)),(cx+ro*math.cos(c),y,base+ro*math.sin(c)),(cx+ri*math.cos(c),y,base+ri*math.sin(c))]
            self.prism(label,mat,p+[(x,yy+d,z) for x,yy,z in p])
    def sign(self,body,pos,size,mat):
        self.signs.append((body,pos,size,mat))
    def export(self,stem,references,usage,overview,street,look=(0,0,5),street_look=(0,-12,4),samples=8):
        if len(references)<2:raise ValueError('At least two relevant reference sources required')
        for (label,key),(m,part) in self.parts.items():
            me=b.data.meshes.new(label);part.to_mesh(me);part.free();me.update()
            uv=me.uv_layers.new(name='Metric surface UV')
            for poly in me.polygons:
                axis=max(range(3),key=lambda i:abs(poly.normal[i]))
                for li in poly.loop_indices:
                    v=me.vertices[me.loops[li].vertex_index].co
                    uv.data[li].uv=(v[1 if axis==0 else 0]/2.1,v[1 if axis==2 else 2]/2.1)
            o=b.data.objects.new(label+' | '+m.name,me);self.asset.objects.link(o);me.materials.append(m)
        for name,location,size,mat in self.signs:
            c=b.data.curves.new(name,'FONT');c.body=name;c.size=size;c.align_x='CENTER';c.align_y='CENTER';c.extrude=.012
            o=b.data.objects.new(name,c);self.asset.objects.link(o);o.location=location;o.rotation_euler=(math.pi/2,0,0);c.materials.append(mat)
            b.ops.object.select_all(action='DESELECT');o.select_set(True);b.context.view_layer.objects.active=o;b.ops.object.convert(target='MESH')
        b.ops.object.select_all(action='DESELECT')
        for o in self.asset.objects:o.select_set(True)
        dest=root/'public/models/blender/locations'/f'{self.id}-realism-v2.glb'
        b.ops.export_scene.gltf(filepath=str(dest),use_selection=True,export_format='GLB',export_apply=True,export_image_format='JPEG',export_jpeg_quality=76)
        objs=[o for o in self.asset.objects if o.type=='MESH'];tri=0;pts=[]
        for o in objs:o.data.calc_loop_triangles();tri+=len(o.data.loop_triangles);pts.extend(o.matrix_world@Vector(v) for v in o.bound_box)
        mi=[min(p[i] for p in pts) for i in range(3)];ma=[max(p[i] for p in pts) for i in range(3)]
        ground=self.material('Preview pavers only',(.5,.48,.44),tex='pavement_03')
        b.ops.mesh.primitive_plane_add(size=240,location=(0,0,-.02));b.context.object.name='Preview ground only';b.context.object.data.materials.append(ground)
        sc=self.scene;sc.world=b.data.worlds.new('Soft daylight');sc.world.use_nodes=True
        p=sc.world.node_tree.nodes.get('Background');p.inputs['Color'].default_value=(.65,.78,.93,1);p.inputs['Strength'].default_value=.64
        b.ops.object.light_add(type='SUN');sun=b.context.object;sun.rotation_euler=(.72,-.54,-.66);sun.data.energy=3.6;sun.data.angle=.055
        b.ops.object.camera_add(location=overview);cam=b.context.object;sc.camera=cam
        cam.rotation_euler=(Vector(look)-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.lens=35
        sc.render.engine='CYCLES';sc.cycles.samples=samples;sc.cycles.use_denoising=True;sc.render.resolution_x=900;sc.render.resolution_y=800;sc.render.resolution_percentage=100
        b.ops.file.pack_all();b.context.preferences.filepaths.save_version=0;b.ops.wm.save_as_mainfile(filepath=str(self.out/(stem+'.blend')))
        sc.render.filepath=str(self.out/'tower_overview.png');b.ops.render.render(write_still=True)
        cam.location=street;cam.rotation_euler=(Vector(street_look)-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.lens=26
        sc.render.resolution_x=960;sc.render.resolution_y=540;sc.render.filepath=str(self.out/'street_entrance.png');b.ops.render.render(write_still=True)
        report={'id':self.id,'name':self.name,'references':references,'sourceUsage':usage+'; CC0 materials recorded in blender-assets/textures/sources.json. Original design, no reference imagery embedded.','meshObjects':len(objs),'triangles':tri,'blenderBounds':[mi,ma],'runtimeDims':[ma[0]-mi[0],ma[2]-mi[2],ma[1]-mi[1]],'glb':str(dest.relative_to(root)),'runtimeStatus':'candidate, not integrated'}
        (self.out/'report.json').write_text(json.dumps(report,indent=2));print('REALISM_CANDIDATE',json.dumps(report))
