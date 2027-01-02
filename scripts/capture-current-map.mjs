import {spawn} from 'node:child_process';
import {writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
const port=9251,profile=join(process.env.TEMP,'fc-current-map-qa');
const proc=spawn('C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',['--headless=new','--no-first-run','--disable-sync','--ignore-gpu-blocklist','--window-size=1600,1000','--remote-debugging-port='+port,'--user-data-dir='+profile,'about:blank'],{stdio:'ignore'});
let ws;
try{
let target;
for(let i=0;i<50;i++){try{target=(await(await fetch('http://127.0.0.1:'+port+'/json/list')).json()).find(x=>x.type==='page');if(target)break}catch{}await delay(400)}
if(!target)throw Error('Browser launch failed');
ws=new WebSocket(target.webSocketDebuggerUrl);await new Promise((res,rej)=>{ws.addEventListener('open',res,{once:true});ws.addEventListener('error',rej,{once:true})});
let seq=0;const pending=new Map();
ws.addEventListener('message',ev=>{const m=JSON.parse(ev.data);if(m.id&&pending.has(m.id)){const [r,j]=pending.get(m.id);pending.delete(m.id);m.error?j(Error(m.error.message)):r(m.result)}});
const send=(method,params={})=>new Promise((r,j)=>{const id=++seq;pending.set(id,[r,j]);ws.send(JSON.stringify({id,method,params}))});
const evalJs=async expr=>(await send('Runtime.evaluate',{expression:expr,awaitPromise:true,returnByValue:true})).result.value;
await send('Page.enable');
await send('Page.navigate',{url:'http://127.0.0.1:3018/?autostart=1'});
for(let i=0;i<65;i++){
 let ok=await evalJs("(()=>{[...document.querySelectorAll('button')].find(x=>/got it/i.test(x.textContent||''))?.click();const b=document.querySelector('button[aria-label=\"Open full screen city map\"]');if(!b)return false;b.click();return true})()");
 if(ok)break;await delay(800)
}
for(let i=0;i<35;i++){if(await evalJs("Boolean(document.querySelector('input[placeholder=\"Place, street or district\"]'))"))break;await delay(800)}
await delay(2200);
const isMap=await evalJs("Boolean(document.querySelector('input[placeholder=\"Place, street or district\"]'))");
if(!isMap)throw Error('Full map did not open');
const shot=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});writeFileSync('docs/freecity/current-game-map.png',Buffer.from(shot.data,'base64'));
console.log('Saved actual current full map screenshot');
await evalJs("(()=>{const b=[...document.querySelectorAll('button')].find(x=>(x.textContent||'').trim()==='City');if(!b)return false;b.click();return true})()");
await delay(1800);
const detail=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});
writeFileSync('docs/freecity/current-game-map-city.png',Buffer.from(detail.data,'base64'));
console.log('Saved city core detail screenshot');
}finally{ws?.close();proc.kill()}

