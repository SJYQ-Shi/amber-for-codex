/* Runs locally in the theme window. Uses geometry and built-in quota labels only, no chat or input access. */
export function installAmber(css,initial={}) {
 const frame=document.querySelector('[data-app-shell-frame]');
 if(!document.head||!frame)return false;
 const id='amber-codex-glass-v1';
 const sheet=document.getElementById(id)||document.createElement('style');
 sheet.amberRelease?.();
 sheet.id=id;
 sheet.textContent=css;
 document.head.append(sheet);
 if(!sheet.sheet?.cssRules.length)return false;
 const reduced=matchMedia('(prefers-reduced-motion:reduce), (forced-colors:active), (prefers-reduced-transparency:reduce)');
 const composer='[data-composer-surface-variant="default"]';
 const placement='[data-composer-placement],[data-thread-composer-backdrop],[data-thread-scroll-footer]';
 const target='[data-sidebar-cycle-item],nav button:not([data-variant]),[role="menubar"] button,[data-app-shell-header-toolbar] button,'+composer;
 let current=null,host=null,tick=0,x=0,y=0;
 function clear(){
  if(tick)cancelAnimationFrame(tick);
  tick=0;
  current?.style.removeProperty('--am-x');
  if(host)for(const name of ['--am-px','--am-py','--am-near','--am-span','--am-reach'])host.style.removeProperty(name);
  host=current=null;lastEdge='';
  x=y=0;
 }
 function set(el,key,value){
  if(el.style.getPropertyValue(key)!==value)el.style.setProperty(key,value);
 }
 const clamp=t=>Math.min(1,Math.max(t,0));
 // Project onto the rounded rectangle in the editor's own (unzoomed) units.
 // An interior dead band keeps the selected edge stable near bisectors.
 let lastEdge='';
 function nearest(X,Y,w,h) {
  const r=Math.min(radius,w/2,h/2);
  const bound=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
  const cx=bound(X,r,w-r),cy=bound(Y,r,h-r);
  const dx=X-cx,dy=Y-cy,dist=Math.hypot(dx,dy);
  let px,py,nx,ny,gap;
  if(dist>.001){
   nx=dx/dist;ny=dy/dist;
   px=cx+nx*r;py=cy+ny*r;
   gap=dist-r;
   lastEdge=Math.abs(nx)>Math.abs(ny)?(nx<0?'left':'right'):(ny<0?'top':'bottom');
  }else{
   const edges={top:Y,bottom:h-Y,left:X,right:w-X};
   const near=Math.min(Y,h-Y,X,w-X);
   if(!lastEdge||edges[lastEdge]>near+7)
    lastEdge=Object.keys(edges).find(k=>edges[k]===near);
   nx=lastEdge==='left'?-1:lastEdge==='right'?1:0;
   ny=lastEdge==='top'?-1:lastEdge==='bottom'?1:0;
   gap=-edges[lastEdge];
   px=X-nx*gap;py=Y-ny*gap;
  }
  // A narrow footprint across the edge never reaches the opposite rail.
  const rx=Math.min(w*.32,23+82*ny**4);
  const ry=Math.min(h*.29,22+25*nx**4);
  const opacity=gap>0?clamp(1-gap/36):1-.48*clamp(-gap/Math.min(80,h/2));
  return {px,py,rx,ry,opacity};
 }
 function paint(){
  tick=0;
  if(!current?.isConnected || !sheet.isConnected)return clear();
  if(host && getComputedStyle(host).getPropertyValue('--am-playing').trim()==='1')return clear();
  const rect=current.getBoundingClientRect();
  if(!rect.width||!rect.height)return clear();
  const u=(x-rect.left)/rect.width,v=(y-rect.top)/rect.height;
  if(!host){
   set(current,'--am-x',Math.round(100*clamp(u))+'%');
   return;
  }
  const w=current.offsetWidth,h=current.offsetHeight;
  if(!w||!h)return clear();
  const spot=nearest(u*w,v*h,w,h);
  if(spot.opacity<=0)return clear();
  set(host,'--am-px',(100*spot.px/w).toFixed(2)+'%');
  set(host,'--am-py',(100*spot.py/h).toFixed(2)+'%');
  set(host,'--am-span',spot.rx.toFixed(1)+'px');
  set(host,'--am-reach',spot.ry.toFixed(1)+'px');
  set(host,'--am-near',spot.opacity.toFixed(2));
 }
 function move(e){
  if(e.pointerType!=='mouse'||e.buttons||reduced.matches||document.documentElement.dataset.reducedMotion==='true')return clear();
  let el=e.target.closest?.(target);
  if(!el)el=e.target.closest?.(placement)?.querySelector(composer);
  if(!el||!el.closest('[data-sidebar-navigation-root],[role="menubar"],[data-app-shell-header-toolbar],'+composer))return clear();
  if(el!==current){clear();current=el;host=el.matches(composer)?el.parentElement:null}
  x=e.clientX;y=e.clientY;
  if(!tick)tick=requestAnimationFrame(paint);
 }
 frame.addEventListener('pointermove',move,{passive:true});
 frame.addEventListener('pointerleave',clear,{passive:true});
 frame.addEventListener('pointercancel',clear,{passive:true});
 window.addEventListener('blur',clear);
 reduced.addEventListener('change',clear);
 // Mark up only the two built-in quota readout layouts. Never replace a label,
 // change an ARIA role, or retain any data after the surface is removed.
 const usageSelector='[role="menu"]:is(.w-65,[class*="compactRows-"],[data-anchor-positioning="native"],[data-radix-menu-content])';
 const amountSelector='span.tabular-nums.whitespace-nowrap';
 function removeMeter(node){
  node.removeAttribute('data-am-balance');
  node.removeAttribute('data-am-low');
  node.style.removeProperty('--am-share');
 }
 function clearMenu(menu){
  menu.removeAttribute('data-am-usage');
  menu.querySelectorAll('[data-am-value]').forEach(e=>e.removeAttribute('data-am-value'));
  menu.querySelectorAll('[data-am-manage]').forEach(e=>e.removeAttribute('data-am-manage'));
  menu.querySelectorAll('[data-am-balance]').forEach(removeMeter);
 }
 function refreshMenu(menu){
  if(!menu.isConnected)return;
  const native=menu.matches('[data-anchor-positioning="native"]');
  const title=menu.querySelector('[class*="structuredTitle-"],[class*="titleText-"]');
  const narrow=menu.matches('.w-65')||!!menu.closest('.w-65')||!!menu.querySelector('.w-65');
  const rows=[];
  for(const value of menu.querySelectorAll(amountSelector)){
   if(value.closest('[role=menu]')!==menu)continue;
   const row=value.closest('.flex.justify-between.gap-3.px-2.py-1,[role=menuitem][aria-disabled=true],[class*="itemBase-"].cursor-default');
   if(!row||!menu.contains(row))continue;
   const direct=row.matches('.flex.justify-between.gap-3.px-2.py-1')&&value.parentElement===row;
   const display=!!value.closest('[data-menu-row-content]')&&row.matches('[aria-disabled=true],.cursor-default');
   if(!(native&&direct||display))continue;
   if(!narrow&&!title)continue;
   if(!direct&&!row.matches('[aria-disabled=true]')&&!(narrow&&title&&row.matches('[class*="itemBase-"].cursor-default')))continue;
   const raw=value.textContent.trim();
   const found=raw.length<80&&raw.match(/(?:^|[^\d.,+\-])(\d{1,3}(?:[.,]\d+)?)\s*[%％]/u);
   const percent=found?Number(found[1].replace(',','.')):NaN;
   rows.push({row,value,percent});
  }
  if(menu.hasAttribute('data-am-usage'))clearMenu(menu);
  if(!rows.length||(!narrow&&!rows.some(x=>x.percent>=0&&x.percent<=100)))return;
  menu.setAttribute('data-am-usage','');
  for(const {row,value,percent} of rows){
   value.setAttribute('data-am-value','');
   if(percent>=0&&percent<=100){
    row.setAttribute('data-am-balance','percent');
    row.style.setProperty('--am-share',percent+'%');
    if(percent<=20)row.setAttribute('data-am-low','');
   }else row.setAttribute('data-am-balance','number');
  }
  // The action is the only enabled item in the stock readout without add-ons.
  const items=[...menu.querySelectorAll('[role=menuitem]:not([aria-disabled=true],[data-disabled],[disabled],[data-am-balance])')].filter(item=>item.closest('[role=menu]')===menu);
  if(items.length===1&&(items[0].compareDocumentPosition(rows.at(-1).row)&Node.DOCUMENT_POSITION_PRECEDING))
   items[0].setAttribute('data-am-manage','');
 }
 const readers=new Map();
 function consider(menu){
  if(readers.has(menu)||!menu.isConnected)return;
  if(!menu.matches('.w-65,[class*="compactRows-"],[data-anchor-positioning="native"]')&&!menu.querySelector(amountSelector))return;
  const watch=new MutationObserver(()=>refreshMenu(menu));
  watch.observe(menu,{childList:true,subtree:true,characterData:true});
  readers.set(menu,watch);refreshMenu(menu);
 }
 // Translate the untranslated shell command only in Simplified Chinese menus.
 const translated=new Set();
 function localize(menu){
  if(!menu.isConnected||!menu.matches('.bg-codex-application-menu[role=menu]'))return;
  const labels=[...menu.querySelectorAll(':scope > [role=menuitem] > span:first-child')];
  if(!labels.some(n=>/^(返回|前进|放大|缩小|新聊天|切换全屏|查找)$/.test(n.textContent.trim())))return;
  for(const label of labels){
   if(label.childNodes.length===1&&label.firstChild.nodeType===3&&label.firstChild.data==='Switch between Chat and tabs'){
    translated.add(label.firstChild);label.firstChild.data='在聊天与标签页之间切换';
   }
  }
 }
 document.querySelectorAll('.bg-codex-application-menu[role=menu]').forEach(localize);
 function detect(node){
  if(node.nodeType!==1)return;
  if(node.matches(composer))addComposer(node);
  else if(node.childElementCount&&(!boxes.size||!node.closest('[data-thread-user-message-navigation-content]')))node.querySelectorAll(composer).forEach(addComposer);
  const shell=node.closest('.bg-codex-application-menu[role=menu]');
  if(shell)localize(shell);
  else if(node.childElementCount&&!node.closest('[data-thread-user-message-navigation-content]'))node.querySelectorAll('.bg-codex-application-menu[role=menu]').forEach(localize);
  if(node.matches(usageSelector))consider(node);
  if(node.matches(amountSelector)){const m=node.closest(usageSelector);if(m)consider(m)}
  if(node.childElementCount)node.querySelectorAll(usageSelector).forEach(consider);
 }
 const overlays=new MutationObserver(changes=>{
  for(const [t,info] of boxes)if(!t.isConnected||info.composer.parentElement!==t)untrack(t,info);
  for(const [m,w] of readers)if(!m.isConnected){w.disconnect();readers.delete(m)}
  for(const n of translated)if(!n.isConnected)translated.delete(n);
  for(const change of changes){
   if(!change.addedNodes.length||change.addedNodes.length===1&&change.addedNodes[0].nodeType!==1)continue;
   if(change.target.nodeType===1&&change.target.closest('[data-transcript-key],[contenteditable=true],[data-markdown-text-style]'))continue;
   for(const node of change.addedNodes)detect(node);
  }
 });
 overlays.observe(document.body,{childList:true,subtree:true});
 document.querySelectorAll(usageSelector).forEach(consider);
 function releaseMenus(){
  for(const n of translated)if(n.data==='在聊天与标签页之间切换')n.data='Switch between Chat and tabs';
  translated.clear();
  overlays.disconnect();
  for(const [m,w] of readers){w.disconnect();clearMenu(m)}
  readers.clear();
 }

 // Some conversations reuse the same message viewport. In that case a CSS
 // entry transition won't fire. Only react to an active sidebar row change.
 const area='main[data-app-shell-main-surface] [data-thread-user-message-navigation-content]';
 let switchFrame=0,fade=null;
 function cancelSwitch(){
  if(switchFrame)cancelAnimationFrame(switchFrame);
  switchFrame=0;
  fade?.cancel();fade=null;
 }
 function quiet(){return reduced.matches||document.documentElement.dataset.reducedMotion==='true'||document.hidden}
 function onSwitch(){
  switchFrame=0;
  if(quiet()||!sheet.isConnected||!frame.isConnected)return;
  const content=frame.querySelector(area);
  if(!content||!content.getClientRects().length||content.closest('[hidden],[aria-hidden=true]'))return;
  // Never interrupt an existing transition or flash while rapidly selecting.
  if(content.getAnimations().length||getComputedStyle(content).opacity!=='1')return;
  fade?.cancel();
  const motion=content.animate([{opacity:.81},{opacity:1}],{
   duration:155*pace,easing:'cubic-bezier(.22,.62,.31,1)',id:'amber-switch'
  });
  fade=motion;
  motion.onfinish=motion.oncancel=()=>{if(fade===motion)fade=null};
 }
 const switches=new MutationObserver(changes=>{
  if(quiet())return cancelSwitch();
  if(!switchFrame&&changes.some(m=>m.attributeName==='data-sidebar-active-conversation'&&m.oldValue===null&&m.target.isConnected&&m.target.matches('[data-sidebar-active-conversation]')&&m.target.closest('[data-sidebar-navigation-root]'))){
   switchFrame=requestAnimationFrame(onSwitch);
  }
 });
 switches.observe(frame,{attributes:true,attributeOldValue:true,subtree:true,attributeFilter:['data-sidebar-active-conversation']});
 switches.observe(document.documentElement,{attributes:true,attributeFilter:['data-reduced-motion']});
 reduced.addEventListener('change',cancelSwitch);
 function releaseSwitches(){
  switches.disconnect();
  reduced.removeEventListener('change',cancelSwitch);
  cancelSwitch();
 }

 // Preferences are strictly numeric. All effects are bound to this stylesheet.
 const options=document.createElement('style');
 options.id='amber-settings-5';
 sheet.after(options);
 let pace=1,radius=25,strength=1;
 function applyOptions(v={}){
  const read=(k,min,max,base)=>Number.isFinite(v?.[k])?Math.max(min,Math.min(max,Math.round(v[k]))):base;
  const glass=read('glass',55,100,86),blur=read('blur',0,40,22),warm=read('warm',0,24,6);
  radius=read('round',14,34,25);
  pace=100/read('speed',60,150,100);
  strength=read('light',0,120,90)/100;
  options.textContent=':root{--am-speed:'+pace+';--am-glass:'+glass+'%;--am-blur:'+blur+'px;--am-warm:'+warm+'%;--am-round:'+radius+'px;--am-level:'+strength+';--am-intensity:'+strength+'}';
  clear();
  return true;
 }
 sheet.amberSet=applyOptions;
 applyOptions(initial);
 const pending=new Map();
 function scrolled(e){
  const el=e.target;
  if(!el.matches?.('[data-app-action-sidebar-scroll],[data-settings-nav-scroll-container],[data-app-action-timeline-scroll],[data-space-tree-scroll]'))return;
  if(!pending.has(el))el.setAttribute('data-am-scroll','');
  clearTimeout(pending.get(el));
  pending.set(el,setTimeout(()=>{el.removeAttribute('data-am-scroll');pending.delete(el)},740));
 }
 frame.addEventListener('scroll',scrolled,{capture:true,passive:true});
 function inactive(){frame.toggleAttribute('data-am-inactive',!document.hasFocus())}
 window.addEventListener('focus',inactive);
 window.addEventListener('blur',inactive);
 const boxes=new Map();
 const resize=new ResizeObserver(entries=>{
  for(const {target:t} of entries){
   if(!boxes.has(t)||!t.offsetWidth)continue;
   const length=2*(t.offsetWidth+t.offsetHeight);
   const seconds=Math.min(15,Math.max(6.8,length/193));
   set(t,'--am-duration',seconds.toFixed(2)+'s');
  }
 });
 function flash(t,info){
  const active=getComputedStyle(t).getPropertyValue('--am-playing').trim()==='1';
  if(active===info.active)return;
  info.active=active;
  clearTimeout(info.timer);
  t.removeAttribute('data-am-end');t.removeAttribute('data-am-begin');
  if(active&&host===t)clear();
  if(quiet()||!strength||!t.offsetWidth)return;
  const field=active?'data-am-begin':'data-am-end';
  t.setAttribute(field,'');
  info.timer=setTimeout(()=>t.removeAttribute(field),active?230:320);
 }
 function untrack(t,info){
  resize.unobserve(t);info.watch.disconnect();clearTimeout(info.timer);
  t.removeAttribute('data-am-begin');t.removeAttribute('data-am-end');
  t.style.removeProperty('--am-duration');boxes.delete(t);
 }
 function addComposer(c){
  const t=c.parentElement;
  if(!t||boxes.has(t)||!c.closest('[data-composer-placement]'))return;
  const info={active:getComputedStyle(t).getPropertyValue('--am-playing').trim()==='1',composer:c};
  info.watch=new MutationObserver(rs=>{
   if(rs.some(m=>m.type==='attributes'?m.target.tagName==='BUTTON':
    [...m.addedNodes,...m.removedNodes].some(n=>n.nodeType===1&&(n.tagName==='BUTTON'||n.querySelector('button')))))flash(t,info);
  });
  info.watch.observe(c,{attributes:true,attributeFilter:['aria-label','data-testid','data-dictation-button','hidden','aria-hidden'],subtree:true,childList:true});
  boxes.set(t,info);resize.observe(t);
 }
 frame.querySelectorAll(composer).forEach(addComposer);
 function releaseOptions(){
  window.removeEventListener('focus',inactive);window.removeEventListener('blur',inactive);
  frame.removeAttribute('data-am-inactive');
  frame.removeEventListener('scroll',scrolled,true);
  for(const [el,timer] of pending){clearTimeout(timer);el.removeAttribute('data-am-scroll')}
  pending.clear();
  for(const [t,info] of boxes)untrack(t,info);
  resize.disconnect();
  options.remove();delete sheet.amberSet;
 }

 sheet.amberRelease=()=>{
  releaseOptions();
  releaseSwitches();
  releaseMenus();
  clear();
  frame.removeEventListener('pointermove',move);
  frame.removeEventListener('pointerleave',clear);
  frame.removeEventListener('pointercancel',clear);
  window.removeEventListener('blur',clear);
  reduced.removeEventListener('change',clear);
  delete sheet.amberRelease;
 };
 return true;
}
