import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {t,localizedJourney} from '../web/src/i18n.mjs';
import {JOURNEYS} from '../web/src/journeys.mjs';
import {bookOf} from '../web/src/logic.mjs';
import {canonicalId} from '../web/src/canonical-books.mjs';
import {filterRelationView} from '../web/src/filter-model.mjs';
import {decodeViewerCore} from '../web/src/core-transport.mjs';
import {startBrowserFrameProbe,summarizeFrameProbe,assertFrameRegression,assertClickRegression,REGRESSION_BOUNDS} from './browser-frame-metrics.mjs';
import {readBrowserLabels,readBrowserFallback,waitForLabelSnapshot} from './browser-label-snapshot.mjs';
const root=new URL('../',import.meta.url);
const base=process.env.TIPITAKA_URL??'http://127.0.0.1:4317/';
const debug=process.env.TIPITAKA_CDP??'http://127.0.0.1:9317/';
const pin=JSON.parse(await readFile(new URL('packs/source.json',root))).pin;
const pack=JSON.parse(await readFile(new URL('packs/ud.json',root)));
const fixture=await readFile(new URL('data/raw/kn-ud.json',root));assert.equal(createHash('sha256').update(fixture).digest('hex'),pack.source.sha256);
const core=JSON.parse(await readFile(new URL('web/dist/data/core_graph.json',root))),counts=core.collection_counts;
const canonicalCount=new Set(Object.entries(core.manifest.collections).map(([id,c])=>c.canonical_book??id)).size;
const verified=JSON.parse(await readFile(new URL('graph/verified_graph.json',root)));
const tanhaAttestations=Object.entries(decodeViewerCore(core).entity_attestations.tanha??{});
const tanhaCoverage={total:tanhaAttestations.length,receipts:tanhaAttestations.reduce((n,[,count])=>n+count,0),books:new Set(tanhaAttestations.map(([id])=>canonicalId(core.manifest.collections,id))).size};

