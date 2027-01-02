import fs from 'node:fs';
import path from 'node:path';
const root=process.cwd();
const parse=p=>JSON.parse(fs.readFileSync(path.join(root,p),'utf8').replace(/^\uFEFF/,''));
const manifest=parse('public/models/blender/manifest.json'),tracker=parse('docs/freecity/REALISM_300_TRACKER.json'),fits=parse('src/world/blenderFitOverrides.json');
const locations=manifest.entries.filter(e=>e.kind==='location');
const errors=[],checked=[],verified=[];
const seen=new Set();
for(const e of locations){
  if(seen.has(e.id))errors.push('Duplicate ID '+e.id);seen.add(e.id);
  if(!e.url?.startsWith('/models/blender/locations/')){errors.push('Unexpected asset path '+e.id);continue;}
  const file=path.join(root,'public',e.url);
  if(!fs.existsSync(file)){errors.push('Missing GLB '+e.id);continue;}
  const fd=fs.openSync(file,'r');let header=Buffer.alloc(12);
  try{fs.readSync(fd,header,0,12,0);}finally{fs.closeSync(fd);}
  const bytes=fs.statSync(file).size;
  if(header.toString('ascii',0,4)!=='glTF'||header.readUInt32LE(4)!==2||header.readUInt32LE(8)!==bytes)errors.push('Invalid GLB '+e.id);
  if(!Array.isArray(e.dims)||e.dims.some(x=>!Number.isFinite(x)||x<=0))errors.push('Invalid model dimensions '+e.id);
  checked.push({id:e.id,bytes});
  if(e.url.endsWith('-realism-v2.glb')){
    const base=path.join(root,'blender-assets','realism-v2',e.id);
    const p=path.join(base,'game-qa.json'),r=path.join(base,'report.json');
    const report=fs.existsSync(r)?parse(path.relative(root,r)):null;
    const qa=fs.existsSync(p)?parse(path.relative(root,p)):null;
    if(!report||!fits[e.id])errors.push('Missing candidate report or fit '+e.id);
    verified.push({id:e.id,bytes,modelReport:!!report,gameProof:qa?.pass===true&&qa.errors?.length===0&&qa.failed?.length===0});
  }
}
if(locations.length!==300||tracker.places.length!==300)errors.push('Registry must preserve exactly 300 places');
for(const p of tracker.places)if(!seen.has(p.id))errors.push('Tracker ID missing from manifest '+p.id);
const result={date:new Date().toISOString(),locations:locations.length,unique:seen.size,validHeaders:checked.length,verified,errors,scope:'Registry headers, dimensions, IDs and candidate game-proof presence only; not full-city visual or runtime certification.'};
console.log(JSON.stringify(result,null,2));
if(errors.length)process.exitCode=1;
