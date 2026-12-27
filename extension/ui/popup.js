const C=SG,$=id=>document.getElementById(id);
let s=C.settings(),stats={days:{}};
const fmt=n=>Math.floor(n/60)+'m '+Math.floor(n%60)+'s';
function theme(){document.documentElement.dataset.theme=s.theme==='system'?(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'):s.theme}
function render(){theme();const d=C.dayStats(stats);$('enabled').checked=s.enabled;$('mode').value=s.mode;$('total').textContent=fmt(C.SITES.reduce((n,k)=>n+d[k].seconds,0));
 const paused=s.pausedUntil>Date.now();$('badge').textContent=!s.enabled?'Off':paused?'Paused':'Active';$('badge').classList.toggle('paused',paused||!s.enabled);$('pause').textContent=paused?'Resume now':'Pause 10 min';$('sites').replaceChildren();
 for(const k of C.SITES){const v=d[k],l=s.sites[k].limit,div=document.createElement('div');div.className='site';const row=document.createElement('div');row.className='row';const name=document.createElement('strong');name.textContent=C.NAMES[k];const text=document.createElement('span');text.textContent=fmt(v.seconds)+(l?' / '+l+'m':' / unlimited');row.append(name,text);const meter=document.createElement('div');meter.className='meter';const bar=document.createElement('span');bar.style.width=Math.min(100,l?v.seconds/(l*60)*100:0)+'%';meter.append(bar);div.append(row,meter);$('sites').append(div);}
}
async function save(){try{const r=await chrome.runtime.sendMessage({type:'SG_SAVE',settings:s});if(!r.ok)throw Error('Save failed');s=r.settings;$('status').textContent='Saved';render()}catch(e){$('status').textContent='Could not save settings';}}
$('enabled').onchange=()=>{s.enabled=$('enabled').checked;save()};$('mode').onchange=()=>{s.mode=$('mode').value;save()};$('pause').onclick=()=>{s.pausedUntil=s.pausedUntil>Date.now()?0:Date.now()+10*60000;save()};$('dashboard').onclick=()=>chrome.runtime.openOptionsPage();
chrome.storage.onChanged.addListener((changes,area)=>{if(area!=='local')return;if(changes.sgSettings)s=C.settings(changes.sgSettings.newValue);if(changes.sgStats)stats=changes.sgStats.newValue;render()});
chrome.runtime.sendMessage({type:'SG_GET'}).then(r=>{if(!r.ok)throw Error();s=r.settings;stats=r.stats;render()}).catch(()=>{$('status').textContent='Extension service unavailable. Reload ScrollGuard.'});
setInterval(render,15000);
