import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
const port=9238, url=process.argv[2]??'http://127.0.0.1:3018/?autostart=1';
const out=join(process.cwd(),'blender-assets','plaza','realism-v2');
const proc=spawn('C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',['--headless=new','--no-first-run','--disable-sync','--ignore-gpu-blocklist','--window-size=1366,768','--remote-debugging-port='+port,'--user-data-dir='+join(process.env.TEMP,'fc-dream-house-v2-qa-retry'),'about:blank'],{stdio:'ignore'});
let ws;
try{
let target;
for(let i=0;i<65;i++){try{const a=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();target=a.find(x=>x.type==='page');if(target)break;}catch{}await delay(400)}
if(!target)throw Error('Browser did not start');
ws=new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve,reject)=>{ws.addEventListener('open',resolve,{once:true});ws.addEventListener('error',reject,{once:true})});
let seq=0,pending=new Map(),errors=[],warnings=[],failed=[],hits=[],assetLoads=[];
ws.addEventListener('message',ev=>{const m=JSON.parse(String(ev.data));if(m.id&&pending.has(m.id)){const [res,rej]=pending.get(m.id);pending.delete(m.id);m.error?rej(Error(m.error.message)):res(m.result)}else if(m.method==='Network.responseReceived'){const {url,status}=m.params.response;if(url.includes('arcade-realism-v2.glb'))hits.push({url,status});if(url.includes('/models/blender/') && (url.includes('.glb')||url.includes('manifest.json')))assetLoads.push({url,status});if(status>=400)failed.push({url,status})}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.text);else if(m.method==='Runtime.consoleAPICalled'&&m.params.type==='warning')warnings.push(m.params.args.map(a=>a.value??a.description??'').join(' '));else if(m.method==='Runtime.consoleAPICalled'&&m.params.type==='error')errors.push(m.params.args.map(a=>a.value??a.description??'').join(' '))});
const send=(method,params={})=>new Promise((res,rej)=>{const id=++seq;pending.set(id,[res,rej]);ws.send(JSON.stringify({id,method,params}))});
const evaluate=async expression=>(await send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true})).result.value;
await send('Network.enable');await send('Runtime.enable');await send('Page.enable');await send('Page.navigate',{url});
for(let i=0;i<65;i++){await delay(1000);if(hits.some(x=>x.status===200)&&await evaluate('Boolean(window.__FC_RENDER_INFO__)'))break;}
await evaluate("document.querySelector('canvas')?.focus(); [...document.querySelectorAll('button')].find(x=>/got it/i.test(x.textContent||''))?.click(); true");
await delay(1800);
const before=await evaluate('window.__FC_RENDER_INFO__||null');
const capture=async name=>{const s=await send('Page.captureScreenshot',{format:'png'});writeFileSync(join(out,name),Buffer.from(s.data,'base64'))};
await capture('game-spawn.png');
await send('Input.dispatchKeyEvent',{type:'keyDown',code:'KeyW',key:'w'});await delay(2200);await send('Input.dispatchKeyEvent',{type:'keyUp',code:'KeyW',key:'w'});
await delay(1700);
const after=await evaluate('window.__FC_RENDER_INFO__||null');
await capture('game-approach.png');
const move=before?.playerPos&&after?.playerPos?Math.hypot(after.playerPos[0]-before.playerPos[0],after.playerPos[2]-before.playerPos[2]):0;
const result={assetHttp200:hits.some(x=>x.status===200),hits,assetLoads,before,after,movedMeters:move,errors,warnings,failed,pass:hits.some(x=>x.status===200)&&Boolean(after)&&!after.webglContextLost&&move>1&&errors.length===0};
writeFileSync(join(out,'game-qa.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));if(!result.pass)process.exitCode=1;
}finally{ws?.close();proc.kill()}

