import {spawn} from 'node:child_process';import {mkdirSync,writeFileSync} from 'node:fs';import {join} from 'node:path';import {setTimeout as delay} from 'node:timers/promises';
const out=join(process.cwd(),'docs/freecity/street-hud-qa');mkdirSync(out,{recursive:true});
const port=9253,proc=spawn('C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',['--headless=new','--no-first-run','--disable-sync','--ignore-gpu-blocklist','--window-size=1366,768','--remote-debugging-port='+port,'--user-data-dir='+join(process.env.TEMP,'fc-street-hud-qa'),'about:blank'],{stdio:'ignore'});
let ws;
try{
 let target;for(let i=0;i<60;i++){try{target=(await(await fetch('http://127.0.0.1:'+port+'/json/list')).json()).find(x=>x.type==='page');if(target)break;}catch{}await delay(500);}
 if(!target)throw Error('browser not ready');
 ws=new WebSocket(target.webSocketDebuggerUrl);await new Promise((res,rej)=>{ws.addEventListener('open',res,{once:true});ws.addEventListener('error',rej,{once:true});});
 let id=0;const pending=new Map(),errors=[],failed=[];ws.addEventListener('message',e=>{const m=JSON.parse(String(e.data));if(m.id&&pending.has(m.id)){let [res,rej]=pending.get(m.id);pending.delete(m.id);m.error?rej(Error(m.error.message)):res(m.result);}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description??m.params.exceptionDetails.text);else if(m.method==='Network.responseReceived'&&m.params.response.status>=400)failed.push({url:m.params.response.url,status:m.params.response.status});});
 const send=(method,params={})=>new Promise((res,rej)=>{const n=++id;pending.set(n,[res,rej]);ws.send(JSON.stringify({id:n,method,params}));});
 const ev=async expression=>{const r=await send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description??'Eval error');return r.result.value;};
 const wait=async(p,label,n=60)=>{for(let i=0;i<n;i++){if(await ev(p))return;await delay(650);}throw Error(label);};
 const shot=async n=>writeFileSync(join(out,n+'.png'),Buffer.from((await send('Page.captureScreenshot',{format:'png'})).data,'base64'));
 await send('Runtime.enable');await send('Network.enable');await send('Page.enable');await send('Emulation.setDeviceMetricsOverride',{width:1366,height:768,deviceScaleFactor:1,mobile:false});
 await send('Page.navigate',{url:'http://127.0.0.1:3018/?autostart=1'});
 await wait('Boolean(window.__FC_RENDER_INFO__ && window.__freecityStore)','Game not ready',120);
 await ev("(async()=>{const m=await import('/src/ui/hud/HudLayout.tsx');m.useHudLayout.setState({preset:'Street'});const s=window.__freecityStore.getState();s.setTimeOfDay?.(17.1);s.setCameraPerspective('third-person');document.querySelector('canvas')?.focus();[...document.querySelectorAll('button')].find(x=>/got it/i.test(x.textContent||''))?.click();return true})()");
 await wait("Boolean(document.querySelector('[aria-label=\"FreeCity street HUD\"]'))",'Street HUD not visible');
 await delay(8500);await shot('01-street-hud');
 let hud=await ev("JSON.stringify({hud:document.querySelector('[aria-label=\"FreeCity street HUD\"]')?.getBoundingClientRect().toJSON(),radar:document.querySelector('.street-radar-map')?.getBoundingClientRect().toJSON(),screen:[innerWidth,innerHeight],render:window.__FC_RENDER_INFO__})");
 await ev("document.querySelector('.street-actions button[aria-label=\"Open full screen city map\"]').click();true");await wait("window.__freecityStore.getState().isMapOpen",'Map not opened');await shot('02-map');
 await ev("window.__freecityStore.getState().setMapOpen(false);true");await wait("!window.__freecityStore.getState().isMapOpen",'Map not closed');
 const beforeView=await ev("window.__freecityStore.getState().cameraPerspective");
 await ev("document.querySelector('[aria-label=\"Change camera perspective\"]').click();true");await wait("window.__freecityStore.getState().cameraPerspective!=="+JSON.stringify(beforeView),'Camera not changed');await delay(800);await shot('03-first-person');
 await ev("window.__freecityStore.getState().setCameraPerspective('third-person');true");
 await ev("document.querySelector('[aria-label=\"Switch to full HUD\"]').click();true");await wait("!document.querySelector('[aria-label=\"FreeCity street HUD\"]')",'Full HUD switching failed');
 await ev("(async()=>{(await import('/src/ui/hud/HudLayout.tsx')).useHudLayout.setState({preset:'Street'});return true})()");
 await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await delay(2300);await shot('04-mobile-street-hud');
 const mobile=await ev("JSON.stringify({hud:document.querySelector('[aria-label=\"FreeCity street HUD\"]')?.getBoundingClientRect().toJSON(),radar:document.querySelector('.street-radar-map')?.getBoundingClientRect().toJSON(),width:innerWidth,document:document.documentElement.scrollWidth})");
 let result={desktop:JSON.parse(hud),mobile:JSON.parse(mobile),mapWorks:true,cameraWorks:true,fullHudWorks:true,errors,failed,pass:errors.length===0&&failed.length===0};writeFileSync(join(out,'qa.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result));if(!result.pass)process.exitCode=1;
}finally{ws?.close();proc.kill();}

