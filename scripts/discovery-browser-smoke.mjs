import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {dailyVerse,discoveryMatches,discoveryPacks,discoveryReceipts,citationText} from '../web/src/discovery-model.mjs';
import {createGraphLoader} from '../web/src/graph-loader.mjs';
const root=new URL('../',import.meta.url),base=process.env.TIPITAKA_URL??'http://127.0.0.1:4317/',debug=process.env.TIPITAKA_CDP??'http://127.0.0.1:9317/';
const graph=JSON.parse(await readFile(new URL('graph/verified_graph.json',root)));
const loader=createGraphLoader({base,fetcher:async url=>({ok:true,json:async()=>JSON.parse(await readFile(new URL('web/dist'+new URL(url).pathname,root)))})});
const core=await loader.loadCore();
const pin=JSON.parse(await readFile(new URL('packs/source.json',root))).pin,prefix='https://raw.githubusercontent.com/pathnirvana/tipitaka.lk/'+pin+'/public/static/text/';
const files=new Map();for(const pack of Object.keys(core.books)){const p=JSON.parse(await readFile(new URL('packs/'+pack+'.json',root)));files.set(p.filename+'.json',p.source.sha256);}
const tabs=await(await fetch(new URL('json',debug))).json(),socket=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);
await new Promise(r=>socket.addEventListener('open',r,{once:true}));let seq=0;
const c=(method,params={})=>new Promise((resolve,reject)=>{const id=++seq,listen=e=>{const p=JSON.parse(e.data);if(p.id!==id)return;socket.removeEventListener('message',listen);p.error?reject(Error(p.error.message)):resolve(p.result);};socket.addEventListener('message',listen);socket.send(JSON.stringify({id,method,params}));});
const evaluate=async expression=>{const r=await c('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description??r.exceptionDetails.text);return r.result.value;};
const wait=async expression=>{for(let i=0;i<180;i++){if(await evaluate('Boolean('+expression+')'))return;await new Promise(r=>setTimeout(r,150));}throw Error('Timed out: '+expression);};
const fixtureCache=new Map(),errors=[];
socket.addEventListener('message',async e=>{const m=JSON.parse(e.data);if(m.method!=='Fetch.requestPaused')return;const q=m.params;try{
 const file=q.request.url.startsWith(prefix)?q.request.url.slice(prefix.length):'';if(files.has(file)&&q.request.method==='GET'){
  let bytes=fixtureCache.get(file);if(!bytes){bytes=await readFile(new URL('data/raw/'+file,root));assert.equal(createHash('sha256').update(bytes).digest('hex'),files.get(file));fixtureCache.set(file,bytes);}
  await c('Fetch.fulfillRequest',{requestId:q.requestId,responseCode:200,responseHeaders:[{name:'content-type',value:'application/json'},{name:'access-control-allow-origin',value:'*'}],body:bytes.toString('base64')});
 }else await c('Fetch.continueRequest',{requestId:q.requestId});
}catch(e){errors.push(String(e));}});
const reqs=()=>evaluate("performance.getEntriesByType('resource').map(e=>new URL(e.name).pathname).filter(path=>/\\/data\\/(collections|titles)\\//.test(path))");
const noCanvas=async()=>assert.equal(await evaluate("document.querySelectorAll('canvas,.scene').length"),0);
const noOverflow=async()=>assert.ok(await evaluate("document.documentElement.scrollWidth<=document.documentElement.clientWidth+1"));
const pair=async ref=>{
 const e=graph.edges.find(e=>e.sutta_ref===ref&&e.status==='verified');assert.ok(e,'reference exists in exact verified graph');
 await wait("document.querySelector('.reading-pair blockquote[lang=\"pi-Sinh\"]')&&document.querySelector('.reading-pair blockquote[lang=\"si\"]')");
 const actual=await evaluate("({pi:document.querySelector('.reading-pair blockquote[lang=\"pi-Sinh\"]').textContent,si:document.querySelector('.reading-pair blockquote[lang=\"si\"]').textContent,order:document.querySelector('.reading-pair').dataset.firstLanguage,issue:document.querySelector('.receipt-mistake').href})");
 assert.equal(actual.pi,e.evidence_quote_pali);assert.equal(actual.si,e.evidence_quote_sinhala);
 const issue=new URL(actual.issue);assert.equal(issue.hostname,'github.com');assert.ok(issue.searchParams.get('body').includes('sutta_ref: '+ref+'\nnode_id: '+ref+'\n'));
 return actual;
};
try {
 await c('Page.enable');await c('Network.enable');await c('Fetch.enable',{patterns:[{urlPattern:prefix+'*'}]});
 await c('Browser.grantPermissions',{origin:new URL(base).origin,permissions:['clipboardReadWrite','clipboardSanitizedWrite']});
 for(const [width,height,mobile] of [[1440,900,false],[390,844,true]]){
  await c('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile});
  await c('Page.navigate',{url:new URL('?view=search',base).href});await wait("document.querySelector('[data-discovery-view=search]')");
  await evaluate("localStorage.removeItem('tipitaka-discovery-seen');localStorage.removeItem('tipitaka-ui-language')");
  await c('Page.navigate',{url:base});await wait("document.querySelector('[data-discovery-view=search]')&&document.querySelector('#discovery-query')");
  await wait("document.querySelector('.discovery-state[aria-busy=true]')===null");
  assert.equal(await evaluate("document.querySelector('.discovery').dataset.discoveryLocale"),'en');await noCanvas();await noOverflow();
  assert.deepEqual(await reqs(),[],'cold search must not load any collection/title');
  assert.equal(await evaluate("performance.getEntriesByType('resource').some(e=>/three\\.module|3d-force-graph/.test(e.name))"),false,'cold search must not load WebGL libraries');
  for(const [lang,query] of [['en','taṇhā'],['si','තණ්හා'],['pi','tanha']]){
   const buttonIndex=['en','si','pi'].indexOf(lang);
   await evaluate("document.querySelectorAll('.discovery-nav button')["+buttonIndex+"].click()");
   await wait("document.querySelector('.discovery').dataset.discoveryLocale==="+JSON.stringify(lang));
   await evaluate(`(()=>{const e=document.querySelector('#discovery-query');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(e,${JSON.stringify(query)});e.dispatchEvent(new Event('input',{bubbles:true}));})()`);
   await wait("!document.querySelector('.discovery-top form button').disabled");
   const matching=discoveryMatches(core,query),book=discoveryPacks(core,matching,query).packs[0];
   const expected=discoveryReceipts(await loader.loadShard(book),book,matching,null)[0].ref;
   await evaluate("document.querySelector('.discovery-top form button').click()");
   await wait("document.querySelector('.discovery-card')?.dataset.receiptRef==="+JSON.stringify(expected));
   const result=await pair(expected);assert.equal(result.order,lang==='si'?'sinhala':'pali');
   await noCanvas();await noOverflow();
   assert.deepEqual([...new Set(await reqs())],['/data/collections/'+book+'.json'],'query must load only its ranked pack');
   console.log('Discovery verified first result',width,lang,expected);
  }
  // Explicit book-title selection is a separate user request, not a global
  // index burst. Scoped title matching uses the loaded verified collection.
  const udGraph=await loader.loadShard('ud');
  await evaluate("document.querySelectorAll('.discovery-nav button')[0].click()");
  for(const [query,chooseScoped] of [['Udāna',false],['ප්‍රථම බෝධි සූත්‍රය',true]]){
   await evaluate(`(()=>{const e=document.querySelector('#discovery-query');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(e,${JSON.stringify(query)});e.dispatchEvent(new Event('input',{bubbles:true}));})()`);
   await evaluate("document.querySelector('.discovery-top form button').click()");
   const criteria=discoveryPacks(core,[],query),expected=discoveryReceipts(udGraph,'ud',[],null,criteria)[0].ref;
   if(chooseScoped){
    await wait("document.querySelector('.discovery-pack select')?.value===''");
    await evaluate("(()=>{const e=document.querySelector('.discovery-pack select');e.value='ud';e.dispatchEvent(new Event('change',{bubbles:true}));})()");
   }
   await wait("document.querySelector('.discovery-card')?.dataset.receiptRef==="+JSON.stringify(expected));
   await pair(expected);await noOverflow();
  }
  assert.equal((await reqs()).filter(path=>path.includes('/titles/')).length,0);
  assert.equal(new Set(await reqs()).size,2,'only explicitly matched/selected packs');
  console.log('Exact book and scoped title search verified',width);
  // Daily route is deterministic, displays the original bilingual receipt in
  // each language and retains the same selected verse across switches.
  const dhp=await loader.loadShard('dhp'),row=dailyVerse(dhp,new Date());
  assert.ok(row);
  await c('Page.navigate',{url:new URL('/daily?lang=si',base).href});await wait("document.querySelector('.discovery-card')?.dataset.receiptRef==="+JSON.stringify(row.ref));
  assert.equal((await pair(row.ref)).order,'sinhala');await noOverflow();await noCanvas();
  assert.deepEqual([...new Set(await reqs())],['/data/collections/dhp.json']);
  assert.ok(await evaluate("document.querySelectorAll('.discovery-concepts a').length>0"));
  await evaluate("document.querySelectorAll('.discovery-nav button')[2].click()");await wait("document.querySelector('.discovery').dataset.discoveryLocale==='pi'");assert.equal((await pair(row.ref)).order,'pali');
  await evaluate("document.querySelectorAll('.discovery-nav button')[0].click()");await wait("document.querySelector('.discovery').dataset.discoveryLocale==='en'");assert.equal((await pair(row.ref)).order,'pali');
  await evaluate("document.querySelector('.discovery-card footer button').click()");
  await wait("document.querySelector('.discovery-card footer [role=status]')||document.querySelector('.citation-fallback textarea')");
  const copy=await evaluate("(async()=>document.querySelector('.citation-fallback textarea')?.value??await navigator.clipboard.readText())()");
  assert.equal(copy,citationText(row.ref,row.anchor,dhp.manifest,row.record));
  await noOverflow();
  const cosmos=await evaluate("document.querySelector('.discovery-actions a').href");assert.equal(new URL(cosmos).searchParams.get('view'),'cosmos');
  // Only the actual CTA starts the existing graph. Strict native graph smoke
  // separately verifies every renderer and interaction gate unchanged.
  assert.ok(cosmos.startsWith(new URL(base).origin+'/'));
  await evaluate("document.querySelector('.discovery-actions a').click()");
  await wait("document.querySelector('.sacred')&&document.querySelector('.scene')");
  assert.equal(await evaluate("document.querySelector('[data-discovery-view]')===null"),true);
  console.log('Daily verified, clipboard exact, canonical links',width,row.ref);
 }
 assert.deepEqual(errors,[]);console.log('Phase 2 discovery browser checks PASS');
}finally{await c('Fetch.disable');socket.close();}
