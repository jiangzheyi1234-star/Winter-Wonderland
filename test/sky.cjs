'use strict';
// Run against install-castle.py output served from a project subpath.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base=process.env.WINTER_BASE_URL||'http://127.0.0.1:4173/Winter-Wonderland/';
(async()=>{
  const browser=await chromium.launch({channel:process.env.WINTER_CHROME==='1'?'chrome':undefined});
  try{
    for(const fail of [false,true]){
      const page=await browser.newPage({viewport:{width:880,height:530},hasTouch:fail});
      const attempts=[],errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      await page.route('**/*.webp*',route=>{
        const address=new URL(route.request().url());
        const name=address.pathname.split('/').pop();
        const retry=address.searchParams.get('retry');
        attempts.push({name,retry,version:address.searchParams.get('v')});
        if(fail&&name==='north.webp'&&!retry)return route.abort('connectionclosed');
        return route.continue();
      });
      await page.goto(base+'?view=portrait&scene=lake',{waitUntil:'load'});
      await page.waitForFunction(()=>document.body.dataset.ready==='yes');
      const graph=await page.evaluate(async()=>{
        await window.alpineReady;
        const sky=window.alpineDome;
        const preloads=[...document.querySelectorAll('link[rel="preload"][as="image"]')];
        return {width:sky?.width,expected:matchMedia('(pointer: coarse)').matches?4096:6144,
                names:preloads.map(p=>new URL(p.href).pathname.split('/').pop()).sort()};
      });
      const expected=['east.webp','north.webp','west.webp'];
      assert.deepEqual(graph.names,expected);
      assert.equal(graph.width,graph.expected,'Painted sky unavailable');
      assert.deepEqual([...new Set(attempts.map(a=>a.name))].sort(),expected);
      assert(attempts.every(a=>/^[0-9a-f]{12}$/.test(a.version)));
      assert.deepEqual(attempts.filter(a=>a.retry).map(a=>a.name),fail?['north.webp']:[]);
      assert(attempts.filter(a=>a.name!=='north.webp').length===2);
      assert(attempts.length<=(fail?5:3));
      assert.deepEqual(errors,[]);
      console.log('Sky',graph.width,'pixels, requests',attempts.length,'retries',attempts.filter(a=>a.retry).length);
      await page.close();
    }
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
