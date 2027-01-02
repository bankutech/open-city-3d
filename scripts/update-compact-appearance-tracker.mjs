import fs from 'node:fs';
const tracker='docs/freecity/compact-masterplan/REALISM_650_TRACKER.json',q='docs/freecity/compact-masterplan/REALISM_QA_650.json';
const t=JSON.parse(fs.readFileSync(tracker)),qa=JSON.parse(fs.readFileSync(q)),v=JSON.parse(fs.readFileSync('docs/freecity/compact-masterplan/APPEARANCE_FOUNDATION_VALIDATION.json'));
const m=new Map(v.valid.map(x=>[x.id,x]));
for(const p of t.places){const v=m.get(p.id);p.appearanceFoundation=v?{status:'PBR textures and trim validated; detailed per-site review pending',asset:v.asset,editableBatch:v.editableBatch,triangles:v.triangles,pbrMaterials:v.pbrMaterials}:null;}
for(const p of qa.items){const v=m.get(p.id);p.appearanceFoundationStatus=v?'export validated, visual/detail review still pending':'pending';p.appearanceAsset=v?.asset??null;}
t.appearanceFoundationSummary={checkedAt:v.checkedAt,validated:v.appearanceFoundationValidated,missing:v.missing,errors:v.errors};
fs.writeFileSync(tracker,JSON.stringify(t,null,2));fs.writeFileSync(q,JSON.stringify(qa,null,2));console.log(t.appearanceFoundationSummary);
