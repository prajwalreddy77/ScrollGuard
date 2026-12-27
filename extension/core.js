/* Shared validation, text filtering, and time-accounting policy. */
(function(root){
'use strict';
const SITES=['youtube','instagram','facebook'];
const NAMES={youtube:'YouTube',instagram:'Instagram',facebook:'Facebook'};
const CATEGORIES=['Educational','Productive','Entertainment','Clickbait','Irrelevant','Potentially distracting'];
const INTERESTS=['programming','coding','DSA','data structures','algorithms','artificial intelligence','machine learning','AI','technology','research paper','career','interview','English communication','vocabulary','books','reading','personal development','education','tutorial','learning','system design','software engineering','computer science','productivity','LeetCode','GitHub','study tips','time management'];
const PURPOSES={'Learn something':45,'Watch a specific video':25,'Check messages':10,'Research a topic':45,'Entertainment':15,'Other':20};
const DEFAULTS={enabled:true,mode:'balanced',theme:'light',blocked:[],preferred:INTERESTS,wholeWord:true,allowedOnly:false,prioritize:true,display:'blur',focusShorts:true,autoSkipShorts:true,intentional:false,cooldown:60,continuousMinutes:5,repeatCount:30,revealSeconds:60,pausedUntil:0,ai:false,allowedCategories:[...CATEGORIES],purposeMinutes:PURPOSES,sites:{
youtube:{enabled:true,limit:90,shorts:true,home:false,suggestions:true,autoplay:true,education:false},
instagram:{enabled:true,limit:60,reels:'block',reelLimit:10,explore:true,feed:false},
facebook:{enabled:true,limit:60,reels:true,suggested:true,feed:false}
}};
const clone=x=>JSON.parse(JSON.stringify(x));
const clamp=(n,min,max,fallback)=>Number.isFinite(Number(n))?Math.min(max,Math.max(min,Math.round(Number(n)))):fallback;
const pick=(x,values,fallback)=>values.includes(x)?x:fallback;
function list(v,fallback=[]){return Array.isArray(v)?Array.from(new Set(v.filter(x=>typeof x==='string').map(x=>x.trim().slice(0,120)).filter(Boolean))).slice(0,300):[...fallback];}
function settings(raw={}){
 const s=clone(DEFAULTS);
 for(const k of ['enabled','wholeWord','allowedOnly','prioritize','intentional','ai','focusShorts','autoSkipShorts'])if(typeof raw[k]==='boolean')s[k]=raw[k];
 s.mode=pick(raw.mode,['balanced','strict','focus'],s.mode);
 s.theme=pick(raw.theme,['light','dark','system'],s.theme);
 s.display=pick(raw.display,['hide','blur','block','collapse'],s.display);
 s.blocked=list(raw.blocked,s.blocked);s.preferred=list(raw.preferred,s.preferred);
 s.allowedCategories=list(raw.allowedCategories,s.allowedCategories).filter(x=>CATEGORIES.includes(x));
 s.cooldown=clamp(raw.cooldown??s.cooldown,0,1800,60);s.continuousMinutes=clamp(raw.continuousMinutes??s.continuousMinutes,1,120,5);
 s.repeatCount=clamp(raw.repeatCount??s.repeatCount,5,300,30);s.revealSeconds=clamp(raw.revealSeconds??s.revealSeconds,5,600,60);
 s.pausedUntil=clamp(raw.pausedUntil??0,0,Number.MAX_SAFE_INTEGER,0);
 for(const p of Object.keys(PURPOSES))s.purposeMinutes[p]=clamp(raw.purposeMinutes?.[p]??s.purposeMinutes[p],1,180,PURPOSES[p]);
 for(const site of SITES){let src=raw.sites?.[site]||{}, dst=s.sites[site];for(const k of Object.keys(dst))if(typeof dst[k]==='boolean'&&typeof src[k]==='boolean')dst[k]=src[k];dst.limit=clamp(src.limit??dst.limit,0,1440,dst.limit);}
 s.sites.instagram.reels=pick(raw.sites?.instagram?.reels,['allow','block','limit'],s.sites.instagram.reels);s.sites.instagram.reelLimit=clamp(raw.sites?.instagram?.reelLimit??10,1,500,10);
 return s;
}
function site(url){try{const u=new URL(url);if(u.protocol!=='https:')return null;const h=u.hostname.replace(/^(www\.|m\.)/,'');return {'youtube.com':'youtube','instagram.com':'instagram','facebook.com':'facebook'}[h]||null;}catch{return null;}}
function path(url){try{return new URL(url).pathname.replace(/\/+$/,'')||'/';}catch{return '/';}}
function protectedRoute(platform,url){const p=path(url);
 if(platform==='youtube')return /^\/(watch|results|feed\/subscriptions|playlist|channel|c|user|@[^/]+)(\/|$)/.test(p);
 if(platform==='instagram')return /^\/(direct|accounts)(\/|$)/.test(p)||(/^\/[^/]+(?:\/[^/]+)?$/.test(p)&&!/^\/(reels?|explore|p|tv|stories)(\/|$)/.test(p)&&p!=='/');
 if(platform==='facebook')return /^\/(messages|groups|events|marketplace|profile\.php|settings|friends|search)(\/|$)/.test(p)||(/^\/[^/]+$/.test(p)&&!/^\/(reels?|watch|video|feed)(\/|$)/.test(p)&&p!=='/');
 return true;
}
function privateRoute(platform,url){const p=path(url);return platform==='instagram'?/^\/(direct|accounts)(\/|$)/.test(p):platform==='facebook'?/^\/(messages|settings)(\/|$)/.test(p):false;}
function localDay(now=Date.now()){const d=new Date(now);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');}
const METRICS=['seconds','scrollSeconds','viewed','shortViewed','blocked','shortAvoided','preferred','interventions','intents','completed'];
function emptyMetric(){return Object.fromEntries(METRICS.map(k=>[k,0]));}
function normalizeMetric(raw){const o=emptyMetric();for(const k of METRICS)o[k]=Math.max(0,Math.min(1e8,Number(raw?.[k])||0));return o;}
function dayStats(stats,date=localDay()){return Object.fromEntries(SITES.map(s=>[s,normalizeMetric(stats?.days?.[date]?.[s])]));}
function updateStats(stats,platform,delta,now=Date.now()){const key=localDay(now);const old=stats&&stats.days&&typeof stats.days==='object'?stats.days:{};const days={};for(const d of Object.keys(old).sort().slice(-41))if(/^\d{4}-\d{2}-\d{2}$/.test(d))days[d]=dayStats({days:old},d);days[key]=days[key]||dayStats({},key);for(const k of METRICS)days[key][platform][k]=Math.max(0,Math.min(1e8,days[key][platform][k]+Math.max(0,Number(delta[k])||0)));return {days};}
function active(s,p,now=Date.now()){return !!(s.enabled&&s.sites[p]?.enabled&&s.pausedUntil<=now);}
function compile(words,whole=true){return words.map(w=>{const q=w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&').replace(/\s+/g,'\\s+');return new RegExp(whole?'(?<![\\p{L}\\p{N}_])'+q+'(?![\\p{L}\\p{N}_])':q,'iu');});}
function matching(text,patterns){return patterns.some(r=>r.test(text.normalize('NFKC')));}
function filter(text,s,p,opts={}){const clean=String(text||'').normalize('NFKC').trim();const blocked=opts.blockPatterns||compile(s.blocked,s.wholeWord),preferred=opts.preferredPatterns||compile(s.preferred,s.wholeWord);
 const match=matching(clean,preferred);if(matching(clean,blocked))return {blocked:true,reason:'Blocked keyword',preferred:match};
 const positive=s.allowedOnly||s.mode==='focus'||(p==='youtube'&&s.sites.youtube.education)||['Learn something','Research a topic'].includes(opts.purpose);
 // Unknown text is left alone except in Allowed Content Only, which intentionally hides nonmatching content.
 let category=null;if(s.ai&&opts.classify&&clean){category=opts.classify(clean);if(category.confident&&!s.allowedCategories.includes(category.category))return {blocked:true,reason:'Local category: '+category.category,preferred:match,category};}
 if(positive&&!match)return {blocked:true,reason:'Outside preferred topics',preferred:false,category};
 return {blocked:false,preferred:match,category};
}
function focusShorts(s,p){return s.mode==='focus'&&s.focusShorts&&(p==='instagram'||p==='youtube')}
function directPolicy(p,url,s,metric,now=Date.now()) {
 if(!active(s,p,now)||protectedRoute(p,url))return null;
 const q=path(url),cfg=s.sites[p];
 if(p==='youtube'&&cfg.shorts&&!focusShorts(s,p)&&/^\/shorts(\/|$)/.test(q))return 'short';
 if(p==='youtube'&&cfg.home&&q==='/')return 'home';
 if(p==='instagram'&&/^\/reels?(\/|$)/.test(q)&&(cfg.reels==='block'&&!focusShorts(s,p)||cfg.reels==='limit'&&metric.shortViewed>=cfg.reelLimit))return 'short';
 if(p==='instagram'&&cfg.explore&&/^\/explore(\/|$)/.test(q))return 'explore';
 if(p==='instagram'&&cfg.feed&&q==='/')return 'home';
 if(p==='facebook'&&cfg.reels&&/^\/reels?(\/|$)/.test(q))return 'short';
 if(p==='facebook'&&cfg.feed&&q==='/')return 'home';
 return null;
}
function limitReached(s,p,metric){const n=s.sites[p].limit;return n>0&&metric.seconds>=n*60;}
function account(prev,point,now=Date.now()){if(!point?.active)return {delta:0,scroll:0,point:null};const day=localDay(now);let delta=prev&&prev.tabId===point.tabId&&prev.site===point.site&&prev.day===day?(now-prev.at)/1000:0;if(delta<0||delta>18)delta=0;return {delta,scroll:point.scrolling&&prev?.scrolling?delta:0,point:{...point,day,at:now}};}
function streak(stats,s,now=Date.now()){let n=0;for(let i=0;i<42;i++){const d=new Date(now);d.setDate(d.getDate()-i);const date=localDay(d.getTime());if(!stats?.days?.[date]){if(i===0)continue;break;}const all=dayStats(stats,date);const used=SITES.some(k=>all[k].seconds>0);const under=SITES.every(k=>!s.sites[k].limit||all[k].seconds<=s.sites[k].limit*60);if(!used||!under){if(i===0)continue;break;}n++;}return n;}
root.SG={SITES,NAMES,CATEGORIES,INTERESTS,PURPOSES,DEFAULTS,METRICS,settings,site,path,protectedRoute,privateRoute,localDay,dayStats,updateStats,active,compile,matching,filter,focusShorts,directPolicy,limitReached,account,streak};
if(typeof module!=='undefined')module.exports=root.SG;
})(globalThis);
