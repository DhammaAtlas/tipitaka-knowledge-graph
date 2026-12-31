/** Native Chromium DOM regression for deferred receipts. The existing
 * strict-locale smoke separately measures native 3D and physical pointer hits.
 * This test explicitly uses the accessible 2D fallback for deterministic
 * drawer layout; no production renderer or source is changed. */
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {t,collectionLabel} from '../web/src/i18n.mjs';
import {decodeViewerCore} from '../web/src/core-transport.mjs';
import {normalizeManifest} from '../web/src/manifest.mjs';
import {receiptLinks} from '../web/src/reading-model.mjs';
import {receiptEvidence} from '../web/src/inspector-model.mjs';
const root=new URL('../',import.meta.url);
const base=process.env.TIPITAKA_URL??'http://127.0.0.1:4317/';
const debug=process.env.TIPITAKA_CDP??'http://127.0.0.1:9317/';
const wire=JSON.parse(await readFile(new URL('web/dist/data/core_graph.json',root)));
const core=decodeViewerCore(wire),graph=JSON.parse(await readFile(new URL('graph/verified_graph.json',root)));
const focus='identity_view',indexed=core.entity_attestations[focus];
// Keep the independently enumerated exact fixture, including the new native
// Duṭṭhaṭṭhaka, Suddhaṭṭhaka, Paramaṭṭhaka, Tissametteyya, Māgaṇḍiya, Tuvaṭaka, Ajita, Mettagū, Dhotaka and Mogharāja exposition attestations. No additional full
// collection may be eagerly fetched.
assert.deepEqual(indexed,{'snp-2':1,'thig-6':1,'mnd-3':1,'mnd-4':3,'mnd-5':1,'mnd-7':1,'mnd-9':1,'mnd-14':1,'mnd-15':1,'nc-1':1,'nc-4':3,'nc-5':1,'nc-15':1});
const indexedCount=17;
// A semantic endpoint can attest a concept even when its lexical mention is held.
const exactAttestations=[...new Map(graph.edges.filter(e=>e.status==='verified'&&(e.source_id===focus||e.target_id===focus)).map(e=>[e.sutta_ref,[e.sutta_ref,graph.record_metadata[e.sutta_ref].collection,graph.anchors[e.sutta_ref]]])).values()];
assert.ok(graph.edges.some(e=>e.status==='verified'&&e.sutta_ref==='mnd7.1#s08'&&e.source_id==='stream_entry'&&e.relation_type==='quells'&&e.target_id===focus));
assert.ok(graph.edges.some(e=>e.status==='verified'&&e.sutta_ref==='mnd14.1#s14'&&e.source_id==='stream_entry'&&e.relation_type==='contrasts_with'&&e.target_id===focus));
assert.deepEqual(exactAttestations,[
 ['snp2.1#s10','snp-2','kn-snp-2/1-3'],
 ['thig104.7#s03','thig-6','kn-thig/20-3'],
 ['mnd3.4#s02','mnd-3','kn-mn/47-6'],
 ['mnd4.3#s02','mnd-4','kn-mn/59-2'],
 ['mnd4.5#s04','mnd-4','kn-mn/63-2'],
 ['mnd4.8#s02','mnd-4','kn-mn/68-5'],
 ['mnd5.8#s07','mnd-5','kn-mn/78-1'],
 ['mnd7.1#s08','mnd-7','kn-mn-6/16-2'],
 ['mnd9.12#s02','mnd-9','kn-mn-6/59-2'],
 ['mnd14.1#s14','mnd-14','kn-mn-14/2-0'],
 ['mnd15.5#s07','mnd-15','kn-mn-14/55-2'],
 ['nc2.8#s19','nc-1','kn-nc/43-0'],
 ['nc5.1#s14','nc-4','kn-nc/68-0'],
 ['nc5.7#s04','nc-4','kn-nc/84-0'],
 ['nc5.12#s02','nc-4','kn-nc/93-5'],
 ['nc6.3#s03','nc-5','kn-nc-5/3-3'],
 ['nc16.4#s18','nc-15','kn-nc-5/100-0']
]);
const ajitaPack=JSON.parse(await readFile(new URL('packs/nc-1.json',root)));
const ajitaSource=await readFile(new URL('data/raw/kn-nc.json',root));
assert.equal(createHash('sha256').update(ajitaSource).digest('hex'),ajitaPack.source.sha256);
const ajitaRow=JSON.parse(ajitaSource).pages[43];
const ajitaEdge=graph.edges.find(e=>e.sutta_ref==='nc2.8#s19'&&e.target_id===focus&&e.relation_type==='mentions'&&e.status==='verified');
assert.ok(ajitaEdge);
assert.equal(ajitaEdge.evidence_quote_pali,ajitaRow.pali.entries[0].text);
assert.equal(ajitaEdge.evidence_quote_sinhala,ajitaRow.sinh.entries[0].text);
// The three new attestations are independently pinned to exact Mettagū
// native source rows; never infer the new expected count from the graph.
const mettaguPack=JSON.parse(await readFile(new URL('packs/nc-4.json',root)));
assert.equal(createHash('sha256').update(ajitaSource).digest('hex'),mettaguPack.source.sha256);
const mettaguPages=JSON.parse(ajitaSource).pages;
for(const [ref,p,e] of [['nc5.1#s14',68,0],['nc5.7#s04',84,0],['nc5.12#s02',93,5]]){
 const claim=graph.edges.find(x=>x.sutta_ref===ref&&x.target_id===focus&&x.relation_type==='mentions'&&x.status==='verified');
 assert.ok(claim,ref);
 assert.equal(claim.evidence_quote_pali,mettaguPages[p].pali.entries[e].text);
 assert.equal(claim.evidence_quote_sinhala,mettaguPages[p].sinh.entries[e].text);
}

