
const $=id=>document.getElementById(id);
const keys={region:{file:'FreeCity_Regional_Atlas.svg',bounds:[-6500,-4650,13000,8650]},freecity:{file:'freecity_city_plan.svg',bounds:[-2250,-1430,4200,2700]},harbor:{file:'harbor_city_plan.svg',bounds:[-1550,-1050,3100,2260]},hillcrest:{file:'hillcrest_city_plan.svg',bounds:[-1550,-1050,3100,2260]}};
let plan,places=[],routes=[],active='region',mode='places',selected=null,scale=1,pan={x:0,y:0},drag=null;
function transform(){ $('stage').style.transform = 'translate(calc(-50% + '+pan.x+'px),calc(-50% + '+pan.y+'px)) scale('+scale+')';$('zoomInfo').textContent=Math.round(scale*100)+'%';}
function reset(){scale=1;pan={x:0,y:0};transform();}
function setMap(city){active=city;document.querySelectorAll('[data-map]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.map===city)));$('map').src=keys[city].file;reset();drawList();$('marker').classList.remove('on');}
$('map').addEventListener('load',()=>{if(selected&&selected.city===active)mark(selected,false)});
function mark(place,focus=true){
 if(place.city!==active&&active!=='region'){setMap(place.city);return;}
 const b=keys[active].bounds,im=$('map');const imageRect=im.getBoundingClientRect(),stageRect=$('stage').getBoundingClientRect();
 const coords=active==='region'?[place.cx+place.offset[0],place.cz+place.offset[1]]:[place.cx,place.cz];
 const px=(coords[0]-b[0])/b[2],py=(coords[1]-b[1])/b[3];
 $('marker').style.left=((imageRect.left-stageRect.left)/scale+imageRect.width/scale*px)+'px';
 $('marker').style.top=((imageRect.top-stageRect.top)/scale+imageRect.height/scale*py)+'px';
 $('marker').classList.add('on');
 if(focus&&active!=='region'){const w=imageRect.width/scale,h=imageRect.height/scale;scale=2;pan={x:(.5-px)*w*scale,y:(.5-py)*h*scale};transform();}
}
function item(title,sub,handler){const b=document.createElement('button');b.className='row';const strong=document.createElement('strong');strong.textContent=title;const text=document.createElement('span');text.textContent=sub;b.append(strong,text);b.addEventListener('click',handler);return b;}
function detail(title,body,chips=[]){const n=$('details');n.replaceChildren();const h=document.createElement('h3');h.textContent=title;const p=document.createElement('p');p.textContent=body;n.append(h,p);for(const c of chips){const ch=document.createElement('span');ch.className='chip';ch.textContent=c;n.append(ch)}}
function selectPlace(p){selected=p;if(active!==p.city)setMap(p.city);else mark(p);detail(p.name,'Proposed coordinates ('+Math.round(p.cx)+', '+Math.round(p.cz)+'). Assigned frontage: '+(p.road||'reserved parcel')+'.',[p.city,p.district||'district',Math.round(p.w)+' × '+Math.round(p.d)+' m plot','Plan only']);}
function drawList(){
 const list=$('list');list.replaceChildren();const q=$('query').value.trim().toLowerCase();
 if(!plan)return;
 if(mode==='places'){
   const matches=places.filter(p=>(active==='region'||p.city===active)&&(!q||[p.name,p.id,p.district,p.kind].join(' ').toLowerCase().includes(q)));
   $('status').textContent=matches.length+' matching proposed places · 650 total';
   for(const p of matches.slice(0,q?160:65))list.append(item(p.name,p.city+' · '+p.kind,()=>selectPlace(p)));
   if(matches.length>65&&!q){const more=document.createElement('p');more.className='notice';more.textContent='Search to find any of the '+matches.length+' places.';list.append(more);}
 }else{
   const matches=routes.filter(r=>active==='region'||r.city===active||r.city==='region');
   $('status').textContent=matches.length+' planned transit routes · no live service yet';
   for(const r of matches)if(!q||r.name.toLowerCase().includes(q))list.append(item(r.name,r.grade+' · '+r.length+' km',()=>{selected=null;$('marker').classList.remove('on');if(r.city!=='region'&&active!==r.city)setMap(r.city);detail(r.name,r.stops?.length?r.stops.map(id=>places.find(p=>p.id===id)?.name||id).join(' → '):'Dedicated regional corridor. Platform access and grade separation to be built.',[r.length+' km',r.grade,'Construction plan']);}));
 }
}
function zoom(f){scale=Math.max(.8,Math.min(7,scale*f));transform();}
$('plus').onclick=()=>zoom(1.2);$('minus').onclick=()=>zoom(1/1.2);$('reset').onclick=reset;
$('viewport').addEventListener('wheel',e=>{e.preventDefault();zoom(e.deltaY<0?1.12:1/1.12)},{passive:false});
$('viewport').addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY,px:pan.x,py:pan.y};$('viewport').classList.add('grab');$('viewport').setPointerCapture(e.pointerId)});
$('viewport').addEventListener('pointermove',e=>{if(drag){pan={x:drag.px+e.clientX-drag.x,y:drag.py+e.clientY-drag.y};transform()}});
for(const e of ['pointerup','pointercancel'])$('viewport').addEventListener(e,()=>{drag=null;$('viewport').classList.remove('grab')});
document.querySelectorAll('[data-map]').forEach(b=>b.addEventListener('click',()=>{selected=null;setMap(b.dataset.map)}));
$('query').oninput=drawList;
function setMode(val){mode=val;$('placesTab').setAttribute('aria-pressed',String(mode==='places'));$('transitTab').setAttribute('aria-pressed',String(mode==='transit'));$('query').value='';drawList()}
$('placesTab').onclick=()=>setMode('places');$('transitTab').onclick=()=>setMode('transit');
function length(pts){return (pts.slice(1).reduce((s,p,i)=>s+Math.hypot(p[0]-pts[i][0],p[1]-pts[i][1]),0)/1000).toFixed(2)}
try{
 plan=await(await fetch('regional-world-plan.json')).json();if(!plan.registryOK)throw Error('Registry validation failed');
 places=[...plan.freecity.parcels.map(p=>({...p,kind:p.subType,city:'freecity',offset:plan.freecityCenter})),...plan.harbor.places.map(p=>({...p,city:'harbor',offset:plan.harbor.center})),...plan.hillcrest.places.map(p=>({...p,city:'hillcrest',offset:plan.hillcrest.center}))];
 routes=[...plan.globalRoutes.map(r=>({name:r.id.replaceAll('-',' ').toUpperCase(),city:'region',grade:r.grade,length:length(r.points)})),...plan.freeMetro.map(r=>({...r,city:'freecity',length:length(r.points)})),...plan.harbor.metro.map(r=>({...r,city:'harbor',length:length(r.pts)})),...plan.hillcrest.metro.map(r=>({...r,city:'hillcrest',length:length(r.pts)}))];drawList();
}catch(e){$('status').textContent='Unable to load the proposed plan: '+e.message}

