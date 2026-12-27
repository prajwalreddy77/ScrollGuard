/* Pure, shared policy and accounting logic. No dependencies or network. */
(function(root){
  'use strict';
  const DEFAULTS = Object.freeze({
    enabled:true, youtube:true, instagram:true, shorts:true, reels:true,
    youtubeFeed:false, recommendations:true, instagramFeed:false, explore:true,
    limitEnabled:true, limitMinutes:90, warningMinutes:60, pausedUntil:0
  });
  const bools = ['enabled','youtube','instagram','shorts','reels','youtubeFeed','recommendations','instagramFeed','explore','limitEnabled'];
  const clamp = (n,min,max,fallback) => Number.isFinite(Number(n)) ? Math.min(max,Math.max(min,Math.round(Number(n)))) : fallback;
  function settings(raw={}) {
    const s={...DEFAULTS};
    for(const k of bools) if(typeof raw[k]==='boolean')s[k]=raw[k];
    s.limitMinutes=clamp(raw.limitMinutes??s.limitMinutes,1,720,90);
    s.warningMinutes=clamp(raw.warningMinutes??s.warningMinutes,1,s.limitMinutes,60);
    s.pausedUntil=Number.isFinite(raw.pausedUntil)&&raw.pausedUntil>0?raw.pausedUntil:0;
    return s;
  }
  function site(url) {
    try {const u=new URL(url);if(u.protocol!=='https:')return null;
      if(['www.youtube.com','m.youtube.com'].includes(u.hostname))return 'youtube';
      if(['www.instagram.com','instagram.com'].includes(u.hostname))return 'instagram';
    } catch {}
    return null;
  }
  function localDay(now=Date.now()) {
    const d=new Date(now);
    return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
  }
  function today(raw,now=Date.now()) {
    const date=localDay(now);
    if(!raw || raw.date!==date)return {date,youtube:0,instagram:0};
    return {date,youtube:Math.max(0,Number(raw.youtube)||0),instagram:Math.max(0,Number(raw.instagram)||0)};
  }
  function isOn(raw,platform,now=Date.now()) {const s=settings(raw);return !!(s.enabled&&s[platform]&&s.pausedUntil<=now);}
  function total(usage){return (usage?.youtube||0)+(usage?.instagram||0);}
  function policy(url,raw,usage,now=Date.now()) {
    const platform=site(url),s=settings(raw);
    if(!platform||!isOn(s,platform,now))return {platform,active:false,reason:null};
    const path=new URL(url).pathname.replace(/\/+$/,'')||'/';
    // Messaging and deliberate, direct search always remain available unless their own feature is intentionally blocked.
    const exempt=platform==='instagram' && (path==='/direct'||path.startsWith('/direct/'));
    const limit=s.limitEnabled && total(today(usage,now))>=s.limitMinutes*60;
    let reason=null;
    if(platform==='youtube'){
      if(s.shorts&&(path==='/shorts'||path.startsWith('/shorts/')))reason='shorts';
      else if(s.youtubeFeed&&path==='/')reason='feed';
    } else {
      if(s.reels&&(/^\/reels?(\/|$)/).test(path))reason='reels';
      else if(s.explore&&(/^\/explore(\/|$)/).test(path))reason='explore';
      else if(s.instagramFeed&&path==='/')reason='feed';
    }
    if(!reason && limit&&!exempt)reason='limit';
    return {platform,active:true,reason,limit,exempt,warning:s.limitEnabled&&total(today(usage,now))>=s.warningMinutes*60};
  }
  function account(previous,usage,point,now=Date.now()) {
    const u=today(usage,now);
    if(!point || !point.site || !point.active)return {usage:u,point:null};
    const day=localDay(now);
    // Never count a background/suspended tab, another tab, or across midnight.
    const elapsed=previous&&previous.tabId===point.tabId&&previous.site===point.site&&previous.day===day
      ?(now-previous.at)/1000:0;
    if(elapsed>0 && elapsed<=20)u[point.site]+=elapsed;
    return {usage:u,point:{tabId:point.tabId,site:point.site,day,at:now}};
  }
  root.ScrollGuard={DEFAULTS,settings,site,localDay,today,total,isOn,policy,account};
  if(typeof module!=='undefined')module.exports=root.ScrollGuard;
})(globalThis);