const dhotakaPack=JSON.parse(await readFile(new URL('packs/nc-5.json',root)));
const dhotakaSource=await readFile(new URL('data/raw/kn-nc-5.json',root));
assert.equal(createHash('sha256').update(dhotakaSource).digest('hex'),dhotakaPack.source.sha256);
const dhotakaPage=JSON.parse(dhotakaSource).pages[3];
const dhotakaEdge=graph.edges.find(e=>e.sutta_ref==='nc6.3#s03'&&e.target_id===focus&&e.relation_type==='mentions'&&e.status==='verified');
assert.ok(dhotakaEdge);
assert.equal(dhotakaEdge.evidence_quote_pali,dhotakaPage.pali.entries[3].text);
assert.equal(dhotakaEdge.evidence_quote_sinhala,dhotakaPage.sinh.entries[3].text);
// Exact new Mogharāja identity-view attestation: one native paired exposition
// row, not any of the three multirow ranges. Keep all sixteen prior receipts.
const mogharajaPack=JSON.parse(await readFile(new URL('packs/nc-15.json',root)));
assert.equal(createHash('sha256').update(dhotakaSource).digest('hex'),mogharajaPack.source.sha256);
const mogharajaPage=JSON.parse(dhotakaSource).pages[100],mogharajaRef='nc16.4#s18';
const mogharajaEdge=graph.edges.find(e=>e.sutta_ref===mogharajaRef&&e.source_id===mogharajaRef&&e.target_id===focus&&e.relation_type==='mentions'&&e.status==='verified');
assert.ok(mogharajaEdge);
assert.equal(mogharajaPage.pali.entries[0].type,'paragraph');
assert.equal(mogharajaPage.sinh.entries[0].type,'paragraph');
assert.equal(mogharajaEdge.evidence_quote_pali,mogharajaPage.pali.entries[0].text);
assert.equal(mogharajaEdge.evidence_quote_sinhala,mogharajaPage.sinh.entries[0].text);
assert.equal(createHash('sha256').update(JSON.stringify([mogharajaEdge.evidence_quote_pali,mogharajaEdge.evidence_quote_sinhala])).digest('hex'),'39d3334213f89bf6cdd52e66bb191c17d82836e7c2b407060ef03cded44cc2b9');
assert.equal(graph.record_metadata[mogharajaRef].collection,'nc-15');
assert.equal(graph.record_metadata[mogharajaRef].bjt_anchor,'kn-nc-5/100-0');
assert.equal(graph.record_metadata[mogharajaRef].source_entries,undefined);
const packId='snp-2',ref='snp2.1#s10';
const edge=graph.edges.find(e=>e.target_id===focus&&e.sutta_ref===ref&&e.status==='verified');
assert.ok(edge);
const pack=JSON.parse(await readFile(new URL('packs/'+packId+'.json',root)));
// The app uses normalized manifest.books (titles plural), not the wire pack
// (title singular). Derive the independent expected label from the pinned
// pack source and separately require exact agreement with app normalization.
const normalizedManifest=normalizeManifest(core),normalizedBooks=normalizedManifest.collections;
const record=graph.record_metadata[ref],anchor=graph.anchors[ref];
assert.equal(record.collection,packId);
assert.equal(record.bjt_anchor,anchor);
assert.equal(anchor,'kn-snp-2/1-3','known exact native receipt anchor');
assert.equal(record.source_entries,undefined,'this test receipt is a single native pair');
const expectedLinks={pali:'https://tipitaka.lk/'+anchor+'/pali',sinhala:'https://tipitaka.lk/'+anchor+'/sinh'};
assert.deepEqual(receiptLinks(ref,anchor,normalizedManifest,record),expectedLinks);
for(const locale of ['en','si','pi']){
 assert.equal(collectionLabel(packId,locale,normalizedBooks),pack.title[locale],'pinned localized collection title '+locale);
 assert.notEqual(pack.title[locale],packId,'localized title must not fall back to physical pack ID');
}
const source=await readFile(new URL('data/raw/'+pack.filename+'.json',root));
assert.equal(createHash('sha256').update(source).digest('hex'),pack.source.sha256);
const prefix='https://raw.githubusercontent.com/pathnirvana/tipitaka.lk/'+core.manifest.source_commit+'/public/static/text/';
const rawUrl=prefix+pack.filename+'.json';
// Independent fixture ledger remains explicit. Run these checks before CDP
// so a future corpus addition cannot silently change the ranked disclosure.
const model=receiptEvidence({selected:focus,node:{id:focus},
 scopeBooks:Object.keys(core.manifest.collections),
 attestations:new Map([[focus,Object.entries(indexed)]])});
