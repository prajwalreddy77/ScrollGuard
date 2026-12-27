/* Shared runtime; each platform supplies a small adapter. Public cards only. */
(() => {
'use strict';
const C=globalThis.SG,A=globalThis.SGPlatform;if(!A||!C)return;
const platform=A.name, root=()=>document.documentElement;
let s=C.settings(),metric=C.dayStats({})[platform],ready=false,lastURL='',intent=null;
let blockedPatterns=[],preferredPatterns=[],seen=new Set(),views=new Set(),reveal=new Map();
const info=new WeakMap(),known=new Set(),pending=new Set(),surfaceHidden=new Set();
let observer=null,io=null,style=null,scheduled=false,modal=null,lastPulse=0,modalReason='',graceUntil=0,revealRouteUntil=0,coolUntil=0,scrollStart=0,lastScroll=0,lastInput=0,events=[],delta={},timer=0;
const stateKey='sg-intent-v1'; 
const message=async v=>{try{return await chrome.runtime.sendMessage(v)}catch{return null}};
function emit(k,n=1){delta[k]=(delta[k]||0)+n;}
async function flush(){const d=delta;delta={};if(Object.keys(d).length){const r=await message({type:'SG_EVENTS',delta:d});if(r?.ok&&r.metric)metric=r.metric;else for(const k in d)delta[k]=(delta[k]||0)+d[k];}}
function readSession(){try{const v=JSON.parse(sessionStorage.getItem(stateKey)||'null');if(v&&v.purpose in C.PURPOSES&&Date.now()-v.touched<30*60*1000)return v;}catch{}return null}
function writeSession(){if(!intent)return;intent.touched=Date.now();try{sessionStorage.setItem(stateKey,JSON.stringify(intent))}catch{}}
function live(){return ready&&C.active(s,platform);}
function protectedPage(){return C.protectedRoute(platform,location.href)}
function safePage(){return C.privateRoute(platform,location.href)||platform!=='youtube'&&protectedPage()}
function hash(v){let h=2166136261;for(let i=0;i<v.length;i++){h^=v.charCodeAt(i);h=Math.imul(h,16777619);}return (h>>>0).toString(36);}
function compactSet(set){if(set.size>12000){const keep=[...set].slice(-6000);set.clear();keep.forEach(x=>set.add(x));}}
function ID(card,text){return hash(platform+'|'+(A.id(card)||text.slice(0,350)||'unknown')+'|'+A.kind(card))}
function restore(c,remove=true){c.removeAttribute('data-sg-filter');c.classList.remove('sg-preferred','sg-priority');if(remove)c.querySelector(':scope > .sg-inline')?.remove();}
function clearCards(){for(const c of known)if(c.isConnected)restore(c);known.clear();pending.clear();for(const c of surfaceHidden)c.classList.remove('sg-surface-hidden');surfaceHidden.clear();root()?.removeAttribute('data-sg-autoplay');}
function updateSettings(raw){s=C.settings(raw);blockedPatterns=C.compile(s.blocked,s.wholeWord);preferredPatterns=C.compile(s.preferred,s.wholeWord);if(!live()){clearCards();closeModal()}else enqueueAll();routeCheck(true);}
function actualText(card){const mark=card.getAttribute('data-sg-filter'),panel=card.querySelector(':scope > .sg-inline');if(mark)card.removeAttribute('data-sg-filter');if(panel)panel.hidden=true;let t='';try{t=A.text(card)||''}catch{}if(panel)panel.hidden=false;if(mark)card.setAttribute('data-sg-filter',mark);return t.trim();}
function cardRoot(node){if(!node?.closest)return null;let c=node.closest(A.cards);if(!c)return null;let outer=c.parentElement?.closest(A.cards);while(outer){c=outer;outer=c.parentElement?.closest(A.cards)}return c}
function candidate(node){if(!node||node.nodeType!==1||node.closest('.sg-inline,[data-scrollguard-host]'))return;const c=cardRoot(node);if(c)pending.add(c);for(const e of node.querySelectorAll?.(A.cards)||[]){const cr=cardRoot(e);if(cr)pending.add(cr);}}
function enqueueAll(){if(!document.body||safePage())return;candidate(document.body);schedule();}
function schedule(){if(scheduled||!live())return;scheduled=true;(window.requestIdleCallback||((cb)=>setTimeout(cb,30)))(process,{timeout:300});}
function process(){scheduled=false;if(!live()||safePage()){clearCards();return;}let n=0;for(const c of pending){pending.delete(c);if(c.isConnected)evaluate(c);if(++n>=70)break;}if(pending.size)schedule();if(known.size>1000)for(const c of known)if(!c.isConnected)known.delete(c);}
function panel(card,reason,id){
 let p=card.querySelector(':scope > .sg-inline');
 if(!p){p=document.createElement('div');p.className='sg-inline';const label=document.createElement('span');label.className='sg-inline-label';p.append(label);const b=document.createElement('button');b.type='button';b.textContent='Reveal temporarily';b.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();const x=info.get(card);if(!x)return;reveal.set(x.id,Date.now()+s.revealSeconds*1000);restore(card);setTimeout(()=>{if(card.isConnected){pending.add(card);schedule()}},s.revealSeconds*1000+200);});p.append(b);card.append(p);}
 p.querySelector('.sg-inline-label').textContent='ScrollGuard · '+reason;
 card.setAttribute('data-sg-filter',s.display);
}
function evaluate(card){
 if(safePage()||!live()||!card.isConnected)return;
 // Preserve full intentional playback, search, and subscription interactions; only filter feed surfaces.
 if(platform==='youtube'&&protectedPage()&&location.pathname!=='/watch'){restore(card);return;}
 if(platform==='youtube'&&location.pathname==='/watch'&&!card.closest('#secondary,#related,ytd-watch-next-secondary-results-renderer')){restore(card);return;}
 const text=actualText(card);const id=ID(card,text);const rule=A.rule(card,s,metric);
 if(!text&&!rule){restore(card);return;}
 const result=rule?{blocked:true,reason:rule,preferred:false}:C.filter(text,s,platform,{blockPatterns:blockedPatterns,preferredPatterns,purpose:intent?.purpose,classify:SGClassifier.classify});
 known.add(card);info.set(card,{id,kind:A.kind(card),preferred:!!result.preferred,blocked:!!result.blocked});
 if(result.blocked&&!(reveal.get(id)>Date.now())){
  card.classList.remove('sg-preferred','sg-priority');panel(card,result.reason,id);
  if(!seen.has(id)){seen.add(id);emit('blocked');if(A.kind(card)==='short')emit('shortAvoided');compactSet(seen);}
 }else{
  restore(card);
  if(result.preferred){card.classList.add('sg-preferred');if(s.prioritize&&platform==='youtube'&&card.matches('ytd-rich-item-renderer')&&card.parentElement?.matches('#contents')&&['grid','flex'].includes(getComputedStyle(card.parentElement).display))card.classList.add('sg-priority');}
  io?.observe(card);
 }
}
function surfaces(){
 if(!live()||safePage()){for(const c of surfaceHidden)c.classList.remove('sg-surface-hidden');surfaceHidden.clear();return;}
 const next=new Set();for(const sel of A.surface(s))try{for(const e of document.querySelectorAll(sel))next.add(e)}catch{}
 for(const e of surfaceHidden)if(!next.has(e))e.classList.remove('sg-surface-hidden');
 for(const e of next)e.classList.add('sg-surface-hidden');surfaceHidden.clear();next.forEach(e=>surfaceHidden.add(e));A.autoplay?.(s);
}
function addStyle(){
 if(style)return;style=document.createElement('style');style.id='sg-runtime-css';style.textContent=`
 .sg-surface-hidden{display:none!important}
 [data-sg-filter]{position:relative!important;min-height:50px!important}
 [data-sg-filter="hide"]>:not(.sg-inline),[data-sg-filter="block"]>:not(.sg-inline){display:none!important}
 [data-sg-filter="blur"]>:not(.sg-inline){filter:blur(12px)!important;pointer-events:none!important;user-select:none!important}
 .sg-inline{box-sizing:border-box!important;position:relative!important;z-index:999!important;display:flex!important;align-items:center!important;justify-content:space-between!important;gap:8px!important;padding:12px!important;background:#184634!important;color:#fff!important;font:600 13px/1.4 system-ui!important;border-radius:12px!important;min-height:48px!important}
 .sg-inline[hidden]{display:none!important}
 [data-sg-filter="blur"]>.sg-inline{position:absolute!important;left:6px!important;right:6px!important;bottom:6px!important}
 .sg-inline button{font:600 12px system-ui!important;background:#eaf8ed!important;color:#163f31!important;border:0!important;padding:7px 10px!important;border-radius:7px!important;cursor:pointer!important}
 .sg-preferred{outline:2px solid #609579!important;outline-offset:-2px!important;border-radius:12px!important}
 .sg-priority{order:-1!important}
 html[data-sg-lock],html[data-sg-lock] body{overflow:hidden!important;overscroll-behavior:none!important}
 `;root().append(style);
}
const reasons={short:['Short-form content blocked','This is a Shorts or Reels page. Choose a deliberate destination or take a temporary reveal.'],home:['Your feed is hidden','The home feed is disabled. Use a purposeful destination instead.'],explore:['Explore is hidden','You can still use profiles and messages.'],limit:['Daily limit reached','You have reached the time limit you set for this platform.'],scroll:['Take a breath','You have been scrolling continuously. Is this still what you intended to do?'],session:['Intentional session finished','The time you set aside for your purpose is over.']};
function closeModal(){if(!modal)return;try{modal.dialog.close()}catch{}modal.host.remove();modal=null;modalReason='';root()?.removeAttribute('data-sg-lock');}
function makeModal(reason){
 closeModal();modalReason=reason;const host=document.createElement('div');host.setAttribute('data-scrollguard-host','');const shadow=host.attachShadow({mode:'closed'});
 const css=document.createElement('style');css.textContent=`dialog{width:min(520px,90vw);max-width:100%;box-sizing:border-box;border:0;border-radius:24px;background:#f7fbf6;color:#193c2d;padding:32px;box-shadow:0 12px 70px #001c138c;font:15px/1.5 system-ui}dialog::backdrop{background:#071c16dd;backdrop-filter:blur(7px)}h1{font:700 27px/1.2 system-ui;margin:12px 0}p{color:#466052;margin:10px 0 18px}.mark{font-weight:750;font-size:12px;letter-spacing:2px;color:#4a8061}.buttons{display:grid;grid-template-columns:1fr 1fr;gap:10px}button{border:1px solid #b9d2c4;color:#214c39;background:white;border-radius:10px;padding:12px;font:600 14px system-ui;cursor:pointer}button.primary{background:#214e39;color:white;border-color:#214e39;grid-column:1/-1}button:disabled{opacity:.45;cursor:not-allowed}.small{font-size:12px;color:#537360;margin-top:13px}a{color:#245f43}.dark{background:#163026;color:#e7f4e8}.dark p,.dark .small{color:#bdd6c7}`;
 const dialog=document.createElement('dialog');if(s.theme==='dark'||s.theme==='system'&&matchMedia('(prefers-color-scheme: dark)').matches)dialog.classList.add('dark');
 dialog.setAttribute('aria-labelledby','sg-heading');dialog.addEventListener('cancel',e=>e.preventDefault());
 const brand=document.createElement('div');brand.className='mark';brand.textContent='SCROLLGUARD • INTENTIONAL SOCIAL MEDIA';dialog.append(brand);
 const h=document.createElement('h1');h.id='sg-heading';const sub=document.createElement('p');dialog.append(h,sub);const buttons=document.createElement('div');buttons.className='buttons';dialog.append(buttons);
 const messageText=document.createElement('div');messageText.className='small';dialog.append(messageText);
 function button(label,fn,primary=false){const b=document.createElement('button');b.type='button';b.textContent=label;if(primary)b.className='primary';b.addEventListener('click',fn);buttons.append(b);return b;}
 if(reason==='intent'){
  h.textContent='What brings you here?';sub.textContent='Choose an intention for this visit. ScrollGuard will adapt your filters and session limit.';
  for(const purpose of Object.keys(C.PURPOSES))button(purpose+' · '+s.purposeMinutes[purpose]+'m',()=>{intent={purpose,seconds:0,touched:Date.now()};writeSession();emit('intents');closeModal();enqueueAll();if(purpose==='Check messages'&&platform!=='youtube')location.href=A.safe;routeCheck(true);});
 } else {
  const brief=reasons[reason]||reasons.scroll;h.textContent=brief[0];sub.textContent=brief[1];
  if(['limit','scroll','session'].includes(reason)){if(reason!=='limit'||s.mode!=='strict')modalButton();else messageText.textContent='Strict mode: the feed remains locked until tomorrow, or until you change your settings.';}
  else if(s.mode!=='strict')button('Reveal for '+s.revealSeconds+' seconds',()=>{revealRouteUntil=Date.now()+s.revealSeconds*1000;closeModal();},true);
  for(const [label,url] of A.exitButtons)button(label,()=>{if(platform==='facebook'&&label==='Messages')location.href=url;else if(platform==='instagram'&&label==='Direct messages')location.href=url;else location.href=url;});
  button('End this visit',()=>{if(intent){emit('completed');intent=null;try{sessionStorage.removeItem(stateKey)}catch{}}flush();location.href='about:blank';});
  button('Open settings',()=>message({type:'SG_OPEN'}));
 }
 function modalButton(){const b=button('Continue intentionally for 5 minutes',()=>{if(Date.now()<coolUntil)return;graceUntil=Date.now()+5*60000;scrollStart=0;events=[];if(reason==='session'&&intent){intent.seconds=0;writeSession()}closeModal();},true);modal={host,dialog,b,small:messageText,reason};}
 if(!modal)modal={host,dialog,b:null,small:messageText,reason};
 shadow.append(css,dialog);root().append(host);root().setAttribute('data-sg-lock','');try{dialog.showModal()}catch{dialog.setAttribute('open','')}
 if(reason!=='intent')try{for(const v of document.querySelectorAll('video'))v.pause()}catch{}
 updateCooldown();
}
function updateCooldown(){if(!modal?.b)return;const left=Math.max(0,Math.ceil((coolUntil-Date.now())/1000));modal.b.disabled=left>0;modal.small.textContent=left>0?'Pause for '+left+' more seconds. Take a breath.':'You may continue deliberately, or end the visit.'}
function intervene(reason){if(modalReason===reason)return;if(['limit','scroll','session'].includes(reason)){coolUntil=Date.now()+s.cooldown*1000;emit('interventions');}if(reason==='short'){const key='route:'+hash(location.pathname);if(!seen.has(key)){seen.add(key);emit('shortAvoided');emit('blocked')}}makeModal(reason);}
function routeCheck(force=false){
 if(!root()||!ready)return;const changed=lastURL!==location.href;
 if(changed){lastURL=location.href;closeModal();revealRouteUntil=0;scrollStart=0;events=[];clearCards();}
 if(!live()){clearCards();closeModal();return;}
 if(safePage()){clearCards();closeModal();return;}
 if(changed||force){enqueueAll();surfaces();}
 if(s.intentional&&!intent&&!protectedPage()){intervene('intent');return;}
 const direct=C.directPolicy(platform,location.href,s,metric);
 if(direct&&Date.now()>=revealRouteUntil){intervene(direct);return;}
 if(modalReason&&['short','home','explore','intent'].includes(modalReason)){closeModal();}
 if(protectedPage()){if(modal)closeModal();return;}
 if(Date.now()<graceUntil){if(modalReason&&['limit','scroll','session'].includes(modalReason))closeModal();return;}
 if(C.limitReached(s,platform,metric)){intervene('limit');return;}
 if(intent&&intent.seconds>=s.purposeMinutes[intent.purpose]*60){intervene('session');return;}
 if(lastScroll&&Date.now()-lastScroll<7000&&scrollStart&&(Date.now()-scrollStart>=s.continuousMinutes*60000||events.length>=s.repeatCount&&Date.now()-scrollStart>=30000)){intervene('scroll');return;}
 if(modalReason==='limit'||modalReason==='session')closeModal();
}
function userInput(){lastInput=Date.now();}
function scroll(){if(!live()||protectedPage()||modal||Date.now()-lastInput>2000)return;const now=Date.now();if(now-lastScroll>7000)scrollStart=now;lastScroll=now;if(!events.length||now-events.at(-1)>350)events.push(now);events=events.filter(t=>now-t<60000);routeCheck();}
async function pulse(){
 if(!ready||!live())return;const now=Date.now(),visible=document.visibilityState==='visible'&&document.hasFocus()&&!modal;
 const playing=!![...document.querySelectorAll('video')].find(v=>!v.paused&&!v.ended);
 const r=await message({type:'SG_PULSE',visible,playing,scrolling:now-lastScroll<7000});if(r?.ok){metric=r.metric;if(intent&&r.active&&r.delta>0){intent.seconds+=r.delta;writeSession()}}lastPulse=now;routeCheck();await flush();
}
function setup(){
 if(!root()||!document.body){requestAnimationFrame(setup);return;}
 addStyle();intent=readSession();
 io=new IntersectionObserver(entries=>{for(const e of entries)if(e.isIntersecting&&e.intersectionRatio>=.5){const card=e.target;setTimeout(()=>{if(!live()||!card.isConnected||document.visibilityState!=='visible'||modal||card.hasAttribute('data-sg-filter'))return;const r=card.getBoundingClientRect();if(r.bottom<0||r.top>innerHeight)return;const x=info.get(card);if(!x||views.has(x.id))return;views.add(x.id);compactSet(views);emit('viewed');if(x.kind==='short')emit('shortViewed');if(x.preferred)emit('preferred');},850)}},{threshold:[.5]});
 observer=new MutationObserver(changes=>{if(!live()||safePage())return;for(const change of changes){const el=change.target.nodeType===1?change.target:change.target.parentElement;if(el?.closest('.sg-inline,[data-scrollguard-host]'))continue;const c=cardRoot(el);if(c)pending.add(c);for(const n of change.addedNodes||[])candidate(n);}if(pending.size)schedule();});
 observer.observe(document.body,{childList:true,subtree:true,characterData:true});
 for(const type of ['wheel','touchmove','keydown'])window.addEventListener(type,userInput,{passive:true,capture:true});
 window.addEventListener('scroll',scroll,{passive:true,capture:true});
 window.addEventListener('pagehide',()=>{flush();message({type:'SG_PULSE',visible:false})});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)pulse();else{flush();message({type:'SG_PULSE',visible:false})}});
 chrome.storage.onChanged.addListener((changes,area)=>{if(area!=='local')return;if(changes.sgSettings)updateSettings(changes.sgSettings.newValue);if(changes.sgStats){const old=metric.shortViewed;metric=C.dayStats(changes.sgStats.newValue)[platform];if(old!==metric.shortViewed&&platform==='instagram'&&s.sites.instagram.reels==='limit')enqueueAll();routeCheck();}});
 message({type:'SG_GET'}).then(r=>{if(!r?.ok)return;ready=true;metric=C.dayStats(r.stats)[platform];updateSettings(r.settings);routeCheck(true);pulse();});
 timer=setInterval(()=>{routeCheck();updateCooldown();if(live()){surfaces();if(Date.now()-lastPulse>7500)pulse();if(reveal.size>200){for(const [k,v] of reveal)if(v<Date.now())reveal.delete(k);}}},1000);
}
setup();
})();
