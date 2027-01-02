import fs from 'node:fs';
import { ALL_CITY_PLACES } from '../src/config/cityPlaces';
import { obbCorners,obbOverlap,distPointPolyline,pointInPoly,type Pt,type Obb } from '../src/freecity/geom';

const out='docs/freecity';fs.mkdirSync(out,{recursive:true});
type Road={id:string,kind:'arterial'|'collector'|'local',width:number,pts:Pt[]};
type Parcel=Obb&{id:string,name:string,subType:string,district:string,height:number,road:string};
const land:Pt[]=[[-1500,-520],[-1400,-880],[-1140,-1130],[-800,-1240],[-480,-1200],[-210,-1050],[120,-1160],[500,-1250],[820,-1120],[1160,-940],[1450,-650],[1580,-200],[1490,270],[1210,590],[880,850],[500,940],[160,850],[-180,1000],[-530,890],[-900,800],[-1200,620],[-1450,300],[-1530,-100]];
const river:Pt[]=[[-1200,-1120],[-1030,-890],[-890,-680],[-660,-510],[-420,-400],[-220,-180],[-30,60],[230,200],[530,160],[800,280],[1100,430],[1300,650]];
const airportZone:Obb={cx:-1820,cz:-70,w:460,d:880,rot:0};
const raceZone:Obb={cx:1320,cz:700,w:160,d:300,rot:.28};
const roads:Road[]=[];
const xs=[-1410,-1140,-900,-650,-405,-160,125,410,680,970,1260,1480];
const zs=[-1050,-810,-575,-345,-100,125,365,595,815];
function warp(x:number,z:number):Pt{
 return [x+78*Math.sin(z/315+x/680)+35*Math.sin(z/170),z+64*Math.sin(x/340+z/690)+20*Math.cos(x/125)];
}
function edge(a:Pt,b:Pt,kind:Road['kind'],id:string){
 const pts:Pt[]=Array.from({length:17},(_,i)=>warp(a[0]+(b[0]-a[0])*i/16,a[1]+(b[1]-a[1])*i/16));
 if(!pts.every(p=>pointInPoly(p[0],p[1],land)))return;
 if(kind==='local'&&pts.some(p=>distPointPolyline(p[0],p[1],river)<37))return;
 roads.push({id,kind,width:kind==='arterial'?22:kind==='collector'?15:10,pts});
}
for(let i=0;i<xs.length;i++)for(let j=0;j<zs.length;j++){
 if(i<xs.length-1)edge([xs[i],zs[j]],[xs[i+1],zs[j]],j===2||j===5?'arterial':j===1||j===7?'collector':'local',`ew-${i}-${j}`);
 if(j<zs.length-1)edge([xs[i],zs[j]],[xs[i],zs[j+1]],i===4||i===7?'arterial':i===2||i===9?'collector':'local',`ns-${i}-${j}`);
}
for(const [a,b,i] of [[[xs[1],zs[2]],[xs[3],zs[4]],0],[[xs[4],zs[4]],[xs[6],zs[2]],1],[[xs[7],zs[5]],[xs[9],zs[7]],2],[[xs[2],zs[6]],[xs[4],zs[7]],3]] as [Pt,Pt,number][])edge(a,b,'collector','diagonal-'+i);
const ring:Pt[]=[...land,land[0]].map(([x,z])=>[x*.90,z*.90]);
if(ring.every(p=>pointInPoly(p[0],p[1],land)))roads.push({id:'coastal-scenic-loop',kind:'collector',width:15,pts:ring});
const lineLength=(pts:Pt[])=>pts.slice(1).reduce((sum,p,i)=>sum+Math.hypot(p[0]-pts[i][0],p[1]-pts[i][1]),0);
function sample(pts:Pt[],s:number){for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(s<=l||i===pts.length-1){const t=Math.min(1,s/(l||1));return {x:a[0]+(b[0]-a[0])*t,z:a[1]+(b[1]-a[1])*t,angle:Math.atan2(b[1]-a[1],b[0]-a[0])};}s-=l;}return {x:0,z:0,angle:0};}
const slots:{x:number,z:number,angle:number,side:number,road:Road}[]=[];
for(const r of roads){const len=lineLength(r.pts);for(let s=28;s<len-26;s+=36){const p=sample(r.pts,s);for(const side of [-1,1])slots.push({...p,side,road:r});}}
const centers:Record<string,Pt>={downtown:[10,-120],technology:[680,-60],residential:[-850,120],entertainment:[-160,550],waterfront:[740,690],university:[980,330],industrial:[720,-750],suburbs:[-900,-700]};
const parcels:Parcel[]=[];
const unplaced:string[]=[];
const specialIds=new Set(['fac-freecity-intl-airport','fac-freecity-drift-circuit']);
for(const id of specialIds){const p=ALL_CITY_PLACES.find(x=>x.id===id)!;const reserve=id.includes('airport')?airportZone:raceZone;parcels.push({...reserve,w:p.size[0],d:p.size[2],id:p.id,name:p.name,subType:p.subType,district:p.district,height:p.size[1],road:'special reserve'});}
const remaining=ALL_CITY_PLACES.filter(p=>!specialIds.has(p.id)).sort((a,b)=>(b.source==='landmark'?1:0)-(a.source==='landmark'?1:0)||b.size[0]*b.size[2]-a.size[0]*a.size[2]);
for(const p of remaining){
 const ar=p.id.includes('airport')||p.id.includes('air-cargo')||p.id.includes('air-traffic');
 const target:Pt=ar?[-1260,-160]:(centers[p.district]??[0,0]);
 const width=p.size[0],depth=p.size[2];
 const candidates=slots.map(s=>{const off=s.road.width/2+7+depth/2;const b:Obb={cx:s.x-Math.sin(s.angle)*s.side*off,cz:s.z+Math.cos(s.angle)*s.side*off,w:width,d:depth,rot:s.angle};return {b,s,score:Math.hypot(b.cx-target[0],b.cz-target[1])+(p.source==='landmark'&&s.road.kind==='local'?115:0)};}).sort((a,b)=>a.score-b.score);
 let placed=false;
 for(const {b,s} of candidates){
   const corners=obbCorners(b,2);
   if(corners.some(([x,z])=>!pointInPoly(x,z,land)||distPointPolyline(x,z,river)<35))continue;
   if(obbOverlap(b,airportZone,7)||obbOverlap(b,raceZone,7)||parcels.some(q=>obbOverlap(b,q,4)))continue;
   if(roads.some(r=>distPointPolyline(b.cx,b.cz,r.pts)<Math.hypot(width,depth)/2+r.width/2+3&&obbCorners(b,2).some(([x,z])=>distPointPolyline(x,z,r.pts)<r.width/2+2)))continue;
   // Check edges as well as corners to ensure a road cannot pass through a parcel.
   const cut=roads.some(r=>r.pts.some(([x,z])=>{const dx=x-b.cx,dz=z-b.cz,ca=Math.cos(b.rot),sa=Math.sin(b.rot);return Math.abs(dx*ca+dz*sa)<b.w/2+r.width/2+1&&Math.abs(-dx*sa+dz*ca)<b.d/2+r.width/2+1;}));
   if(cut)continue;
   parcels.push({...b,id:p.id,name:p.name,subType:p.subType,district:p.district,height:p.size[1],road:s.road.id});placed=true;break;
 }
 if(!placed)unplaced.push(p.id);
}
const infill:Obb[]=[];
for(let i=0;i<slots.length;i++){
 if(infill.length>=1050)break;
 const s=slots[i];
 if(i%7===0)continue;
 const w=13+(i%6)*2.3,d=15+(i%5)*2.7,off=s.road.width/2+5+d/2;
 const q:Obb={cx:s.x-Math.sin(s.angle)*s.side*off,cz:s.z+Math.cos(s.angle)*s.side*off,w,d,rot:s.angle};
 if(obbCorners(q,1.5).some(([x,z])=>!pointInPoly(x,z,land)||distPointPolyline(x,z,river)<36))continue;
 if(obbOverlap(q,airportZone,6)||obbOverlap(q,raceZone,6)||parcels.some(p=>obbOverlap(q,p,3))||infill.some(p=>obbOverlap(q,p,2)))continue;
 if(roads.some(r=>distPointPolyline(q.cx,q.cz,r.pts)<Math.hypot(w,d)/2+r.width/2+2&&obbCorners(q,1.5).some(([x,z])=>distPointPolyline(x,z,r.pts)<r.width/2+2)))continue;
 if(roads.some(r=>r.pts.some(([x,z])=>{const dx=x-q.cx,dz=z-q.cz;return Math.abs(dx*Math.cos(q.rot)+dz*Math.sin(q.rot))<q.w/2+r.width/2&&Math.abs(-dx*Math.sin(q.rot)+dz*Math.cos(q.rot))<q.d/2+r.width/2;})))continue;
 infill.push(q);
}
const greenPockets: {x:number,z:number,r:number}[]=[];
for(let x=-1200;x<=1300;x+=170)for(let z=-930;z<=790;z+=155){
 const [wx,wz]=warp(x+25,z+30),r=35+Math.abs(Math.round((Math.sin(x*.13+z*.19)+1)*14));
 if(!pointInPoly(wx,wz,land)||distPointPolyline(wx,wz,river)<r+45||roads.some(q=>distPointPolyline(wx,wz,q.pts)<r+q.width/2+8))continue;
 if([...parcels,...infill].some(q=>Math.hypot(q.cx-wx,q.cz-wz)<r+Math.hypot(q.w,q.d)/2+7))continue;
 greenPockets.push({x:wx,z:wz,r});
}
const metroLines=[
 {name:'Blue Metro',color:'#1976a9',ids:['fac-west-metro','fac-central-metro','fac-metro-interchange','fac-meridian-rail-junction']},
 {name:'Coastal Metro',color:'#b45279',ids:['fac-central-metro','fac-eastside-metro','fac-oceanfront-metro','fac-west-metro']},
 {name:'Regional Rail',color:'#986739',ids:['fac-meridian-rail-junction','fac-rail-platform-yard','fac-freecity-intl-airport']},
];
const stationMap=new Map(parcels.map(p=>[p.id,p]));
const overlaps=[];for(let i=0;i<parcels.length;i++)for(let j=i+1;j<parcels.length;j++)if(obbOverlap(parcels[i],parcels[j]))overlaps.push([parcels[i].id,parcels[j].id]);
const data={status:'PROPOSED CITY MASTERPLAN — not current runtime coordinates',locations:ALL_CITY_PLACES.length,placed:parcels.length,unplaced,overlaps,land,river,roads,parcels,infill,greenPockets,metroLines};
fs.writeFileSync(out+'/proposed-real-city-masterplan.json',JSON.stringify(data,null,2));
console.log(JSON.stringify({places:parcels.length,unplaced,overlaps:overlaps.length,roads:roads.length,contextualInfill:infill.length},null,2));

