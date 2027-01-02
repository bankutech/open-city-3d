import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
const ids=['fac-freecity-intl-airport','fac-freecity-drift-circuit'];
const root='public/models/blender/compact-region';
const regPath=path.join(root,'appearance-site-registry.json');
const trackerPath='docs/freecity/compact-masterplan/REALISM_650_TRACKER.json';
const qaPath='docs/freecity/compact-masterplan/REALISM_QA_650.json';
const plan=JSON.parse(fs.readFileSync('docs/freecity/compact-masterplan/compact-world-plan.json','utf8'));
const rawReg=fs.readFileSync(regPath,'utf8'),rawTracker=fs.readFileSync(trackerPath,'utf8'),rawQa=fs.readFileSync(qaPath,'utf8');
const reg=JSON.parse(rawReg),tracker=JSON.parse(rawTracker),qa=JSON.parse(rawQa);
if(reg.count!==650||reg.sites.length!==650||new Set(reg.sites.map(x=>x.id)).size!==650)throw Error('Approved destination registry changed');
const releases=[];
const finite=(v)=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
const checksum=b=>crypto.createHash('sha256').update(b).digest('hex');
for(const id of ids){
 const entry=reg.sites.find(x=>x.id===id),site=plan.sites.find(x=>x.id===id),tr=tracker.places.find(x=>x.id===id),q=qa.items.find(x=>x.id===id);
 if(!entry||!site||!tr||!q)throw Error('Missing approved site '+id);
 if(entry.asset!== '/models/blender/compact-region/appearance-sites/'+id+'.glb')throw Error('Expected unchanged base approval '+id);
 const dir='blender-assets/compact-special-realism/'+id;
 const report=JSON.parse(fs.readFileSync(dir+'/report.json','utf8'));
 const file=id+'-realism-v3.glb', edit=id+'-realism-v3.blend';
 const bytes=fs.readFileSync(dir+'/'+file);
 if(report.id!==id||report.city!==site.city||JSON.stringify(report.lot)!==JSON.stringify(entry.lot)||JSON.stringify(report.originalPlacement)!==JSON.stringify([site.cx,site.cz,site.rot]))throw Error('Candidate does not fit approved lot');
 if(bytes.length!==report.bytes||bytes.readUInt32LE(0)!==0x46546c67||bytes.readUInt32LE(4)!==2||bytes.readUInt32LE(8)!==bytes.length||bytes.length>6*1024*1024||report.triangles>120000)throw Error('Invalid candidate GLB '+id);
 const jsonLength=bytes.readUInt32LE(12),jsonType=bytes.readUInt32LE(16);
 if(jsonType!==0x4e4f534a)throw Error('Missing GLB JSON chunk');
 const gltf=JSON.parse(bytes.subarray(20,20+jsonLength).toString());
 if(!gltf.meshes?.length||!gltf.materials?.length||!gltf.images?.length||gltf.asset?.version!=='2.0')throw Error('Candidate missing PBR mesh/textures');
 if(!report.colliderBoxes.every(b=>typeof b.role==='string'&&finite(b.center)&&finite(b.size)&&b.size.every(n=>n>0))||!report.interiorLightingAnchors.every(finite))throw Error('Invalid local collision metadata '+id);
 for(const fileName of [edit,'aerial.png',id.includes('airport')?'terminal-entry.png':'raceway-entrance.png',id.includes('airport')?'apron.png':'pit-and-stands.png'])if(!fs.statSync(dir+'/'+fileName).size)throw Error('Missing editable/visual evidence '+fileName);
 const meta={id,units:'meters',coordinates:'GLB local Y-up XYZ, apply unchanged approved registered yaw and translation',collisionStatus:'authored candidate local collider metadata, unit and physical runtime checks still required',colliderBoxes:report.colliderBoxes,interiorLightingAnchors:report.interiorLightingAnchors};
 const newAsset='/models/blender/compact-region/appearance-sites/'+file;
 const newMeta='/models/blender/compact-region/appearance-metadata/'+id+'-realism-v3.json';
 const target=path.join('public',newAsset),metaTarget=path.join('public',newMeta);
 if(fs.existsSync(target)||fs.existsSync(metaTarget))throw Error('New candidate runtime destination already exists; inspect before retry');
 const baseAsset=entry.asset;
 Object.assign(entry,{asset:newAsset,bytes:bytes.length,triangles:report.triangles,materialCount:report.materialCount,editableBatch:'compact-special-realism/'+id+'/'+edit,editableCollection:id,geometryMetadata:newMeta,visualReview:'2027-01-01 Blender geometry previews reviewed at aerial/entrance/detail; game visual QA pending',collisionStatus:'authored collider candidate pending targeted runtime verification'});
 tr.detailedCandidate={status:'authored V3 Blender geometry, textured materials and visual preview verified; physical runtime QA pending',source:dir,asset:newAsset,metadata:newMeta,baselineAsset:baseAsset,triangles:report.triangles,bytes:bytes.length,sha256:checksum(bytes),features:report.features};
 q.detailedCandidate={status:'authored Blender candidate with reviewed geometry and packed materials; gameplay still pending',asset:newAsset,report:dir+'/report.json',sha256:checksum(bytes)};
 releases.push({id,baseAsset,newAsset,newMeta,target,metaTarget,bytes,meta,report,hash:checksum(bytes)});
}
reg.assetBytes=reg.sites.reduce((sum,s)=>sum+s.bytes,0);
reg.mode='validated appearance foundations + individually authored realism candidates; not all sites individually gameplay certified';
const backupDir=path.join('blender-assets','compact-special-realism','registry-backup-20270101');
if(fs.existsSync(backupDir))throw Error('Backup exists; inspect before re-integrating');
fs.mkdirSync(backupDir,{recursive:true});
for(const [p,s] of [[regPath,rawReg],[trackerPath,rawTracker],[qaPath,rawQa]])fs.writeFileSync(path.join(backupDir,path.basename(p)),s,{flag:'wx'});
for(const x of releases){fs.writeFileSync(x.target,x.bytes,{flag:'wx'});fs.writeFileSync(x.metaTarget,JSON.stringify(x.meta),{flag:'wx'});}
try {
 fs.writeFileSync(regPath,JSON.stringify(reg,null,2)+'\n');fs.writeFileSync(trackerPath,JSON.stringify(tracker,null,2)+'\n');fs.writeFileSync(qaPath,JSON.stringify(qa,null,2)+'\n');
} catch(e){fs.writeFileSync(regPath,rawReg);fs.writeFileSync(trackerPath,rawTracker);fs.writeFileSync(qaPath,rawQa);throw e;}
console.log(JSON.stringify({count:reg.count,assetBytes:reg.assetBytes,sites:releases.map(x=>({id:x.id,triangles:x.report.triangles,bytes:x.report.bytes,colliders:x.report.colliderBoxes.length,sha256:x.hash})),status:'Candidate registry integrated; runtime verification follows'},null,2));
