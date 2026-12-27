(function(){
const cards=['ytd-rich-item-renderer','ytd-video-renderer','ytd-grid-video-renderer','ytd-compact-video-renderer','yt-lockup-view-model','ytd-reel-item-renderer','ytm-video-with-context-renderer','ytm-compact-video-renderer','[data-sg-fixture="youtube"]'];
const links='a[href^="/shorts/"],a[href*="youtube.com/shorts/"]';
globalThis.SGPlatform={
 name:'youtube',cards:cards.join(','),
 text(card){return [card.querySelector('#video-title')?.textContent,card.querySelector('[aria-label][id*="title"]')?.getAttribute('aria-label'),card.querySelector('#description-text')?.innerText,card.innerText,...[...card.querySelectorAll('a[title],img[alt]')].slice(0,7).map(e=>e.getAttribute('title')||e.getAttribute('alt'))].filter(Boolean).join(' ').slice(0,2000)},
 id(card){return card.querySelector('a[href*="/watch?"],a[href^="/shorts/"]')?.getAttribute('href')||null},
 kind(card){return card.matches('ytd-reel-item-renderer')||!!card.querySelector(links)?'short':'post'},
 rule(card,s){return s.sites.youtube.shorts&&!SG.focusShorts(s,'youtube')&&this.kind(card)==='short'?'Shorts hidden':null},
 surface(s){
  const c=s.sites.youtube;return [
  ...(c.shorts&&!SG.focusShorts(s,'youtube')?['ytd-reel-shelf-renderer','ytd-rich-section-renderer:has(ytd-reel-shelf-renderer)','ytd-guide-entry-renderer:has(a[href="/shorts"])','ytd-mini-guide-entry-renderer:has(a[href="/shorts"])','ytm-reel-shelf-renderer']:[]),
  ...(c.suggestions&&location.pathname==='/watch'?['#secondary #related','ytd-watch-next-secondary-results-renderer']:[])]
 },
 autoplay(s){if(!s.sites.youtube.autoplay)return;for(const b of document.querySelectorAll('.ytp-autonav-toggle-button[aria-checked="true"],button[aria-label*="Autoplay is on" i]'))try{b.click()}catch{}},
 safe:'https://www.youtube.com/feed/subscriptions',
 exitButtons:[['Search YouTube','https://www.youtube.com/results?search_query='],['Subscriptions','https://www.youtube.com/feed/subscriptions']]
};
})();
