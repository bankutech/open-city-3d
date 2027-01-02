import fs from 'node:fs';
const plan=JSON.parse(fs.readFileSync('docs/freecity/compact-masterplan/compact-world-plan.json'));
const previous=JSON.parse(fs.readFileSync('docs/freecity/REALISM_300_TRACKER.json'));
const old=new Map(previous.places.map(p=>[p.id,p]));
const trackerPath='docs/freecity/compact-masterplan/REALISM_650_TRACKER.json'; const existing=new Map(fs.existsSync(trackerPath)?JSON.parse(fs.readFileSync(trackerPath)).places.map(p=>[p.id,p]):[]);
const places=plan.sites.map(p=>{
 const prior=old.get(p.id);
 const file='blender-assets/realism-v2/'+p.id+'/report.json';
 const candidate=fs.existsSync(file)?JSON.parse(fs.readFileSync(file)):null;
 const existingPlace=existing.get(p.id);const review=(prior?.render?.includes('visually')??false)||existingPlace?.modelStage==='candidate-render-reviewed';
 return {id:p.id,name:p.name,city:p.city,kind:p.kind,lot:{x:p.cx,z:p.cz,w:p.w,d:p.d,h:p.h,rot:p.rot},baseline:prior?.baselineGLB??null,modelStage:candidate?(review?'candidate-render-reviewed':'candidate-awaiting-review'):prior?'existing-baseline':'map-massing-only',candidateReport:candidate?file:null,interiorStage:prior?.interiorModel??existingPlace?.interiorStage??'not yet modeled',compactPlacement:existingPlace?.compactPlacement??'approved plan, not yet verified in playable region',collision:'pending physical entrance, walking, stairs and obstacle check',gameplayStage:prior?.inGame??'pending',overall:'not complete'};
});
const t={goal:'650 purposeful interactive locations in approved compact region; 1400 scenery roofs excluded',modelQuality:'Original purpose-specific architecture, actual floors, furniture, scale, realistic materials and functional entrance. No final completion until rendered visually inspected and actual gameplay passes.',total:650,counts:plan.counts,places};
if(places.length!==650||new Set(places.map(p=>p.id)).size!==650)throw Error('Invalid region registry');
fs.writeFileSync('docs/freecity/compact-masterplan/REALISM_650_TRACKER.json',JSON.stringify(t,null,2));
console.log({total:places.length,existing:places.filter(p=>p.baseline).length,candidates:places.filter(p=>p.candidateReport).length,newMassing:places.filter(p=>p.modelStage==='map-massing-only').length});

