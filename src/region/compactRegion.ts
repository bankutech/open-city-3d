import { arcPositionOf, frameAt, trackLength } from '../freecity/expressService';
import type { Pt } from '../freecity/geom';
export interface RegionSite {
 id:string; name:string; city:string; district:string; kind:string; cx:number;cz:number;w:number;d:number;h:number;rot:number;
}
export interface RegionStop {id:string;name:string;city:string;platform:Pt;entrance?:Pt;serves?:string[]}
export interface RegionPlan { bounds:{minX:number;maxX:number;minZ:number;maxZ:number};land:Pt[];river:Pt[];roads:{id:string;kind:string;width:number;pts:Pt[]}[];sites:RegionSite[];infill:RegionSite[];metro:{pts:Pt[];stops:RegionStop[]};intercity:{routePoints:Pt[]};intercityStops:RegionStop[];counts:Record<string,number> }
export type ServiceId='T1'|'T2';
export type RailPhase={from:number;to:number;start:number;end:number;startS:number;endS:number;dwell:boolean};
export interface RegionService {id:ServiceId;name:string;points:Pt[];stops:(RegionStop&{s:number})[];phases:RailPhase[];period:number;length:number}
export const HILLS=[[-775,-930,310,205],[415,-930,290,195],[-1280,-770,160,25],[1430,-640,190,26]] as const;
const CENTERS=[[-650,245],[835,235],[-150,-680]];
// Site grading shares the same height function for terrain, player and asset transforms.
// Coordinates are the approved compact-plan lots (airport and drift circuit).
export const GRADED_SITE_LOTS = [
 {id:'fac-freecity-intl-airport',cx:-1460,cz:340,w:390,d:760,rot:.18},
 {id:'fac-freecity-drift-circuit',cx:1490,cz:505,w:140,d:280,rot:-.25},
] as const;
function rawRegionHeight(x:number,z:number){
 const base=3.2+1.8*Math.sin(x*.012+z*.005)*Math.cos(z*.009);
 const relief=HILLS.reduce((v,[cx,cz,r,h])=>v+h*Math.exp(-2*((x-cx)**2+(z-cz)**2)/(r*r)),0);
 const near=Math.min(...CENTERS.map(([cx,cz])=>Math.hypot(x-cx,z-cz)));
 return Math.max(.4,base+relief*Math.max(.25,Math.min(1,near/700)));
}
export function regionHeight(x:number,z:number){
 const raw=rawRegionHeight(x,z);
 for(const s of GRADED_SITE_LOTS){
  const dx=x-s.cx,dz=z-s.cz,c=Math.cos(s.rot),t=Math.sin(s.rot);
  const ox=Math.max(0,Math.abs(dx*c+dz*t)-s.w/2),oz=Math.max(0,Math.abs(-dx*t+dz*c)-s.d/2);
  const edgeDistance=Math.hypot(ox,oz),margin=24;
  if(edgeDistance>=margin)continue;
  const u=edgeDistance/margin,blend=u*u*(3-2*u),grade=rawRegionHeight(s.cx,s.cz);
  return grade+(raw-grade)*blend;
 }
 return raw;
}
export function inPolygon(x:number,z:number,pts:readonly Pt[]){
 let inside=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){
 const a=pts[i],b=pts[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])inside=!inside;
 }return inside;
}
export function insideSite(x:number,z:number,s:RegionSite,padding=0){
 const dx=x-s.cx,dz=z-s.cz,c=Math.cos(s.rot),t=Math.sin(s.rot);
 return Math.abs(dx*c+dz*t)<=s.w/2+padding&&Math.abs(-dx*t+dz*c)<=s.d/2+padding;
}
const OUTDOOR=/park|garden|playground|beach|viewpoint|camping|cemetery|trailhead|quad|race-track|airport/;
export function solidSite(s:RegionSite){return !OUTDOOR.test(s.kind.toLowerCase());}
export function buildRegionCollision(plan:RegionPlan){
 const size=80, grid=new Map<string,RegionSite[]>();
 const insert=(s:RegionSite)=>{const r=Math.hypot(s.w,s.d)/2+1;for(let x=Math.floor((s.cx-r)/size);x<=Math.floor((s.cx+r)/size);x++)for(let z=Math.floor((s.cz-r)/size);z<=Math.floor((s.cz+r)/size);z++){const key=x+':'+z,arr=grid.get(key)??[];arr.push(s);grid.set(key,arr);}};
 plan.sites.filter(solidSite).forEach(insert);plan.infill.forEach(insert);
 return (x:number,z:number,r=.52)=>{
 const b=plan.bounds;if(x<b.minX+r||x>b.maxX-r||z<b.minZ+r||z>b.maxZ-r)return false;
 const special=plan.sites.some(s=>['fac-freecity-intl-airport','fac-freecity-drift-circuit'].includes(s.id)&&insideSite(x,z,s,-r));
 if(!special&&!inPolygon(x,z,plan.land))return false;
 return !(grid.get(Math.floor(x/size)+':'+Math.floor(z/size))??[]).some(s=>insideSite(x,z,s,r));
 };
}
export function buildRegionService(plan:RegionPlan,id:ServiceId):RegionService {
 const original=id==='T1'?plan.metro.pts:plan.intercity.routePoints;
 const points=original.filter((pt,i)=>i===0||Math.hypot(pt[0]-original[i-1][0],pt[1]-original[i-1][1])>1e-6);
 const raw=id==='T1'?plan.metro.stops:plan.intercityStops;
 const L=trackLength(points);
 const stops=raw.map(st=>({...st,s:arcPositionOf(points,...st.platform)})).sort((a,b)=>a.s-b.s);
 if(stops.length!==raw.length||stops.length<2||stops[0].s>.1||Math.abs(stops.at(-1)!.s-L)>.1)throw Error('Train termini must align with route endpoints');
 const phases:RailPhase[]=[];let t=0;
 const sequence=[...stops.keys(),...stops.keys()].slice(0,stops.length);
 const order=[...sequence,...sequence.slice(1,-1).reverse()];
 for(let i=0;i<order.length;i++){
  const from=order[i],to=order[(i+1)%order.length],startS=stops[from].s,endS=stops[to].s;
  const dwell=from===0||from===stops.length-1?18:12;
  phases.push({from,to:from,start:t,end:t+dwell,startS,endS:startS,dwell:true});t+=dwell;
  const duration=Math.max(4,Math.abs(endS-startS)/(id==='T1'?17:26)+5);
  phases.push({from,to,start:t,end:t+duration,startS,endS,dwell:false});t+=duration;
 }
 return {id,name:id==='T1'?'Local Metro':'Intercity Express',points,stops,phases,period:t,length:L};
}
export function regionTrainAt(s:RegionService,time:number) {
 const mod=time%s.period; const t=mod<0?mod+s.period:mod;
 const p=s.phases.find(p=>p.start<=t&&p.end>t)??s.phases[0];
 const u=p.dwell?0:(t-p.start)/(p.end-p.start),ease=u*u*(3-2*u);
 const arc=p.startS+(p.endS-p.startS)*ease,frame=frameAt(s.points,arc);
 const speed=p.dwell?0:Math.abs(p.endS-p.startS)*6*u*(1-u)/(p.end-p.start);
 return {...frame,arc,station:p.dwell?p.from:null,next:p.dwell?p.from:p.to,direction:Math.sign(p.endS-p.startS),speed,doorsOpen:p.dwell,phase:p};
}
export function validateRegion(plan:RegionPlan){
 const ids=new Set(plan.sites.map(s=>s.id));if(plan.sites.length!==650||ids.size!==650)throw Error('Approved destination registry changed');
 const a=buildRegionService(plan,'T1'),b=buildRegionService(plan,'T2');
 if(a.stops.length!==8||b.stops.length!==3)throw Error('Approved train services changed');
 return [a,b] as const;
}


