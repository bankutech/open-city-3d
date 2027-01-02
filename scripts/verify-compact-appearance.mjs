import fs from 'node:fs';import path from 'node:path';
const plan=JSON.parse(fs.readFileSync('docs/freecity/compact-masterplan/compact-world-plan.json'));const rec='blender-assets/compact-realism-foundation/records';const valid=[],errors=[],missing=[];
function validateGLB(b,r,id){
 const assert=(check,message)=>{if(!check)throw Error(message)};
 assert(b.length>=28&&b.toString('ascii',0,4)==='glTF'&&b.readUInt32LE(4)===2&&b.readUInt32LE(8)===b.length&&b.length===r.bytes,'bad GLB header');
 const length=b.readUInt32LE(12),end=20+length;
 assert(b.readUInt32LE(16)===0x4e4f534a&&end+8<=b.length,'bad JSON chunk');
 const j=JSON.parse(b.subarray(20,end));const binary=b.subarray(end+8);
 assert(b.readUInt32LE(end+4)===0x004e4942&&b.readUInt32LE(end)===binary.length,'bad binary chunk');
 assert(j.asset?.version==='2.0'&&j.buffers?.length===1&&j.buffers[0].byteLength<=binary.length,'invalid buffer');
 assert(r.id===id&&j.meshes?.length&&r.triangles>0&&r.texturedMaterials?.length&&j.images?.length,'no geometry/PBR or wrong model ID');
 const views=j.bufferViews??[], accessors=j.accessors??[];
 for (const v of views) assert(v.buffer===0&&Number.isInteger(v.byteLength)&&v.byteLength>0&&(v.byteOffset??0)>=0&&(v.byteOffset??0)+v.byteLength<=j.buffers[0].byteLength,'buffer view exceeds binary');
 const units={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT2:4,MAT3:9,MAT4:16};const widths={5120:1,5121:1,5122:2,5123:2,5125:4,5126:4};
 for (const a of accessors){
  const view=views[a.bufferView],size=units[a.type]*widths[a.componentType],off=a.byteOffset??0;
  assert(view&&Number.isFinite(size)&&Number.isInteger(a.count)&&a.count>0&&off>=0&&off+(view.byteStride??size)*(a.count-1)+size<=view.byteLength,'accessor exceeds buffer view');
  for(const limits of [a.min,a.max])if(limits)assert(limits.every(Number.isFinite),'non-finite accessor bounds');
  if(a.min&&a.max)assert(a.min.every((n,i)=>n<=a.max[i]),'invalid geometry bounds');
 }
 for (const i of j.images){
  const v=views[i.bufferView];assert(v,'missing embedded image');const offset=v.byteOffset??0;
  const magic=binary.subarray(offset,offset+8);
  assert((i.mimeType==='image/jpeg'&&magic[0]===0xff&&magic[1]===0xd8)||(i.mimeType==='image/png'&&magic.equals(Buffer.from([137,80,78,71,13,10,26,10]))),'bad embedded image signature');
 }
 for (const t of j.textures??[])assert(j.images[t.source]!==undefined,'texture references missing image');
 let triangles=0;
 for(const m of j.meshes)for(const p of m.primitives??[]){
  const pos=accessors[p.attributes?.POSITION];assert(pos?.type==='VEC3'&&pos.componentType===5126,'missing or invalid POSITION');
  for(const attribute of Object.values(p.attributes??{}))assert(accessors[attribute]?.count===pos.count,'vertex count mismatch');
  if(p.material!==undefined)assert(j.materials?.[p.material],'missing material reference');
  if(p.indices!==undefined){const idx=accessors[p.indices];assert(idx?.type==='SCALAR'&&[5121,5123,5125].includes(idx.componentType),'invalid index accessor');if(idx.max)assert(idx.max[0]<pos.count,'index exceeds vertex count');if((p.mode??4)===4){assert(idx.count%3===0,'incomplete triangle');triangles+=idx.count/3;}}
  else if((p.mode??4)===4){assert(pos.count%3===0,'incomplete triangle');triangles+=pos.count/3;}
 }
 assert(triangles>0,'empty exported triangle geometry');
 return j;
}
for(const p of plan.sites){
 const f=path.join(rec,p.id+'.json');if(!fs.existsSync(f)){missing.push(p.id);continue}
 try{
  const r=JSON.parse(fs.readFileSync(f));const b=fs.readFileSync('./public'+r.asset);
  const j=validateGLB(b,r,p.id);
  if(!fs.existsSync(path.join('blender-assets/compact-realism-foundation',r.editableBatch)))throw Error('editable batch not saved');
  valid.push({id:p.id,asset:r.asset,triangles:r.triangles,bytes:r.bytes,pbrMaterials:r.texturedMaterials.length,images:j.images.length,editableBatch:r.editableBatch});
 }catch(e){errors.push({id:p.id,error:e.message})}
}
const report={checkedAt:new Date().toISOString(),count:650,appearanceFoundationValidated:valid.length,missing:missing.length,errors,valid};fs.writeFileSync('docs/freecity/compact-masterplan/APPEARANCE_FOUNDATION_VALIDATION.json',JSON.stringify(report,null,2));console.log(JSON.stringify({...report,valid:undefined}));
if(errors.length)process.exitCode=1;