const expected=verified.edges.find(e=>e.source_id==='feeling'&&e.target_id==='tanha'&&e.sutta_ref==='ud1.1#s02'&&e.status==='verified');assert.ok(expected);
 // Scope notes must remain separate from exact bilingual receipts.
 // Keep the Dhammapada regression and add two independently selected
 // Udāna/Itivuttaka directed claims at both viewports and all locales.
 const {dhpScopesSi}=await import('../web/src/dhp-editorial-si.mjs');
 const {udItiScopesSi}=await import('../web/src/ud-iti-editorial-si.mjs');
 const {mahanaradaScopesSi}=await import('../web/src/mahanarada-editorial-si.mjs');
 const {snpKhpScopesSi}=await import('../web/src/snp-khp-editorial-si.mjs');
 const {vessantaraScopesSi}=await import('../web/src/vessantara-editorial-si.mjs');
 const {thagScopesSi}=await import("../web/src/thag-editorial-si.mjs");
 const {mndScopesSi}=await import("../web/src/mnd-editorial-si.mjs");
 const {ummaggaScopesSi}=await import('../web/src/ummagga-editorial-si.mjs');
 const {eleventhScopesSi}=await import("../web/src/ontology-eleventh-editorial-si.mjs");
 const {thigSecondScopesSi}=await import("../web/src/thig-second-editorial-si.mjs");
 const {thigThirdScopesSi}=await import("../web/src/thig-third-editorial-si.mjs");
 const {thigFinalScopesSi}=await import("../web/src/thig-final-editorial-si.mjs");
 const {pvFirstScopesSi}=await import("../web/src/pv-first-editorial-si.mjs");
 const {mndMagandiyaScopesSi}=await import("../web/src/mnd-magandiya-editorial-si.mjs");
 const {mndPurabhedaScopesSi}=await import("../web/src/mnd-purabheda-editorial-si.mjs");
 const {mndKalahavivadaScopesSi}=await import("../web/src/mnd-kalahavivada-editorial-si.mjs");
 const {mndCulaviyuhaScopesSi}=await import("../web/src/mnd-culaviyuha-editorial-si.mjs");
 const {mndMahaviyuhaScopesSi}=await import("../web/src/mnd-mahaviyuha-editorial-si.mjs");
 const {mndTuvatakaScopesSi}=await import("../web/src/mnd-tuvataka-editorial-si.mjs");
 const {mndAttadandaScopesSi}=await import('../web/src/mnd-attadanda-editorial-si.mjs');
 const {mndSariputtaScopesSi}=await import('../web/src/mnd-sariputta-editorial-si.mjs');
 const cases=[
  ['mnd-16','tanha','causes','dukkha','mnd16.2#s27',mndSariputtaScopesSi],
  ['mnd-15','lust','conditions','bodily_misconduct','mnd15.5#s10',mndAttadandaScopesSi],
  ["mnd-14","panna","quells","i_am_conceit","mnd14.2#s05",mndTuvatakaScopesSi],
  ["mnd-13","magga","quells","mental_defilements","mnd13.20#s07",mndMahaviyuhaScopesSi],
  ["mnd-12","eightfold_path","leads_to","cessation_suffering","mnd12.7#s02",mndCulaviyuhaScopesSi],
  ["mnd-11","name_form","conditions","contact","mnd11.11#s01",mndKalahavivadaScopesSi],
  ["mnd-10","upekkha","restrains","lust","mnd10.8#s02",mndPurabhedaScopesSi],
  ["mnd-9","magga","quells","moha","mnd9.13#s03",mndMagandiyaScopesSi],
  ["thig-8-11","kamma","conditions","dukkha","thig106.12#s48",thigFinalScopesSi],
  ["pv","dana","leads_to","punna","pv1.1#s02",pvFirstScopesSi],
  ["mnd-8","right_view","quells","wrong_view","mnd8.11#s04",mndScopesSi],
  ["thig-8-11","magga","quells","lust","thig106.11#s20",thigThirdScopesSi],
  ["thig-8-11","akusala","conditions","dukkha","thig106.5#s12",thigThirdScopesSi],
  ["mnd-6","right_view","quells","wrong_view","mnd6.10#s02",mndScopesSi],
  ["mnd-5","panna","quells","tanha","mnd5.6#s03",mndScopesSi],
  ["thig-5","magga","quells","lust","thig103.7#s03",thigSecondScopesSi],
  ["thig-6","magga","leads_to","nibbana","thig104.6#s02",thigSecondScopesSi],
  ["thig-7","jati","conditions","dukkha","thig105.3#s03",thigSecondScopesSi],
  ["thig-8-11","magga","quells","dukkha","thig106.2#s03",thigSecondScopesSi],
  ["mnd-3","panna","quells","bodily_misconduct","mnd3.7#s03",eleventhScopesSi],
  ["mnd","lobha","causes","dukkha","mnd1.5#s14",mndScopesSi],
  ["mnd-2","magga","leads_to","nibbana","mnd2.2#s13",mndScopesSi],
  ["mnd-3","akusala","conditions","jati","mnd3.4#s02",mndScopesSi],
  ["mnd-4","contact","conditions","feeling","mnd4.5#s06",mndScopesSi],
  ["thag-12","sila","conditions","kusala","thag12.1#s05",thagScopesSi],
  ['jat-22-10','good_friendship','conditions','sukha','jat228.10#s6483',vessantaraScopesSi],
  // Galaxy mode deliberately excludes contextual phrase endpoints. Use the
  // independently verified canonical happiness claim from the same stanza;
  // the separate welfare claim remains verified and queryable in the full graph.
  ['jat-22-9','panna','conditions','sukha','jat227.9#s6109',ummaggaScopesSi],
  ['snp-3','ignorance','conditions','dukkha','snp3.12#s11',snpKhpScopesSi],
  ['khp','punna','conditions','sukha','khp8#s12',snpKhpScopesSi],
  ['jat-22-7','punna','conditions','sukha','jat225.7#s5378',mahanaradaScopesSi],
  ['dhp','akusala','causes','dukkha','dhp69',dhpScopesSi],
  ['ud','ignorance','conditions','sankhara','ud1.1#s02',udItiScopesSi],
  ['iti','lobha','conditions','akusala','iti50#s02',udItiScopesSi],
 ];
