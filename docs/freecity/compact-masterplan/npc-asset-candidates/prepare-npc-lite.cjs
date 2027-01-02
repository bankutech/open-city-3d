const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const keep = new Set(['Idle','Walk','Wave','Talk','Phone']);
for (const name of ['arjun_smart','priya_casual']) {
  const raw = fs.readFileSync(path.join(__dirname,name+'.glb'));
  if (raw.toString('ascii',0,4)!=='glTF' || raw.readUInt32LE(8)!==raw.length) throw Error('Invalid GLB');
  const jlen=raw.readUInt32LE(12), j=JSON.parse(raw.subarray(20,20+jlen));
  const bin=raw.subarray(28+jlen);
  if (j.buffers.length!==1 || j.extensionsUsed.some(e=>e!=='EXT_texture_webp')) throw Error('Unexpected format');
  if (j.meshes.some(m=>m.weights?.some(Boolean)) || j.nodes.some(n=>n.weights?.some(Boolean))) throw Error('Nonzero morph weights');
  j.asset.copyright='Copyright (c) 2020 Microsoft, MIT; converted by Avatar Studio (Rohit Biradar).';
  for(const mesh of j.meshes) { delete mesh.weights; if(mesh.extras) delete mesh.extras.targetNames; for(const p of mesh.primitives) delete p.targets; }
  for(const n of j.nodes) delete n.weights;
  j.animations=j.animations.filter(a=>keep.has(a.name));
  if(j.animations.some(a=>a.channels.some(c=>c.target.path==='weights'))) throw Error('Unexpected weight animation');
  const refs=[]; for(const mesh of j.meshes) for(const p of mesh.primitives){ for(const k of Object.keys(p.attributes)) refs.push([p.attributes,k]);if(p.indices!==undefined)refs.push([p,'indices']); }
  for(const s of j.skins)if(s.inverseBindMatrices!==undefined)refs.push([s,'inverseBindMatrices']);
  for(const a of j.animations)for(const s of a.samplers)refs.push([s,'input'],[s,'output']);
  const used=[...new Set(refs.map(([obj,key])=>obj[key]))].sort((a,b)=>a-b), amap=new Map(used.map((v,i)=>[v,i]));
  j.accessors=used.map(i=>j.accessors[i]); for(const [obj,key] of refs)obj[key]=amap.get(obj[key]);
  const views=[]; for(const a of j.accessors){if(a.bufferView!==undefined)views.push([a,'bufferView']);if(a.sparse)views.push([a.sparse.indices,'bufferView'],[a.sparse.values,'bufferView']);} for(const im of j.images)if(im.bufferView!==undefined)views.push([im,'bufferView']);
  const vused=[...new Set(views.map(([o,k])=>o[k]))].sort((a,b)=>a-b), vmap=new Map(vused.map((v,i)=>[v,i]));
  const pieces=[];let offset=0;
  j.bufferViews=vused.map(i=>{const v=j.bufferViews[i], start=v.byteOffset||0, bytes=bin.subarray(start,start+v.byteLength);if(bytes.length!==v.byteLength)throw Error('Truncated buffer'); const pad=(4-offset%4)%4;if(pad){pieces.push(Buffer.alloc(pad));offset+=pad;}const out={...v,byteOffset:offset};pieces.push(bytes);offset+=bytes.length;return out;});
  for(const [o,k] of views)o[k]=vmap.get(o[k]);
  const binary=Buffer.concat(pieces);j.buffers[0].byteLength=binary.length;
  let json=Buffer.from(JSON.stringify(j));json=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,32)]);
  const data=Buffer.concat([binary,Buffer.alloc((4-binary.length%4)%4)]), header=Buffer.alloc(12), jhead=Buffer.alloc(8), bhead=Buffer.alloc(8);
  header.write('glTF');header.writeUInt32LE(2,4);header.writeUInt32LE(28+json.length+data.length,8);jhead.writeUInt32LE(json.length);jhead.write('JSON',4);bhead.writeUInt32LE(data.length);bhead.writeUInt32LE(0x004e4942,4);
  const output=Buffer.concat([header,jhead,json,bhead,data]); const dest=path.join(__dirname,name+'-npc-lite.glb');fs.writeFileSync(dest,output);console.log(name,raw.length,'->',output.length,'bytes',crypto.createHash('sha256').update(output).digest('hex'));
}
