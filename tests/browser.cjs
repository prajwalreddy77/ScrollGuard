/* Real Chromium with unpacked MV3 extension, deterministic synthetic feed pages.
   No external accounts or website network calls. */
const {chromium}=require('playwright');const assert=require('node:assert/strict');const fs=require('node:fs/promises');const os=require('node:os');const path=require('node:path');
(async()=>{
const ext=path.resolve(__dirname,'../extension'),profile=await fs.mkdtemp(path.join(os.tmpdir(),'scrollguard-test-'));
let ctx;
try{
 ctx=await chromium.launchPersistentContext(profile,{executablePath:process.env.CHROMIUM_PATH||chromium.executablePath(),headless:true,ignoreDefaultArgs:['--disable-extensions'],args:['--no-sandbox','--disable-extensions-except='+ext,'--load-extension='+ext],viewport:{width:1150,height:900}});
 const fixture=(site)=>'<!doctype html><html><body style="font:20px Arial"><main><div id="feed" style="display:grid;gap:12px"><article data-sg-fixture="'+site+'" style="min-height:130px"><a href="'+(site==='youtube'?'/watch?v=1':site==='instagram'?'/p/1/':'/posts/1')+'">Coding DSA tutorial</a><p>Learn algorithms</p></article><article data-sg-fixture="'+site+'" style="min-height:130px"><p>Celebrity gossip clickbait</p></article><article data-sg-fixture="'+site+'" style="min-height:130px"><a href="'+(site==='youtube'?'/shorts/abc':site==='instagram'?'/reel/abc/':'/reel/abc/')+'">Short clip</a></article></div></main></body></html>';
 const viewer=(site)=>site==='instagram'?'<!doctype html><html><body style="margin:0"><div role="main">'+['Celebrity gossip and celebrity news','Coding DSA tutorial practice for interviews','Random vacation with friends'].map((caption,i)=>'<div data-fixture-short style="height:100vh;display:flex;align-items:center;justify-content:center"><button>'+caption+'</button><video style="height:60vh;width:160px"></video><a href="/reel/'+i+'">Video</a></div>').join('')+'</div><button style="position:fixed;right:20px;top:50%" aria-label="Navigate to next reel" onclick="window.scrollBy(0,innerHeight)">Next</button></body></html>':'<!doctype html><html><body style="margin:0"><main>'+['Celebrity gossip','Coding DSA tutorial','Random vacation'].map((caption,i)=>'<article data-sg-short data-fixture-short style="height:100vh;display:flex;align-items:center;justify-content:center"><h1 data-sg-caption>'+caption+'</h1><a href="/shorts/'+i+'">Video</a></article>').join('')+'</main></body></html>';
 for(const [host,site] of [['www.youtube.com','youtube'],['www.instagram.com','instagram'],['www.facebook.com','facebook']])await ctx.route('https://'+host+'/**',route=>route.fulfill({contentType:'text/html',body:/^\/(shorts|reels?)(\/|$)/.test(new URL(route.request().url()).pathname)?viewer(site):fixture(site)}));
 let worker=ctx.serviceWorkers()[0]||await ctx.waitForEvent('serviceworker',{timeout:15000});
 const id=new URL(worker.url()).host;
 const dashboard=await ctx.newPage();await dashboard.goto('chrome-extension://'+id+'/ui/dashboard.html');await dashboard.waitForFunction(()=>document.getElementById('state').textContent==='Protection active');
 // Actual options page stores settings.
 await dashboard.getByRole('button',{name:'◇ Content filters'}).click();await dashboard.locator('#blocked').fill('celebrity');await dashboard.locator('#preferred').fill('coding\nDSA');await dashboard.locator('#display').selectOption('hide');await dashboard.getByRole('button',{name:'Save changes'}).click();await dashboard.getByRole('status').filter({hasText:'Changes saved'}).waitFor();
 const page=await ctx.newPage();
 for(const [host,site] of [['www.youtube.com','youtube'],['www.instagram.com','instagram'],['www.facebook.com','facebook']]){
  await page.goto('https://'+host+'/');await page.waitForSelector('[data-sg-fixture="'+site+'"][data-sg-filter]',{timeout:12000});assert.equal(await page.locator('[data-sg-fixture="'+site+'"][data-sg-filter]').count(),2,site+' blocked items');
  assert.equal(await page.locator('[data-sg-fixture="'+site+'"].sg-preferred').count(),1);
  await page.locator('article').nth(1).getByRole('button',{name:'Reveal temporarily'}).click();await page.waitForFunction(()=>!document.querySelectorAll('article')[1].hasAttribute('data-sg-filter'));
  await page.evaluate(()=>{const n=document.createElement('article');n.textContent='Fresh celebrity gossip';n.setAttribute('data-sg-fixture',document.querySelector('article').getAttribute('data-sg-fixture'));document.querySelector('#feed').append(n)});
  await page.waitForFunction(()=>document.querySelectorAll('article')[3].hasAttribute('data-sg-filter'));
  console.log(site+': keyword filtering, Shorts/Reels controls, preferred marking, temporary reveal and dynamic loading passed');
 }
 // Verify the no-placeholder option through the actual dashboard.
 await dashboard.bringToFront();
 await dashboard.locator('#display').selectOption('collapse');
 await dashboard.getByRole('button',{name:'Save changes'}).click();
 await dashboard.getByRole('status').filter({hasText:'Changes saved'}).waitFor();
 for(const host of ['www.youtube.com','www.instagram.com','www.facebook.com']){
  await page.goto('https://'+host+'/');
  await page.waitForSelector('[data-sg-filter="collapse"]',{state:'attached'});
  const hidden=page.locator('[data-sg-filter="collapse"]');
  assert.equal(await hidden.count(),2);
  assert.equal(await hidden.first().isVisible(),false);
  assert.equal(await page.locator('.sg-inline').count(),0);
  assert.equal(await page.locator('article').first().isVisible(),true);
 }
 await dashboard.locator('#display').selectOption('hide');
 await dashboard.getByRole('button',{name:'Save changes'}).click();
 await dashboard.getByRole('status').filter({hasText:'Changes saved'}).waitFor();
 await page.waitForSelector('.sg-inline',{state:'visible'});
 console.log('Complete hiding and switching back to compact reveal passed');
 // Focus ignores the compact display setting and removes even neutral, non-preferred posts.
 await dashboard.locator('button[data-tab="intent"]').click();
 await dashboard.locator('#mode').selectOption('focus');
 await dashboard.getByRole('button',{name:'Save changes'}).click();
 await dashboard.getByRole('status').filter({hasText:'Changes saved'}).waitFor();
 await page.goto('https://www.instagram.com/');
 await page.waitForSelector('[data-sg-filter="collapse"]',{state:'attached'});
 await page.evaluate(()=>{const n=document.createElement('article');n.setAttribute('data-sg-fixture','instagram');n.textContent='Random vacation photos';document.querySelector('#feed').append(n);});
 await page.waitForFunction(()=>document.querySelectorAll('article')[3].getAttribute('data-sg-filter')==='collapse');
 assert.equal(await page.locator('article').nth(3).isVisible(),false);
 assert.equal(await page.locator('article').first().isVisible(),true);
 assert.equal(await page.locator('.sg-inline').count(),0);
 // Dedicated vertical viewer: skip irrelevant first video and leave a matching one visible.
 await page.bringToFront();
 for(const url of ['https://www.youtube.com/shorts/0','https://www.instagram.com/reels/']){
  await page.goto(url);
  await page.waitForFunction(()=>{const c=document.querySelectorAll('[data-fixture-short]')[1];if(!c)return false;const r=c.getBoundingClientRect();return Math.abs(r.top)<10&&getComputedStyle(c).visibility==='visible'},{timeout:15000});
  assert.equal(await page.locator('[data-scrollguard-host] dialog').count(),0);
 }
 await dashboard.bringToFront();await dashboard.locator('button[data-tab="filters"]').click();await dashboard.locator('#autoSkipShorts').uncheck();await dashboard.getByRole('button',{name:'Save changes'}).click();
 await page.bringToFront();await page.goto('https://www.instagram.com/reels/');
 await page.getByRole('button',{name:'Skip unmatched video'}).waitFor({state:'visible'});
 await page.waitForTimeout(2500);
 assert.equal(await page.evaluate(()=>Math.round(scrollY)),0,'manual mode must not move automatically');
 await page.getByRole('button',{name:'Skip unmatched video'}).click();
 await page.waitForFunction(()=>Math.abs(document.querySelectorAll('[data-fixture-short]')[1].getBoundingClientRect().top)<10);
 await dashboard.bringToFront();await dashboard.locator('#autoSkipShorts').check();await dashboard.getByRole('button',{name:'Save changes'}).click();
 await dashboard.locator('button[data-tab="intent"]').click();
 await page.bringToFront();
 console.log('Manual skip option does not move the viewer automatically.');
 await page.goto('https://www.youtube.com/');
 const discovery=page.locator('.sg-discovery');await discovery.waitFor({state:'visible'});
 assert.equal(await discovery.evaluate(e=>e.shadowRoot),null);
 assert(!(await discovery.evaluate(e=>e.outerHTML)).includes('coding'));
 await discovery.click();await page.keyboard.press('Tab');await page.keyboard.press('Enter');
 await page.waitForURL('https://www.youtube.com/results?search_query=coding');
 await page.goto('https://www.instagram.com/');
 await page.evaluate(()=>{const n=document.createElement('article');n.setAttribute('data-sg-fixture','instagram');n.textContent='Random vacation photos';document.querySelector('#feed').append(n);});
 await page.waitForFunction(()=>document.querySelectorAll('article')[3].getAttribute('data-sg-filter')==='collapse');
 await dashboard.locator('#mode').selectOption('balanced');
 await dashboard.getByRole('button',{name:'Save changes'}).click();
 await dashboard.getByRole('status').filter({hasText:'Changes saved'}).waitFor();
 await page.waitForFunction(()=>!document.querySelectorAll('article')[3].hasAttribute('data-sg-filter'));
 assert.equal(await page.locator('article').nth(3).isVisible(),true);
 console.log('Focus hides neutral posts; Balanced restores them');

 await page.goto('https://www.youtube.com/shorts/abc');await page.getByRole('dialog').waitFor({state:'visible'});assert((await page.getByRole('dialog').innerText()).includes('Short-form content blocked'));
 assert.equal(await page.getByRole('button',{name:'Reveal for 60 seconds'}).count(),1);
 await dashboard.locator('button[data-tab="intent"]').click();await dashboard.locator('#mode').selectOption('strict');await dashboard.getByRole('button',{name:'Save changes'}).click();
 await page.getByRole('button',{name:'Reveal for 60 seconds'}).waitFor({state:'detached'});
 await dashboard.locator('#mode').selectOption('balanced');await dashboard.getByRole('button',{name:'Save changes'}).click();
 await page.getByRole('button',{name:'Reveal for 60 seconds'}).waitFor({state:'visible'});
 console.log('Strict/Balanced route dialog updates without refresh');
 await page.goto('https://www.instagram.com/direct/inbox/');await page.waitForTimeout(1300);assert.equal(await page.locator('[data-scrollguard-host]').count(),0);assert.equal(await page.locator('[data-sg-filter]').count(),0);
 await page.goto('https://www.facebook.com/groups/demo');await page.waitForTimeout(1300);assert.equal(await page.locator('[data-sg-filter]').count(),0);
 // Use real storage on extension worker to deterministically seed a daily usage limit.
 await worker.evaluate(async()=>{const s=(await chrome.storage.local.get('sgSettings')).sgSettings;s.sites.youtube.limit=1;const {sgStats}=await chrome.storage.local.get('sgStats');const d=SG.localDay();sgStats.days[d]=sgStats.days[d]||SG.dayStats({},d);sgStats.days[d].youtube.seconds=61;await chrome.storage.local.set({sgSettings:s,sgStats});});
 await page.goto('https://www.youtube.com/');await page.getByRole('dialog').waitFor({state:'visible'});assert((await page.getByRole('dialog').innerText()).includes('Daily limit reached'));assert.equal(await page.locator('html').getAttribute('data-sg-lock'),'');
 await dashboard.bringToFront();await dashboard.getByRole('button',{name:'◈ Overview'}).click();await dashboard.locator('#metrics').waitFor();assert((await dashboard.locator('#metrics').textContent()).toLowerCase().includes('content blocked'));await dashboard.screenshot({path:path.join(os.tmpdir(),'scrollguard-dashboard.png'),fullPage:true});
 // Toolbar page as an extension-origin document.
 const popup=await ctx.newPage();await popup.goto('chrome-extension://'+id+'/ui/popup.html');await popup.waitForFunction(()=>document.getElementById('badge').textContent!=='Loading');await popup.screenshot({path:path.join(os.tmpdir(),'scrollguard-popup.png')});assert.equal(await popup.locator('#sites .site').count(),3);
 console.log('PASS: direct route, protected routes, daily limit, dashboard and toolbar.');
}finally{if(ctx)await ctx.close();await fs.rm(profile,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1});