// Keep the expected UI family explicit, rather than treating every non-quells
// predicate as causal. Fail before opening Chromium on a new unsupported case.
const expectedFamilies=Object.freeze({causes:'causal',conditions:'causal',leads_to:'causal',quells:'release',restrains:'release'});
const reviewedCases=cases.map(([collection,source,relation,target,ref,scopes])=>{
 const family=expectedFamilies[relation];assert.ok(family,'Explicit smoke fixture relation family required: '+relation);
 const dhp=verified.edges.find(e=>e.source_id===source&&e.target_id===target&&e.relation_type===relation&&e.sutta_ref===ref&&e.status==='verified');
 assert.ok(dhp?.editorial_scope);
 assert.ok([source,target].every(id=>verified.nodes.some(n=>n.id===id&&n.node_tier==='canonical')),
   'Default Galaxy smoke fixture must use two canonical endpoints');
 const expectedSi=scopes[dhp.editorial_scope];assert.ok(expectedSi);
 const id=JSON.stringify([dhp.source_id,dhp.relation_type,dhp.target_id,dhp.sutta_ref]);
 const view={edges:[{...dhp,id}],filaments:[]};
 assert.equal(filterRelationView(view,family).edges.length,1,'Exact fixture must be visible in its expected relation family: '+ref);
 assert.equal(filterRelationView(view,family==='causal'?'release':'causal').edges.length,0,'Exact fixture must not leak into the opposite family: '+ref);
 return {collection,ref,family,dhp,expectedSi,id};
});
if(process.argv.includes('--fixture-only')){
 console.log(JSON.stringify({fixtureOnly:true,reviewedCases:reviewedCases.length,relationFamilies:expectedFamilies,noBrowserClaim:true}));
 process.exit(0);
}

