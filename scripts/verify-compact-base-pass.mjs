import fs from 'node:fs';
import path from 'node:path';
const root=process.cwd(),plan=JSON.parse(fs.readFileSync('docs/freecity/compact-masterplan/compact-world-plan.json'));
const records='blender-assets/compact-base/records',dir='public/models/blender/compact-region/base-sites';
const valid=[],errors=[],pending=[],awaitingScene=[];
for(const p of plan.sites){
 const file=path.join(records,p.id+'.json'),glb=path.join(dir,p.id+'.glb');
 if(!fs.existsSync(file)||!fs.existsSync(glb)){pending.push(p.id);continue}
 try{
  const r=JSON.parse(fs.readFileSync(file));if(r.id!==p.id||!r.features.length||!r.triangles||r.geometryStage!=='initial-purpose-built')throw Error('Missing geometry metadata');
  const buf=fs.readFileSync(glb);if(buf.toString('ascii',0,4)!=='glTF'||buf.readUInt32LE(4)!==2||buf.readUInt32LE(8)!==buf.length||buf.length!==r.bytes)throw Error('Invalid GLB header');
  const j=JSON.parse(buf.subarray(20,20+buf.readUInt32LE(12)));let verts=0;const ext=[0,0,0];
  for(const m of j.meshes??[])for(const prim of m.primitives){const a=j.accessors[prim.attributes.POSITION];verts+=a.count;for(let k=0;k<3;k++)ext[k]=Math.max(ext[k],Math.abs(a.min[k]),Math.abs(a.max[k]));}
  if(!verts||ext[0]>p.w*.5+0.5||ext[2]>p.d*.5+0.5||ext[1]>p.h+1.5)throw Error('Unexpected local asset bounds '+JSON.stringify(ext));
  if(!fs.existsSync(path.join('blender-assets/compact-base',r.editableBatch)))awaitingScene.push(p.id);
  valid.push({id:p.id,city:p.city,family:r.family,model:r.asset,editableBatch:r.editableBatch,editableCollection:r.editableCollection,floors:r.floorCount,features:r.features,triangles:r.triangles,bytes:r.bytes});
 }catch(e){errors.push({id:p.id,error:e.message})}
}
const counts={};for(const x of valid)counts[x.city]=(counts[x.city]??0)+1;
const report={generatedAt:new Date().toISOString(),required:650,validGLBs:valid.length,editableSceneReady:valid.length-awaitingScene.length,pending:pending.length,errors,awaitingScene,counts,valid,missing:pending};
fs.writeFileSync('docs/freecity/compact-masterplan/BASE_PASS_VALIDATION.json',JSON.stringify(report,null,2));
console.log(JSON.stringify({...report,valid:undefined,missing:undefined,awaitingScene:awaitingScene.length}));
if(errors.length)process.exitCode=1;
