importScripts('core.js');
const C=globalThis.SG;
const KEYS={settings:'sgSettings',stats:'sgStats',point:'sgPoint'};
let queue=Promise.resolve();
function serial(fn){const next=queue.then(fn,fn);queue=next.catch(()=>{});return next;}
async function snapshot(){const d=await chrome.storage.local.get([KEYS.settings,KEYS.stats]);return {settings:C.settings(d[KEYS.settings]),stats:d[KEYS.stats]||{days:{}}};}
function trusted(sender){return (sender.url||'').startsWith(chrome.runtime.getURL(''))&&!sender.tab?.url?.startsWith('https:');}
async function activeTab(sender,visible,playing){
 if(!visible||!sender.tab||!sender.tab.active)return false;
 try {const w=await chrome.windows.get(sender.tab.windowId);if(!w.focused)return false;const state=await chrome.idle.queryState(60);return state==='active'||(state==='idle'&&playing===true);}catch{return false;}
}
async function handle(msg,sender){
 if(!msg||typeof msg.type!=='string')return {ok:false};
 const data=await snapshot();
 if(msg.type==='SG_GET')return {ok:true,...data};
 if(msg.type==='SG_SAVE'&&trusted(sender)){const settings=C.settings(msg.settings);await chrome.storage.local.set({[KEYS.settings]:settings});return {ok:true,settings};}
 if(msg.type==='SG_RESET'&&trusted(sender)){await chrome.storage.local.set({[KEYS.stats]:{days:{}}});await chrome.storage.session.remove(KEYS.point);return {ok:true};}
 if(msg.type==='SG_OPEN'&&C.site(sender.url||'')){await chrome.runtime.openOptionsPage();return {ok:true};}
 const site=C.site(sender.url||sender.tab?.url||'');
 if(!site||!sender.tab)return {ok:false};
 if(msg.type==='SG_PULSE'){
  const current=await chrome.storage.session.get(KEYS.point);
  const active=await activeTab(sender,msg.visible,msg.playing)&&C.active(data.settings,site);
  const previous=current[KEYS.point]||null;
  let result;
  // A hidden tab must not overwrite another tab's accounting point.
  if(!active&&previous?.tabId!==sender.tab.id)result={delta:0,scroll:0,point:previous};
  else result=C.account(previous,{active,tabId:sender.tab.id,site,scrolling:!!msg.scrolling});
  if(result.point)await chrome.storage.session.set({[KEYS.point]:result.point});else await chrome.storage.session.remove(KEYS.point);
  if(result.delta){data.stats=C.updateStats(data.stats,site,{seconds:result.delta,scrollSeconds:result.scroll});await chrome.storage.local.set({[KEYS.stats]:data.stats});}
  return {ok:true,metric:C.dayStats(data.stats)[site],active,delta:result.delta};
 }
 if(msg.type==='SG_EVENTS'&&C.active(data.settings,site)){
  const delta={};
  for(const k of C.METRICS.filter(k=>!['seconds','scrollSeconds'].includes(k))){const n=Number(msg.delta?.[k]);if(Number.isInteger(n)&&n>0&&n<=10000)delta[k]=n;}
  if(Object.keys(delta).length){data.stats=C.updateStats(data.stats,site,delta);await chrome.storage.local.set({[KEYS.stats]:data.stats});}
  return {ok:true,metric:C.dayStats(data.stats)[site]};
 }
 return {ok:false};
}
chrome.runtime.onMessage.addListener((msg,sender,respond)=>{serial(()=>handle(msg,sender)).then(respond,e=>respond({ok:false,error:String(e.message||e)}));return true;});
chrome.runtime.onInstalled.addListener(()=>{serial(async()=>{const d=await snapshot();await chrome.storage.local.set({[KEYS.settings]:d.settings,[KEYS.stats]:d.stats});});});
chrome.tabs.onActivated.addListener(()=>{serial(()=>chrome.storage.session.remove(KEYS.point));});
chrome.windows.onFocusChanged.addListener(()=>{serial(()=>chrome.storage.session.remove(KEYS.point));});
