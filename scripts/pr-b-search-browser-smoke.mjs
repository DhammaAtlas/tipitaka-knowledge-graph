import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const base=process.env.TIPITAKA_URL??'http://127.0.0.1:4317/';
const debug=process.env.TIPITAKA_CDP??'http://127.0.0.1:9317/';
const baseline=process.argv.includes('--baseline');
const core=JSON.parse(await readFile(new URL('../web/dist/data/core_graph.json',import.meta.url)));
const expectedTitles=Object.keys(core.manifest.collections).length;
const tabs=await(await fetch(new URL('json',debug))).json(),tab=tabs.find(t=>t.type==='page');assert.ok(tab);
const socket=new WebSocket(tab.webSocketDebuggerUrl);await new Promise(r=>socket.addEventListener('open',r,{once:true}));
let seq=0;const pending=new Map(),network=[];
socket.addEventListener('message',e=>{const p=JSON.parse(e.data);if(p.id){const req=pending.get(p.id);pending.delete(p.id);if(req)p.error?req.reject(Error(p.error.message)):req.resolve(p.result);}else if(p.method==='Network.requestWillBeSent'){
 const path=new URL(p.params.request.url).pathname;
 if(/\/data\/(titles|collections)\//.test(path))network.push({path,requestId:p.params.requestId});
}});
const c=(method,params={})=>new Promise((resolve,reject)=>{const id=++seq;pending.set(id,{resolve,reject});socket.send(JSON.stringify({id,method,params}));});
const ev=async expression=>{const r=await c('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description??r.exceptionDetails.text);return r.result.value;};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function wait(expression,attempts=180){for(let i=0;i<attempts;i++){if(await ev('Boolean('+expression+')'))return;await sleep(150);}throw Error('Timeout '+expression);}
const quote=JSON.stringify;
async function click(selector){
 await wait('document.querySelector('+quote(selector)+')');
 const box=await ev('(()=>{const r=document.querySelector('+quote(selector)+').getBoundingClientRect();return{x:r.left+r.width/2,y:r.top+r.height/2,w:r.width,h:r.height}})()');
 assert.ok(box.w>0&&box.h>0,'actual click target visible: '+selector);
 for(const [type,buttons] of [['mouseMoved',0],['mousePressed',1],['mouseReleased',0]])await c('Input.dispatchMouseEvent',{type,x:box.x,y:box.y,buttons,...(type==='mouseMoved'?{}:{button:'left',clickCount:1})});
}
async function enter(query){
 // Actual Chrome input (not a synthetic JS value change).
 await c('Input.dispatchKeyEvent',{type:'keyDown',modifiers:2,key:'a',code:'KeyA',windowsVirtualKeyCode:65});
 await c('Input.dispatchKeyEvent',{type:'keyUp',modifiers:2,key:'a',code:'KeyA',windowsVirtualKeyCode:65});
 await ev(`(()=>{window.__searchInput=null;const input=document.querySelector('.command-input');input.addEventListener('input',e=>{if(e.isTrusted&&e.target.value===${quote(query)})window.__searchInput={at:performance.now(),value:e.target.value}},{once:true});return true})()`);
 await c('Input.insertText',{text:query});
 await wait('window.__searchInput?.value==='+quote(query));
}
async function cold(width,height){
 await c('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width===390});
 const oldOrigin=await ev('performance.timeOrigin');
 await c('Page.navigate',{url:new URL('?lang=en&_prb='+width,base).href});
 await wait(`document.readyState==='complete'&&performance.timeOrigin!==${oldOrigin}&&innerWidth===${width}&&document.querySelector('.command-launch input')&&document.querySelector('.scene canvas')&&!document.querySelector('.galaxy-fallback')&&document.querySelector('.scene').dataset.galaxyFitCommitted==='true'`);
 await sleep(850);
}
const results=[];
try{
 await c('Page.enable');await c('Network.enable');await c('Network.setCacheDisabled',{cacheDisabled:true});await c('Page.bringToFront');await c('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
 for(const [width,height] of [[1440,900],[390,844]]){
   await cold(width,height);
   const start=network.length;
   await click('.command-launch input');await wait('document.querySelector(".command-dialog").open&&document.activeElement===document.querySelector(".command-input")');
   await sleep(400);
   const opened=network.length-start;
   await enter('Nibbāna');
   await wait('document.querySelector('+quote('.command-option[id$="-concept-nibbana"]')+')'+(baseline?'':'&&document.querySelector(".command-results").dataset.searchQuery==="Nibbāna"'));
   const matched=await ev(`(()=>{const d=document.querySelector('.command-results').dataset;return {inputToObservedMs:performance.now()-window.__searchInput.at,processingMs:Number(d.searchMs),indexMs:Number(d.searchIndexMs),query:d.searchQuery,scope:d.searchScope,covered:Number(d.titleCovered),total:Number(d.titleTotal)}})()`);
   await sleep(950);
   const asked=network.slice(start),globalTitle=asked.filter(r=>r.path.includes('/data/titles/')),globalBody=asked.filter(r=>r.path.includes('/data/collections/'));
   const rec={width,height,baseline,openedRequests:opened,unrequestedTitleRequests:globalTitle.length,uniqueUnrequestedTitleRequests:new Set(globalTitle.map(x=>x.path)).size,unrequestedBodyRequests:globalBody.length,...matched};
   console.log('Search browser measured',JSON.stringify(rec));results.push(rec);
   if(!baseline){assert.equal(opened,0,'opening global search unexpectedly fetched shards');assert.equal(globalTitle.length,0,'typing global search triggered a title storm');assert.equal(globalBody.length,0,'typing global search fetched corpus bodies');assert.equal(matched.scope,'all');assert.equal(matched.total,expectedTitles);assert.ok(matched.covered<matched.total,'global title coverage was silently presented as complete');assert.ok(Number.isFinite(matched.processingMs)&&matched.processingMs<25,'local query computation exceeds 25ms');
    await enter('tanha');await wait('document.querySelector(".command-results").dataset.searchQuery==="tanha"&&document.querySelector('+quote('.command-option[id$="-concept-tanha"]')+')');
    const cached=await ev('Number(document.querySelector(".command-results").dataset.searchMs)');assert.ok(Number.isFinite(cached)&&cached<15,'cached search >15ms: '+cached);assert.equal(network.length,start,'cached global query issued shard fetches');
    assert.equal(await ev('Boolean(document.querySelector(\'button[data-command-search-all-titles="true"]\'))'),true,'explicit global title opt-in missing');
    console.log('Cached local query',JSON.stringify({width,ms:cached}));
    // User explicitly requests all titles only on desktop. Proof is actual
    // request initiation and full coverage; no body request or fabricated hits.
    if(width===1440){
      const before=network.length;
      await click('button[data-command-search-all-titles="true"]');
      await wait('Number(document.querySelector(".command-results").dataset.titleCovered)==='+expectedTitles,240);
      const sent=network.slice(before);const titles=sent.filter(r=>r.path.includes('/data/titles/'));assert.equal(new Set(titles.map(x=>x.path)).size,expectedTitles,'explicit global search did not fetch every pack');assert.equal(sent.filter(r=>r.path.includes('/data/collections/')).length,0,'explicit title search fetched full bodies');console.log('Explicit all titles',JSON.stringify({width,requests:titles.length,coverage:expectedTitles}));
      // The fully hydrated title index exercises narrowing, backspace and
      // different scripts, while keeping loaded title coverage intact.
      // The explicit title button owns focus after its trusted click. Return
      // real keyboard focus to the input before typing the next query.
      await click('.command-input');
      await wait('document.activeElement===document.querySelector(".command-input")');
      const warmStart=network.length,warmQueries=[];
      for(const query of ['tan','taṇh','taṇhā','taṇh','තණ්හා','tanha']){
        await enter(query);
        await wait('document.querySelector(".command-results").dataset.searchQuery==='+quote(query)+'&&document.querySelector('+quote('.command-option[id$="-concept-tanha"]')+')');
        const ms=await ev('Number(document.querySelector(".command-results").dataset.searchMs)');
        assert.ok(Number.isFinite(ms)&&ms<25,'hydrated multilingual query exceeds 25ms: '+query+' '+ms);
        warmQueries.push({query,ms});
      }
      assert.equal(network.length,warmStart,'hydrated query editing fetched unrequested shards');
      console.log('Hydrated incremental queries',JSON.stringify({width,warmQueries}));

    }
   }
 }
 console.log(JSON.stringify({kind:'search-browser-smoke',baseline,expectedTitles,results}));
}finally{socket.close();}