assert.equal(model.indexed,indexedCount);
assert.equal(model.loaded,0);
assert.equal(model.state,'unloaded');
assert.deepEqual(model.books.slice(0,4).map(r=>r.book),['mnd-4','nc-4','mnd-3','mnd-5']);
assert.deepEqual(model.books.slice(4).map(r=>r.book),['mnd-7','mnd-9','mnd-14','mnd-15','nc-1','nc-5','nc-15','snp-2','thig-6']);
if(process.argv.includes('--fixture-only')){
 console.log(JSON.stringify({fixtureOnly:true,exactAttestations:exactAttestations.length,
  indexed:indexedCount,orderedBooks:model.books.map(r=>r.book),noBrowserClaim:true}));
 process.exit(0);
}
const tabs=await(await fetch(new URL('json',debug))).json();
const socket=new WebSocket(tabs.find(x=>x.type==='page').webSocketDebuggerUrl);
await new Promise(r=>socket.addEventListener('open',r,{once:true}));
let seq=0,held=null,failNext=false,rawRequests=0;const fullRequests=[],errors=[];
function command(method,params={}){return new Promise((resolve,reject)=>{const id=++seq,listen=e=>{const p=JSON.parse(e.data);if(p.id!==id)return;socket.removeEventListener('message',listen);p.error?reject(Error(p.error.message)):resolve(p.result);};socket.addEventListener('message',listen);socket.send(JSON.stringify({id,method,params}));});}
async function evaluate(expression){const r=await command('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.text);return r.result.value;}
async function wait(expression){for(let i=0;i<180;i++){try{if(await evaluate('Boolean('+expression+')'))return;}catch{}await new Promise(r=>setTimeout(r,120));}throw Error('Timed out: '+expression);}
socket.addEventListener('message',async e=>{
 const m=JSON.parse(e.data);if(m.method!=='Fetch.requestPaused')return;
 const q=m.params,id=q.requestId,url=new URL(q.request.url);
 try{
  if(q.request.url===rawUrl){rawRequests++;await command('Fetch.fulfillRequest',{requestId:id,responseCode:200,responseHeaders:[{name:'content-type',value:'application/json'},{name:'access-control-allow-origin',value:'*'}],body:source.toString('base64')});return;}
  if(url.origin===new URL(base).origin&&url.pathname.includes('/data/collections/')){
   fullRequests.push(url.pathname);
   if(failNext&&url.pathname.endsWith('/'+packId+'.json')){held=id;failNext=false;return;}
  }
  await command('Fetch.continueRequest',{requestId:id});
 }catch(error){errors.push(String(error));}
});
const status=".inspector-availability";
const bookSelector=".inspector-load-passages [data-passage-book='snp-2']";
const copy=(lang,key,params)=>JSON.stringify(t(lang,key,params));
const noOverflow=()=>evaluate("document.documentElement.scrollWidth<=document.documentElement.clientWidth+1 && [...document.querySelectorAll('.inspector-scroll,.inspector-availability')].every(e=>e.clientWidth>0&&e.scrollWidth<=e.clientWidth+1)");
const scrollToReceipt=()=>evaluate("document.querySelector('.inspector-availability').scrollIntoView({block:'center'});true");
const records=[];
let fallback;
try{
 await command('Page.enable');await command('Page.bringToFront');
 await command('Page.navigate',{url:'about:blank'});
 await wait("location.href==='about:blank'");
 await command('Storage.clearDataForOrigin',{origin:new URL(base).origin,storageTypes:'indexeddb,local_storage,cache_storage'});
 await command('Network.enable');await command('Network.setCacheDisabled',{cacheDisabled:true});
 await command('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
 fallback=await command('Page.addScriptToEvaluateOnNewDocument',{source:"const original=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(kind,...args){if(['webgl','webgl2','experimental-webgl'].includes(kind))return null;return original.call(this,kind,...args);};"});
 await command('Fetch.enable',{patterns:[{urlPattern:new URL('data/collections/*',base).href},{urlPattern:rawUrl}]});
 for(const [width,height,mobile] of [[1440,900,false],[390,844,true]]){
  await command('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile});
  // Move outside the graph so intentionally supported hover prefetch is not mistaken for eager hydration.
  await command('Input.dispatchMouseEvent',{type:'mouseMoved',x:1,y:1});
  for(const [locale,htmlLang] of [['en','en'],['si','si'],['pi','pi-Sinh']]){
   const previous=await evaluate('performance.timeOrigin'),before=fullRequests.length;
   await command('Page.navigate',{url:new URL('?node='+focus+'&lang='+locale,base).href});
   await wait("performance.timeOrigin>"+previous+" && document.documentElement.lang==="+JSON.stringify(htmlLang)+" && document.querySelector('.galaxy-fallback') && document.querySelector('[data-concept-explorer=identity_view]') && document.querySelector('.inspector-availability')?.dataset.receiptAvailability==='unloaded'");
   assert.equal(await evaluate("document.querySelector('.inspector-availability').dataset.indexedReceipts"),String(indexedCount));
   assert.equal(await evaluate("document.querySelector('.inspector-availability').dataset.availableReceipts"),'0');
   assert.equal(await evaluate("document.querySelector('.inspector-coverage').textContent"),t(locale,'receiptCoverage',{indexed:indexedCount,loaded:0}));
   assert.ok(await evaluate("document.querySelector('.inspector-availability').textContent.includes("+copy(locale,'receiptAwaitingLoad')+")"));
   assert.ok(await evaluate("!document.querySelector('.inspector-passage').textContent.includes("+copy(locale,'noReceipt')+")"));
   await scrollToReceipt();assert.ok(await noOverflow(),width+' '+locale);
   // The nine lower-ranked physical collections live in a collapsed disclosure.
   // Opening it exposes exactly those books without downloading any shard.
   assert.deepEqual(await evaluate("[...document.querySelectorAll('.inspector-load-passages > ul > li')].map(n=>n.dataset.passageBook)"),['mnd-4','nc-4','mnd-3','mnd-5']);
   assert.equal(await evaluate("document.querySelector('.inspector-load-passages details').open"),false);
   assert.deepEqual(await evaluate("[...document.querySelectorAll('.inspector-load-passages details li')].map(n=>n.dataset.passageBook)"),['mnd-7','mnd-9','mnd-14','mnd-15','nc-1','nc-5','nc-15','snp-2','thig-6']);
   await evaluate("document.querySelector('.inspector-load-passages details summary').click()");
   assert.ok(await evaluate("document.querySelector('.inspector-load-passages details').open"));
   await evaluate("document.querySelector('.inspector-load-passages details summary').click()");
   assert.equal(fullRequests.length,before,'deep-linked attestation must not eagerly load a full shard');
   // Cross-book comparison is independently progressive: switch to the
   // Mahāniddesa tab (six attesting physical packs) without fetching a body.
   await evaluate("document.querySelector('.cross-text [role=tab][aria-controls$=-mnd]').click()");
   const comparisonSelector='.cross-text-panel:not([hidden])';
   await wait("document.querySelector('.cross-text-panel:not([hidden])')?.id.endsWith('-mnd')");
   const indexedMnd=Object.entries(indexed).filter(([id])=>id==='mnd'||id.startsWith('mnd-')).reduce((n,[,count])=>n+count,0);
   assert.equal(await evaluate("document.querySelector('"+comparisonSelector+" .cross-text-count').dataset.comparisonIndexed"),String(indexedMnd));
   assert.equal(await evaluate("document.querySelector('"+comparisonSelector+" .cross-text-count').dataset.comparisonAvailable"),'0');
   assert.equal(await evaluate("document.querySelector('"+comparisonSelector+" .cross-text-count').textContent"),t(locale,'compareLoadedCounts',{indexed:indexedMnd,loaded:0,semantic:0}));
   assert.deepEqual(await evaluate("[...document.querySelectorAll('"+comparisonSelector+" .cross-text-chapters > .cross-text-chapter-grid [data-compare-chapter]')].map(x=>x.dataset.compareChapter)"),['mnd-3','mnd-4','mnd-5','mnd-7']);
   assert.equal(await evaluate("document.querySelector('"+comparisonSelector+" .cross-text-chapter-disclosure').open"),false);
   await evaluate("document.querySelector('"+comparisonSelector+" .cross-text-chapter-disclosure summary').click()");
   assert.deepEqual(await evaluate("[...document.querySelectorAll('"+comparisonSelector+" .cross-text-chapter-disclosure [data-compare-chapter]')].map(x=>x.dataset.compareChapter)"),['mnd-9','mnd-14','mnd-15']);
   await evaluate("document.querySelector('"+comparisonSelector+" .cross-text-chapter-disclosure summary').click()");
   assert.equal(fullRequests.length,before,'opening cross-book chapter list must not fetch any shard');
   assert.ok(await noOverflow(),width+' '+locale+' cross-book disclosure');
   assert.ok(await evaluate("document.querySelector('"+comparisonSelector+"').scrollWidth<=document.querySelector('"+comparisonSelector+"').clientWidth+1"));
   records.push({width,locale,indexed:indexedCount,available:0,state:'unloaded',zeroOverflow:true});
  }
 }
 // Open the deferred pack disclosure explicitly; this must not fetch data.
 const beforeOpen=fullRequests.length;
 await evaluate("document.querySelector('.inspector-load-passages details summary').click()");
 assert.ok(await evaluate("document.querySelector('.inspector-load-passages details').open"));
 assert.equal(fullRequests.length,beforeOpen);
 // Deliberately hold the exact chosen pack request. Show actual in-flight state.
 failNext=true;
 await evaluate("document.querySelector("+JSON.stringify(bookSelector+' button')+").click()");
 await wait("document.querySelector('.inspector-availability')?.dataset.receiptAvailability==='loading' && document.querySelector("+JSON.stringify(bookSelector)+")?.dataset.passageState==='loading'");
 for(let i=0;i<100&&!held;i++)await new Promise(r=>setTimeout(r,40));
 assert.ok(held,'the explicit load must have requested only the chosen pack');
 await command('Fetch.fulfillRequest',{requestId:held,responseCode:503,responseHeaders:[{name:'content-type',value:'text/plain'}],body:Buffer.from('fixture failure').toString('base64')});held=null;
 await wait("document.querySelector('.inspector-availability')?.dataset.receiptAvailability==='error' && document.querySelector("+JSON.stringify(bookSelector)+")?.dataset.passageState==='error'");
 for(const [index,locale,htmlLang] of [[0,'en','en'],[1,'si','si'],[2,'pi','pi-Sinh']]){
  await evaluate("document.querySelectorAll('.language-buttons button')["+index+"].click()");
  await wait("document.documentElement.lang==="+JSON.stringify(htmlLang));
  assert.ok(await evaluate("document.querySelector('.inspector-availability').textContent.includes("+copy(locale,'receiptLoadFailed')+")"));
  const actualRetry=await evaluate("document.querySelector("+JSON.stringify(bookSelector+' button')+").textContent");
  assert.equal(actualRetry,t(locale,'receiptRetryBook',{book:pack.title[locale]}),'exact localized retry action '+locale);
  assert.ok(await noOverflow(),locale+' failure');
 }
 // Retry just that pack; exact native source will be hash-validated in the app.
 await evaluate("document.querySelector("+JSON.stringify(bookSelector+' button')+").click()");
 await wait("document.querySelector('.inspector-availability')?.dataset.receiptAvailability==='ready' && document.querySelector('[data-receipt-ref]')?.dataset.receiptRef==="+JSON.stringify(ref));
 await wait("document.querySelector('.inspector-passage blockquote[lang=si]') && document.querySelector('.inspector-passage blockquote[lang=\"pi-Sinh\"]')");
 assert.equal(await evaluate("document.querySelector('.inspector-availability').dataset.indexedReceipts"),String(indexedCount));
 assert.equal(await evaluate("document.querySelector('.inspector-availability').dataset.availableReceipts"),'1');
 // SourceLinks uses the native /sinh route (not /sinhala). For each language
 // require exact ordered hrefs, labels and original bilingual passage bytes.
 for(const [index,locale,htmlLang] of [[0,'en','en'],[1,'si','si'],[2,'pi','pi-Sinh']]){
  const order=locale==='si'?['sinhala','pali']:['pali','sinhala'];
  await evaluate("document.querySelectorAll('.language-buttons button')["+index+"].click()");
  await wait("document.documentElement.lang==="+JSON.stringify(htmlLang)+" && document.querySelector('.inspector-passage .reading-pair')?.dataset.firstLanguage==="+JSON.stringify(order[0]));
  assert.equal(await evaluate("document.querySelector('[data-receipt-ref]')?.dataset.receiptRef"),ref);
  assert.equal(await evaluate("document.querySelector('.inspector-passage blockquote[lang=si]').textContent"),edge.evidence_quote_sinhala);
  assert.equal(await evaluate("document.querySelector('.inspector-passage blockquote[lang=\"pi-Sinh\"]').textContent"),edge.evidence_quote_pali);
  const links=await evaluate("[...document.querySelectorAll('.inspector-passage .reading-receipt .reader-originals a')].map(a=>({href:a.href,text:a.textContent}))");
  assert.deepEqual(links,order.map(kind=>({href:expectedLinks[kind],text:t(locale,kind==='pali'?'openPaliSource':'openSinhalaSource')})),'exact localized links '+locale);
  assert.ok(await noOverflow(),locale+' ready receipt');
 }
 assert.ok(rawRequests>=1);assert.ok(await noOverflow());
 assert.deepEqual([...new Set(fullRequests)],[new URL('data/collections/snp-2.json',base).pathname]);
 // Exercise the newly disclosed action as well, after all original receipt
 // gates pass: exactly one new collection and one newly available MND receipt.
 await evaluate("document.querySelector('.cross-text [role=tab][aria-controls$=-mnd]').click()");
 await wait("document.querySelector('.cross-text-panel:not([hidden])')?.id.endsWith('-mnd')");
 const cmpRequests=fullRequests.length;
 await evaluate("document.querySelector('.cross-text-panel:not([hidden]) details:not([open]) summary')?.click()");
 await evaluate("document.querySelector('.cross-text-panel:not([hidden]) [data-compare-chapter=mnd-14]').click()");
 await wait("document.querySelector('.cross-text-panel:not([hidden]) .cross-text-count')?.dataset.comparisonAvailable==='1'");
 assert.deepEqual(fullRequests.slice(cmpRequests),[new URL('data/collections/mnd-14.json',base).pathname]);
 assert.equal(await evaluate("document.querySelector('.cross-text-panel:not([hidden]) .cross-text-count').dataset.comparisonIndexed"),'9');
 const mndRef='mnd14.1#s14',mndAnchor=graph.anchors[mndRef];
 assert.equal(mndAnchor,'kn-mn-14/2-0');
 assert.equal(await evaluate("document.querySelector('.cross-text-panel:not([hidden]) .cross-text-meta span').textContent"),mndRef);
 assert.deepEqual(await evaluate("[...document.querySelectorAll('.cross-text-panel:not([hidden]) .cross-text-card:first-child .cross-text-actions a')].map(a=>a.href)"),['https://tipitaka.lk/'+mndAnchor+'/pali','https://tipitaka.lk/'+mndAnchor+'/sinh']);

 assert.deepEqual(errors,[]);
 console.log(JSON.stringify({records,actualChromiumDrawer:true,renderer:'intentional accessible SVG fallback; full native WebGL gate separate',explicitFailedAndRetriedPack:packId,exactReceipt:ref,allThreeFailureLocales:true,allThreeReceiptLocales:true,exactNativeSourceLinks:true,rawRequests,fullRequests,zeroOverflow:true}));
}finally{
 if(held)await command('Fetch.continueRequest',{requestId:held}).catch(()=>{});
 await command('Fetch.disable').catch(()=>{});
 await command('Network.setCacheDisabled',{cacheDisabled:false}).catch(()=>{});
 if(fallback)await command('Page.removeScriptToEvaluateOnNewDocument',{identifier:fallback.identifier}).catch(()=>{});
 socket.close();
}
