import fs from 'node:fs';
import path from 'node:path';
const plan=JSON.parse(fs.readFileSync('docs/freecity/compact-masterplan/compact-world-plan.json'));
const report=JSON.parse(fs.readFileSync('docs/freecity/compact-masterplan/BASE_PASS_VALIDATION.json'));
if(report.validGLBs!==650||report.editableSceneReady!==650||report.errors.length)throw Error('All base models must validate first');
const recDir='blender-assets/compact-base/records';
const projectSegment=(px,pz,a,b)=>{const dx=b[0]-a[0],dz=b[1]-a[1],l=dx*dx+dz*dz;const t=l?Math.max(0,Math.min(1,((px-a[0])*dx+(pz-a[1])*dz)/l)):0;return [a[0]+t*dx,a[1]+t*dz]};
function closestRoad(x,z){let best={distance:Infinity};for(const road of plan.roads)for(let i=1;i<road.pts.length;i++){const q=projectSegment(x,z,road.pts[i-1],road.pts[i]);const d=Math.hypot(q[0]-x,q[1]-z);if(d<best.distance)best={roadId:road.id,point:q,distance:d,width:road.width}}return best;}
function inFootprint(x,z,p,padding=.35){const dx=x-p.cx,dz=z-p.cz,c=Math.cos(p.rot),s=Math.sin(p.rot);return Math.abs(dx*c+dz*s)<p.w/2+padding&&Math.abs(-dx*s+dz*c)<p.d/2+padding;}
const staged=[];const blocked=[];
for(const site of plan.sites){
 const r=JSON.parse(fs.readFileSync(path.join(recDir,site.id+'.json')));
 const options=[0,Math.PI].map(flip=>{
  const angle=-site.rot+flip,local=r.entryLocal??[0,0,0],x=site.cx+Math.cos(angle)*local[0]+Math.sin(angle)*local[2],z=site.cz-Math.sin(angle)*local[0]+Math.cos(angle)*local[2];
  const road=closestRoad(x,z);
  const obstructions=[];if(Number.isFinite(road.distance)){for(const other of plan.sites){if(other.id===site.id)continue;const steps=Math.ceil(road.distance/1.4);for(let i=0;i<=steps;i++){const t=i/Math.max(1,steps),px=x+(road.point[0]-x)*t,pz=z+(road.point[1]-z)*t;if(inFootprint(px,pz,other)){obstructions.push(other.id);break;}}}}
  return {angle,entrance:[x,z],road,obstructions};
 });
 options.sort((a,b)=>a.obstructions.length-b.obstructions.length||a.road.distance-b.road.distance);
 const picked=options[0];if(picked.obstructions.length||picked.road.distance>70)blocked.push({id:site.id,distance:picked.road.distance,obstructions:picked.obstructions});
 const detailedReport=path.join('blender-assets/realism-v2',site.id,'report.json');
 const detailed=fs.existsSync(detailedReport)?JSON.parse(fs.readFileSync(detailedReport)):null;
 staged.push({id:site.id,name:site.name,city:site.city,kind:site.kind,position:[site.cx,site.cz],yaw:picked.angle,lot:[site.w,site.d,site.h],initialAsset:r.asset,editableCollection:r.editableCollection,editableBatch:r.editableBatch,initialFloorCount:r.floorCount,features:r.features,entryLocal:r.entryLocal,entryWorldXZ:picked.entrance,nearestRoad:picked.road,accessCheck:picked.obstructions.length?'candidate path intersects other plot(s) — needs adjustment':picked.road.distance>70?'long connector needs design':'candidate direct walking connector clear of other named footprints',detailedCandidate:detailed?{asset:'/models/blender/locations/'+site.id+'-realism-v2.glb',report:detailedReport,triangles:detailed.triangles}:null,collisionStatus:'unverified gameplay'});
}
const destination='public/models/blender/compact-region/base-site-registry.json';
fs.writeFileSync(destination,JSON.stringify({mode:'staged base map, not playable integration',count:staged.length,sites:staged},null,2));
fs.writeFileSync('docs/freecity/compact-masterplan/BASE_ACCESS_AUDIT.json',JSON.stringify({count:staged.length,directClear:staged.length-blocked.length,flagged:blocked,notes:'Straight candidate entry-to-nearest-road tests against named plot OBBs only. Does not certify doors, terrain, stairs, props, actual player navigation, or real-world geometry.'},null,2));
console.log({sites:staged.length,directClear:staged.length-blocked.length,flagged:blocked.length});
