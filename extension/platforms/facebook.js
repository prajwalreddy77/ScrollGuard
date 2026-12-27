(function(){
globalThis.SGPlatform={
 name:'facebook',cards:'[role="article"],article,[data-pagelet^="FeedUnit_"],[data-sg-fixture="facebook"]',
 text(card){return [card.innerText,...[...card.querySelectorAll('img[alt],a[title]')].slice(0,8).map(e=>e.getAttribute('alt')||e.getAttribute('title'))].filter(Boolean).join(' ').slice(0,2000)},
 id(card){return card.querySelector('a[href*="/posts/"],a[href*="/reel/"],a[href*="permalink.php"],a[href*="story_fbid="],a[href*="/videos/"]')?.getAttribute('href')||null},
 kind(card){return !!card.querySelector('a[href*="/reel/"],a[href*="/reels/"]')?'short':'post'},
 rule(card,s){const c=s.sites.facebook;if(c.reels&&this.kind(card)==='short')return 'Reels hidden';if(c.suggested&&/\b(suggested for you|suggested post|recommended for you)\b/i.test(card.innerText?.slice(0,500)||''))return 'Suggested post hidden';return null},
 surface(s){return s.sites.facebook.reels?['[role="navigation"] a[href="/reels/"],[role="navigation"] a[href="/reel/"]']:[]},
 safe:'https://www.facebook.com/groups/feed/',
 exitButtons:[['Useful groups','https://www.facebook.com/groups/feed/'],['Messages','https://www.facebook.com/messages/']]
};
})();
