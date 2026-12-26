/* Runs locally in the theme window. Visible navigation labels stay in this window. Never access draft text. */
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
  const shape=host?.dataset.amAstra;
  const r=Math.min(shape==='ultra'?Math.max(13,Math.min(21,radius-9)):shape==='persistent'?Math.min(42,radius+13):radius,w/2,h/2);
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
 // Amber 5.4. All navigation is local to the mounted conversation.
 // No requests for history. Labels are made on demand and never persisted.
 const railRoot=document.createElement('div');
 railRoot.id='amber-reading';
 railRoot.amberOwner=sheet;
 const shadow=railRoot.attachShadow({mode:'open'});
 const node=(tag,cls='',label='')=>{
  const n=document.createElement(tag);
  if(cls)n.className=cls;
  if(label)n.textContent=label;
  return n;
 };
 const btn=(label,cls,action)=>{
  const el=node('button',cls);el.type='button';el.title=label;
  el.setAttribute('aria-label',label);el.addEventListener('click',action);return el;
 };
 const rules=node('style');
 rules.textContent=`[hidden]{display:none!important}
 :host{font:13px/1.5 "Segoe UI","Microsoft YaHei UI",sans-serif;color:var(--am-strong);-webkit-app-region:no-drag}
 *{box-sizing:border-box}
 button{appearance:none;cursor:pointer;border:0;background:transparent;color:inherit;font:inherit;padding:0;border-radius:7px}
 button:hover,button:focus-visible{color:var(--am-tag);background:var(--am-pick)}
 button:focus-visible{outline:2px solid var(--am-bar);outline-offset:-1px}
 .rail{position:fixed;display:flex;flex-direction:column;align-items:center;gap:4px;z-index:12;width:26px}
 .dots{display:flex;flex-direction:column;align-items:center}
 .rail[data-compact]{width:18px;opacity:.65}
 .rail[data-compact] .show{width:18px;background:var(--am-pop);box-shadow:0 0 0 1px var(--am-seam)}
 .rail[data-compact]:is(:hover,:focus-within){opacity:1}
 .point{width:25px;height:16px;display:grid;place-items:center}
 .point::before{content:"";height:2px;width:7px;border-radius:2px;background:var(--am-subtle);opacity:.42}
 .point:is([aria-current=true],:hover,:focus-visible)::before{width:15px;background:var(--am-copper,var(--am-tag));opacity:1}
 .show{width:25px;height:26px;display:grid;place-items:center;color:var(--am-subtle)}
 .show::before{content:"";display:block;width:13px;height:1.5px;border-radius:2px;background:currentColor;box-shadow:0 4px currentColor,0 -4px currentColor}
 .show[aria-expanded=true]{background:var(--am-pick);color:var(--am-tag)}
 .list{position:fixed;width:min(298px,calc(100vw - 28px));background:var(--am-pop);color:var(--am-strong);border:1px solid var(--am-seam);box-shadow:var(--am-large);border-radius:16px;padding:9px;margin:0;overflow:auto;overscroll-behavior:contain;scrollbar-width:thin;font:inherit}
 .list:popover-open{display:flex;flex-direction:column;overflow:hidden}
 .items{min-height:0;overflow:auto;overscroll-behavior:contain;scroll-padding-block:13px;scrollbar-width:thin;scrollbar-color:var(--am-seam-strong) transparent}
 @media (forced-colors:none){
  .items[data-more-top]{--top-fade:transparent}
  .items[data-more-bottom]{--bottom-fade:transparent}
  .items{mask-image:linear-gradient(to bottom,var(--top-fade,black),black 12px,black calc(100% - 12px),var(--bottom-fade,black))}
 }
 .search{display:block;width:100%;border:1px solid var(--am-seam);border-radius:9px;background:var(--am-key);color:var(--am-strong);font:inherit;padding:6px 9px;flex:none;outline:none;caret-color:var(--am-tag);margin:4px 0}
 .search:focus{border-color:var(--am-bar)}
 .search::placeholder{color:var(--am-subtle)}
 .empty{padding:15px 8px;text-align:center;color:var(--am-subtle)}
 header,footer{display:flex;align-items:center;justify-content:space-between;padding:3px 5px;flex:none}
 header{font-weight:600;font-size:14px}
 header button{width:27px;height:27px;font:19px/1 "Segoe UI"}
 footer{border-top:1px solid var(--am-seam);margin-top:7px;padding-top:7px}
 footer button{padding:5px 8px;font-size:12px;color:var(--am-tag)}
 .group{font-size:11px;font-weight:600;color:var(--am-subtle);padding:9px 8px 4px}
 .link{width:100%;text-align:left;display:flex;align-items:center;gap:9px;padding:6px 8px}
 .link span:first-child{font:11px/1.4 "Segoe UI";color:var(--am-tag);min-width:17px}
 .link span:last-child{white-space:nowrap;text-overflow:ellipsis;overflow:hidden}
 .link[aria-current=true]{background:var(--am-pick)}
 .tip{position:fixed;z-index:90;max-width:min(365px,80vw);border-radius:9px;pointer-events:none;padding:6px 10px;background:var(--am-tip);color:var(--am-tip-text);box-shadow:var(--am-float);overflow-wrap:anywhere;max-height:40vh;overflow:hidden}
 @media (prefers-reduced-motion:no-preference){:host(:not([data-still])) .point::before{transition:width .13s,opacity .13s}}
 @media (forced-colors:active){.rail,.tip,.list{color:CanvasText;background:Canvas;border:1px solid CanvasText}.point::before{background:ButtonText;forced-color-adjust:none}}
 @media print{.rail,.list,.tip{display:none!important}}`;
 const rail=node('nav','rail'),dots=node('div','dots'),list=node('div','list'),tip=node('div','tip');
 rail.setAttribute('aria-label','琥珀对话导航');
 rail.hidden=tip.hidden=true;list.popover='auto';list.setAttribute('role','dialog');list.setAttribute('aria-label','对话目录');
 const show=btn('对话目录','show',e=>{e.preventDefault();list.matches(':popover-open')?closeList():openList()});
 show.popoverTargetElement=list;
 show.setAttribute('aria-expanded','false');show.setAttribute('aria-haspopup','dialog');
 rail.append(show,dots);shadow.append(rules,rail,list,tip);document.body.append(railRoot);
 let config={},view=null,scrollBox=null,anchors=[],chapters=[],active=-1,topIndex=0,currentDots=[],cacheRect=null;
 let updateTimer=0,scrollTick=0,idleTimer=0,tooltipTimer=0,hovered=null,glide=null,observedFooter=null;
 let linked=[],positionTick=0;
 const folds=new Map(),managed=new AbortController();
 const listen=(el,type,fn,extra={})=>el.addEventListener(type,fn,{signal:managed.signal,...extra});
 const activeRow='[data-sidebar-active-conversation] [data-sidebar-cycle-item]';
 const rowSelector='[data-sidebar-navigation-root] [data-sidebar-cycle-item]';
 const headerSelector='[data-final-response] [data-markdown-text-style] :is(h1,h2,h3,h4)';
 const codeSelector='[data-final-response] [data-code-block]';
 const bound=(n,a,b)=>Math.max(a,Math.min(b,n));
 function closeList(){
  if(list.matches(':popover-open'))list.hidePopover();
  linked=[];list.onkeydown=null;list.replaceChildren();show.setAttribute('aria-expanded','false');
 }
 list.addEventListener('toggle',()=>{if(!list.matches(':popover-open'))closeList()});
 function jump(item){
  closeList();hideTip();
  if(!scrollBox)return;
  const viewport=scrollBox.getBoundingClientRect();
  const top=item==='end'?scrollBox.scrollHeight:item===0?0:item?.isConnected&&view?.contains(item)?item.getBoundingClientRect().top-viewport.top+scrollBox.scrollTop-24:null;
  if(top==null)return;
  const far=Math.abs(top-scrollBox.scrollTop)>viewport.height*1.6;
  scrollBox.scrollTo({top,behavior:quiet()||far?'instant':'smooth'});
 }
 function activeChapters(){
  const area=scrollBox.getBoundingClientRect();
  const y=area.top+Math.min(100,area.height*.23);
  let group=null,delta=Infinity;
  for(const el of new Set(chapters.map(h=>h.closest('[data-final-response]')))){
   const b=el.getBoundingClientRect();
   const d=Math.max(0,b.top-y,y-b.bottom);
   if(d<delta){group=el;delta=d}
   if(!d)break;
  }
  return group?chapters.filter(h=>group.contains(h)):[];
 }
 function placeList(){
  if(!list.matches(':popover-open')||!scrollBox)return;
  const bounds=scrollBox.getBoundingClientRect(),b=observedFooter?.getBoundingClientRect();
  const floor=Math.min(innerHeight,bounds.bottom,b?.height?b.top:Infinity);
  const available=floor-Math.max(0,bounds.top)-20;
  if(available<144){closeList();return}
  list.style.maxHeight=Math.min(480,available)+'px';
  const r=show.getBoundingClientRect();
  list.style.left=bound(r.left-list.offsetWidth-7,9,innerWidth-list.offsetWidth-8)+'px';
  list.style.top=bound(r.top-46,Math.max(8,bounds.top+5),floor-list.offsetHeight-9)+'px';
 }
 function openList(){
  hideTip();if(updateTimer){clearTimeout(updateTimer);refresh()}
  if(!scrollBox||rail.hidden||!view?.isConnected)return;
  mark();
  const head=node('header','','对话目录'),done=btn('关闭目录','',()=>{closeList();show.focus({preventScroll:true})});
  done.textContent='×';head.append(done);list.replaceChildren(head);
  const items=node('div','items'),links=[],groups=[],terms=[],empty=node('div','empty','没有匹配的提问或小节');
  const search=node('input','search');
  search.type='search';search.placeholder='筛选已加载的提问与小节';search.autocomplete='off';search.spellcheck=false;
  search.setAttribute('aria-label',search.placeholder);empty.hidden=true;empty.setAttribute('role','status');
  function entries(els,title,isQuestion){
   if(!els.length)return;
   const section=node('section');section.append(node('div','group',title));groups.push(section);items.append(section);
   els.forEach((el,i)=>{
    const full=(el.textContent||'').trim().replace(/\s+/g,' ')||(isQuestion?'附件提问':'小节');
    const name=full.slice(0,160);
    const link=btn(name,'link',()=>jump(el));
    link.append(node('span','',isQuestion?String(i+1).padStart(2,'0'):'§'),node('span','',name));
    if(isQuestion&&active===i)link.setAttribute('aria-current','true');
    if(!isQuestion&&el.tagName==='H3')link.style.paddingLeft='18px';
    section.append(link);linked.push(el);links.push(link);terms.push((link.firstChild.textContent+' '+full).toLocaleLowerCase());
   });
  }
  entries(activeChapters(),'附近回复的小节',false);
  entries(anchors,'当前已加载的提问',true);
  items.append(empty);
  function edges(){
   items.toggleAttribute('data-more-top',items.scrollTop>1);
   items.toggleAttribute('data-more-bottom',items.scrollHeight-items.scrollTop-items.clientHeight>1);
  }
  items.addEventListener('scroll',edges,{passive:true});
  function filter(){
   const value=search.value.trim().toLocaleLowerCase();
   links.forEach((a,i)=>{a.hidden=!!value&&!terms[i].includes(value)});
   for(const g of groups)g.hidden=!g.querySelector('.link:not([hidden])');
   empty.hidden=links.some(a=>!a.hidden);items.scrollTop=0;edges();
  }
  if(links.length>7&&scrollBox.clientHeight>230){list.append(search);search.addEventListener('input',filter)}
  list.append(items);
  const foot=node('footer');
  for(const [text,target] of [['回到开头',0],['回到底部','end']]){
   const b=btn(text,'',()=>jump(target));b.textContent=text;foot.append(b);
  }
  list.append(foot);
  list.onkeydown=e=>{
   if(e.target===search)e.stopPropagation();
   if(e.isComposing||e.keyCode===229||e.altKey||e.metaKey||e.ctrlKey)return;
   if(e.key==='Escape'){
    e.preventDefault();e.stopPropagation();
    if(search.value){search.value='';filter();search.focus()}else done.click();
    return;
   }
   if(!['ArrowDown','ArrowUp','Enter'].includes(e.key))return;
   const visible=links.filter(a=>!a.hidden);
   if(e.key==='Enter'&&e.target!==search&&!visible.includes(e.target))return;
   e.preventDefault();e.stopPropagation();if(!visible.length)return;
   if(e.key==='Enter'){if(!e.repeat)(e.target===search?visible[0]:e.target).click();return}
   const i=visible.indexOf(e.target);
   visible[e.key==='ArrowDown'?(i+1)%visible.length:i<=0?visible.length-1:i-1].focus();
  };
  list.showPopover();show.setAttribute('aria-expanded','true');
  placeList();
  if(!list.matches(':popover-open'))return;
  const selected=items.querySelector('[aria-current=true]');
  if(selected&&items.scrollHeight>items.clientHeight)items.scrollTop=selected.getBoundingClientRect().top-items.getBoundingClientRect().top-items.clientHeight*.5;
  edges();(search.isConnected?search:done).focus({preventScroll:true});
 }
 function hideTip(){clearTimeout(tooltipTimer);tip.hidden=true;tip.textContent='';hovered=null}
 function pointTip(el,title,side){
  hideTip();if(!title)return;
  hovered=el;
  tooltipTimer=setTimeout(()=>{
   if(!el.isConnected||hovered!==el)return;
   const b=el.getBoundingClientRect();
   tip.textContent=title;tip.hidden=false;
   tip.style.left=bound(side?b.right+7:b.left-tip.offsetWidth-5,6,innerWidth-tip.offsetWidth-7)+'px';
   tip.style.top=bound(b.top+(b.height-tip.offsetHeight)/2,6,innerHeight-tip.offsetHeight-6)+'px';
  },side?510:260);
 }
 listen(frame,'pointerover',e=>{
  const row=e.target.closest?.(rowSelector);
  if(!config.marker||!row||row===hovered||row.hasAttribute('title')||row.contains(e.relatedTarget))return;
  const title=row.getAttribute('data-app-action-sidebar-thread-title');
  if(title&&Array.from(row.querySelectorAll('.truncate,[class*=truncate],[class*=title i],.overflow-hidden,.min-w-0')).some(n=>n.clientWidth&&n.scrollWidth>n.clientWidth+1))pointTip(row,title,true);
 });
 listen(frame,'pointerout',e=>{if(hovered&&!hovered.contains(e.relatedTarget))hideTip()});
 listen(window,'blur',hideTip);
 function mark(){
  if(!view||!scrollBox||rail.hidden)return;
  const y=scrollBox.getBoundingClientRect().top+Math.min(138,scrollBox.clientHeight*.28);
  let lo=0,hi=anchors.length;
  while(lo<hi){
   const mid=(lo+hi)>>>1;
   if(anchors[mid].getBoundingClientRect().top<=y)lo=mid+1;else hi=mid;
  }
  const atEnd=scrollBox.scrollTop>0&&scrollBox.scrollHeight-scrollBox.clientHeight-scrollBox.scrollTop<=2;
  active=atEnd||!anchors.length?anchors.length-1:Math.max(0,lo-1);
  const limit=cacheRect.count,first=bound(active-Math.floor(limit/2),0,Math.max(0,anchors.length-limit));
  const slice=anchors.slice(first,first+limit);
  if(first!==topIndex||slice.length!==currentDots.length||slice.some((x,i)=>currentDots[i]!==x)){
   if(hovered&&dots.contains(hovered))hideTip();
   topIndex=first;currentDots=slice;dots.replaceChildren();
   slice.forEach((el,i)=>{
    const b=btn('跳至已加载的第 '+(first+i+1)+' 个提问','point',()=>jump(el));
    b.removeAttribute('title');
    b.onpointerenter=()=>pointTip(b,(el.textContent||'').trim().slice(0,56)||'附件提问',false);
    b.onpointerleave=hideTip;dots.append(b);
   });
  }
  Array.from(dots.children).forEach((b,i)=>{
   const value=String(first+i===active);if(b.getAttribute('aria-current')!==value)b.setAttribute('aria-current',value);
  });
 }
 function layout(){
  if(!view?.isConnected||!scrollBox||!config.timeline)return hideRail();
  const rect=scrollBox.getBoundingClientRect();
  const foot=observedFooter?.getBoundingClientRect();
  const usable=Math.min(rect.bottom,innerHeight,foot?.height?foot.top:Infinity)-Math.max(0,rect.top);
  const left=rect.right-40;
  const right=(view.querySelector('[data-final-response]')||view).getBoundingClientRect().right;
  const native=frame.querySelector('[data-thread-user-message-navigation-rail-list]');
  const space=left>=right-2;
  if(rect.width<360||usable<166||(!anchors.length&&!chapters.length)||rect.right>innerWidth+2||rect.top>=innerHeight||view.closest('[hidden],[inert],[aria-hidden=true]'))return hideRail();
  const count=native?.offsetWidth||!space?0:bound(Math.floor((usable-90)/16),1,12);
  cacheRect={count};rail.hidden=false;
  rail.style.left=(count?left:rect.right-31)+'px';
  rail.style.top=(Math.max(rect.top,0)+(count?Math.max(14,(usable-Math.min(count,anchors.length)*16-30)/2):6))+'px';
  rail.toggleAttribute('data-compact',!count);mark();placeList();
 }
 function hideRail(){rail.hidden=true;closeList();hideTip();dots.replaceChildren();currentDots=[];cacheRect=null}
 function undim(){frame.removeAttribute('data-am-reading');clearTimeout(idleTimer)}
 function readMode(mode){
  undim();
  if(!config.focus||!view?.isConnected||!scrollBox||scrollBox.scrollHeight<scrollBox.clientHeight*1.45||matchMedia('(forced-colors:active)').matches)return;
  frame.setAttribute('data-am-reading',mode);
  if(mode==='reading')idleTimer=setTimeout(undim,4800);
 }
 function scroll(){
  hideTip();
  if(!scrollTick)scrollTick=requestAnimationFrame(()=>{scrollTick=0;mark()});
 }
 listen(frame,'wheel',e=>{if(scrollBox?.contains(e.target)&&!e.ctrlKey)readMode('reading')},{passive:true});
 listen(frame,'keydown',e=>{if(['PageUp','PageDown','Home','End'].includes(e.key)&&!e.target.closest('[contenteditable=true],input,textarea'))readMode('reading')});
 listen(frame,'focusin',e=>{
  if(e.target.closest(composer)&&e.target.matches('[contenteditable=true],textarea'))readMode('writing');else undim();
 });
 listen(frame,'focusout',e=>{if(e.target.closest(composer))undim()});
 listen(frame,'pointerover',e=>{if(frame.hasAttribute('data-am-reading')&&e.target.closest('[data-sidebar-navigation-root],[data-app-shell-titlebar],[data-app-shell-header-toolbar],[role=menubar]'))undim()});
 listen(window,'blur',undim);
 function forgetCode(block){
  const entry=folds.get(block);if(!entry)return;
  entry.host.remove();entry.pre.removeAttribute('data-am-folded');folds.delete(block);
 }
 function codeButtons(){
  for(const [b,x] of folds)if(!config.fold||!view?.contains(b)||!b.contains(x.pre)||!x.host.isConnected||x.pre.closest('[hidden],[inert]')||b.matches('[data-code-block-pending=true],[data-source-visible=false]')||x.pre.scrollHeight<320)forgetCode(b);
  if(!config.fold||!view)return;
  for(const block of view.querySelectorAll(codeSelector)){
   if(folds.has(block)||block.closest('pre,code,[data-code-block-preview],[contenteditable=true]')||block.matches('[data-code-block-pending=true],[data-source-visible=false]'))continue;
   const pre=block.querySelector('[data-code-block-source]:not([hidden],[inert])')||block.querySelector('pre');
   if(!pre||pre.scrollHeight<350||pre.closest('[data-code-block-preview-pane],[hidden],[inert]')||pre.querySelector('textarea,[contenteditable=true]'))continue;
   const h=node('div');h.setAttribute('data-am-fold-control','');
   const root=h.attachShadow({mode:'open'}),st=node('style');
   st.textContent=':host{display:flex;justify-content:flex-end;margin:3px 0 5px}button{font:12px/1.5 "Segoe UI","Microsoft YaHei UI",sans-serif;padding:2px 8px;border-radius:7px;background:var(--am-key);color:var(--am-tag);border:1px solid var(--am-seam);cursor:pointer}button:hover{background:var(--am-pick)}@media print{:host{display:none}}';
   const change=fold=>{pre.toggleAttribute('data-am-folded',fold);b.setAttribute('aria-expanded',String(!fold));b.textContent=fold?'展开代码  ＋':'折叠代码  −';b.setAttribute('aria-label',b.textContent);b.title=b.textContent};
   const b=btn('折叠代码','',()=>change(!pre.hasAttribute('data-am-folded')));
   change(false);root.append(st,b);block.before(h);
   folds.set(block,{host:h,pre});
  }
 }
 const codeObserver=new MutationObserver(scheduleCode);
 let codeTimer=0;
 function scheduleCode(){
  if(codeTimer||!config.fold)return;
  codeTimer=setTimeout(()=>{codeTimer=0;codeButtons()},160);
 }
 function refresh(){
  updateTimer=0;
  const next=Array.from(frame.querySelectorAll('main[data-app-shell-main-surface] [data-app-action-timeline-scroll] [data-thread-user-message-navigation-content]')).find(el=>!el.closest('[hidden],[inert],[aria-hidden=true]')&&el.getClientRects().length)||null;
  if(next!==view||(next?.closest('[data-app-action-timeline-scroll]')||null)!==scrollBox){
   hideRail();hideTip();undim();
   scrollBox?.removeEventListener('scroll',scroll);
   observeSize.disconnect();view=next;observedFooter=null;
   scrollBox=view?.closest('[data-app-action-timeline-scroll]')||null;
   if(scrollBox){scrollBox.addEventListener('scroll',scroll,{passive:true});observeSize.observe(scrollBox)}
  }
  const footer=scrollBox?.querySelector('[data-thread-scroll-footer]')||null;
  if(footer!==observedFooter){
   if(observedFooter)observeSize.unobserve(observedFooter);
   observedFooter=footer;if(footer)observeSize.observe(footer);
  }
  anchors=view&&config.timeline?[...view.querySelectorAll('[data-user-message-bubble]')].filter(a=>a.getClientRects().length&&!a.parentElement.closest('[data-user-message-bubble]')):[];
  chapters=view&&config.timeline?[...view.querySelectorAll(headerSelector)].filter(a=>a.getClientRects().length):[];
  if(list.matches(':popover-open')&&linked.some(n=>!view?.contains(n)))closeList();
  codeObserver.disconnect();
  if(config.fold&&view)for(const block of view.querySelectorAll(codeSelector)){
   codeObserver.observe(block,{subtree:true,characterData:true,childList:true,attributes:true,attributeFilter:['data-code-block-pending','data-source-visible','hidden','inert']});
  }
  layout();clearTimeout(codeTimer);codeTimer=0;codeButtons();
 }
 function schedule(){if(!updateTimer)updateTimer=setTimeout(refresh,115)}
 const observeSize=new ResizeObserver(()=>{
  if(!positionTick)positionTick=requestAnimationFrame(()=>{positionTick=0;layout()});
 });
 const relevant='[data-thread-user-message-navigation-content],[data-turn-key],[data-user-message-bubble],[data-final-response],[data-code-block],pre,h1,h2,h3,h4,[data-thread-user-message-navigation-rail-list],[data-thread-scroll-footer]';
 const changes=new MutationObserver(batch=>{
  if(!config.timeline&&!config.focus&&!config.fold)return;
  if(view&&!view.isConnected)return schedule();
  for(const record of batch){
   if(record.target.closest?.('[data-composer-placement],[data-sidebar-navigation-root]'))continue;
   if(record.target.closest?.('[data-code-block]'))continue;
   for(const group of [record.addedNodes,record.removedNodes])for(const child of group){
    if(child.nodeType===1&&(child.matches(relevant)||child.childElementCount&&child.querySelector(relevant)))return schedule();
   }
  }
 });
 changes.observe(frame,{childList:true,subtree:true});
 listen(window,'resize',()=>{closeList();schedule()});
 const indicator=node('div');
 indicator.id='amber-selection-glide';indicator.setAttribute('aria-hidden','true');
 document.body.append(indicator);
 function finishGlide(){
  glide?.cancel();glide=null;indicator.hidden=true;frame.removeAttribute('data-am-glide');
 }
 finishGlide();
 const moving=new MutationObserver(rs=>{
  closeList();hideTip();schedule();
  const newRow=frame.querySelector(activeRow);
  const previous=rs.find(m=>m.oldValue!==null&&!m.target.hasAttribute('data-sidebar-active-conversation'))?.target.querySelector('[data-sidebar-cycle-item]');
  if(!config.marker||!newRow||!previous?.isConnected||newRow===previous||quiet())return finishGlide();
  const a=previous.getBoundingClientRect(),b=newRow.getBoundingClientRect();
  const box=newRow.closest('[data-app-action-sidebar-scroll],[data-sidebar-navigation-root]')?.getBoundingClientRect();
  if(!box||Math.abs(a.x-b.x)>6||!a.height||!b.height||Math.abs(b.y-a.y)>320||Math.min(a.y,b.y)<box.top||Math.max(a.bottom,b.bottom)>box.bottom)return finishGlide();
  const start=glide?indicator.getBoundingClientRect().top:a.y+6;
  finishGlide();indicator.hidden=false;frame.setAttribute('data-am-glide','');
  Object.assign(indicator.style,{left:b.x+'px',top:b.y+6+'px',height:Math.max(8,b.height-12)+'px'});
  const motion=indicator.animate([{transform:'translateY('+(start-b.y-6)+'px)'},{transform:'translateY(0)'}],{duration:155*pace,easing:'cubic-bezier(.22,.62,.31,1)'});
  glide=motion;motion.onfinish=()=>{if(glide===motion)finishGlide()};
 });
 moving.observe(frame,{attributes:true,attributeOldValue:true,subtree:true,attributeFilter:['data-sidebar-active-conversation']});
 listen(frame,'scroll',e=>{if(e.target.closest?.('[data-sidebar-navigation-root]')){finishGlide();hideTip()}},{capture:true,passive:true});
 function setReading(v){
  config={focus:v?.focus!==0,timeline:v?.timeline!==0,marker:v?.marker!==0,fold:v?.fold!==0};
  railRoot.toggleAttribute('data-still',quiet());undim();hideTip();finishGlide();
  clearTimeout(updateTimer);refresh();
 }
 function releaseReading(){
  changes.disconnect();moving.disconnect();observeSize.disconnect();codeObserver.disconnect();managed.abort();
  clearTimeout(codeTimer);cancelAnimationFrame(positionTick);
  scrollBox?.removeEventListener('scroll',scroll);
  cancelAnimationFrame(scrollTick);clearTimeout(updateTimer);finishGlide();hideTip();undim();closeList();
  for(const b of folds.keys())forgetCode(b);
  railRoot.remove();indicator.remove();
 }

 const options=document.createElement('style');
 options.id='amber-settings-5';
 sheet.after(options);
 let pace=1,radius=25,strength=1;
 let effectPrefs={},effectsReady=false;
 function applyOptions(v={}){
  effectPrefs=v||{};if(effectsReady)queueEffects();
  const read=(k,min,max,base)=>Number.isFinite(v?.[k])?Math.max(min,Math.min(max,Math.round(v[k]))):base;
  const glass=read('glass',55,100,86),blur=read('blur',0,40,22),warm=read('warm',0,24,6);
  radius=read('round',14,34,25);
  pace=100/read('speed',60,150,100);
  strength=read('light',0,120,90)/100;
  options.textContent=':root{--am-speed:'+pace+';--am-glass:'+glass+'%;--am-blur:'+blur+'px;--am-warm:'+warm+'%;--am-round:'+radius+'px;--am-level:'+strength+';--am-intensity:'+strength+'}';
  clear();
  setReading(v);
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
 // Environment and reasoning are independent visual channels. Only observe
 // the two committed toolbar controls. Never interact with either control.
 const effectEvents=new AbortController(),modeBoxes=new Map();
 const permissionKey='button[data-composer-navigation-target="permissions"]';
 const effortKey='button[data-selected-reasoning-effort],button[data-composer-navigation-target="reasoning"]';
 function decor(tag,id,parent=document.body){
  const el=document.createElement(tag);
  el.id=id;el.setAttribute('aria-hidden','true');el.inert=true;
  parent.append(el);return el;
 }
 const field=decor('div','amber-astra-sky'),alarm=decor('div','amber-access-rim');
 const warning=decor('span','amber-access-caption',alarm);warning.textContent='完全访问';
 function svg(parent,view){
  const ns='http://www.w3.org/2000/svg',art=document.createElementNS(ns,'svg');
  art.setAttribute('viewBox',view);art.setAttribute('fill','none');art.setAttribute('focusable','false');
  parent.append(art);
  return (d,width=1,opacity=1,fill='none')=>{
   const path=document.createElementNS(ns,'path');
   for(const [k,v] of Object.entries({d,stroke:'currentColor','stroke-width':width,'stroke-linejoin':'round','stroke-linecap':'round',opacity,fill}))path.setAttribute(k,v);
   art.append(path);return path;
  };
 }
 const triangle=(el)=>{
  const p=svg(el,'0 0 24 24');p('M10.4 4a1.8 1.8 0 0 1 3.2 0l8.1 14a1.8 1.8 0 0 1-1.6 2.7H3.9A1.8 1.8 0 0 1 2.3 18Z',1.85);
  p('M12 9v5M12 17v.2',2.3);
 };
 triangle(warning);
 // A one-shot infinity trace and alert scan. Edge lights stay in narrow
 // clipped strips, without an animation loop on the whole viewport.
 const infinity=decor('section','amber-infinity',field);
 const trace=svg(infinity,'0 0 1200 760');
 infinity.firstChild.setAttribute('preserveAspectRatio','none');
 for(const offset of [-16,-7,0,7,16]){
  const t=92+offset, y=760-t;
  const loop=trace('M600 380 C 798 '+t+' 1136 '+(t-155)+' 1136 380 S 805 '+(y+120)+' 600 380 S 64 '+(t-170)+' 64 380 S 402 '+(y+140)+' 600 380 Z',offset?1.1:2.8,offset?.55:.9);
  loop.setAttribute('pathLength','1000');
  loop.style.setProperty('--trail-shift',Math.abs(offset)*7+'ms');
 }
 const middlePath=infinity.firstChild.children[2].getAttribute('d');
 for(let i=0;i<4;i++){
  const spark=trace(middlePath,i%2?4:8,i%2?1:.56);
  spark.setAttribute('pathLength','1000');spark.dataset.spark=i;
 }
 const scan=decor('section','amber-scan',alarm);
 const beacon=decor('section','amber-beacon',alarm);
 triangle(beacon);
 for(const p of beacon.firstChild.children)p.setAttribute('pathLength','100');
 for(const side of ['left','right','top','bottom']){
  const light=decor('section','amber-silk-'+side,field);
  light.className='am-silk '+side;
  const rail=decor('section','amber-guard-'+side,alarm);
  rail.className='am-guard '+side;
 }
 for(const corner of ['nw','ne','sw','se']){
  const lock=decor('section','amber-lock-'+corner,alarm);
  lock.className='am-lock '+corner;
  const ink=svg(lock,'0 0 128 84');
  ink('M9 74V19L19 9H120',2,.86);
  ink('M13 50V20L20 13H80',1,.65);
  ink('M10 23V18L18 10H23Z',0,.7,'currentColor');
  ink('M85 13H103M109 13H115',2,.55);
 }
 for(const corner of ['nw','se']){
  const cuts=decor('div','amber-prism-'+corner,field),lines=svg(cuts,'0 0 380 220');
  lines('M0 0H310L170 22 40 96 0 192Z',0,.13,'currentColor');
  lines('M0 0H195L86 36 0 138Z',0,.13,'currentColor');
  lines('M0 210 48 89 165 23 352 0M0 155 90 38 238 0M0 81 117 0',1.1,.45);
  lines('M12 126 90 38 168 22 214 0M0 116 49 89 90 38 117 0',.9,.32);
  lines('M10 82 13 74 16 82 24 85 16 88 13 96 10 88 2 85Z',0,.86,'currentColor');
  const wave=decor('div','amber-wave-'+corner,field),draw=svg(wave,'0 0 380 220');
  for(let n=0;n<7;n++)draw('M-12 '+(122+n*14)+' C 77 '+(105+n*7)+' 3 '+(10+n*9)+' 123 '+(26+n*3)+' S 218 '+(-28+n*6)+' 380 -6',n===2?1.65:.85,.43-Math.abs(n-2)*.07);
  const warn=decor('div','amber-warning-'+corner,alarm);triangle(warn);
 }
 const channel=(el,attr,value)=>{
  if(value){if(el.getAttribute(attr)!==value)el.setAttribute(attr,value)}
  else if(el.hasAttribute(attr))el.removeAttribute(attr);
 };
 function textOf(n){return (n||'').replace(/[\u200b-\u200f\u2060\ufeff]/g,'').replace(/\s+/g,' ').trim()}
 function detectMode(c){
  const model=c.querySelector(effortKey),perm=c.querySelector(permissionKey);
  const label=textOf(model?.textContent)||textOf(model?.getAttribute('aria-label'));
  const effort=(model?.dataset.selectedReasoningEffort||'').trim().toLowerCase();
  const active=/\bastra\b/i.test(model?.innerText||'')||/\bastra\b/i.test(label)||/\bastra\b/i.test(model?.getAttribute('aria-label')||'');
  // An absent or loading control is not a selection of the normal tier.
  let mode=!model||!label||model.getAttribute('aria-busy')==='true'?null:'';
  if(active){
   if(effort==='ultra'||effort==='persistent')mode=effort;
   else if(!effort){
    const visible=textOf(model.innerText)||label;
    if(/ultra$/i.test(visible))mode='ultra';
    else if(/(?:persistent|持续|持續)$/i.test(visible))mode='persistent';
    else if(/astra\s*(?:[…⋯.]*)$/i.test(visible))mode=null;
   }
  }
  const labels=perm?[perm.textContent,perm.innerText,perm.getAttribute('aria-label'),perm.querySelector('.sr-only')?.textContent].map(textOf).filter(Boolean):[];
  const full=labels.some(t=>/^(?:(?:(?:始终|总是)?允许|允許)?(?:完全访问(?:权限)?|完全存取(?:權限)?|完全存取權|完全访问权|完全訪問|完全访问模式)|始终允许访问|full access|(?:always )?allow full access)$/i.test(t));
  return {mode:effectPrefs[mode]===0?'':mode,access:effectPrefs.warning===0?'':full?'full':labels.length?'':null,model,perm};
 }
 const introductions=new Map();
 let effectTick=0;
 function queueEffects(){if(!effectTick)effectTick=requestAnimationFrame(drawEffects)}
 // Keep the last confirmed selection independent of the lifetime of a
 // particular composer. An unknown reading never generates an exit or an
 // entrance. After a short gap, remove decorations quietly, retaining only
 // the tier name so that a later remount cannot replay the same animation.
 const tierState={},accessState={};
 function settle(state,raw,button,starting=false){
  const previous=state.value,model=state===tierState;
  if(previous&&effectPrefs[model?previous:'warning']===0)raw='';
  const missing=raw==null;
  const tentative=model&&previous&&raw===''&&effectPrefs[previous]!==0&&
   (starting||state.button!==button||state.pending==='reset'||state.pending==='gap');
  if(missing||tentative){
   if(missing)state.button=null;
   const pending=missing?'gap':'reset';
   if(!previous)return {value:'',quiet:true};
   if(state.pending!==pending){
    clearTimeout(state.timer);
    state.pending=pending;
    const delay=missing?(model?600:350):240;
    state.until=performance.now()+delay;
    state.timer=setTimeout(queueEffects,delay+8);
   }
   if(performance.now()<state.until)return {value:previous,quiet:true};
   if(missing)return {value:'',quiet:true};
  }
  clearTimeout(state.timer);state.pending=null;
  state.value=raw;state.button=button;
  return {value:raw,quiet:previous===undefined||previous===raw};
 }
 function drawEffects(){
  effectTick=0;
  const rows=[];
  let selected=null,priority=-1;
  for(const [c,entry] of modeBoxes){
   const parent=c.parentElement;
   if(!parent||!c.isConnected)continue;
   const visible=c.getClientRects().length&&c.offsetWidth&&!c.closest('[inert],[hidden],[aria-hidden=true]')&&getComputedStyle(c).visibility!=='hidden';
   const row={parent,entry,...(visible?detectMode(c):{mode:'',access:''})};
   rows.push(row);
   if(!visible)continue;
   const rank=(c.matches(':focus-within')?8:0)+(c.closest('main[data-app-shell-main-surface]')?4:0)+(c.closest('[data-thread-scroll-footer]')?2:0);
   if(rank>priority){selected=row;priority=rank}
  }
  const starting=!!selected&&performance.now()<(boxes.get(selected.parent)?.settleUntil||0);
  const tier=settle(tierState,selected?.mode,selected?.model,starting);
  const access=settle(accessState,selected?.access,selected?.perm);
  const currentMode=tier.value,red=access.value==='full';
  for(const row of rows){
   const {parent,entry}=row;
   const mode=row===selected?currentMode:row.mode||'';
   channel(parent,'data-am-astra',mode);channel(parent,'data-am-access',row===selected?access.value:row.access);
   if(mode&&entry.tag.parentElement!==parent)parent.append(entry.tag);
   if(mode!==entry.mode){
    if(!mode)entry.tag.remove();
    entry.mode=mode;entry.tag.textContent=mode==='ultra'?'◆  ULTRA':mode==='persistent'?'∞  持续':'';
    if(parent===host)clear();
   }
  }
  fading(field,'data-am-astral',currentMode,document.body,false,tier.quiet);
  fading(alarm,'data-am-alert',access.value,document.body,false,access.quiet);
  channel(field,'data-am-astral',currentMode);
  channel(frame,'data-am-astral',currentMode);
  channel(alarm,'data-am-alert',red?'full':'');
  channel(frame,'data-am-alert',red?'full':'');
  if(red){
   const bar=frame.querySelector('[role=menubar]'),rect=bar?.getBoundingClientRect();
   const start=(rect?.right||0)+12,end=innerWidth-260;
   warning.hidden=!rect||rect.height<14||end-start<110;
   const room=end-start>=214?104:54;
   warning.toggleAttribute('data-wide',room===104);
   if(!warning.hidden){
    warning.style.left=Math.round(Math.min(end-room,Math.max(start+room,innerWidth/2)))+'px';
    warning.style.top=Math.round(rect.top+rect.height/2)+'px';
   }
  }
 }
 function fading(root,attr,value,surface=document.body,replay=false,silent=false){
   const same=root.getAttribute(attr)===value||(!value&&!root.hasAttribute(attr));
   if(same&&!replay)return;
   const id=attr==='data-am-astral'?'amber-echo-model':'amber-echo-alert';
   const old=surface.querySelector(':scope > #'+id);
   old?.remove();
   clearTimeout(introductions.get(root));root.removeAttribute('data-am-intro');
   if(silent)return;
   if(same&&replay)void root.offsetWidth;
   if(!quiet()&&!same&&root.hasAttribute(attr)){
    const echo=document.createElement('div');
    echo.id=id;
    const paint=getComputedStyle(root);
    Object.assign(echo.style,{position:'fixed',inset:'0',pointerEvents:'none',zIndex:'7',backgroundImage:paint.backgroundImage,boxShadow:paint.boxShadow});
    echo.inert=true;echo.setAttribute('aria-hidden','true');surface.append(echo);
    echo.dataset.leaving=root.getAttribute(attr);
    if(!value&&echo.dataset.leaving==='persistent')echo.append(infinity.firstChild.cloneNode(true));
    const fade=echo.animate([{opacity:.87},{opacity:0}],{duration:(value?460:670)*pace,easing:'ease-out'});
    fade.oncancel=fade.onfinish=()=>echo.remove();
   }
   if(!quiet()&&value){
    root.setAttribute('data-am-intro',value);
    introductions.set(root,setTimeout(()=>root.removeAttribute('data-am-intro'),1750*pace));
   }
 }
 // Preview reuses the drawing machinery on decorative clones alone. It can
 // never write the production frame's status or invoke an app command.
 sheet.amberStage=surface=>{
  if(!surface?.getRootNode?.().host||surface.getRootNode().host.id!=='amber-center')return;
  const sky=field.cloneNode(true),rim=alarm.cloneNode(true);
  for(const el of [sky,rim]){
   el.removeAttribute('data-am-astral');el.removeAttribute('data-am-alert');el.removeAttribute('data-am-intro');
  }
  const badge=rim.querySelector('#amber-access-caption');
  if(badge){
   badge.hidden=false;badge.setAttribute('data-wide','');
   badge.firstChild.nodeValue='警示试播';
   badge.style.cssText='left:50%;top:26px';
  }
  surface.append(sky,rim);
  return {
   set(mode,red,replay=false){
    const choice=['ultra','persistent'].includes(mode)?mode:'',alert=red?'full':'';
    fading(sky,'data-am-astral',choice,surface,replay);fading(rim,'data-am-alert',alert,surface,replay);
    channel(sky,'data-am-astral',choice);channel(rim,'data-am-alert',alert);
   },
   dispose(){
    for(const el of [sky,rim]){clearTimeout(introductions.get(el));introductions.delete(el);el.remove()}
   }
  }
 };
 function modeTrack(c,t){
  const tag=document.createElement('span');tag.setAttribute('data-am-emblem','');tag.setAttribute('aria-hidden','true');tag.inert=true;
  const mo=new MutationObserver(records=>{
   for(const rec of records){
    const e=rec.target.nodeType===1?rec.target:rec.target.parentElement;
    if(!e||e.closest('[contenteditable=true],textarea'))continue;
    if(e.closest(effortKey+','+permissionKey)||rec.type==='attributes'||rec.type==='childList'&&[...rec.addedNodes,...rec.removedNodes].some(n=>n.nodeType===1&&(n.matches('button')||n.querySelector('button'))))return queueEffects();
   }
  });
  mo.observe(c,{subtree:true,characterData:true,attributes:true,attributeFilter:['data-selected-reasoning-effort','data-composer-navigation-target','aria-label','data-reasoning-effort','aria-busy','hidden','aria-hidden'],childList:true});
  modeBoxes.set(c,{tag,mo,mode:''});queueEffects();
 }
 function modeForget(t,c){
  const entry=modeBoxes.get(c);if(!entry)return;
  entry.mo.disconnect();entry.tag.remove();modeBoxes.delete(c);
  t.removeAttribute('data-am-astra');t.removeAttribute('data-am-access');queueEffects();
 }
 for(const name of ['focusin','focusout','resize','pageshow'])window.addEventListener(name,queueEffects,{signal:effectEvents.signal});
 function releaseModes(){
  delete sheet.amberStage;
  for(const state of [tierState,accessState]){clearTimeout(state.timer);state.button=null}
  effectEvents.abort();cancelAnimationFrame(effectTick);
  introductions.forEach(timer=>clearTimeout(timer));introductions.clear();
  document.getElementById('amber-echo-model')?.remove();document.getElementById('amber-echo-alert')?.remove();
  field.remove();alarm.remove();frame.removeAttribute('data-am-astral');frame.removeAttribute('data-am-alert');
 }

 effectsReady=true;
 const boxes=new Map();
 const resize=new ResizeObserver(entries=>{
  queueEffects();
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
  info.active=active;info.settleUntil=performance.now()+280;
  clearTimeout(info.timer);
  t.removeAttribute('data-am-end');t.removeAttribute('data-am-begin');
  if(active&&host===t)clear();
  if(quiet()||!strength||!t.offsetWidth)return;
  const field=active?'data-am-begin':'data-am-end';
  t.setAttribute(field,'');
  info.timer=setTimeout(()=>t.removeAttribute(field),active?230:320);
 }
 function untrack(t,info){
  modeForget(t,info.composer);resize.unobserve(t);info.watch.disconnect();clearTimeout(info.timer);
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
  modeTrack(c,t);boxes.set(t,info);resize.observe(t);
 }
 frame.querySelectorAll(composer).forEach(addComposer);
 function releaseOptions(){
  window.removeEventListener('focus',inactive);window.removeEventListener('blur',inactive);
  frame.removeAttribute('data-am-inactive');
  frame.removeEventListener('scroll',scrolled,true);
  for(const [el,timer] of pending){clearTimeout(timer);el.removeAttribute('data-am-scroll')}
  pending.clear();
  for(const [t,info] of boxes)untrack(t,info);
  resize.disconnect();releaseModes();
  options.remove();delete sheet.amberSet;
 }

 sheet.amberVersion='5.5.2';
 sheet.amberFrame=frame;
 sheet.amberRelease=()=>{
  delete sheet.amberVersion;delete sheet.amberFrame;
  releaseReading();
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
