import fs from 'node:fs';
const p='docs/freecity/compact-masterplan/REALISM_650_TRACKER.json';
const t=JSON.parse(fs.readFileSync(p));
const v=JSON.parse(fs.readFileSync('docs/freecity/compact-masterplan/BASE_PASS_VALIDATION.json'));
const validated=new Map(v.valid.map(x=>[x.id,x]));const awaiting=new Set(v.awaitingScene);
for(const s of t.places){
 const r=validated.get(s.id);
 s.baseStage=r?(awaiting.has(s.id)?'GLB validated; batch blend pending save':'GLB and editable collection validated'):'base generation pending';
 if(r)s.basePass={asset:r.model,batch:r.editableBatch,collection:r.editableCollection,floors:r.floors,features:r.features,triangles:r.triangles,bytes:r.bytes};
}
t.basePassSummary={checkedAt:v.generatedAt,validatedGLBs:v.validGLBs,editableCollections:v.editableSceneReady,pending:v.pending,errors:v.errors};
fs.writeFileSync(p,JSON.stringify(t,null,2));console.log(t.basePassSummary);