const pt=(q:Pt)=>q.join(',');
const poly=(a:Pt[])=>a.map(pt).join(' ');
function smoothClosed(pts:Pt[]){
 const midpoint=(a:Pt,b:Pt)=>[(a[0]+b[0])/2,(a[1]+b[1])/2].join(',');
 return 'M'+midpoint(pts[pts.length-1],pts[0])+pts.map((p,i)=>' Q'+p.join(',')+' '+midpoint(p,pts[(i+1)%pts.length])).join('')+' Z';
}
function smoothOpen(pts:Pt[]){
 let path='M'+pts[0].join(',');
 for(let i=1;i<pts.length-1;i++){const next=pts[i+1],p=pts[i];path+=' Q'+p.join(',')+' '+[(p[0]+next[0])/2,(p[1]+next[1])/2].join(',');}
 return path+' L'+pts[pts.length-1].join(',');
}
const esc=(s:string)=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const tones:Record<string,string>={downtown:'#8d9595',technology:'#8ca7aa',residential:'#b69c81',entertainment:'#b394a3',waterfront:'#c6b295',university:'#bca36f',industrial:'#9aa3a6',suburbs:'#b8ae93'};
const greens=/park|garden|playground|cemetery|stadium|zoo|viewpoint|promenade|botanical/;
let svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2250 -1430 4200 2700" width="2800" height="1800"><defs><pattern id="sea" width="80" height="80" patternUnits="userSpaceOnUse"><path d="M0,32Q20,25 40,32T80,32" fill="none" stroke="#91c3ca" stroke-width="1" opacity=".3"/></pattern><pattern id="park" width="30" height="30" patternUnits="userSpaceOnUse"><circle cx="8" cy="10" r="4" fill="#84a47b"/><circle cx="23" cy="20" r="5" fill="#97b18a"/></pattern><filter id="sh"><feDropShadow dx="4" dy="6" stdDeviation="2" flood-color="#233a36" flood-opacity=".24"/></filter><clipPath id="land"><path d="${smoothClosed(land)}"/></clipPath></defs><rect x="-2250" y="-1430" width="4200" height="2700" fill="#a3ccd2"/><rect x="-2250" y="-1430" width="4200" height="2700" fill="url(#sea)"/><path d="${smoothClosed(land)}" fill="#e2dfcf" stroke="#f4ecd9" stroke-width="20" filter="url(#sh)"/>`;
svg+='<g clip-path="url(#land)">';
for(const [district,[x,z]] of Object.entries(centers)){const c=tones[district];svg+=`<ellipse cx="${x}" cy="${z}" rx="390" ry="240" fill="${c}" opacity=".16"/>`;}
svg+=`<path d="${smoothOpen(river)}" fill="none" stroke="#91ac88" stroke-width="90" stroke-linecap="round" stroke-linejoin="round"/><path d="${smoothOpen(river)}" fill="none" stroke="#8dbdc6" stroke-width="56" stroke-linecap="round" stroke-linejoin="round"/>`;
for(const p of greenPockets){
 svg+=`<g transform="translate(${p.x.toFixed(1)} ${p.z.toFixed(1)})"><path d="M${-p.r} 0 Q${-p.r*.8} ${-p.r} 0 ${-p.r*.85}T${p.r} 0 Q${p.r*.8} ${p.r} 0 ${p.r*.8}T${-p.r} 0Z" fill="#b5c8a0" stroke="#a1b68b" stroke-width="2"/><path d="M${-p.r*.72} ${p.r*.3}Q0 ${-p.r*.65} ${p.r*.73} ${p.r*.28}" stroke="#e7e4cd" stroke-width="4" fill="none"/><g fill="#7e9f70">`;
 for(let i=0;i<6;i++){const a=i*Math.PI/3;svg+=`<circle cx="${Math.cos(a)*p.r*.59}" cy="${Math.sin(a)*p.r*.56}" r="${5+i%3}"/>`;}
 svg+='</g></g>';
}
for(const road of roads){svg+=`<polyline points="${poly(road.pts)}" fill="none" stroke="#b6b4ac" stroke-width="${road.width+5}" stroke-linecap="round" stroke-linejoin="round"/>`;}
for(const road of roads){svg+=`<polyline points="${poly(road.pts)}" fill="none" stroke="${road.kind==='arterial'?'#f3d69e':road.kind==='collector'?'#faf7ee':'#f1efea'}" stroke-width="${road.width}" stroke-linecap="round" stroke-linejoin="round"/>`;}
svg+='</g>';
// Dedicated aviation island, mandatory runway and terminal; no neighborhood street overlap.
svg+='<g transform="translate(-1820 -70)"><rect x="-245" y="-455" width="490" height="910" rx="55" fill="#c3c7b8" stroke="#f3e8d3" stroke-width="14"/><rect x="-90" y="-377" width="44" height="754" rx="3" fill="#657573"/><path d="M-68 -352V352" stroke="#f3f4ee" stroke-dasharray="23 20" stroke-width="2"/><rect x="12" y="-265" width="130" height="550" rx="4" fill="#a3afa9"/><rect x="45" y="-155" width="110" height="310" rx="9" fill="#85999b"/><path d="M155 0H365" stroke="#ede8d6" stroke-width="17"/><g fill="#f6f4e8" stroke="#536c70" stroke-width="1.7">';
for(let y=-245;y<=245;y+=70)svg+=`<path d="M-20 ${y}l8 -22 5 0 3 17 20 7 0 4 -20 -3 -3 14 -5 0 -8 -12z"/>`;
svg+='</g></g>';
for(const [i,p] of infill.entries()){
 const roof=['#c8c7b8','#bdbcb0','#b8b5a6','#c5bcac','#aeb6ae'][i%5];
 svg+=`<g transform="translate(${p.cx.toFixed(1)} ${p.cz.toFixed(1)}) rotate(${p.rot*180/Math.PI})"><rect x="${-p.w/2-2}" y="${-p.d/2-2}" width="${p.w+4}" height="${p.d+4}" fill="#c6cbb9" rx="3"/><rect x="${-p.w/2}" y="${-p.d/2}" width="${p.w}" height="${p.d}" rx="1.5" fill="${roof}" stroke="#9d9f92" stroke-width=".7"/><path d="M${-p.w*.40} 0H${p.w*.40}" stroke="#ece9df" stroke-width="1" opacity=".75"/></g>`;
}
for(const p of parcels){
 if(specialIds.has(p.id))continue;
 const fill=greens.test(p.subType)?'#aec39b':tones[p.district]??'#aaa89e';
 svg+=`<g transform="translate(${p.cx.toFixed(2)} ${p.cz.toFixed(2)}) rotate(${p.rot*180/Math.PI})"><rect x="${-p.w/2-3}" y="${-p.d/2-3}" width="${p.w+6}" height="${p.d+6}" rx="4" fill="#d0cbb9" stroke="#c6c3b2" stroke-width="1"/><rect x="${-p.w/2}" y="${-p.d/2}" width="${p.w}" height="${p.d}" rx="${greens.test(p.subType)?6:1.8}" fill="${fill}" stroke="#747e75" stroke-width="1.2" ${greens.test(p.subType)?'':'filter="url(#sh)"'}/>`;
 if(greens.test(p.subType))svg+=`<rect x="${-p.w/2+3}" y="${-p.d/2+3}" width="${Math.max(1,p.w-6)}" height="${Math.max(1,p.d-6)}" rx="4" fill="url(#park)"/>`;
 else if(p.height>30)svg+=`<rect x="${-p.w*.24}" y="${-p.d*.23}" width="${p.w*.48}" height="${p.d*.46}" fill="#d4d5cd" opacity=".64"/>`;
 svg+='</g>';
}
const race=stationMap.get('fac-freecity-drift-circuit')!;svg+="<path d='M1195 624Q1280 630 1320 700' fill='none' stroke='#b8b7ad' stroke-width='19'/><path d='M1195 624Q1280 630 1320 700' fill='none' stroke='#f5f2e8' stroke-width='13'/>";svg+=`<g transform="translate(${race.cx} ${race.cz}) rotate(16)"><rect x="-80" y="-150" width="160" height="300" rx="60" fill="#8eaf82" stroke="#f4eedb" stroke-width="10"/><path d="M-45 -100Q40 -135 56 -60T22 18Q-45 68 20 105T-45 120Q-65 30 -45 -20T-45 -100Z" fill="none" stroke="#6d7470" stroke-width="18"/><path d="M-45 -100Q40 -135 56 -60T22 18Q-45 68 20 105T-45 120Q-65 30 -45 -20T-45 -100Z" fill="none" stroke="#e9dfbd" stroke-width="1.8" stroke-dasharray="9 6"/></g>`;
for(const line of metroLines){const points=line.ids.map(id=>stationMap.get(id)).filter(Boolean) as Parcel[];if(points.length<2)continue;let path=`M${points[0].cx},${points[0].cz}`;for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i];path+=` Q${(a.cx+b.cx)/2+80},${(a.cz+b.cz)/2-70} ${b.cx},${b.cz}`;}svg+=`<path d="${path}" stroke="#fff" stroke-width="13" fill="none" opacity=".7"/><path d="${path}" stroke="${line.color}" stroke-width="7" stroke-dasharray="${line.name.includes('Metro')?'15 8':'0'}" fill="none" stroke-linecap="round"/>`;for(const p of points)svg+=`<circle cx="${p.cx}" cy="${p.cz}" r="12" fill="#fbf8f1" stroke="${line.color}" stroke-width="5"/>`;}
const districts:Record<string,string>={downtown:'DOWNTOWN CORE',technology:'TECH DISTRICT',residential:'MIDTOWN',entertainment:'NEON & ARTS',waterfront:'OCEANFRONT',university:'UNIVERSITY QUARTER',industrial:'HARBOR INDUSTRIAL',suburbs:'PALMWOOD'};
for(const [key,[x,z]] of Object.entries(centers)){svg+=`<text x="${x}" y="${z-170}" font-family="Arial" font-size="25" font-weight="800" letter-spacing="3" text-anchor="middle" fill="#40554c" stroke="#e9e7da" stroke-width="5" paint-order="stroke">${esc(districts[key])}</text>`;}
for(const p of parcels.filter(p=>ALL_CITY_PLACES.find(x=>x.id===p.id)?.source==='landmark')){const short=p.name.replace('Developer ','').replace('Innovation ','').replace('Commerce Center','Commerce');svg+=`<circle cx="${p.cx}" cy="${p.cz}" r="9" fill="#31564c" stroke="#fff" stroke-width="2"/><text x="${p.cx+14}" y="${p.cz-12}" font-family="Arial" font-size="18" font-weight="700" fill="#283e35" stroke="#f5f0e3" stroke-width="4" paint-order="stroke">${esc(short)}</text>`;}
svg+=`<g font-family="Arial" fill="#24473f"><rect x="-2220" y="-1400" width="1420" height="230" rx="12" fill="#f6f4ec" opacity=".96" stroke="#aeb7a6"/><text x="-2170" y="-1325" font-size="65" font-weight="800" letter-spacing="4">FREECITY</text><text x="-2165" y="-1275" font-size="25" font-weight="600" letter-spacing="3">ORGANIC URBAN MASTERPLAN · DESIGN PROPOSAL</text><text x="-2165" y="-1225" font-size="22">${parcels.length} / 300 named locations · ${roads.length} road segments · 2 metro lines · regional rail · ${infill.length} planned background buildings</text><text x="-1820" y="430" font-size="26" font-weight="800" text-anchor="middle">INTERNATIONAL AIRPORT</text><text x="1320" y="900" font-size="23" font-weight="800" text-anchor="middle">DRIFT RACEWAY</text><text x="-100" y="1185" font-size="34" font-style="italic" letter-spacing="12" text-anchor="middle" fill="#588c96">PACIFIC OCEAN</text><text x="1800" y="-1170" font-weight="800" font-size="30" text-anchor="middle">N</text><path d="M1800 -1140l-18 45 18 -10 18 10z" fill="#24473f"/><rect x="1230" y="970" width="660" height="245" rx="10" fill="#f6f4ec" opacity=".96" stroke="#aeb7a6"/><text x="1260" y="1010" font-size="22" font-weight="800" letter-spacing="2">TRANSPORT &amp; LAND USE</text><path d="M1260 1045h80" stroke="#f3d69e" stroke-width="12"/><text x="1360" y="1053" font-size="20">Arterial boulevard</text><path d="M1260 1083h80" stroke="#1976a9" stroke-width="7" stroke-dasharray="15 8"/><text x="1360" y="1091" font-size="20">Underground metro</text><path d="M1260 1120h80" stroke="#986739" stroke-width="7"/><text x="1360" y="1128" font-size="20">Regional rail</text><rect x="1260" y="1145" width="80" height="18" fill="#aec39b"/><text x="1360" y="1163" font-size="20">Public park / greenway</text><text x="-2160" y="1170" font-size="23" font-weight="700">0                                 500 m</text><path d="M-2160 1190h500" stroke="#24473f" stroke-width="5"/><text x="-2160" y="1230" font-size="18">Concept only — registered locations and planned background scenery; not live game geography.</text></g></svg>`;
fs.writeFileSync(out+'/FreeCity_Organic_Masterplan.svg',svg);


