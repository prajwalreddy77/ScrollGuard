'use strict';
const C=SG,$=id=>document.getElementById(id),fmt=n=>Math.floor(n/3600)?Math.floor(n/3600)+'h '+Math.floor(n%3600/60)+'m':Math.floor(n/60)+'m '+Math.floor(n%60)+'s';
let settings=C.settings(),stats={days:{}},dirty=false,activeTab='overview';
function el(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n}
function toggle(container,id,label,detail=''){const l=el('label','toggle'),t=el('span');t.append(el('strong','',label));if(detail)t.append(el('small','',detail));const i=el('input');i.type='checkbox';i.id=id;l.append(t,i);container.append(l);return i;}
function number(container,id,label,min,max){const l=el('label','field');l.append(el('span','',label));const i=el('input');i.type='number';i.id=id;i.min=min;i.max=max;l.append(i);container.append(l);return i;}
function select(container,id,label,choices){const l=el('label','field');l.append(el('span','',label));const i=el('select');i.id=id;for(const [v,n] of choices){const o=el('option','',n);o.value=v;i.append(o)}l.append(i);container.append(l);return i;}
function initFields(){
 toggle($('filterToggles'),'wholeWord','Whole word and phrase matching','Avoid matching AI inside “chair”.');toggle($('filterToggles'),'allowedOnly','Allowed Content Only','Hide nonmatching feed items.');toggle($('filterToggles'),'focusShorts','Preferred Shorts and Reels in Focus','In Focus, allow only matching short-form content rather than blocking the entire viewer. A bounded skip stops when no match is found.');toggle($('filterToggles'),'autoSkipShorts','Automatically skip unmatched Shorts/Reels','Turn off to hide nonmatching video content while letting you advance manually. Only applies to preferred Shorts/Reels in Focus.');toggle($('filterToggles'),'prioritize','Prioritize preferred content','Highlight matching cards and bring compatible YouTube grid cards forward.');
 toggle($('aiToggle'),'ai','Enable local classifier','No API key or data transfer.');
 C.CATEGORIES.forEach((cat,i)=>toggle($('categories'),'cat'+i,cat,'Allow category'));
 for(const k of C.SITES){const c=el('article','card');c.append(el('div','eyebrow','Control surface'),el('h2','',C.NAMES[k]));toggle(c,k+'-enabled','Enable on '+C.NAMES[k]);number(c,k+'-limit','Daily usage limit (minutes; 0 = unlimited)',0,1440);
  if(k==='youtube'){toggle(c,k+'-shorts','Hide Shorts');toggle(c,k+'-home','Hide homepage feed');toggle(c,k+'-suggestions','Hide suggested videos');toggle(c,k+'-autoplay','Turn off autoplay when detected');toggle(c,k+'-education','Educational content only','Uses your preferred topics and interests.');}
  if(k==='instagram'){select(c,k+'-reels','Reels',[['block','Block'],['limit','Limit by count'],['allow','Allow']]);number(c,k+'-reelLimit','Daily detected Reels limit',1,500);toggle(c,k+'-explore','Hide Explore page');toggle(c,k+'-feed','Hide home feed');}
  if(k==='facebook'){toggle(c,k+'-reels','Hide Reels');toggle(c,k+'-suggested','Hide suggested posts (English UI)');toggle(c,k+'-feed','Hide home feed');}
  $('platformControls').append(c);}
 toggle($('intentToggle'),'intentional','Ask why I am visiting','Optional prompt on a new distracting-feed visit.');
 for(const [i,p] of Object.keys(C.PURPOSES).entries())number($('purposes'),'purpose'+i,p+' (minutes)',1,180);
 toggle($('masterToggle'),'enabled','Enable protection','Master switch across supported sites.');
}
const booleans=['enabled','wholeWord','allowedOnly','prioritize','ai','intentional','focusShorts','autoSkipShorts'];
const nums=['revealSeconds','continuousMinutes','repeatCount','cooldown'];
const selects=['display','mode','theme'];
function setTheme(){document.documentElement.dataset.theme=settings.theme==='system'?(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'):settings.theme;}
function populate(){for(const x of booleans)$(x).checked=settings[x];for(const x of nums.concat(selects))$(x).value=settings[x];
 for(const x of ['blocked','preferred'])$(x).value=settings[x].join('\n');
 C.CATEGORIES.forEach((c,i)=>$('cat'+i).checked=settings.allowedCategories.includes(c));
 for(const site of C.SITES)for(const [k,v] of Object.entries(settings.sites[site])){const i=$(site+'-'+k);if(!i)continue;if(i.type==='checkbox')i.checked=v;else i.value=v;}
 Object.keys(C.PURPOSES).forEach((p,i)=>$('purpose'+i).value=settings.purposeMinutes[p]);updateState();setTheme();
}
function readForm(){const raw=JSON.parse(JSON.stringify(settings));for(const x of booleans)raw[x]=$(x).checked;for(const x of nums)raw[x]=Number($(x).value);for(const x of selects)raw[x]=$(x).value;for(const x of ['blocked','preferred'])raw[x]=$(x).value.split(/\r?\n/);
 raw.allowedCategories=C.CATEGORIES.filter((_,i)=>$('cat'+i).checked);
 for(const site of C.SITES)for(const k of Object.keys(raw.sites[site])){const i=$(site+'-'+k);if(!i)continue;raw.sites[site][k]=i.type==='checkbox'?i.checked:i.type==='number'?Number(i.value):i.value;}
 Object.keys(C.PURPOSES).forEach((p,i)=>raw.purposeMinutes[p]=Number($('purpose'+i).value));return C.settings(raw);
}
function updateState(){const paused=settings.pausedUntil>Date.now();$('state').textContent=!settings.enabled?'Protection off':paused?'Paused':'Protection active';$('state').classList.toggle('paused',paused||!settings.enabled);$('pause').textContent=paused?'Resume now':'Pause';}
function status(t,error=false){$('status').textContent=t;$('status').classList.toggle('error',error);}
async function save(next){const r=await chrome.runtime.sendMessage({type:'SG_SAVE',settings:next});if(!r?.ok)throw Error(r?.error||'Save failed');settings=r.settings;dirty=false;populate();render();status('Changes saved.');}
function card(label,value,detail){const c=el('div','card');c.append(el('div','eyebrow',label),el('div','metric',value),el('p','tiny',detail));return c;}
function render(){
 const d=C.dayStats(stats),sum=k=>C.SITES.reduce((n,s)=>n+d[s][k],0),total=sum('seconds'),saved=sum('blocked')*15;
 $('metrics').replaceChildren(card('Time today',fmt(total),'Across three platforms'),card('Content blocked',String(Math.floor(sum('blocked'))),'Detected items, not all platform content'),card('Short-form avoided',String(Math.floor(sum('shortAvoided'))),'Shorts & Reels detected and blocked'),card('Focus streak',C.streak(stats,settings)+' days','Recorded days within limits'));
 $('quality').replaceChildren(card('Preferred viewed',String(Math.floor(sum('preferred'))),'Matching visible items'),card('Posts / videos viewed',String(Math.floor(sum('viewed'))),'Detected dwell exposures'),card('Shorts / Reels viewed',String(Math.floor(sum('shortViewed'))),'Detected short-form exposures'),card('Estimated time saved',fmt(saved),'15 seconds per blocked item'),card('Continuous scrolling',fmt(sum('scrollSeconds')),'Time between scrolling pulses'),card('Interventions',String(Math.floor(sum('interventions'))),'Pause prompts triggered'));
 const ps=$('platformStats');ps.replaceChildren();
 for(const k of C.SITES){const c=el('div','stack'),r=el('div','row');r.append(el('strong','',C.NAMES[k]),el('span','tiny',fmt(d[k].seconds)+(settings.sites[k].limit?' / '+settings.sites[k].limit+'m':' / unlimited')));const m=el('div','meter'),bar=el('span');bar.style.width=(settings.sites[k].limit?Math.min(100,d[k].seconds/(settings.sites[k].limit*60)*100):0)+'%';m.append(bar);c.append(r,m,el('p','tiny',Math.floor(d[k].blocked)+' blocked · '+Math.floor(d[k].preferred)+' preferred viewed'));ps.append(c);}
 const dates=[];for(let i=6;i>=0;i--){const t=new Date();t.setDate(t.getDate()-i);dates.push({key:C.localDay(t.getTime()),label:t.toLocaleDateString(undefined,{weekday:'short'}),data:C.dayStats(stats,C.localDay(t.getTime()))});}
 const max=Math.max(60,...dates.map(x=>C.SITES.reduce((n,k)=>n+x.data[k].seconds,0)));$('chart').replaceChildren();for(const v of dates){const col=el('div','chart-col'),bar=el('div','bar');const sum=C.SITES.reduce((n,k)=>n+v.data[k].seconds,0);bar.style.height=Math.max(2,sum/max*145)+'px';bar.title=v.key+': '+fmt(sum);bar.setAttribute('role','img');bar.setAttribute('aria-label',bar.title);for(const [i,k] of C.SITES.entries()){const seg=el('span',['yt','ig','fb'][i]);seg.style.height=(sum?v.data[k].seconds/sum*100:0)+'%';bar.append(seg)}col.append(bar,el('span','tiny muted',v.label));$('chart').append(col)}
 const table=el('table','table'),thead=el('thead'),hr=el('tr');for(const v of ['Day','Time','Blocked','Preferred','Shorts/Reels'])hr.append(el('th','',v));thead.append(hr);table.append(thead);const body=el('tbody');for(const v of [...dates].reverse()){const tr=el('tr'),sum=k=>C.SITES.reduce((n,s)=>n+v.data[s][k],0);for(const t of [v.key,fmt(sum('seconds')),Math.floor(sum('blocked')),Math.floor(sum('preferred')),Math.floor(sum('shortViewed'))])tr.append(el('td','',String(t)));body.append(tr)}table.append(body);$('history').replaceChildren(table);updateState();
}
initFields();
for(const button of document.querySelectorAll('[data-tab]'))button.addEventListener('click',()=>{activeTab=button.dataset.tab;document.querySelectorAll('[data-tab]').forEach(b=>b.classList.toggle('active',b===button));document.querySelectorAll('.tab').forEach(t=>t.classList.toggle('active',t.id===activeTab));$('savebar').hidden=activeTab==='overview';status(dirty?'Unsaved changes.':'');});
$('settingsForm').addEventListener('input',e=>{if(e.target.id!=='pauseMinutes'&&e.target.id!=='file'){dirty=true;status('Unsaved changes.');}});
$('settingsForm').addEventListener('submit',async e=>{e.preventDefault();try{await save(readForm())}catch(e){status(e.message,true)}});
$('pause').onclick=async()=>{try{const next=readForm();next.pausedUntil=settings.pausedUntil>Date.now()?0:Date.now()+Number($('pauseMinutes').value)*60000;await save(next)}catch(e){status(e.message,true)}};
$('export').onclick=()=>{const blob=new Blob([JSON.stringify({format:'scrollguard-settings',version:1,settings:readForm()},null,2)],{type:'application/json'}),url=URL.createObjectURL(blob);const a=el('a');a.href=url;a.download='scrollguard-settings.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),500);status('Settings exported.');};
$('import').onclick=()=>$('file').click();$('file').onchange=async()=>{try{const f=$('file').files[0];if(!f)return;if(f.size>1000000)throw Error('Settings file is too large.');const v=JSON.parse(await f.text());if(v.format!=='scrollguard-settings'||v.version!==1||typeof v.settings!=='object'||!v.settings||Array.isArray(v.settings))throw Error('Not a ScrollGuard settings export.');const next=C.settings(v.settings);next.pausedUntil=0;await save(next);status('Settings imported.')}catch(e){status(e.message,true)}finally{$('file').value=''}};
$('reset').onclick=async()=>{if(!confirm('Delete all local ScrollGuard activity statistics? Your preferences will remain.'))return;const r=await chrome.runtime.sendMessage({type:'SG_RESET'});if(r?.ok){stats={days:{}};render();status('Statistics reset.')}else status('Reset failed.',true);};
chrome.storage.onChanged.addListener((changes,area)=>{if(area!=='local')return;if(changes.sgStats){stats=changes.sgStats.newValue;render()}if(changes.sgSettings&&!dirty){settings=C.settings(changes.sgSettings.newValue);populate();render()}});
chrome.runtime.sendMessage({type:'SG_GET'}).then(r=>{if(!r?.ok)throw Error('Extension service unavailable');settings=r.settings;stats=r.stats;populate();render()}).catch(e=>{$('state').textContent=e.message});
