(function(){
globalThis.SGPlatform={
 name:'instagram',cards:'article,[role="article"],[data-sg-fixture="instagram"]',
 text(card){return [card.innerText,...[...card.querySelectorAll('img[alt],a[title]')].slice(0,8).map(e=>e.getAttribute('alt')||e.getAttribute('title'))].filter(Boolean).join(' ').slice(0,2000)},
 id(card){return card.querySelector('a[href^="/p/"],a[href^="/reel/"],a[href^="/reels/"]')?.getAttribute('href')||null},
 kind(card){return !!card.querySelector('a[href^="/reel/"],a[href^="/reels/"]')?'short':'post'},
 rule(card,s,metric){const r=s.sites.instagram;return this.kind(card)==='short'&&(r.reels==='block'&&!SG.focusShorts(s,'instagram')||r.reels==='limit'&&metric.shortViewed>=r.reelLimit)?'Reels hidden':null},
 surface(s){const c=s.sites.instagram;return [...(c.reels==='block'&&!SG.focusShorts(s,'instagram')?['nav a[href="/reels/"],[role="navigation"] a[href="/reels/"]']:[]),...(c.explore?['nav a[href="/explore/"],[role="navigation"] a[href="/explore/"]']:[])]},
 safe:'https://www.instagram.com/direct/inbox/',
 exitButtons:[['Direct messages','https://www.instagram.com/direct/inbox/']]
};
})();