const tabs=await(await fetch(new URL('json',debug))).json();const socket=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);await new Promise(r=>socket.addEventListener('open',r,{once:true}));let seq=0;
function command(method,params={}){return new Promise((resolve,reject)=>{const id=++seq,listen=e=>{const p=JSON.parse(e.data);if(p.id!==id)return;socket.removeEventListener('message',listen);p.error?reject(Error(p.error.message)):resolve(p.result);};socket.addEventListener('message',listen);socket.send(JSON.stringify({id,method,params}));});}
async function evaluate(expression){const r=await command('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description??r.exceptionDetails.text);return r.result.value;}
async function wait(p){for(let i=0;i<180;i++){if(await evaluate('Boolean('+p+')'))return;await new Promise(r=>setTimeout(r,180));}throw Error('Timed out: '+p+' | '+JSON.stringify(await evaluate('(()=>{const el=document.querySelector(\".scene\"),s=document.querySelector(\".sacred\");return {scene:el?{...el.dataset}:null,app:s?{...s.dataset}:null}})()')));}
const prefix='https://raw.githubusercontent.com/pathnirvana/tipitaka.lk/'+pin+'/public/static/text/';let requests=0,errors=[];
const fixtureSources=new Map();for(const [id,metadata] of Object.entries(core.manifest.collections)){const p=JSON.parse(await readFile(new URL('packs/'+id+'.json',root)));fixtureSources.set(p.filename+'.json',p.source.sha256);}
const fixtureCache=new Map([['kn-ud.json',fixture]]);
socket.addEventListener('message',async e=>{const m=JSON.parse(e.data);if(m.method!=='Fetch.requestPaused')return;const q=m.params;try{const file=q.request.url.startsWith(prefix)?q.request.url.slice(prefix.length):'';if(fixtureSources.has(file)&&q.request.method==='GET'){let bytes=fixtureCache.get(file);if(!bytes){bytes=await readFile(new URL('data/raw/'+file,root));assert.equal(createHash('sha256').update(bytes).digest('hex'),fixtureSources.get(file));fixtureCache.set(file,bytes);}requests++;await command('Fetch.fulfillRequest',{requestId:q.requestId,responseCode:200,responseHeaders:[{name:'content-type',value:'application/json'},{name:'access-control-allow-origin',value:'*'}],body:bytes.toString('base64')});}else await command('Fetch.continueRequest',{requestId:q.requestId});}catch(e){errors.push(String(e));}});

await command('Page.enable');await command('Page.bringToFront');await command('Fetch.enable',{patterns:[{urlPattern:prefix+'*'}]});await command('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});

const records=[];
const editorialRecords=[];
try{
 const token='fallback-cleanup-'+Date.now();
 const noWebGL=await command('Page.addScriptToEvaluateOnNewDocument',{source:`globalThis.__fallbackCleanupToken=${JSON.stringify(token)};const __canvasContext=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(kind,...args){if(['webgl','webgl2','experimental-webgl'].includes(kind))return null;return __canvasContext.call(this,kind,...args);};`});
 const locales=[['en','en','en'],['si','sinhala','si'],['pi','pali','pi-Sinh']];
 const controlsCopy=async({width,height,urlLang,language,htmlLang,selectionId=null,collection='ud',family='causal'})=>{
   // React may remount the scene after an overview/receipt shard completes.
   // Read readiness and the *actual* localized notice in one browser task.
   // Persistent empty state times out; incorrect text, DOM or AX fails once
   // ready. Never retry a wrong notice or hidden partial renderer.
   const state=await waitForLabelSnapshot(()=>evaluate(`(()=>{const host=document.querySelector('.scene'),labelLayer=document.querySelector('.scene-label-layer'),notice=document.querySelector('.webgl-fallback p'),open=document.querySelector('.webgl-fallback button'),app=document.querySelector('.sacred'),params=new URLSearchParams(location.search);const expected=${JSON.stringify({width,height,urlLang,language,htmlLang,selectionId,token,collection,family})};if(globalThis.__fallbackCleanupToken!==expected.token||document.readyState==='loading'||innerWidth!==expected.width||innerHeight!==expected.height||document.documentElement?.lang!==expected.htmlLang||app?.dataset.labelLanguage!==expected.language||app?.dataset.loadingParts!=='0'||params.get('collection')!==expected.collection||params.get('relation')!==expected.family||params.get('lang')!==expected.urlLang||!host||!notice||!open||!document.querySelector('.galaxy-fallback .semantic-svg-hit[data-edge-id]'))return null;if(expected.selectionId!==null&&document.querySelector('#graph-inspector')?.dataset.selectionId!==expected.selectionId)return null;if(expected.selectionId===null&&app.dataset.inspecting!=='false')return null;return {children:host.children.length,labels:labelLayer?.children.length??-1,nav:document.querySelectorAll('.scene-nav-info').length,canvas:document.querySelectorAll('.scene canvas').length,notice:notice.textContent,open:open.textContent,overflow:document.documentElement.scrollWidth>document.documentElement.clientWidth+1}})()`),{description:'fresh settled fallback and exact localized notice'});
   assert.equal(state.children,0,'failed renderer must clear host DOM, not only hide its untranslated footer');assert.equal(state.labels,0);assert.equal(state.nav,0);assert.equal(state.canvas,0);assert.equal(state.overflow,false);
   assert.equal(state.notice,t(language,'webglUnavailable'));assert.equal(state.open,t(language,'openInspector'));
   const ax=await command('Accessibility.getFullAXTree');
   assert.ok(!ax.nodes.some(n=>!n.ignored&&/Left-click: rotate|Mouse-wheel\/middle-click: zoom|Right-click: pan/.test(n.name?.value??'')),'untranslated library navigation leaked into AX tree');
   return state;
 };
 for(const [width,height,mobile] of [[1440,900,false],[390,844,true]]){
  await command('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile});
  for(const [urlLang,language,htmlLang] of locales){
   await command('Page.navigate',{url:new URL('?collection=ud&relation=causal&lang='+urlLang,base).href});
   const localeState={width,height,urlLang,language,htmlLang};await controlsCopy(localeState);
   const hit=await evaluate(`(()=>{const p=document.querySelector('.semantic-svg-hit[data-edge-id]');p.focus();return {id:p.dataset.edgeId,focused:document.activeElement===p,aria:p.getAttribute('aria-label')}})()`);
   assert.equal(hit.focused,true);const parts=JSON.parse(hit.id),edge=verified.edges.find(e=>[e.source_id,e.relation_type,e.target_id,e.sutta_ref].every((v,i)=>v===parts[i]));assert.ok(edge&&edge.status==='verified');
   const key=width===390?' ':'Enter',code=key===' '?'Space':'Enter';await command('Input.dispatchKeyEvent',{type:'keyDown',key,code,windowsVirtualKeyCode:key===' '?32:13});await command('Input.dispatchKeyEvent',{type:'keyUp',key,code,windowsVirtualKeyCode:key===' '?32:13});
   await wait(`document.querySelector('#graph-inspector')?.dataset.selectionId===${JSON.stringify(hit.id)}&&document.querySelector('[data-receipt-ref]')?.dataset.receiptRef===${JSON.stringify(edge.sutta_ref)}&&Boolean(document.querySelector('.reading-pair blockquote[lang="pi-Sinh"]'))&&Boolean(document.querySelector('.reading-pair blockquote[lang="si"]'))`);
   assert.equal(await evaluate(`document.querySelector('.reading-pair blockquote[lang="pi-Sinh"]').textContent`),edge.evidence_quote_pali);
   assert.equal(await evaluate(`document.querySelector('.reading-pair blockquote[lang="si"]').textContent`),edge.evidence_quote_sinhala);
   assert.equal(await evaluate(`document.querySelector('.reading-pair').dataset.firstLanguage`),language==='sinhala'?'sinhala':'pali');
   await controlsCopy({...localeState,selectionId:hit.id}); records.push({width,height,urlLang,key:code,ref:edge.sutta_ref,cleanHost:true,cleanAX:true,exactBilingual:true});console.log('Fallback locale/keyboard/AX exact PASS',width,urlLang,edge.sutta_ref);
  }
 }
 for(const {collection,ref,family,dhp,expectedSi,id} of reviewedCases){
 for(const [width,height,mobile] of [[1440,900,false],[390,844,true]]){
  await command('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile});
  for(const [urlLang,language,htmlLang] of locales){
   await command('Page.navigate',{url:new URL('?collection='+collection+'&relation='+family+'&lang='+urlLang,base).href});
   const localeState={width,height,urlLang,language,htmlLang,collection,family};await controlsCopy(localeState);
   const find=`[...document.querySelectorAll('.semantic-svg-hit[data-edge-id]')].find(n=>n.dataset.edgeId===${JSON.stringify(id)})`;
   await wait(`Boolean(${find})`);
   assert.equal(await evaluate(`(()=>{const p=${find};p.focus();return document.activeElement===p})()`),true);
   await command('Input.dispatchKeyEvent',{type:'keyDown',key:'Enter',code:'Enter',windowsVirtualKeyCode:13});
   await command('Input.dispatchKeyEvent',{type:'keyUp',key:'Enter',code:'Enter',windowsVirtualKeyCode:13});
   await wait(`document.querySelector('#graph-inspector')?.dataset.selectionId===${JSON.stringify(id)} && document.querySelector('[data-receipt-ref]')?.dataset.receiptRef===${JSON.stringify(ref)} && Boolean(document.querySelector('.reading-pair blockquote[lang="si"]')) && Boolean(document.querySelector('.reader-editorial'))`);
   const note=await evaluate(`(()=>{const n=document.querySelector('.reader-editorial');return {visible:[...n.querySelectorAll(':scope > p')].map(x=>x.textContent),original:n.querySelector('details p[lang="en"]')?.textContent??null,originalOpen:n.querySelector('details')?.open??false,si:document.querySelector('.reading-pair blockquote[lang="si"]').textContent,pi:document.querySelector('.reading-pair blockquote[lang="pi-Sinh"]').textContent,first:document.querySelector('.reading-pair').dataset.firstLanguage}})()`);
   assert.equal(note.si,dhp.evidence_quote_sinhala);assert.equal(note.pi,dhp.evidence_quote_pali);
   if(urlLang==='si'){assert.ok(note.visible.includes(expectedSi));assert.doesNotMatch(expectedSi,/[A-Za-z]/);assert.equal(note.original,null);}
   else if(urlLang==='en'){assert.ok(note.visible.includes(dhp.editorial_scope));assert.equal(note.original,null);}
   else {assert.equal(note.original,dhp.editorial_scope);assert.equal(note.originalOpen,false);assert.equal(note.visible.length,0);}
   assert.equal(note.first,urlLang==='si'?'sinhala':'pali');
   await controlsCopy({...localeState,selectionId:id});editorialRecords.push({width,urlLang,ref,exact:true,noOverflow:true});
   console.log(ref+' exact editorial receipt PASS',width,urlLang);
  }
 }
 }
 await command('Page.removeScriptToEvaluateOnNewDocument',{identifier:noWebGL.identifier});assert.deepEqual(errors,[]);assert.ok(requests>0);
 console.log(JSON.stringify({fallbackCleanup:true,records,editorialRecords,fixtureRequests:requests}));
}finally{socket.close();}
