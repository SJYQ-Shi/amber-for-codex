// Bound to the existing local launcher. Exit when that browser session ends.
import fs from 'node:fs';
import {spawn} from 'node:child_process';
import {randomUUID} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {setTimeout as wait} from 'node:timers/promises';
import {installAmber as amber} from './amber.mjs';
import {installAmber as classic} from './classic/amber.mjs';
import {installCenter} from './center.mjs';
const here=fileURLToPath(import.meta.url),ticket=new URL('./watch.token',import.meta.url);
const read=name=>fs.readFileSync(new URL(name,import.meta.url),'utf8');
const css=[read('glass.css'),read('classic/glass.css')];
const centerCSS=read('center.css');
const keys=['glass','blur','warm','round','speed','light','focus','timeline','marker','fold','classic','watch','ultra','persistent','warning'];
const limits={glass:[55,100],blur:[0,40],warm:[0,24],round:[14,34],speed:[60,150],light:[0,120]};
const safe=values=>Object.fromEntries(keys.filter(k=>Number.isInteger(values?.[k])).map(k=>{
 const [lo,hi]=limits[k]||[0,1];return [k,Math.max(lo,Math.min(hi,values[k]))];
}));
const destination=new URL('./preferences.json',import.meta.url);
const lighting=new URL('./appearance.json',import.meta.url);
const isMode=n=>n===0||n===1||n===2;
function readMode(){
 try{
  if(!fs.existsSync(lighting))return 0;
  const mode=JSON.parse(read('appearance.json')).mode;
  return isMode(mode)?mode:0;
 }catch{return 0}
}
function store(values){
 const data=safe(values);
 if(Object.keys(data).length!==keys.length)throw Error('Incomplete settings');
 writeAtomic(destination,data);
 return data;
}
function writeAtomic(file,data){
 const temp=new URL('./amber-'+randomUUID()+'.tmp',destination);
 try{
  fs.writeFileSync(temp,JSON.stringify(data,null,2),{encoding:'utf8',flag:'wx'});
  fs.renameSync(temp,file);
 }finally{try{fs.unlinkSync(temp)}catch{}}
}
// The action has no user-provided executable, arguments, paths or code.
function restoreOriginal(){
 return new Promise(resolve=>{
  const runner=fileURLToPath(new URL('./restore-original.py',import.meta.url));
  const proc=spawn(process.env.AMBER_PYTHON,['-B','-E','-s',runner],{windowsHide:true,stdio:'ignore',timeout:6000});
  proc.once('error',()=>resolve(false));
  proc.once('close',code=>resolve(code===0));
 });
}
export function saved(){try{return safe(JSON.parse(read('preferences.json')))}catch{return {}}}
function origin(port){
 if(!Number.isInteger(port)||port<1024||port>65535)throw Error('Invalid port');
 return '127.0.0.1:'+port;
}
async function get(port,path){
 const r=await fetch('http://'+origin(port)+'/json/'+path,{signal:AbortSignal.timeout(1300),redirect:'error'});
 if(!r.ok)throw Error('Unavailable');
 return r.json();
}
function update(port,page,mode,prefs,permit,record){
 const u=new URL(page.webSocketDebuggerUrl);
 if(u.protocol!=='ws:'||u.host!==origin(port)||!u.pathname.startsWith('/devtools/page/'))return false;
 const chosen=prefs.classic===1?1:0,version=chosen?'5.0':'5.5.2';
 const lightMode=readMode();
 const state=`(()=>{if(location.protocol!=='app:'||location.hostname!=='-'||window.top!==window)return 'skip';
 const frame=document.querySelector('[data-app-shell-frame]'),hub=document.getElementById('amber-center'),s=document.getElementById('amber-codex-glass-v1')||document.getElementById('amber-reading')?.amberOwner||hub?.amberOwner;
 if('${mode}'==='success'||'${mode}'==='failure'){s?.amberAck?.('${mode}'==='success');return 'ok'}
 if('${mode}'==='light-error'){s?.amberLightError?.();return 'ok'}
 if('${mode}'==='remove'){
  if(!s?.amberRelease)return 'skip';
  s.amberRelease();s.remove();return 'ok'
 }
 if(!frame)return 'skip';
 if('${mode}'==='check')s?.amberLighting?.(${lightMode});
 if('${mode}'==='check'&&${prefs.watch===0})return s?.amberPoll?.()||'skip';
 if(!s?.amberSet)return '${mode}'==='preview'?'skip':'install';
 const healthy=s.sheet?.cssRules.length&&s.amberFrame===frame&&hub?.shadowRoot&&hub.amberOwner===s&&typeof s.amberPoll==='function'&&typeof s.amberLighting==='function'&&document.getElementById('amber-settings-5')?.sheet?.cssRules.length&&(s.amberVersion!=='5.5.2'||document.getElementById('amber-reading')?.shadowRoot&&document.getElementById('amber-astra-sky')&&document.getElementById('amber-access-rim'));
 if('${mode}'==='check'&&healthy)return s.amberPoll();
 if('${mode}'==='preview'&&healthy&&s.amberVersion==='${version}')return s.amberSet(${JSON.stringify(prefs)})?'ok':'skip';
 return 'install'})()`;
 return new Promise(resolve=>{
  const ws=new WebSocket(u);
  const finish=ok=>{clearTimeout(timer);resolve(ok);ws.close()};
  const timer=setTimeout(()=>finish(false),2800);
  const send=(id,expression)=>ws.send(JSON.stringify({id,method:'Runtime.evaluate',params:{expression,returnByValue:true}}));
  ws.onopen=()=>send(1,state);
  ws.onmessage=event=>{
   const data=JSON.parse(event.data);
   const value=data.result?.result?.value;
   if(data.id===1&&mode==='check'&&record&&permit()&&(value==='panel'||value&&typeof value==='object')){
    record(page,value);finish(true);
   }else if(data.id===1&&value==='install'&&permit()){
    const apply=(chosen?classic:amber).toString();
    const expression=`(()=>{if(location.protocol!=='app:'||location.hostname!=='-'||window.top!==window)return false;
     const frame=document.querySelector('[data-app-shell-frame]');if(!frame)return false;
     const install=(${apply});
     const s=document.getElementById('amber-codex-glass-v1')||document.getElementById('amber-reading')?.amberOwner||document.getElementById('amber-center')?.amberOwner;
     if(s?.amberRelease)s.amberRelease();
     document.getElementById('amber-settings-5')?.remove();
     document.getElementById('amber-reading')?.remove();
     document.getElementById('amber-selection-glide')?.remove();
     if(!install(${JSON.stringify(css[chosen])},${JSON.stringify(prefs)}))return false;
     const style=document.getElementById('amber-codex-glass-v1');
     style.amberVersion='${version}';style.amberFrame=frame;
     return (${installCenter.toString()})(style,${JSON.stringify(prefs)},${JSON.stringify(centerCSS)},false,${lightMode})})()`;
    send(2,expression);
   }else if(data.id)finish(value==='ok'||value===true);
  };
  ws.onerror=()=>finish(false);
  ws.onclose=()=>{clearTimeout(timer);resolve(false)};
 });
}
export async function refresh(port,mode,prefs=saved(),permit=()=>true,record=null){
 if(!['repair','preview','check','remove'].includes(mode))return false;
 const pages=(await get(port,'list')).filter(p=>p.type==='page'&&p.url.startsWith('app://-/'));
 if(!permit())return false;
 return (await Promise.all(pages.map(p=>update(port,p,mode,safe(prefs),permit,record)))).some(Boolean);
}
function current(token){try{return fs.readFileSync(ticket,'utf8')===token}catch{return false}}
export function endWatch(){try{fs.unlinkSync(ticket)}catch{}}
async function identity(port){
 const v=await get(port,'version');
 const u=new URL(v.webSocketDebuggerUrl);
 if(u.host!==origin(port)||u.protocol!=='ws:'||!u.pathname.startsWith('/devtools/browser/'))throw Error('Unexpected browser');
 return u.pathname;
}
export async function startWatch(port,enabled=true){
 endWatch();
 if(!enabled)return;
 const key=await identity(port),token=randomUUID();
 fs.writeFileSync(ticket,token,'utf8');
 const task=spawn(process.execPath,[here,'--watch',String(port),token],{stdio:['ignore','ignore','ignore','ipc'],windowsHide:true,detached:true});
 task.once('error',()=>{if(current(token))endWatch()});
 await new Promise((yes,no)=>task.send(key,err=>err?no(err):yes()));
 task.disconnect();task.unref();
}
async function follow(port,token,key){
 let misses=0,open=false;
 while(current(token)){
  if(open)await wait(330);else await wait(1800);
  if(!current(token))break;
  try{
   if(await identity(port)!==key)break;
   const v=saved(),requests=[],permit=()=>current(token);
   open=false;
   await refresh(port,'check',v,permit,(page,request)=>{
    open=true;if(request!=='panel')requests.push({page,request});
   });
   for(const {page,request} of requests){
    if(!permit())break;
    const reply=ok=>update(port,page,ok?'success':'failure',v,permit);
    try{
     if(request.action==='lighting'){
      if(!isMode(request.mode))continue;
      try{writeAtomic(lighting,{mode:request.mode})}
      catch{await update(port,page,'light-error',{},permit)}
     }else if(request.action==='save'){
      const data=store(request.settings);
      await reply(true);
      if(permit())await refresh(port,'preview',data,permit);
     }else if(request.action==='repair'){
      if(!await update(port,page,'repair',saved(),permit))await reply(false);
     }else if(request.action==='restore'){
      if(!await restoreOriginal()){await reply(false);continue}
      if(permit())endWatch();
      await refresh(port,'remove');return;
     }else await reply(false);
    }catch{await reply(false).catch(()=>{})}
   }
   misses=0;
  }catch{if(++misses>=3)break}
 }
 if(current(token))endWatch();
}
if(process.argv[1]===here&&process.argv[2]==='--watch'&&process.connected){
 process.once('message',key=>follow(Number(process.argv[3]),process.argv[4],key));
}
