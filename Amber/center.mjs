// The settings UI lives in a shadow root. Only the local theme can consume
// a pending numeric preset or a fixed restore command. No network in the page.
export function installCenter(sheet,initial,css,standalone=false,initialLight=0){
 if(!sheet?.amberSet||!sheet.amberRelease||!document.body)return false;
 const frame=sheet.amberFrame,root=document.createElement('div'),events=new AbortController();
 document.getElementById('amber-center')?.remove();
 root.id='amber-center';
 const sh=root.attachShadow({mode:'open'});
 const $=sel=>sh.querySelector(sel),all=sel=>Array.from(sh.querySelectorAll(sel));
 const dom=(tag,parent,attrs={},content='')=>{
  const n=document.createElement(tag);
  for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);
  if(content)n.textContent=content;
  parent.append(n);return n;
 };
 const style=dom('style',sh,{},css);
 const svg=(parent,name)=>{
  const icons={
   sliders:'M3 6h4m4 0h10M3 18h10m4 0h4M7 6a2 2 0 1 0 4 0 2 2 0 0 0-4 0M13 18a2 2 0 1 0 4 0 2 2 0 0 0-4 0',
   close:'M6 6l12 12M6 18 18 6',
   undo:'M4 5v6h6M4 11a8 8 0 1 1 2 7',
   check:'M5 12l4 4L19 6',
   prism:'M12 2 3 10l9 12 9-12Z M3 10h18M12 2l-4 8 4 12 4-12Z',
   ring:'M12 12C9 7 8 6.8 6 6.8 0 6.8 0 17.2 6 17.2 8 17.2 9 17 12 12S16 6.8 18 6.8C24 6.8 24 17.2 18 17.2 16 17.2 15 17 12 12Z',
   warn:'M10.3 4a2 2 0 0 1 3.4 0l8.1 14a2 2 0 0 1-1.7 3H3.9a2 2 0 0 1-1.7-3Z M12 9v5M12 17v.2',
   book:'M12 6C9 4 5 4 2 4v15c3 0 7 0 10 2 3-2 7-2 10-2V4c-3 0-7 0-10 2Zm0 0v15',
   spark:'M12 2c1 7 3 9 10 10-7 1-9 3-10 10-1-7-3-9-10-10 7-1 9-3 10-10Z',
   play:'M6 4v16l13-8Z',
   moon:'M20 14A9 9 0 0 1 10 3a9 9 0 1 0 10 11Z',
   sun:'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10Z',
   more:'M5 9l7 7 7-7'
  };
  const ns='http://www.w3.org/2000/svg',el=document.createElementNS(ns,'svg'),path=document.createElementNS(ns,'path');
  el.setAttribute('viewBox','0 0 24 24');el.setAttribute('aria-hidden','true');el.setAttribute('focusable','false');path.setAttribute('d',icons[name]);
  el.append(path);parent.append(el);return el;
 };
 const gem=parent=>dom('span',parent,{class:'gem','aria-hidden':'true'});
 const btn=(parent,c,title,props={})=>dom('button',parent,{type:'button',class:c,...props},title);
 const trigger=btn(sh,'launch','',{'aria-label':'琥珀控制中心','aria-controls':'center','aria-expanded':'false','aria-haspopup':'dialog',title:'琥珀控制中心'});
 gem(trigger);dom('span',trigger,{class:'name'},'琥珀');svg(trigger,'sliders');
 const panel=dom('section',sh,{id:'center',role:'dialog','aria-labelledby':'title',hidden:''});
 const header=dom('header',panel);
 gem(header);dom('h2',header,{id:'title'},'琥珀控制中心');
 dom('span',header,{class:'version'},'5.5.2');
 const dayNight=btn(header,'day-night','',{role:'switch','aria-checked':'false','aria-label':'夜间模式'});
 svg(dayNight,'sun');svg(dayNight,'moon');
 const x=btn(header,'close','',{'aria-label':'关闭控制中心',title:'关闭'});svg(x,'close');
 const bar=dom('nav',panel,{role:'tablist','aria-label':'设置分组'});
 const body=dom('div',panel,{class:'body'});
 const tabs=[],pages=[];
 const mainLabels=['外观','独立特效','阅读与维护'];
 mainLabels.forEach((name,i)=>{
  const t=btn(bar,'tab','',{role:'tab',id:'tab'+i,'aria-controls':'page'+i});
  svg(t,['sliders','spark','book'][i]);dom('span',t,{},name);
  tabs.push(t);
  pages.push(dom('section',body,{role:'tabpanel',id:'page'+i,'aria-labelledby':'tab'+i,hidden:''}));
  t.onclick=()=>tab(i);
  t.onkeydown=e=>{
   const k=e.key;
   if(!['ArrowLeft','ArrowRight','Home','End'].includes(k))return;
   const n=k==='Home'?0:k==='End'?2:(i+(k==='ArrowLeft'?-1:1)+3)%3;
   e.preventDefault();tab(n);tabs[n].focus();
  };
 });
 const fields=[
  ['glass','玻璃不透明度',55,100,'%'],['blur','背景模糊',0,40,' px'],['warm','暖色浓度',0,24,'%'],
  ['round','输入框圆角',14,34,' px'],['light','边缘光强度',0,120,'%'],['speed','动画速度',60,150,'%']
 ];
 const presets=[['轻透',[69,31,3,28,76,100]],['均衡',[86,22,6,25,90,100]],['暖纸',[98,8,16,20,52,85]]];
 const effects=[
  ['ultra','Astra Ultra','金色棱光斜切，输入框收紧圆角','prism'],
  ['persistent','Astra 持续','梅紫双环交织，输入框更圆润','ring'],
  ['warning','完全访问警示','赤红边框、扫描光和两侧警示灯','warn']
 ];
 const reading=[
  ['focus','沉浸阅读','滚动或输入时淡化侧栏和顶栏'],
  ['timeline','时间轴与目录','快速跳转到提问和回复小节'],
  ['marker','侧栏选中指示条','跟随会话移动，悬停显示长标题'],
  ['fold','长代码折叠按钮','手动展开或收起长代码块'],
  ['watch','窗口自动修复','为新窗口和刷新后的窗口加载琥珀'],
  ['classic','使用 5.0 外观','保存后切换，暂停特效和阅读增强']
 ];
 const defaults={};
 fields.forEach(([k],i)=>defaults[k]=presets[1][1][i]);
 for(const [k] of effects.concat(reading))defaults[k]=+(k!=='classic');
 const normal=m=>Object.fromEntries(Object.entries(defaults).map(([k,v])=>[k,Number.isInteger(m?.[k])?m[k]:v]));
 let original=normal(initial),draft={...original},selected=0,waiting=null,timeout=0,previewFrame=0,restoreMode=false,prevFocus=null;
 const sendPreview=sheet.amberSet,release=sheet.amberRelease;
 const presetsBar=dom('div',pages[0],{class:'presets'});
 const choose=presets.map(([name,vals],i)=>{
  const b=btn(presetsBar,'preset','',{'data-index':i});
  dom('span',b,{class:'sample'});dom('span',b,{},name);svg(b,'check');
  b.onclick=()=>{fields.forEach(([k],j)=>draft[k]=vals[j]);changed()};return b;
 });
 const controls=dom('div',pages[0],{class:'card'});
 const ranges=fields.map(([k,name,lo,hi,unit])=>{
  const row=dom('div',controls,{class:'field'});
  dom('label',row,{for:'field-'+k},name);
  const range=dom('input',row,{id:'field-'+k,type:'range',min:lo,max:hi,step:1,'aria-label':name});
  const out=btn(row,'field-value','',{'aria-controls':range.id,'data-reset':k});
  out.onclick=()=>{
   if(waiting||draft[k]===original[k])return;
   draft[k]=original[k];changed();
   range.focus({preventScroll:true});
   status.textContent=name+'已还原为 '+original[k]+unit;
  };
  range.oninput=()=>{draft[k]=Number(range.value);changed()};
  return {range,out,k,name,unit,lo,hi};
 });
 const toggles=new Map();
 for(const [page,items] of [[pages[1],effects],[pages[2],reading]]){
  const block=dom('div',page,{class:'card '+(page===pages[1]?'modes':'reading')});
  for(const [key,title,hint,icon] of items){
   const row=btn(block,'option','',{role:'switch','aria-checked':'false','data-key':key,'aria-labelledby':key+'-name','aria-describedby':key+'-hint'});
   if(icon)svg(dom('span',row,{class:'tile'}),icon);
   const label=dom('span',row,{class:'copy'});
   dom('strong',label,{id:key+'-name'},title);
   dom('small',label,{id:key+'-hint'},hint);
   dom('span',row,{class:'switch','aria-hidden':'true'});
   row.onclick=()=>{draft[key]=1-draft[key];changed()};
   toggles.set(key,row);
  }
 }
 const legend=dom('p',pages[1],{class:'hint'},'仅调节视觉效果。完全访问警示可叠加在任一档位上。');
 const notes=dom('div',panel,{class:'notes'});
 const status=dom('span',notes,{role:'status','aria-live':'polite'});
 const follow=btn(notes,'follow','跟随客户端',{title:'恢复使用客户端自身的明暗设置'});
 const repair=btn(notes,'repair','立即修复');
 const demo=btn(notes,'demo','',{'aria-haspopup':'dialog'});svg(demo,'play');dom('span',demo,{},'全屏试播');
 const actions=dom('footer',panel);
 const restore=btn(actions,'restore','');svg(restore,'undo');dom('span',restore,{},'恢复原版');
 const undo=btn(actions,'undo','撤销'),save=btn(actions,'save','保存设置');
 const ask=dom('section',panel,{class:'ask',hidden:''});
 const prompt=dom('div',ask,{class:'prompt'});svg(prompt,'undo');dom('h3',prompt,{},'恢复安装前的外观？');
 dom('p',ask,{},'将移除所有窗口的琥珀效果，恢复原先的浅色和深色配色。已保存的琥珀参数会保留。');
 dom('p',ask,{},'完全退出客户端后，从原图标打开即可结束本次本地调试。');
 const answer=dom('div',ask,{class:'answer'});
 const cancel=btn(answer,'cancel','取消'),confirm=btn(answer,'confirm','确认恢复');
 const error=dom('div',ask,{class:'error',role:'status'});
 // This override changes the renderer's palette selector only. The client's
 // own preference stays intact, including changes that arrive while pinned.
 const html=document.documentElement;
 const palette=['','light','dark'];
 let choice=0,queuedLight=null,clientTheme=html.getAttribute('data-theme');
 let activeIris=null,irisHost=null,irisTimer=0,revision=0,disposed=false,fallback=null;
 const reduced=matchMedia('(prefers-reduced-motion:reduce),(prefers-reduced-transparency:reduce),(forced-colors:active)');
 function darkNow(){
  return choice?choice===2:!!frame.closest('[data-theme=dark],[data-color-scheme=dark],.dark');
 }
 function showChoice(){
  const isDark=darkNow();
  dayNight.setAttribute('aria-checked',isDark);
  dayNight.title=isDark?'切换至白天模式':'切换至夜间模式';
  follow.hidden=selected!==0||!choice;
 }
 function reflectLight(){
  if(disposed)return;
  if(lightObserver.takeRecords().length)clientTheme=html.getAttribute('data-theme');
  const target=palette[choice]||clientTheme;
  if(html.getAttribute('data-theme')!==target){
   lightObserver.disconnect();
   if(target===null)html.removeAttribute('data-theme');
   else html.setAttribute('data-theme',target);
   watchLight();
  }
  if(choice)html.dataset.amScheme=palette[choice];
  else html.removeAttribute('data-am-scheme');
  root.toggleAttribute('data-dark',darkNow());
  showChoice();
 }
 const lightObserver=new MutationObserver(()=>{
  clientTheme=html.getAttribute('data-theme');
  if(choice)reflectLight();else showChoice();
 });
 function watchLight(){lightObserver.observe(html,{attributes:true,attributeFilter:['data-theme']})}
 function stopIris(){
  ++revision;
  clearTimeout(irisTimer);irisTimer=0;
  activeIris?.skipTransition();activeIris=null;
  irisHost?.removeAttribute('data-am-iris-host');irisHost=null;
  fallback?.cancel();fallback=null;
  html.removeAttribute('data-am-iris');
  for(const name of ['--am-iris-x','--am-iris-y','--am-iris-size'])html.style.removeProperty(name);
 }
 // A scoped snapshot of a zoomed element can apply its zoom a second time.
 // Use only an unscaled, viewport-sized layer outside the panel. Never
 // resize, clone or change the app's own zoom to make a snapshot fit.
 function revealSurface(){
  for(let el=frame;el&&el!==document.body&&el!==html;el=el.parentElement){
   if(typeof el.startViewTransition!=='function'||el.activeViewTransition||el.contains(root))continue;
   const box=el.getBoundingClientRect();
   if(Math.abs(box.x)>1||Math.abs(box.y)>1||Math.abs(box.width-innerWidth)>1.5||Math.abs(box.height-innerHeight)>1.5)continue;
   const style=getComputedStyle(el);
   if(style.display==='contents'||style.transform!=='none'||Number(style.zoom)!==1||
      Math.abs((el.currentCSSZoom??1)-1)>.0001||
      Math.abs(box.width-el.offsetWidth)>1||Math.abs(box.height-el.offsetHeight)>1)continue;
   return el;
  }
  return null;
 }
 function finishLight(){
  reflectLight();
  if(waiting||restoreMode||panel.hidden)return;
  const title=choice===0?'已跟随客户端':choice===1?'白天模式':'夜间模式';
  status.textContent=isDirty()?title+'，其他调整待保存':title;
 }
 function cancelForResize(){
  if(!activeIris)return;
  stopIris();finishLight();
 }
 window.addEventListener('resize',cancelForResize,{signal:events.signal});
 document.addEventListener('visibilitychange',cancelForResize,{signal:events.signal});
 function changeLight(next,animate){
  if(disposed||![0,1,2].includes(next))return;
  const before=darkNow();
  stopIris();
  const id=revision;
  choice=next;
  const changed=before!==(choice?choice===2:clientTheme==='dark');
  if(!animate||!changed||reduced.matches||html.dataset.reducedMotion==='true'||document.hidden||html.dataset.contrast==='high'){
   finishLight();return;
  }
  const b=dayNight.getBoundingClientRect(),cx=b.left+b.width/2,cy=b.top+b.height/2;
  const distance=Math.hypot(Math.max(innerWidth-cx,cx),Math.max(innerHeight-cy,cy))+4;
  let applied=false;
  const commit=()=>{if(!applied&&!disposed&&id===revision){finishLight();applied=true}};
  const surface=!document.activeViewTransition&&revealSurface();
  if(surface){
   status.textContent='正在切换明暗…';
   irisHost=surface;irisHost.setAttribute('data-am-iris-host','');
   html.style.setProperty('--am-iris-x',cx+'px');html.style.setProperty('--am-iris-y',cy+'px');
   html.style.setProperty('--am-iris-size',Math.ceil(distance)+'px');
   html.dataset.amIris=before?'dawn':'dusk';
   try{
    const vt=activeIris=surface.startViewTransition(commit);
    vt.ready.catch(()=>{});
    const finish=()=>{if(id===revision){commit();activeIris=null;stopIris()}};
    irisTimer=setTimeout(cancelForResize,1550);
    vt.finished.then(finish,finish);return;
   }catch{stopIris()}
  }
  finishLight();
  fallback=panel.animate([{opacity:.84},{opacity:1}],{duration:200,easing:'ease-out'});
 }
 function selectLight(e,mode){
  if(!e.isTrusted||waiting||restoreMode||panel.hidden||standalone||exitStage)return;
  queuedLight=mode;changeLight(mode,true);
  if(mode===0)dayNight.focus({preventScroll:true});
 }
 dayNight.onclick=e=>selectLight(e,darkNow()?1:2);
 follow.onclick=e=>selectLight(e,0);
 sheet.amberLighting=mode=>{
  if(queuedLight===null&&mode!==choice)changeLight(mode,false);
 };
 sheet.amberLightError=()=>{status.textContent='明暗设置保存失败，请检查主题目录'};
 const isDirty=()=>Object.keys(defaults).some(k=>draft[k]!==original[k]);
 function tab(i){
  selected=i;
  tabs.forEach((t,n)=>{t.tabIndex=n===i?0:-1;t.setAttribute('aria-selected',n===i);pages[n].hidden=n!==i});
  body.scrollTop=0;panel.scrollTop=0;repair.hidden=i!==2;demo.hidden=i!==1||!sheet.amberStage;showChoice();
 }
 function paint(msg){
  for(const {range,out,k,name,unit,lo,hi} of ranges){
   const value=draft[k]+unit,reset='还原'+name+'至 '+original[k]+unit;
   const disabled=draft[k]===original[k];
   if(out.textContent===value&&out.disabled===disabled&&out.title===(disabled?'':reset))continue;
   range.value=draft[k];out.textContent=value;range.setAttribute('aria-valuetext',value);
   out.disabled=disabled;
   out.title=disabled?'':reset;
   out.setAttribute('aria-label',disabled?name+' '+value:reset);
   range.style.setProperty('--fill',((draft[k]-lo)/(hi-lo)*100).toFixed(2)+'%');
  }
  choose.forEach((b,i)=>b.setAttribute('aria-pressed',fields.every(([k],j)=>draft[k]===presets[i][1][j])));
  for(const [key,row] of toggles){
   row.setAttribute('aria-checked',!!draft[key]);
   row.disabled=!!draft.classic&&!['classic','watch'].includes(key);
  }
  legend.textContent=draft.classic?'5.0 外观下，三项特效暂停。':'特效不改变模型或实际权限。完全访问警示可以与档位特效叠加。';
  const changed=isDirty();
  undo.disabled=!changed||!!waiting;save.disabled=!changed||!!waiting;
  repair.disabled=!!waiting||changed;restore.disabled=!!waiting;
  demo.disabled=!!waiting;
  dayNight.disabled=restoreMode||!!waiting;follow.disabled=!!waiting;
  repair.title=changed?'请先保存或撤销更改':'重新加载当前主题';
  body.inert=!!waiting;bar.inert=!!waiting;
  status.textContent=msg||(draft.classic!==original.classic?'切换版本将在保存后生效':changed?'正在预览，关闭将撤销未保存的更改':original.classic?'当前为 5.0 外观':choice===2?'夜间模式':choice===1?'白天模式':'调整时实时预览');
  status.toggleAttribute('data-changed',changed);
  x.disabled=!!waiting;cancel.disabled=confirm.disabled=!!waiting;
 }
 function changed(){
  paint();
  if(!previewFrame)previewFrame=requestAnimationFrame(()=>{previewFrame=0;sendPreview(draft)});
 }
 function question(show){
  restoreMode=show;ask.hidden=!show;
  dayNight.disabled=show;
  for(const n of [bar,body,actions,notes])n.hidden=show;
  error.textContent='';
  (show?cancel:restore).focus({preventScroll:true});
 }
 function close(back=true){
  if(waiting||panel.hidden)return;
  cancelAnimationFrame(previewFrame);previewFrame=0;
  if(isDirty())sendPreview(original);
  draft={...original};panel.hidden=true;trigger.setAttribute('aria-expanded','false');
  if(restoreMode)question(false);
  if(back)(prevFocus?.isConnected&&prevFocus!==document.body&&prevFocus!==root?prevFocus:trigger).focus({preventScroll:true});
  prevFocus=null;
 }
 function open(){
  prevFocus=document.activeElement;
  position();if(root.inert||trigger.hidden)return;
  paint();panel.hidden=false;tab(selected);trigger.setAttribute('aria-expanded','true');
  tabs[selected].focus({preventScroll:true});
 }
 trigger.onclick=()=>panel.hidden?open():close();
 x.onclick=()=>close();
 undo.onclick=()=>{draft={...original};changed();paint('已撤销本次调整')};
 restore.onclick=()=>question(true);
 cancel.onclick=()=>question(false);
 function request(e,action){
  if(!e.isTrusted||waiting||panel.hidden||restoreMode!==(action==='restore'))return;
  cancelAnimationFrame(previewFrame);previewFrame=0;
  waiting={action,settings:action==='save'?{...draft}:undefined};
  paint(action==='save'?'正在保存设置…':'正在重新加载主题…');
  if(restoreMode)error.textContent='正在恢复原版…';
  timeout=setTimeout(()=>ack(false,'连接超时，请从备用控制中心修复主题'),9000);
 }
 save.onclick=e=>request(e,'save');confirm.onclick=e=>request(e,'restore');repair.onclick=e=>request(e,'repair');
 function ack(ok,msg){
  if(!waiting)return;
  clearTimeout(timeout);
  const action=waiting.action;
  waiting=null;
  if(ok&&action==='save'){original={...draft};sendPreview(original)}
  if(!ok&&restoreMode)error.textContent=msg||'恢复失败，原有设置已保留。';
  paint(ok?'设置已保存':msg||'操作失败，请重试');
 }
 sheet.amberPoll=()=>{
  if(queuedLight!==null&&waiting?.action!=='restore'){
   const mode=queuedLight;queuedLight=null;return {action:'lighting',mode};
  }
  if(waiting&&!waiting.sent){waiting.sent=true;return {action:waiting.action,settings:waiting.settings}}
  return panel.hidden?'ok':'panel';
 };
 sheet.amberAck=ack;
 sheet.amberSet=values=>{
  if(waiting)return true;
  const next=normal(values);
  if(!isDirty()&&Object.keys(defaults).every(k=>original[k]===next[k]))return true;
  original=next;draft={...original};paint();
  return sendPreview(original);
 };
 let exitStage=null;
 function openStage(){
  if(!sheet.amberStage||exitStage||waiting)return;
  const stage=dom('dialog',sh,{class:'stage','aria-label':'琥珀全屏试播'});
  stage.toggleAttribute('data-offline',standalone);
  const mark='/* Model light and permission warning';
  const offset=sheet.textContent.indexOf(mark);
  if(offset<0){stage.remove();return}
  const art=sheet.textContent.slice(offset).replaceAll('html:not([data-reduced-motion=true])',':host(:not([data-still]))').replaceAll('html body ',':host ');
  dom('style',stage,{},art);
  const player=sheet.amberStage(stage);
  const head=dom('div',stage,{class:'stage-head'});
  gem(head);dom('strong',head,{},'琥珀 · 全屏试播');
  const night=btn(head,'night','',{'aria-label':'切换试播明暗',title:'切换试播明暗'});
  const done=btn(head,'back','退出试播');svg(done,'close');done.hidden=standalone;
  const scene=dom('div',stage,{class:'scene'});
  const announce=dom('div',scene,{class:'announce','aria-live':'polite'});
  const symbol=dom('span',announce,{class:'symbol'});
  const title=dom('h1',announce);
  const detail=dom('p',announce);
  const sample=dom('div',scene,{'data-composer-placement':'sample',class:'sample-place','aria-hidden':'true'});
  const outer=dom('div',sample,{class:'sample-shell'});
  const inner=dom('div',outer,{'data-composer-surface-variant':'default',class:'surface'});
  const pin=dom('span',outer,{'data-am-emblem':''});
  dom('span',inner,{class:'guide'},'输入框预览');
  const baseline=dom('div',inner,{class:'baseline'});
  const badge=dom('span',baseline,{class:'sim-alert'});svg(badge,'warn');dom('span',badge,{},'完全访问警示');
  const tier=dom('span',baseline,{class:'tier'});
  const controls=dom('div',scene,{class:'stage-controls'});
  const selector=dom('div',controls,{class:'segments',role:'group','aria-label':'预览档位'});
  const choices=[['','普通','spark','琥珀','柔和的象牙白与陶土暖光'],['ultra','Ultra','prism','Astra Ultra','金色棱光斜切，圆角收紧'],['persistent','持续','ring','Astra 持续','双环交织，梅紫色微光沿边缘流动']];
  let mode='',red=false,dark=root.hasAttribute('data-dark');
  const options=choices.map(([k,name,icon])=>{
   const b=btn(selector,'choice','',{'data-mode':k||'normal'});
   svg(b,icon);dom('span',b,{},name);b.onclick=()=>select(k,red,k===mode);return b;
  });
  const alert=btn(controls,'red','');svg(alert,'warn');dom('span',alert,{},'完全访问警示');
  const replay=btn(controls,'replay','',{'aria-label':'重播切换动画',title:'重播切换动画'});svg(replay,'undo');
  const info=dom('p',scene,{class:'stage-notice'},'仅预览外观，不会切换模型或更改权限');
  function lighting(){
   stage.dataset.theme=dark?'dark':'light';night.replaceChildren();svg(night,dark?'sun':'moon');
   night.setAttribute('aria-pressed',dark);
  }
  function select(k,on,restart=false){
   mode=k;red=on;
   const item=choices.find(t=>t[0]===mode);
   for(const [i,b] of options.entries())b.setAttribute('aria-pressed',choices[i][0]===mode);
   stage.dataset.mode=k||'normal';stage.toggleAttribute('data-red',on);alert.setAttribute('aria-pressed',on);
   symbol.replaceChildren();svg(symbol,on&&!k?'warn':item[2]);
   title.textContent=on&&!k?'完全访问警示':item[3];
   detail.textContent=on?'警戒框就位，红色扫描光穿过窗口':item[4];
   pin.textContent=k==='ultra'?'◆  ULTRA':'∞  持续';
   if(k)outer.dataset.amAstra=k;else delete outer.dataset.amAstra;
   tier.textContent=k==='ultra'?'Astra Ultra':k?'Astra Persistent':'普通档';
   badge.hidden=!on;replay.disabled=!on&&!k;
   info.textContent=root.hasAttribute('data-still')||matchMedia('(prefers-reduced-motion:reduce)').matches?'已减少动态效果 · 仅预览外观':'仅预览外观，不会切换模型或更改权限';
   player.set(k,on,restart);
  }
  night.onclick=()=>{dark=!dark;lighting()};
  replay.onclick=()=>select(mode,red,true);
  alert.onclick=()=>select(mode,!red);
  exitStage=()=>{
   if(!stage.isConnected)return;
   player.dispose();if(stage.open)stage.close();stage.remove();exitStage=null;
   if(!standalone&&!panel.hidden)demo.focus({preventScroll:true});
  };
  done.onclick=exitStage;
  stage.oncancel=e=>{e.preventDefault();if(!standalone)exitStage()};
  stage.addEventListener('keydown',e=>{
   e.stopPropagation();
   if(e.key==='Escape'){e.preventDefault();if(!standalone)exitStage()}
  });
  lighting();stage.showModal();select('persistent',false);
  options[2].focus({preventScroll:true});
 }
 demo.onclick=openStage;
 sh.addEventListener('keydown',e=>{
  if(panel.hidden)return;
  e.stopPropagation();
  if(e.key==='Escape'){
   e.preventDefault();if(!waiting)restoreMode?question(false):close();return;
  }
  if(e.key==='Tab'){
   const a=all('#center :is(button:not(:disabled),input)').filter(n=>n.getClientRects().length&&n.tabIndex>=0&&!n.closest('[inert]'));
   const i=a.indexOf(sh.activeElement);
   if(a.length&&(i<0||(e.shiftKey?i===0:i===a.length-1))){
    e.preventDefault();a[e.shiftKey?a.length-1:0].focus();
   }
  }
 });
 document.addEventListener('pointerdown',e=>{if(!root.inert&&!panel.hidden&&!e.composedPath().includes(root))close(false)},{capture:true,signal:events.signal});
 const preview='[data-image-preview-toolbar],[data-image-preview-navigation],[data-image-preview-composer],[data-image-viewer-canvas],dialog[open],[aria-modal=true],[role=dialog]';
 const bands='[data-app-shell-titlebar],[data-app-shell-header-toolbar],[data-app-shell-titlebar-strip],[data-app-shell-tab-row],[data-app-shell-overlay-controls],[data-viewer-header-overflow-row],[role=toolbar],[role=menubar]';
 const nativeControls='button,a,input,select,summary,[role=button],[role=tab],[role=menuitem],[role=heading],[tabindex],[data-app-shell-control-edge],[data-viewer-header-overflow-trigger]';
 const overlay=navigator.windowControlsOverlay;
 const observed=new Set();
 let pending=0;
 function schedule(){if(!pending&&!disposed)pending=requestAnimationFrame(()=>{pending=0;position()})}
 const size=new ResizeObserver(schedule);
 function position(){
  root.toggleAttribute('data-dark',darkNow());showChoice();
  root.toggleAttribute('data-still',document.documentElement.dataset.reducedMotion==='true');
  root.toggleAttribute('data-danger',frame.dataset.amAlert==='full');
  if(standalone||disposed)return;
  const width=Math.min(innerWidth,document.documentElement.clientWidth||innerWidth);
  const visible=r=>r.width&&r.height&&r.bottom>0&&r.right>0&&r.left<width&&r.top<innerHeight;
  const targets=new Set([frame]);
  const blocked=!!document.fullscreenElement||[...document.querySelectorAll(preview)].some(el=>{
   targets.add(el);
   // The viewer can fade its controls out or use a display:contents wrapper.
   return visible(el.getBoundingClientRect())||[...el.querySelectorAll('button,canvas,img')].some(b=>visible(b.getBoundingClientRect()));
  });
  if(root.inert!==blocked)root.inert=blocked;
  root.toggleAttribute('data-am-suspended',blocked);
  if(root.style.display!==(blocked?'none':''))root.style.display=blocked?'none':'';
  const menu=frame.querySelector('[role=menubar]');
  const m=menu?.getBoundingClientRect();
  const occupied=[];
  if(!blocked){
   const rows=new Set(document.querySelectorAll(bands));
   if(menu)rows.add(menu.parentElement);
   for(const row of rows){
    targets.add(row);
    const bounds=row.getBoundingClientRect();
    if(bounds.top>120)continue;
    for(const el of row.querySelectorAll(nativeControls))targets.add(el);
   }
   for(const el of targets){
    const r=el.getBoundingClientRect();
    if(el!==frame&&el.matches(nativeControls)&&visible(r))occupied.push(r);
   }
  }
  for(const el of observed)if(!targets.has(el)){size.unobserve(el);observed.delete(el)}
  for(const el of targets)if(!observed.has(el)){observed.add(el);size.observe(el)}
  if(blocked)return;
  function gap(left,right,top,w){
   if(top<0||top+28>innerHeight)return;
   let edge=Math.floor(right);
   for(const r of occupied.filter(r=>r.top<top+30&&r.bottom>top-2).sort((a,b)=>b.right-a.right)){
    if(edge>r.left-7&&edge-w<r.right+7)edge=Math.floor(r.left-7);
   }
   if(edge-w<left)return;
   // Also check portal controls that aren't children of a known title bar.
   for(let x=edge-w;x<=edge;x+=5)for(const y of [top+2,top+14,top+26]){
    if(document.elementsFromPoint(x,y).some(el=>el!==root&&el.closest(nativeControls)&&!el.closest(nativeControls).contains(frame)))return;
   }
   return {edge,top};
  }
  let slot,small=false;
  if(m&&visible(m)&&m.height>=14&&m.top<50){
   const end=overlay?.visible?Math.min(width-148,overlay.getTitlebarAreaRect().right-10):width-152;
   const top=Math.max(3,Math.round(m.top+m.height/2-14));
   slot=gap(m.right+8,end,top,96);
   if(!slot){small=true;slot=gap(m.right+8,end,top,30)}
  }
  if(!slot){
   const b=frame.querySelector('[data-app-shell-header-toolbar]')?.getBoundingClientRect();
   small=true;
   if(b&&visible(b)&&b.top<100&&b.height>=28&&b.height<85)
    slot=gap(Math.max(6,b.left+6),Math.min(width,b.right)-10,Math.round(b.top+b.height/2-14),30);
  }
  if(trigger.hidden!==!slot)trigger.hidden=!slot;
  if(!slot)return;
  root.toggleAttribute('data-small',small);
  trigger.style.right=innerWidth-slot.edge+'px';trigger.style.top=slot.top+'px';
  root.style.setProperty('--panel-top',Math.max(40,slot.top+36)+'px');
  const actual=trigger.getBoundingClientRect();
  if(actual.width>(small?31:96)||actual.right>slot.edge+1||actual.left<0)trigger.hidden=true;
 }
 const layout=new MutationObserver(records=>{
  for(const {target,addedNodes,removedNodes,type} of records){
   if(target===root||target.id?.startsWith('amber-'))continue;
   if(target===frame||observed.has(target)||target.closest(bands+','+preview))return schedule();
   if(type==='childList'&&[...addedNodes,...removedNodes].some(n=>n.nodeType===1&&(n.matches(preview+','+bands)||n.querySelector(preview+','+bands))))return schedule();
   if(target.parentElement===document.body||target.matches('dialog,[aria-modal],[popover]')||type==='childList'&&target===document.body)return schedule();
  }
 });
 layout.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['class','style','hidden','open','aria-hidden','aria-modal','inert','data-state','data-image-preview-toolbar','data-image-viewer-canvas']});
 for(const [obj,name] of [[window,'resize'],[document,'fullscreenchange'],[window.visualViewport,'resize'],[overlay,'geometrychange']])
  obj?.addEventListener(name,schedule,{signal:events.signal});
 const observer=new MutationObserver(position);
 for(const n of [document.documentElement,document.body,frame])observer.observe(n,{attributes:true,attributeFilter:['class','data-reduced-motion','data-color-scheme','data-theme','data-am-alert']});

 document.body.append(root);watchLight();changeLight(initialLight,false);position();tab(0);paint();
 if(standalone){trigger.hidden=true;openStage()}
 root.amberOwner=sheet;
 sheet.amberRelease=()=>{
  exitStage?.();
  stopIris();choice=0;reflectLight();lightObserver.disconnect();disposed=true;
  delete sheet.amberLighting;delete sheet.amberLightError;
  clearTimeout(timeout);cancelAnimationFrame(previewFrame);events.abort();observer.disconnect();size.disconnect();layout.disconnect();cancelAnimationFrame(pending);
  delete sheet.amberPoll;delete sheet.amberAck;delete root.amberOwner;root.remove();release();
 };
 return !!style.sheet?.cssRules.length;
}
