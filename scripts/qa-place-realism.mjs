import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
const [id,name,cx,cz,allowEntry='yes']=process.argv.slice(2);
if(!id||!/^[-a-z0-9]+$/.test(id)||!name||!Number.isFinite(Number(cx))||!Number.isFinite(Number(cz)))throw Error('Usage: node qa-place-realism.mjs ID "Place name" X Z yes|no');
const port=9250,url=process.env.FC_QA_URL??'http://127.0.0.1:3018/?autostart=1';
const jsName=JSON.stringify(name),jsId=JSON.stringify(id);
const out=join(process.cwd(),'blender-assets','realism-v2',id);
const proc=spawn('C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',['--headless=new','--no-first-run','--disable-sync','--ignore-gpu-blocklist','--window-size=1366,768','--remote-debugging-port='+port,'--user-data-dir='+join(process.env.TEMP,'fc-'+id+'-v2-qa-generic'),'about:blank'],{stdio:'ignore'});
let ws;
try{
let target;
for(let i=0;i<65;i++){try{const a=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();target=a.find(x=>x.type==='page');if(target)break;}catch{}await delay(400)}
if(!target)throw Error('Browser did not start');
ws=new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve,reject)=>{ws.addEventListener('open',resolve,{once:true});ws.addEventListener('error',reject,{once:true})});
let seq=0,pending=new Map(),errors=[],warnings=[],failed=[],hits=[],assetLoads=[];
ws.addEventListener('message',ev=>{const m=JSON.parse(String(ev.data));if(m.id&&pending.has(m.id)){const [res,rej]=pending.get(m.id);pending.delete(m.id);m.error?rej(Error(m.error.message)):res(m.result)}else if(m.method==='Network.responseReceived'){const {url,status}=m.params.response;if(url.includes(id+'-realism-v2.glb'))hits.push({url,status});if(url.includes('/models/blender/') && (url.includes('.glb')||url.includes('manifest.json')))assetLoads.push({url,status});if(status>=400)failed.push({url,status})}else if(m.method==='Runtime.exceptionThrown')errors.push({text:m.params.exceptionDetails.text,description:m.params.exceptionDetails.exception?.description,url:m.params.exceptionDetails.url,stack:m.params.exceptionDetails.stackTrace?.callFrames?.slice(0,4)});else if(m.method==='Runtime.consoleAPICalled'&&m.params.type==='warning')warnings.push(m.params.args.map(a=>a.value??a.description??'').join(' '));else if(m.method==='Runtime.consoleAPICalled'&&m.params.type==='error')errors.push(m.params.args.map(a=>a.value??a.description??'').join(' '))});
const send=(method,params={})=>new Promise((res,rej)=>{const id=++seq;pending.set(id,[res,rej]);ws.send(JSON.stringify({id,method,params}))});
const evaluate=async expression=>(await send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true})).result.value;
await send('Network.enable');await send('Runtime.enable');await send('Page.enable');await send('Page.navigate',{url});
for(let i=0;i<45;i++){await delay(1000);if(await evaluate('Boolean(window.__FC_RENDER_INFO__)'))break;}
await evaluate("document.querySelector('canvas')?.focus(); [...document.querySelectorAll('button')].find(x=>/got it/i.test(x.textContent||''))?.click(); true");
let opened=false;
for(let i=0;i<18;i++){opened=await evaluate("(()=>{const b=document.querySelector('button[aria-label=\"Open full screen city map\"]');if(!b)return false;b.click();return true})()");if(opened)break;await delay(1200);}
if(!opened)throw Error('Actual HUD map button not available');
if(id==='city-grocery'){
  for(let i=0;i<65;i++){if(await evaluate("Boolean(document.querySelector('input[placeholder=\"Place, street or district\"]'))"))break;await delay(850);}
  await delay(1300);
  let m=await send('Page.captureScreenshot',{format:'png'});writeFileSync(join(process.cwd(),'docs/freecity/current-game-map.png'),Buffer.from(m.data,'base64'));
  await evaluate("(()=>{const b=[...document.querySelectorAll('button')].find(x=>(x.textContent||'').trim()==='City');if(b)b.click();return !!b})()");
  await delay(1200);
  m=await send('Page.captureScreenshot',{format:'png'});writeFileSync(join(process.cwd(),'docs/freecity/current-game-map-city.png'),Buffer.from(m.data,'base64'));
  console.log('Captured current map and core zoom');
}
let found=false;
for(let i=0;i<18;i++){found=await evaluate("(()=>{const input=document.querySelector('input[placeholder=\"Place, street or district\"]');if(!input)return false;Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(input,"+jsName+");input.dispatchEvent(new Event('input',{bubbles:true}));return true})()");if(found)break;await delay(1200);}
if(!found)throw Error('Map search field not available');
let selected=false;
for(let i=0;i<18;i++){selected=await evaluate("(()=>{if([...document.querySelectorAll('h3')].some(x=>(x.textContent||'').toLowerCase().includes("+jsName+".toLowerCase())))return true;const b=[...document.querySelectorAll('button')].find(x=>(x.textContent||'').toLowerCase().includes("+jsName+".toLowerCase()));if(b)b.click();return false})()");if(selected)break;await delay(1200);}
if(!selected)throw Error(name+' not selected; inspect map search UI');
let travel=false;
for(let i=0;i<12;i++){travel=await evaluate("(()=>{const b=[...document.querySelectorAll('button')].find(x=>/Fast Travel/i.test(x.textContent||''));if(!b)return false;b.click();return true})()");if(travel)break;await delay(1200);}
if(!travel)throw Error('Fast travel unavailable in map inspector');
for(let i=0;i<65;i++){await delay(1000);if(hits.some(x=>x.status===200)&&await evaluate('Boolean(window.__FC_RENDER_INFO__)'))break;}
await delay(4500);
const before=await evaluate('window.__FC_RENDER_INFO__||null');
const capture=async name=>{const s=await send('Page.captureScreenshot',{format:'png'});writeFileSync(join(out,name),Buffer.from(s.data,'base64'))};
await capture('game-spawn.png');
let interiorEntered=false,interiorExited=false;
if(allowEntry==='yes'){
  await send('Input.dispatchKeyEvent',{type:'keyDown',code:'KeyE',key:'e'});await delay(180);await send('Input.dispatchKeyEvent',{type:'keyUp',code:'KeyE',key:'e'});
  for(let i=0;i<18;i++){await delay(700);if(await evaluate('window.__FC_RENDER_INFO__?.activeInteriorId==='+jsId)){interiorEntered=true;break;}}
  if(interiorEntered){await capture('game-interior.png');await send('Input.dispatchKeyEvent',{type:'keyDown',code:'Escape',key:'Escape'});await delay(200);await send('Input.dispatchKeyEvent',{type:'keyUp',code:'Escape',key:'Escape'});await delay(1500);if(await evaluate('window.__FC_RENDER_INFO__?.activeInteriorId!==null')){await evaluate("(()=>{const b=[...document.querySelectorAll('button')].find(x=>/^EXIT$/i.test((x.textContent||'').trim())||/Exit building/i.test(x.getAttribute('aria-label')||''));if(b){b.click();return true}return false})()");await delay(800);if(await evaluate('window.__FC_RENDER_INFO__?.activeInteriorId!==null')){await send('Input.dispatchKeyEvent',{type:'keyDown',code:'Escape',key:'Escape'});await delay(200);await send('Input.dispatchKeyEvent',{type:'keyUp',code:'Escape',key:'Escape'});}}}
  for(let i=0;i<12;i++){await delay(600);if(await evaluate('window.__FC_RENDER_INFO__?.activeInteriorId===null')){interiorExited=true;break;}}
}
await delay(2300);
await evaluate("document.querySelector('canvas')?.focus(); true");
const start=await evaluate('window.__FC_RENDER_INFO__||null');
await send('Input.dispatchKeyEvent',{type:'keyDown',code:allowEntry==='yes'?'KeyW':'KeyS',key:allowEntry==='yes'?'w':'s'});await delay(1800);await send('Input.dispatchKeyEvent',{type:'keyUp',code:allowEntry==='yes'?'KeyW':'KeyS',key:allowEntry==='yes'?'w':'s'});await delay(800);
const after=await evaluate('window.__FC_RENDER_INFO__||null');
await capture('game-approach.png');
const move=start?.playerPos&&after?.playerPos?Math.hypot(after.playerPos[0]-start.playerPos[0],after.playerPos[2]-start.playerPos[2]):0;
const near=Boolean(after?.playerPos)&&Math.hypot(after.playerPos[0]-Number(cx),after.playerPos[2]-Number(cz))<Math.max(60,Math.hypot(before.playerPos[0]-Number(cx),before.playerPos[2]-Number(cz))+20);
const result={id,name,near,interiorExpected:allowEntry==='yes',interiorEntered,interiorExited,assetHttp200:hits.some(x=>x.status===200),hits,assetLoads,before,after,movedMeters:move,errors,warnings,failed,pass:hits.some(x=>x.status===200)&&Boolean(after)&&!after.webglContextLost&&near&&move>1&&(allowEntry!=='yes'||(interiorEntered&&interiorExited))&&errors.length===0&&failed.length===0};
writeFileSync(join(out,'game-qa.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));if(!result.pass)process.exitCode=1;
}finally{ws?.close();proc.kill()}







