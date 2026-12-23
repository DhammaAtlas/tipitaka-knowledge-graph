import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {t,localizedJourney} from '../web/src/i18n.mjs';
import {JOURNEYS} from '../web/src/journeys.mjs';
import {bookOf} from '../web/src/logic.mjs';
import {canonicalId} from '../web/src/canonical-books.mjs';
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
try{
 const token='fallback-cleanup-'+Date.now();
 const noWebGL=await command('Page.addScriptToEvaluateOnNewDocument',{source:`globalThis.__fallbackCleanupToken=${JSON.stringify(token)};const __canvasContext=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(kind,...args){if(['webgl','webgl2','experimental-webgl'].includes(kind))return null;return __canvasContext.call(this,kind,...args);};`});
 const locales=[['en','en','en'],['si','sinhala','si'],['pi','pali','pi-Sinh']];
 const controlsCopy=async({width,height,urlLang,language,htmlLang,selectionId=null})=>{
   // React may remount the scene after an overview/receipt shard completes.
   // Read readiness and the *actual* localized notice in one browser task.
   // Persistent empty state times out; incorrect text, DOM or AX fails once
   // ready. Never retry a wrong notice or hidden partial renderer.
   const state=await waitForLabelSnapshot(()=>evaluate(`(()=>{const host=document.querySelector('.scene'),labelLayer=document.querySelector('.scene-label-layer'),notice=document.querySelector('.webgl-fallback p'),open=document.querySelector('.webgl-fallback button'),app=document.querySelector('.sacred'),params=new URLSearchParams(location.search);const expected=${JSON.stringify({width,height,urlLang,language,htmlLang,selectionId,token})};if(globalThis.__fallbackCleanupToken!==expected.token||document.readyState==='loading'||innerWidth!==expected.width||innerHeight!==expected.height||document.documentElement?.lang!==expected.htmlLang||app?.dataset.labelLanguage!==expected.language||app?.dataset.loadingParts!=='0'||params.get('collection')!=='ud'||params.get('relation')!=='causal'||params.get('lang')!==expected.urlLang||!host||!notice||!open||!document.querySelector('.galaxy-fallback .semantic-svg-hit[data-edge-id]'))return null;if(expected.selectionId!==null&&document.querySelector('#graph-inspector')?.dataset.selectionId!==expected.selectionId)return null;if(expected.selectionId===null&&app.dataset.inspecting!=='false')return null;return {children:host.children.length,labels:labelLayer?.children.length??-1,nav:document.querySelectorAll('.scene-nav-info').length,canvas:document.querySelectorAll('.scene canvas').length,notice:notice.textContent,open:open.textContent,overflow:document.documentElement.scrollWidth>document.documentElement.clientWidth+1}})()`),{description:'fresh settled fallback and exact localized notice'});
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
 await command('Page.removeScriptToEvaluateOnNewDocument',{identifier:noWebGL.identifier});assert.deepEqual(errors,[]);assert.ok(requests>0);
 console.log(JSON.stringify({fallbackCleanup:true,records,fixtureRequests:requests}));
}finally{socket.close();}
