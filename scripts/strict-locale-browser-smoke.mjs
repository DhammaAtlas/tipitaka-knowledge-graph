import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {t,localizedJourney} from '../web/src/i18n.mjs';
import {JOURNEYS} from '../web/src/journeys.mjs';
import {bookOf} from '../web/src/logic.mjs';
import {canonicalId} from '../web/src/canonical-books.mjs';
import {decodeViewerCore} from '../web/src/core-transport.mjs';
import {startBrowserFrameProbe,summarizeFrameProbe,assertFrameRegression,assertClickRegression,summarizeLongTasks,assertClickLongTasks,REGRESSION_BOUNDS} from './browser-frame-metrics.mjs';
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
async function evaluate(expression){const r=await command('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.text);return r.result.value;}
async function wait(p){for(let i=0;i<180;i++){if(await evaluate('Boolean('+p+')'))return;await new Promise(r=>setTimeout(r,180));}throw Error('Timed out: '+p+' | '+JSON.stringify(await evaluate('(()=>{const el=document.querySelector(\".scene\"),s=document.querySelector(\".sacred\");return {scene:el?{...el.dataset}:null,app:s?{...s.dataset}:null}})()')));}
const prefix='https://raw.githubusercontent.com/pathnirvana/tipitaka.lk/'+pin+'/public/static/text/';let requests=0,errors=[];
const fixtureSources=new Map();for(const [id,metadata] of Object.entries(core.manifest.collections)){const p=JSON.parse(await readFile(new URL('packs/'+id+'.json',root)));fixtureSources.set(p.filename+'.json',p.source.sha256);}
const fixtureCache=new Map([['kn-ud.json',fixture]]);
socket.addEventListener('message',async e=>{const m=JSON.parse(e.data);if(m.method!=='Fetch.requestPaused')return;const q=m.params;try{const file=q.request.url.startsWith(prefix)?q.request.url.slice(prefix.length):'';if(fixtureSources.has(file)&&q.request.method==='GET'){let bytes=fixtureCache.get(file);if(!bytes){bytes=await readFile(new URL('data/raw/'+file,root));assert.equal(createHash('sha256').update(bytes).digest('hex'),fixtureSources.get(file));fixtureCache.set(file,bytes);}requests++;await command('Fetch.fulfillRequest',{requestId:q.requestId,responseCode:200,responseHeaders:[{name:'content-type',value:'application/json'},{name:'access-control-allow-origin',value:'*'}],body:bytes.toString('base64')});}else await command('Fetch.continueRequest',{requestId:q.requestId});}catch(e){errors.push(String(e));}});

await command('Page.enable');await command('Page.bringToFront');await command('Fetch.enable',{patterns:[{urlPattern:prefix+'*'}]});await command('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
const noOverflow=()=>evaluate("document.documentElement.scrollWidth<=document.documentElement.clientWidth+1 && [...document.querySelectorAll('.inspector-scroll,.filter-drawer:not([hidden])')].every(e=>e.scrollWidth<=e.clientWidth+1)");
const viewportBounds=()=>evaluate(`(()=>{const selectors='.masthead,.site-id,.site-id h1,.site-id .eyebrow,.header-controls,.header-controls button,.command-launch,.command-launch input,.heritage-hud,.camera-tools,.camera-tools button,.portal-return,.filter-drawer,.inspector';return [...document.querySelectorAll(selectors)].filter(e=>e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden').map(e=>({selector:e.className||e.tagName,rect:e.getBoundingClientRect().toJSON()})).filter(({rect:r})=>r.width>0&&r.height>0&&(r.left<-.5||r.top<-.5||r.right>innerWidth+.5||r.bottom>innerHeight+.5));})()`);
const requiredHeaderControls=()=>evaluate(`(()=>{const selectors=['.site-id h1','.command-launch input','.header-mcp>.mcp-launch','.filter-launch','.menu-launch','.inspector-toggle','.language-buttons','.camera-tools','.heritage-hud'];const missing=selectors.filter(selector=>{const e=document.querySelector(selector);return !e||!e.getClientRects().length||getComputedStyle(e).visibility==='hidden'||e.getBoundingClientRect().width<=0||e.getBoundingClientRect().height<=0});const buttons=[...document.querySelectorAll('.header-controls button')].filter(e=>e.getClientRects().length&&!e.closest('dialog'));const overlap=buttons.flatMap((e,i)=>buttons.slice(i+1).filter(b=>{const a=e.getBoundingClientRect(),c=b.getBoundingClientRect();return a.left<c.right-.5&&a.right>c.left+.5&&a.top<c.bottom-.5&&a.bottom>c.top+.5}).map(b=>[e.textContent,b.textContent]));return {missing,overlap};})()`);
const englishLeak=()=>evaluate(`(()=>{const excluded='.language-buttons,blockquote[lang=si],blockquote[lang="pi-Sinh"],.inspector-secondary-names';const visible=e=>e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden';const found=[];const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);for(let n=w.nextNode();n;n=w.nextNode()){const e=n.parentElement;if(e&&!e.closest(excluded)&&visible(e)&&/\\p{Script=Sinhala}/u.test(n.nodeValue))found.push(n.nodeValue.trim());}for(const e of document.querySelectorAll('[aria-label],[placeholder],[title],select option,select optgroup')){if(e.closest(excluded)||(!visible(e)&&!visible(e.closest('select')??e)))continue;for(const str of [e.getAttribute('aria-label'),e.getAttribute('placeholder'),e.getAttribute('title'),e.tagName==='OPTION'||e.tagName==='OPTGROUP'?e.label:null])if(str&&/\\p{Script=Sinhala}/u.test(str))found.push(str);}return found.slice(0,20)})()`);
const labelState=(expected=null)=>evaluate('('+readBrowserLabels.toString()+')('+JSON.stringify(expected)+')');
// Wait for the *rendered* coordinate system and active language, not merely
// viewport emulation/React state. Strict actual DOM bounds are asserted below.
const settledLayout=lang=>`(()=>{const layer=document.querySelector('.scene-label-layer');if(!layer)return false;const rect=layer.getBoundingClientRect(),d=layer.dataset,els=[...layer.querySelectorAll('.scene-label')];return Number(d.layoutWidth)===Math.floor(rect.width)&&Number(d.layoutHeight)===Math.floor(rect.height)&&d.layoutLocale===${JSON.stringify(lang)}&&els.length>0&&els.every(e=>e.lang===${JSON.stringify(lang)})})()`;
const dimensions=[[1280,800,false],[1366,768,false],[1440,900,false],[1920,1080,false],[390,844,true]];
const langs=[['en','en',0],['sinhala','si',1],['pali','pi-Sinh',2]];
const records=[];
const performanceRecords=[];
const motion=async reduce=>{
 await command('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:reduce?'reduce':'no-preference'}]});
 await wait("matchMedia('(prefers-reduced-motion: reduce)').matches==="+String(reduce));
};
const startProbe=options=>evaluate('('+startBrowserFrameProbe.toString()+')('+JSON.stringify(options)+')');
async function finishProbe(name,phase,{selectionId=null,durationMs=1800}={}){
 // Let the page run without repeated CDP polling during the sample.
 await new Promise(r=>setTimeout(r,durationMs+150));
 await wait("window.__tipitakaFrameProbe?.done"+(selectionId===null?'':"&&Number.isFinite(window.__tipitakaFrameProbe?.click?.frameCallbackMs)"));
 const raw=await evaluate("(()=>{const p=window.__tipitakaFrameProbe;p.flushLongTasks();return {result:p.result,click:p.click,longTasks:p.longTasks,longTaskSupported:p.longTaskSupported,clickedAt:p.clickedAt,context:{width:innerWidth,height:innerHeight,devicePixelRatio,webglCanvas:Boolean(document.querySelector('.scene canvas')&&!document.querySelector('.galaxy-fallback')),view:document.querySelector('.scene')?.dataset.armillaryView??null,reducedMotion:matchMedia('(prefers-reduced-motion: reduce)').matches,userAgent:navigator.userAgent}}})()");
 const summary=summarizeFrameProbe(raw.result);
 assert.equal(raw.longTaskSupported,true,'Native Chromium Long Task API required');
 const longTasks=summarizeLongTasks(raw.longTasks,raw.clickedAt);
 const record={name,phase,...raw.context,...summary,click:raw.click,longTasks};
 performanceRecords.push(record);
 console.log('Chromium RAF callback timing (not GPU paint or FPS guarantee)',JSON.stringify(record));
 assertFrameRegression(summary,phase);
 if(selectionId!==null){assertClickRegression(raw.click,selectionId);
   if(raw.context.webglCanvas)assertClickLongTasks(longTasks,selectionId);
 }
 await evaluate("window.__tipitakaFrameProbe?.cleanup();true");
 return record;
}
const idleProbe=async name=>{
 await wait("document.visibilityState==='visible'&&document.querySelector('.scene canvas')&&!document.querySelector('.galaxy-fallback')&&Number(document.querySelector('.sacred').dataset.loadingParts)===0");
 // Allow pending camera/portal transitions and resize work to settle.
 await new Promise(r=>setTimeout(r,700));
 await wait("Number(document.querySelector('.sacred').dataset.loadingParts)===0");
 await startProbe({durationMs:1800});
 const record=await finishProbe(name,'idle');
 assert.equal(record.webglCanvas,true);assert.equal(record.reducedMotion,false);
 return record;
};

try{
 await command('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false});
 await command('Page.navigate',{url:base});await wait("document.querySelector('.scene canvas')&&document.querySelector('.scene')?.dataset.galaxyFitCommitted==='true'&&JSON.parse(document.querySelector('.scene')?.dataset.summaryHitTargets??'[]').length>0&&Number(document.querySelector('.scene')?.dataset.cameraElevation)>=35&&Number(document.querySelector('.scene')?.dataset.cameraElevation)<=40&&document.querySelectorAll('.scene-label-layer .scene-label').length>=3");
 assert.equal(await evaluate("document.documentElement.lang"),'en');
 assert.ok(Number(await evaluate("document.querySelector('.sacred').dataset.visibleAttestations"))>0);
 assert.ok(Number(await evaluate("document.querySelector('.sacred').dataset.visibleAttestations"))<=13*canonicalCount);
 await wait("Number(document.querySelector('.scene').dataset.luminousGalaxies)==="+canonicalCount);
 await wait("document.querySelector('.scene').dataset.armillaryView==='cosmos'&&Number(document.querySelector('.scene').dataset.armillaryRings)===3&&Number(document.querySelector('.scene').dataset.bookGlazes)==="+canonicalCount);
 // Decorative book stars and textured orbital dust use exactly two merged
 // draw objects regardless of the book count. This is a structural invariant,
 // not a browser FPS measurement; graph nodes and arc picking stay independent.
 assert.equal(await evaluate("document.querySelector('.scene').dataset.decorativeStarBatches"),'1');
 assert.equal(await evaluate("document.querySelector('.scene').dataset.decorativeDustBatches"),'1');
 assert.ok(await evaluate("Number(document.querySelector('.scene').dataset.decorativeStars)>0"));
 await wait("Number(document.querySelector('.scene').dataset.canonicalOrbInstances)>0&&Number(document.querySelector('.scene').dataset.renderFrame)>0");
 const batched=await evaluate("(()=>{const d=document.querySelector('.scene').dataset;return {instances:Number(d.canonicalOrbInstances),eligible:Number(d.eligibleCanonical),drawObjects:Number(d.canonicalOrbDrawObjects),frame:Number(d.renderFrame),calls:Number(d.renderDrawCalls),triangles:Number(d.renderTriangles),points:Number(d.renderPoints),lines:Number(d.renderLines),geometries:Number(d.renderGeometries),textures:Number(d.renderTextures)}})()");
 assert.equal(batched.instances,batched.eligible,'canonical macro orb instances must cover every eligible entity');
 assert.ok(batched.drawObjects>0&&batched.drawObjects<=4,'canonical spheres use no more than four material/geometry batch draws');
 assert.ok(Object.values(batched).every(Number.isFinite)&&batched.calls>0&&batched.triangles>0);
 console.log('Native renderer.info and verified canonical orb batch',JSON.stringify(batched));

 // Confirm opening and typing global search does not trigger title or body shards.
 const shardRequestCount=()=>evaluate("performance.getEntriesByType('resource').filter(e=>/\\/data\\/(titles|collections)\\//.test(new URL(e.name).pathname)).length");
 const beforeSearch=await shardRequestCount();
 await evaluate("document.querySelector('.command-launch input').click()");
 await wait("Boolean(document.querySelector('.command-input'))&&document.activeElement===document.querySelector('.command-input')");
 await command('Input.insertText',{text:'nibbana'});
 await wait("document.querySelector('.command-results')?.dataset.searchQuery==='nibbana'");
 await new Promise(r=>setTimeout(r,350));
 assert.equal(await shardRequestCount(),beforeSearch,'global search must not fetch any unrequested title/body shard');
 console.log('Global search zero-unrequested-shard regression PASS');
 // Explicit visible close control; this check is about network fan-out, not native dialog cancel semantics.
 await evaluate("document.querySelector('.command-dialog .command-heading button').click()");
 await wait("!document.querySelector('.command-dialog[open]')");


 for(const [width,height,mobile] of dimensions){
  await command('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile});
  // CDP may report the new innerWidth before CSS has committed the new height.
  // Require the actual viewport-sized app rectangle, not just a width match.
  // Persistent clipping still fails the bounded wait and every strict HUD check.
  await wait(`(()=>{const r=document.querySelector('.sacred')?.getBoundingClientRect();return innerWidth===${width}&&innerHeight===${height}&&r&&Math.abs(r.width-innerWidth)<.5&&Math.abs(r.height-innerHeight)<.5&&Math.abs(r.top)<.5&&Math.abs(r.left)<.5})()`);
  for(const [language,htmlLang,index] of langs){
   await evaluate("document.querySelectorAll('.language-buttons button')["+index+"].click()");await wait("document.documentElement.lang==="+JSON.stringify(htmlLang));
   await wait(settledLayout(htmlLang));
   assert.equal(await evaluate("document.querySelector('.site-id h1').textContent"),t(language,'siteTitle'));
   assert.equal(await evaluate("document.querySelector('.command-launch input').placeholder"),t(language,'commandPlaceholder'));if(language==='en')assert.deepEqual(await englishLeak(),[]);
   const lab=await waitForLabelSnapshot(()=>labelState({lang:htmlLang,width}));assert.ok(lab.count>0);assert.ok(lab.nonoverlap);assert.ok(lab.inBounds,JSON.stringify({width,language,viewport:lab.viewport,offenders:lab.offenders}));assert.deepEqual(lab.langs,[htmlLang]);assert.ok(lab.bridge<=(mobile?4:12));
   await evaluate("document.querySelector('.filter-launch').click()");await wait("!document.querySelector('#heritage-filter-drawer').hidden");
   assert.equal(await evaluate("document.querySelector('.filter-heading h2').textContent"),t(language,'filterDrawer'));
   assert.ok(await evaluate("document.querySelector('.collection-filter optgroup').label.length>0"));
   assert.ok((await evaluate("document.querySelector('.collection-filter option[value=ud]').textContent")).includes(t(language,'verifiedLinks',{count:counts.ud.edges.toLocaleString('en-GB')})));if(language==='en')assert.deepEqual(await englishLeak(),[]);
   await evaluate("document.querySelector('.filter-heading button').click()");await evaluate("document.querySelector('.menu-launch').click()");await wait("!document.querySelector('#heritage-menu-drawer').hidden");
   assert.equal(await evaluate("document.querySelector('#heritage-menu-heading').textContent"),t(language,'menu'));assert.equal(await evaluate('getComputedStyle(document.querySelector(".heritage-hud")).display'),'none');
   assert.equal(await evaluate("document.querySelector('.journey-list button').textContent"),localizedJourney(JOURNEYS[0],language).title);if(language==='en')assert.deepEqual(await englishLeak(),[]);
   assert.ok(await noOverflow(),width+' '+language);
   assert.deepEqual(await viewportBounds(),[],width+' '+language+' menu bounds');
   await evaluate("document.querySelector('#heritage-menu-drawer .filter-heading button').click()");
   assert.deepEqual(await viewportBounds(),[],width+' '+language+' macro bounds');
   assert.deepEqual(await requiredHeaderControls(),{missing:[],overlap:[]},width+' '+language+' visible controls');
   await evaluate("document.querySelector('.inspector-toggle').click()");await wait("document.querySelector('.sacred').dataset.inspecting==='true'");await new Promise(r=>setTimeout(r,300));assert.deepEqual(await viewportBounds(),[],width+' '+language+' inspector bounds');await evaluate("document.querySelector('.inspector-toggle').click()");await wait("document.querySelector('.sacred').dataset.inspecting==='false'");await new Promise(r=>setTimeout(r,300));
   records.push({width,language,labels:lab.count,bookLabels:lab.book,bridgeLabels:lab.bridge});
  }
  if(width===1920){
   await motion(false);
   await idleProbe('macro-idle-desktop-1920');
   await motion(true);
  }
 }
 // The final locale/layout pass left the viewport at 390px. Sample actual
 // animated native WebGL without changing the production renderer.
 await motion(false);
 await wait(settledLayout('pi-Sinh'));
 await idleProbe('macro-idle-mobile-390');
 await motion(true);
 await command('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false});
 // Regression: use actual pointer coordinates, never HTMLElement.click(),
 // for the new interactive 3D labels, camera controls, filters and arcs.
 const physicalClick=async(selector,{probe=null,holdMs=0}={})=>{
   const q=JSON.stringify(selector);
   await wait('Boolean(document.querySelector('+q+'))');
   const doc=await command('DOM.getDocument');const {nodeId}=await command('DOM.querySelector',{nodeId:doc.root.nodeId,selector});if(nodeId)await command('DOM.scrollIntoViewIfNeeded',{nodeId});
   const hitExpr='(()=>{const e=document.querySelector('+q+');if(!e)return null;const r=e.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,hit=document.elementFromPoint(x,y);return {x,y,visible:r.width>0&&r.height>0,hit:Boolean(hit&&(hit===e||e.contains(hit))),actual:hit?.outerHTML.slice(0,280),target:e.outerHTML.slice(0,280)}})()';
   let b;for(let i=0;i<25;i++){b=await evaluate(hitExpr);if(b?.visible&&b?.hit)break;await new Promise(r=>setTimeout(r,100));}
   assert.ok(b?.visible&&b?.hit,JSON.stringify({selector,...b}));
   // Target may move during a programmatic camera return. Move the real
   // pointer to the current target and verify it still hits before pressing.
   // Never retry an activation or call HTMLElement.click().
   let pointerHit=false;
   for(let move=0;move<12;move++){
     b=await evaluate(hitExpr);if(!b?.visible||!b?.hit){await new Promise(r=>setTimeout(r,50));continue;}
     await command('Input.dispatchMouseEvent',{type:'mouseMoved',x:b.x,y:b.y});
     pointerHit=await evaluate('(()=>{const target=document.querySelector('+q+'),hit=document.elementFromPoint('+b.x+','+b.y+');return Boolean(target&&(hit===target||target.contains(hit)))})()');
     if(pointerHit)break;
   }
   assert.ok(pointerHit,'native pointer must still be over '+selector+' before press');
   await evaluate('(()=>{window.__nativePressedLabel=null;document.addEventListener("pointerdown",e=>{window.__nativePressedLabel={trusted:e.isTrusted,matched:Boolean(e.target.closest('+q+')),element:e.target.closest('+q+')}},{once:true,capture:true});return true})()');
   await command('Input.dispatchMouseEvent',{type:'mousePressed',x:b.x,y:b.y,button:'left',buttons:1,clickCount:1});
   assert.equal(await evaluate('Boolean(window.__nativePressedLabel?.trusted&&window.__nativePressedLabel?.matched)'),true,'actual pointerdown target must match '+selector);
   if(holdMs){
     await new Promise(r=>setTimeout(r,holdMs));
     assert.equal(await evaluate('window.__nativePressedLabel.element===document.querySelector('+q+')&&window.__nativePressedLabel.element.isConnected'),true,'pressed label must survive camera/layout changes');
   }
   if(probe)await startProbe({...probe,selector});
   await command('Input.dispatchMouseEvent',{type:'mouseReleased',x:b.x,y:b.y,button:'left',buttons:0,clickCount:1});
 };
 const macroLabel='button.scene-label[data-label-id="node:tanha"]';
 const openMacro=async()=>{await command('Input.dispatchMouseEvent',{type:'mouseMoved',x:1,y:1});await command('Page.navigate',{url:new URL('?lang=en',base).href});await wait('document.querySelector(".scene canvas")&&document.querySelector('+JSON.stringify(macroLabel)+')&&Number(document.querySelector(".sacred").dataset.visibleAttestations)>=120');await wait(settledLayout('en'));await wait("document.querySelector('.scene').dataset.galaxyFitCommitted==='true'&&JSON.parse(document.querySelector('.scene').dataset.summaryHitTargets??'[]').length>0");await wait('document.querySelector(".scene").dataset.zoomTier==="macro"&&Number(document.querySelector(".scene").dataset.cameraDistance)>0');
   // Span the former 350 ms eager hydration trigger. Core-only startup
   // must show honest aggregate filaments, not fabricate semantic edges.
   await new Promise(r=>setTimeout(r,800));
   const cold=await evaluate("(()=>{const d=document.querySelector('.scene').dataset;return {serial:Number(d.sceneInitSerial),headings:Number(d.headingBatchInstances),edges:Number(document.querySelector('.sacred').dataset.visibleVerifiedEdges),parts:performance.getEntriesByType('resource').filter(e=>/\\/data\\/(?:titles|collections)\\//.test(new URL(e.name).pathname)).map(e=>e.name)}})()");
   assert.equal(cold.headings,0,'no cold book headings yet');assert.equal(cold.edges,0,'no cold semantic partition');assert.deepEqual(cold.parts,[],'no eager title/full-shard requests');
   await evaluate("window.__persistentCanvas=document.querySelector('.scene canvas'); true");return cold.serial;};
 const assertPersistent=async(serial,stage)=>{
   const state=await evaluate("(()=>{const d=document.querySelector('.scene').dataset;return {serial:Number(d.sceneInitSerial),sameCanvas:window.__persistentCanvas===document.querySelector('.scene canvas'),metrics:JSON.parse(document.querySelector('.sacred').dataset.loaderMetrics),cache:JSON.parse(document.querySelector('.sacred').dataset.loaderCache)}})()");
   assert.equal(state.serial,serial,stage+' created a new WebGL scene');assert.equal(state.sameCanvas,true,stage+' replaced WebGL canvas');
   console.log('Persistent scene / loader diagnostics',JSON.stringify({stage,...state}));return state;
 };
 await openMacro();
 assert.equal(Number(await evaluate("document.querySelector('.scene').dataset.headingBatchInstances")),0);
 assert.ok(await evaluate("Number(document.querySelector('.scene').dataset.headingBatchDrawObjects)")<=2);
 assert.equal(await evaluate("Number(document.querySelector('.scene').dataset.filamentBatchDrawObjects)"),2);
 assert.equal(await evaluate("Number(document.querySelector('.scene').dataset.filamentBatchCurves)"),await evaluate("Number(document.querySelector('.sacred').dataset.visibleAttestations)"));
 // Actual projected sphere proxy, not the HTML label: verifies batched
 // canonical orbs remain pickable after their graphics become instanced.
 const orbSerial=Number(await evaluate("document.querySelector('.scene').dataset.sceneInitSerial"));
 const orbTarget=await evaluate("JSON.parse(document.querySelector('.scene').dataset.canonicalOrbHitTargets??'[]').find(p=>p.id==='tanha'&&document.elementFromPoint(p.x,p.y)?.tagName==='CANVAS')");
 assert.ok(orbTarget,'actual projected Taṇhā sphere must be a visible canvas hit target');
 await command('Input.dispatchMouseEvent',{type:'mouseMoved',x:orbTarget.x,y:orbTarget.y});
 await wait("Array.from(document.querySelectorAll('.sacred-tooltip strong')).some(x=>x.getClientRects().length&&/craving/i.test(x.textContent))");
 await command('Input.dispatchMouseEvent',{type:'mousePressed',x:orbTarget.x,y:orbTarget.y,button:'left',buttons:1,clickCount:1});
 await command('Input.dispatchMouseEvent',{type:'mouseReleased',x:orbTarget.x,y:orbTarget.y,button:'left',buttons:0,clickCount:1});
 await wait("document.querySelector('[data-concept-explorer=tanha]')&&Number(document.querySelector('.sacred').dataset.loadingParts)===0");
 await assertPersistent(orbSerial,'actual native instanced canonical sphere click');
 await openMacro();
 await motion(false);
 await idleProbe('macro-idle-desktop-1440');
 await startProbe({durationMs:1800});
 for(let i=0;i<20;i++){
   await command('Input.dispatchMouseEvent',{type:'mouseMoved',x:280+i*42,y:360+(i%4)*38});
   await new Promise(r=>setTimeout(r,55));
 }
 await finishProbe('macro-hover-desktop-1440','interaction');
 await command('Input.dispatchMouseEvent',{type:'mouseMoved',x:1,y:1});
 const sceneSerialBeforeConcept=Number(await evaluate("document.querySelector('.scene').dataset.sceneInitSerial"));
 const contentRebuildsBeforeConcept=Number(await evaluate("document.querySelector('.scene').dataset.graphContentRebuilds"));
 const headingsBeforeConcept=Number(await evaluate("document.querySelector('.scene').dataset.headingBatchInstances"));
 await physicalClick('button.scene-label[data-label-id="node:tanha"]',{probe:{durationMs:2500,selectionId:'tanha'}});
 await wait('Boolean(document.querySelector("[data-concept-explorer=tanha]"))');
 const conceptPerformance=await finishProbe('native-concept-click','interaction',{selectionId:'tanha',durationMs:2500});
 assert.equal(conceptPerformance.webglCanvas,true);
 const focusedDiagnostics=await evaluate("(()=>{const d=document.querySelector('.scene').dataset;return {serial:Number(d.sceneInitSerial),initMs:Number(d.sceneInitMs),styleMs:Number(d.lastStyleMs),digests:Number(d.graphDataDigests),headings:Number(d.headingBatchInstances),contentRebuilds:Number(d.graphContentRebuilds),viewUpdates:Number(d.graphViewUpdates)}})()");
 assert.ok(Number.isFinite(sceneSerialBeforeConcept)&&sceneSerialBeforeConcept>0&&Object.values(focusedDiagnostics).every(Number.isFinite));
 assert.equal(focusedDiagnostics.serial,sceneSerialBeforeConcept,'concept click must not initialize another scene');
 assert.equal(focusedDiagnostics.contentRebuilds,contentRebuildsBeforeConcept,'cold Taṇhā hydration must update fixed scene content in place');
 await assertPersistent(sceneSerialBeforeConcept,'Taṇhā click');
 console.log('Focused scene lifecycle diagnostics (not frame-rate guarantees)',JSON.stringify({beforeSerial:sceneSerialBeforeConcept,...focusedDiagnostics}));
 await motion(true);
 assert.ok(await evaluate('document.querySelector(".sacred").dataset.inspecting==="true"'));assert.equal(await evaluate('getComputedStyle(document.querySelector(".heritage-hud")).display'),'none');
 await wait('Boolean(document.querySelector(".concept-claim-actions button"))&&Number(document.querySelector(".sacred").dataset.loadingParts)===0');
 const coverageBefore=await evaluate("(()=>{const d=document.querySelector('[data-concept-explorer=tanha]').dataset;return {total:Number(d.summaryTotal),loaded:Number(d.summaryLoaded),receipts:Number(d.attestedReceipts),books:Number(d.canonicalBooks)}})()");
 assert.equal(coverageBefore.total,tanhaCoverage.total);assert.equal(coverageBefore.receipts,tanhaCoverage.receipts);assert.equal(coverageBefore.books,tanhaCoverage.books);
 assert.ok(coverageBefore.loaded<coverageBefore.total,'remaining physical summaries must be progressive, not a hidden fan-out');

 // The exact physical click must open the matching verified source, not a synthetic fixture.
 const claim=JSON.parse(await evaluate('document.querySelector(".concept-claim").dataset.conceptEdge'));
 const physicalExpected=verified.edges.find(e=>[e.source_id,e.relation_type,e.target_id,e.sutta_ref].every((x,i)=>x===claim[i])&&e.status==='verified');assert.ok(physicalExpected);
 const claimSelector='.concept-claim[data-concept-edge='+JSON.stringify(JSON.stringify(claim))+'] .concept-claim-actions button';
 await physicalClick(claimSelector);
 await wait('Boolean(document.querySelector(".concept-inline-receipt"))');
 await wait('Boolean(document.querySelector(".concept-inline-receipt blockquote[lang=si]"))');
 assert.equal(await evaluate('document.querySelector(".concept-inline-receipt blockquote[lang=si]").textContent'),physicalExpected.evidence_quote_sinhala);
 assert.equal(await evaluate('document.querySelector(".concept-inline-receipt blockquote[lang=pi-Sinh]").textContent'),physicalExpected.evidence_quote_pali);await wait('Number(document.querySelector(".sacred").dataset.visibleVerses)>0');console.log('physical concept, locally hydrated verse nodes and exact bilingual receipt PASS',physicalExpected.sutta_ref);
 assert.equal(Number(await evaluate("document.querySelector('.scene').dataset.graphContentRebuilds")),contentRebuildsBeforeConcept,'Taṇhā receipt hydration caused a content rebuild');
 await wait("Number(document.querySelector('.scene').dataset.headingBatchInstances)>= "+headingsBeforeConcept+"+Number(document.querySelector('.sacred').dataset.visibleVerses)");
 // The global dossier remains complete by explicit demand. Check exact
 // all-book receipt totals and actual interaction, not just the button text.
 await physicalClick('[data-concept-explorer=tanha] button[data-load-summaries=global]');
 await wait("(()=>{const e=document.querySelector('[data-concept-explorer=tanha]');return e&&e.dataset.summaryLoaded===e.dataset.summaryTotal&&Number(document.querySelector('.sacred').dataset.loadingParts)===0})()");
 const coverageAfter=await evaluate("(()=>{const d=document.querySelector('[data-concept-explorer=tanha]').dataset;return {total:Number(d.summaryTotal),loaded:Number(d.summaryLoaded),receipts:Number(d.attestedReceipts),books:Number(d.canonicalBooks)}})()");
 assert.deepEqual(coverageAfter,{...tanhaCoverage,loaded:tanhaCoverage.total});
 await assertPersistent(sceneSerialBeforeConcept,'Taṇhā summary and receipt hydration');
 assert.ok(Number(await evaluate("document.querySelector('.scene').dataset.headingBatchInstances"))>500);
 assert.equal(await evaluate("Number(document.querySelector('.scene').dataset.headingBatchDrawObjects)"),2);
 console.log('Explicit complete summary hydration, unchanged verified cross-book coverage PASS',coverageAfter);

 const bookSerial=await openMacro();
 await motion(false);
 // Start sampling immediately before native mouse release, recording the
 // actual portal camera/geometry transition plus its cold lazy hydration.
 await physicalClick('button.scene-label[data-label-id="node:galaxy:dhp"]',{probe:{durationMs:2500,selectionId:'dhp'}});
 await wait('document.querySelector("[data-book-dossier=dhp] .book-heading-list li")');
 await wait('document.querySelector(".sacred").dataset.inspecting==="true"&&document.querySelector("[data-book-dossier=dhp] h3")?.textContent==="Dhammapada"');
 await wait('(()=>{const e=document.querySelector("[data-book-dossier=dhp]");return e&&getComputedStyle(e).visibility==="visible"&&e.getBoundingClientRect().width>0})()');
 // The opening transition must keep the visible inspector inside the viewport, too.
 assert.deepEqual(await viewportBounds(),[]);
 console.log('physical book galaxy and real headings PASS',await evaluate('document.querySelector("[data-book-dossier=dhp] .book-heading-list").children.length'));
 await wait("document.querySelector('.scene').dataset.armillaryView==='portal'&&document.querySelector('.scene').dataset.galaxyFitCommitted==='true'&&Number(document.querySelector('.scene').dataset.bookGlazes)===1&&Number(document.querySelector('.scene').dataset.armillaryRings)===3");
 assert.equal(await evaluate("document.querySelector('.portal-return').textContent"),'← '+t('en','backFullCosmos'));
 assert.equal(await evaluate("document.querySelectorAll('.portal-return,.cosmos-breadcrumb').length"),1);
 for(const [language,htmlLang,index] of langs.slice(1)){
   await evaluate("document.querySelectorAll('.language-buttons button')["+index+"].click()");await wait("document.documentElement.lang==="+JSON.stringify(htmlLang));
   assert.equal(await evaluate("document.querySelectorAll('.book-heading-list bdi').length"),0);
   assert.equal(await evaluate("document.querySelector('.portal-return').textContent"),'← '+t(language,'backFullCosmos'));
   assert.deepEqual(await viewportBounds(),[]);
 }
 await evaluate("document.querySelectorAll('.language-buttons button')[0].click()");await wait("document.documentElement.lang==='en'");
 assert.ok((await labelState()).nonoverlap);
 const portalPerformance=await finishProbe('native-book-portal-click','interaction',{selectionId:'dhp',durationMs:2500});
 assert.equal(portalPerformance.webglCanvas,true);assert.equal(portalPerformance.view,'portal');
 await assertPersistent(bookSerial,'Dhammapada portal and hydration');
 await idleProbe('portal-idle-desktop-1440');
 await motion(true);
 const beforePortalReturn=await evaluate("performance.getEntriesByType('resource').filter(e=>new URL(e.name).pathname.includes('/data/collections/')).length");
 await physicalClick('.portal-return');
 await wait("document.querySelector('.scene').dataset.armillaryView==='cosmos'&&Number(document.querySelector('.scene').dataset.bookGlazes)==="+canonicalCount+"&&document.querySelector('.sacred').dataset.inspecting==='false'");
 await wait('document.querySelector('+JSON.stringify(macroLabel)+')');
 await new Promise(r=>setTimeout(r,750));
 assert.equal(await evaluate("document.querySelector('.sacred').dataset.inspecting"),'false','programmatic portal return must not select a nearby concept');
 assert.equal(await evaluate("performance.getEntriesByType('resource').filter(e=>new URL(e.name).pathname.includes('/data/collections/')).length"),beforePortalReturn,'programmatic return must not fetch another full collection');
 await physicalClick('button.scene-label[data-label-id="node:galaxy:dhp"]');
 await wait("document.querySelector('.scene').dataset.armillaryView==='portal'&&Boolean(document.querySelector('.portal-return'))");
 await command('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
 await command('Input.dispatchKeyEvent',{type:'keyUp',key:'Escape',code:'Escape',windowsVirtualKeyCode:27});
 await wait("document.querySelector('.scene').dataset.armillaryView==='cosmos'&&!document.querySelector('.portal-return')&&document.querySelector('.sacred').dataset.inspecting==='false'");
 await assertPersistent(bookSerial,'return from Dhammapada portal');
 // A second, multi-shard canonical book must keep the same live renderer
 // through the complete explicit portal request, not load a fresh canvas.
 await motion(false);
 await physicalClick('button.scene-label[data-label-id="node:galaxy:jat"]',{holdMs:350,probe:{durationMs:2500,selectionId:'jat'}});
 await wait("document.querySelector('[data-book-dossier=jat] .book-heading-list li')&&Number(document.querySelector('.sacred').dataset.loadingParts)===0&&document.querySelector('.scene').dataset.armillaryView==='portal'");
 const jatPerformance=await finishProbe('native-jataka-portal-click','interaction',{selectionId:'jat',durationMs:2500});
 assert.equal(jatPerformance.webglCanvas,true);assert.equal(jatPerformance.view,'portal');
 await assertPersistent(bookSerial,'Jātaka portal and all selected title shards');
 await motion(true);
 await physicalClick('.portal-return');
 await wait("document.querySelector('.scene').dataset.armillaryView==='cosmos'&&!document.querySelector('.portal-return')&&document.querySelector('.sacred').dataset.inspecting==='false'");
 await assertPersistent(bookSerial,'return from Jātaka portal');
 await motion(false);
 await physicalClick('button.scene-label[data-label-id="node:galaxy:pv"]',{holdMs:350,probe:{durationMs:2500,selectionId:'pv'}});
 await wait("document.querySelector('[data-book-dossier=pv] .book-heading-list li')&&Number(document.querySelector('.sacred').dataset.loadingParts)===0&&document.querySelector('.scene').dataset.armillaryView==='portal'");
 const pvPerformance=await finishProbe('native-petavatthu-portal-click','interaction',{selectionId:'pv',durationMs:2500});
 assert.equal(pvPerformance.webglCanvas,true);assert.equal(pvPerformance.view,'portal');
 await assertPersistent(bookSerial,'Petavatthu portal and title shards');
 await motion(true);await physicalClick('.portal-return');
 await wait("document.querySelector('.scene').dataset.armillaryView==='cosmos'&&!document.querySelector('.portal-return')&&document.querySelector('.sacred').dataset.inspecting==='false'");
 await assertPersistent(bookSerial,'return from Petavatthu portal');
 await motion(false);
 await physicalClick('button.scene-label[data-label-id="node:galaxy:mnd"]',{holdMs:350,probe:{durationMs:2500,selectionId:'mnd'}});
 await wait("document.querySelector('[data-book-dossier=mnd] .book-heading-list li')&&Number(document.querySelector('.sacred').dataset.loadingParts)===0&&document.querySelector('.scene').dataset.armillaryView==='portal'");
 const mndPerformance=await finishProbe('native-mahaniddesa-portal-click','interaction',{selectionId:'mnd',durationMs:2500});
 assert.equal(mndPerformance.webglCanvas,true);assert.equal(mndPerformance.view,'portal');
 await assertPersistent(bookSerial,'Mahāniddesa portal and title shards');
 await motion(true);await physicalClick('.portal-return');
 await wait("document.querySelector('.scene').dataset.armillaryView==='cosmos'&&!document.querySelector('.portal-return')&&document.querySelector('.sacred').dataset.inspecting==='false'");
 await assertPersistent(bookSerial,'return from Mahāniddesa portal');
 console.log('Armillary macro/portal, top-left breadcrumb, actual Escape key PASS');
 await openMacro();
 const before=Number(await evaluate('document.querySelector(".scene").dataset.cameraDistance'));
 const macroConceptLabels=await evaluate('document.querySelectorAll("button.scene-label[data-emphasis=bridge]").length');
 await physicalClick('.camera-tools button:first-child');
 await wait('Number(document.querySelector(".scene").dataset.cameraDistance)<'+(before*.92));
 await wait('document.querySelector(".scene").dataset.zoomTier==="meso"');
 assert.ok(await evaluate('document.querySelectorAll("button.scene-label[data-emphasis=bridge],button.scene-label[data-emphasis=plain]").length')>macroConceptLabels);
 const closer=Number(await evaluate('document.querySelector(".scene").dataset.cameraDistance'));
 await command('Input.dispatchMouseEvent',{type:'mouseWheel',x:700,y:400,deltaX:0,deltaY:-320});
 await wait('Number(document.querySelector(".scene").dataset.cameraDistance)<'+(closer*.95));
 assert.ok(Number(await evaluate('document.querySelector(".scene").dataset.eligibleCanonical'))>=84);
 assert.ok((await labelState()).nonoverlap);console.log('physical plus and wheel zoom, additional labels PASS');
 const beforeMinus=Number(await evaluate('document.querySelector(".scene").dataset.cameraDistance'));
 await physicalClick('.camera-tools button:nth-child(2)');
 await wait('Number(document.querySelector(".scene").dataset.cameraDistance)>'+beforeMinus*1.10);
 console.log('physical minus zoom PASS');
 await openMacro();
 await physicalClick('.filter-launch');
 await wait('!document.querySelector("#heritage-filter-drawer").hidden');
 assert.equal(await evaluate('getComputedStyle(document.querySelector(".heritage-hud")).display'),'none');
 const ethicsSelector='.topic-pills[aria-label="'+t('en','topicFilters')+'"] button:nth-child(4)';
 await physicalClick(ethicsSelector);
 await wait('new URL(location.href).searchParams.get("topic")==="ethics"');
 await wait('Number(document.querySelector(".scene").dataset.luminousGalaxies)==='+canonicalCount);
 await physicalClick('#heritage-filter-drawer .filter-heading button');
 await wait('document.querySelectorAll("button.scene-label[data-emphasis=book]").length==='+canonicalCount);
 console.log('physical Filters ethics preserves all visible book titles and hides HUD PASS');
 await openMacro();
 // Find an actual visible on-curve sample not covered by a label or UI,
 // and verify that its physical click opens attestation evidence.
 const target=await evaluate('(()=>{const scene=document.querySelector(".scene");if(!scene)return null;return JSON.parse(scene.dataset.summaryHitTargets??"[]").find(p=>document.elementFromPoint(p.x,p.y)?.tagName==="CANVAS");})()');
 assert.ok(target);
 await command('Input.dispatchMouseEvent',{type:'mouseMoved',x:target.x,y:target.y});
 await wait('!document.querySelector(".summary-tooltip").hidden');
 const tip=await evaluate('(()=>{const e=document.querySelector(".summary-tooltip");return {id:e.dataset.summaryId,count:Number(e.dataset.summaryCount),text:e.textContent}})()');
 assert.ok(tip.id?.startsWith('attestation:')&&tip.count>0&&tip.text.includes(String(tip.count)));
 const [,book,concept]=tip.id.split(':');
 const expectedCount=new Set(verified.edges.filter(e=>e.status==='verified'&&(e.source_id===concept||e.target_id===concept)&&canonicalId(core.manifest.collections,bookOf(e.sutta_ref,core.manifest.collections))===book).map(e=>e.sutta_ref)).size;
 assert.equal(tip.count,expectedCount);
 await command('Input.dispatchMouseEvent',{type:'mousePressed',x:target.x,y:target.y,button:'left',buttons:1,clickCount:1});
 await command('Input.dispatchMouseEvent',{type:'mouseReleased',x:target.x,y:target.y,button:'left',buttons:0,clickCount:1});
 await wait('Boolean(document.querySelector("[data-attestation-summary]"))');
 const evidence=await evaluate('(()=>{const e=document.querySelector("[data-attestation-summary]");return {book:e.dataset.attestationSummary,concept:e.dataset.attestationConcept,count:Number(e.dataset.attestationCount)}})()');
 assert.deepEqual(evidence,{book,concept,count:expectedCount});
 console.log('physical curved filament, tooltip and exact corpus attestation count PASS',evidence);
 await command('Page.navigate',{url:new URL('?node=feeling&collection=ud&lang=en',base).href});
 await wait("Boolean(document.querySelector('[data-concept-explorer=feeling] [data-concept-group=outcomes] .concept-claim'))");
 await evaluate("document.querySelector('[data-concept-group=outcomes] .concept-claim-actions button').click()");
 await wait("document.querySelector('.concept-inline-receipt blockquote[lang=si]')?.textContent");
 assert.equal(await evaluate("document.querySelector('.concept-inline-receipt blockquote[lang=si]').textContent"),expected.evidence_quote_sinhala);
 assert.equal(await evaluate("document.querySelector('.concept-inline-receipt blockquote[lang=pi-Sinh]').textContent"),expected.evidence_quote_pali);
 for(const [width,height,mobile] of dimensions){
  await command('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile});await wait("window.innerWidth==="+width);
  for(const [language,htmlLang,index] of langs){
   await evaluate("document.querySelectorAll('.language-buttons button')["+index+"].click()");await wait("document.documentElement.lang==="+JSON.stringify(htmlLang));
   assert.equal(await evaluate("document.querySelector('.inspector-head h2').textContent"),t(language,'inspector'));if(language==='en')assert.deepEqual(await englishLeak(),[]);
   assert.equal(await evaluate("document.querySelector('.scene-label-hint').textContent"),t(language,'labelCrowding'));
   assert.equal(await evaluate("document.querySelector('.scene-label-hint').lang"),htmlLang);
   assert.equal(await evaluate("document.querySelector('.concept-inline-receipt .reading-pair').dataset.firstLanguage"),language==='sinhala'?'sinhala':'pali');
   assert.ok(await noOverflow());
  }
 }
 await evaluate("document.querySelector('.inspector-paper-toggle').click()");assert.equal(await evaluate("document.querySelector('#graph-inspector').dataset.readingTheme"),'parchment');
 assert.ok(await evaluate("getComputedStyle(document.querySelector('#graph-inspector')).backgroundImage.includes('rgb(251, 244, 229)')"));
 await wait("getComputedStyle(document.querySelector('.concept-claim')).backgroundColor==='rgb(252, 245, 230)'");
 assert.ok(await evaluate("[...document.querySelectorAll('.reader-editorial')].every(el=>![...el.childNodes].some(n=>n.nodeType===Node.TEXT_NODE&&n.textContent.trim()==='0'))"));

 await command('Page.navigate',{url:new URL('?journey=dependent-origination&lang=pi&collection=ud',base).href});await wait("Boolean(document.querySelector('.journey-panel .reading-timeline h3'))");
 assert.equal(await evaluate("document.querySelector('.journey-panel .reading-timeline h3').textContent"),localizedJourney(JOURNEYS[0],'pi').title);assert.ok(await noOverflow());
 for(const [language,htmlLang,index] of langs){await evaluate("document.querySelectorAll('.language-buttons button')["+index+"].click()");await wait("document.documentElement.lang==="+JSON.stringify(htmlLang));assert.equal(await evaluate("document.querySelector('.journey-panel .reading-timeline h3').textContent"),localizedJourney(JOURNEYS[0],language).title);assert.ok(await noOverflow());}
 await evaluate("document.querySelector('.menu-launch').click()");await wait("!document.querySelector('#heritage-menu-drawer').hidden");
 await evaluate("Array.from(document.querySelectorAll('.menu-tools button')).find(e=>e.textContent==="+JSON.stringify(t('pi','flyMenu'))+").click()");
 await wait("document.querySelector('[data-fly-ref]')?.dataset.flyRef==='ud1.1#s02'");

 await evaluate("document.querySelector('.filter-launch').click()");await wait("!document.querySelector('#heritage-filter-drawer').hidden");
 await evaluate("Array.from(document.querySelectorAll('.filter-drawer button')).find(e=>e.textContent==="+JSON.stringify(t('pi','relationCausal'))+").click()");await wait("document.querySelector('.sacred').dataset.relationFamily==='causal'&&Number(document.querySelector('.sacred').dataset.visibleVerifiedEdges)>0");
 assert.equal(await evaluate("document.querySelector('.sacred').dataset.visibleAttestations"),'0');
 assert.equal(await evaluate("document.querySelector('.filter-badge').textContent"),'2');
 assert.ok(await noOverflow());assert.deepEqual(errors,[]);assert.ok(requests>0);
 // Exercise the same relation family and book controls in the actual accessible SVG fallback.
 const fallbackDocumentToken='native-svg-'+Date.now();
 const noWebGL=await command('Page.addScriptToEvaluateOnNewDocument',{source:`globalThis.__tipitakaFallbackDocument=${JSON.stringify(fallbackDocumentToken)};const __canvasContext=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(kind,...args){if(['webgl','webgl2','experimental-webgl'].includes(kind))return null;return __canvasContext.call(this,kind,...args);};`});
 const fallbackExpected={documentToken:fallbackDocumentToken,collection:'ud',relation:'causal',lang:'en'};
 const readFallback=(dimensions={})=>waitForLabelSnapshot(()=>evaluate('('+readBrowserFallback.toString()+')('+JSON.stringify({...fallbackExpected,...dimensions})+')'),{description:'fresh, hydrated accessible SVG with verified causal edge paths'});
 await command('Page.navigate',{url:new URL('?collection=ud&relation=causal&lang=en',base).href});
 const svg=await readFallback();
 assert.equal(svg.visibleAttestations,'0');assert.ok(svg.paths>0);assert.ok(svg.semanticPaths>0);assert.ok(svg.choices>0);assert.ok(svg.visibleVerifiedEdges>0);assert.ok(await noOverflow());assert.deepEqual(await englishLeak(),[]);
 // Select an unobscured point on a real verified SVG semantic edge, never
 // on a summary filament. CDP dispatches actual mouse actions, not .click().
 await command('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false});
 // Emulation changes the actual CSS viewport asynchronously, especially when
 // returning from portrait. Do not use a hit coordinate sampled during reflow.
 const resizedSvg=await readFallback({width:1440,height:900});assert.ok(resizedSvg.semanticPaths>0);assert.equal(resizedSvg.visibleAttestations,'0');
 const targetPoint=`(()=>{for(const path of document.querySelectorAll('.semantic-svg-hit[data-edge-id]')){
   for(const fraction of [.35,.5,.65,.2,.8]){const p=path.getPointAtLength(path.getTotalLength()*fraction),point=new DOMPoint(p.x,p.y).matrixTransform(path.getScreenCTM()),x=Math.round(point.x),y=Math.round(point.y);
     if(document.elementFromPoint(x,y)===path)return {x,y,id:path.dataset.edgeId,ref:JSON.parse(path.dataset.edgeId)[3]};}
 }return null;})()`;
 let hit=null,stable=0,prior=null;
 // Three consecutive stable rendered hit samples before issuing a real click.
 for(let attempt=0;attempt<30;attempt++){
   const sample=await evaluate(targetPoint);
   stable=sample&&prior&&sample.id===prior.id&&sample.x===prior.x&&sample.y===prior.y?stable+1:0;
   prior=sample;if(stable>=2){hit=sample;break;}await new Promise(r=>setTimeout(r,100));
 }
 assert.ok(hit,'at least one SVG semantic link must have a stable physically clickable point');
 await command('Input.dispatchMouseEvent',{type:'mouseMoved',x:hit.x,y:hit.y});
 await new Promise(r=>setTimeout(r,150));
 assert.equal(await evaluate(`document.elementFromPoint(${hit.x},${hit.y})?.dataset.edgeId`),hit.id,'hovered hit point must still belong to the exact verified edge before a physical click');
 await command('Input.dispatchMouseEvent',{type:'mousePressed',x:hit.x,y:hit.y,button:'left',clickCount:1});
 await startProbe({durationMs:1800,selectionId:hit.id,selector:'.semantic-svg-hit[data-edge-id]'});
 await command('Input.dispatchMouseEvent',{type:'mouseReleased',x:hit.x,y:hit.y,button:'left',clickCount:1});
 await wait("document.querySelector('#graph-inspector')?.dataset.selectionId==="+JSON.stringify(hit.id));
 await wait("document.querySelector('[data-receipt-ref]')?.dataset.receiptRef==="+JSON.stringify(hit.ref));
 assert.ok(await evaluate("document.querySelector('.inspector-edge-name')?.textContent"));
 await wait("document.querySelector('#graph-inspector')?.dataset.selectionFrameCallbackMs");
 const timing=await evaluate("(()=>{const d=document.querySelector('#graph-inspector').dataset;return {commitMs:Number(d.selectionCommitMs),frameCallbackMs:Number(d.selectionFrameCallbackMs)}})()");
 assert.ok(Number.isFinite(timing.commitMs)&&timing.commitMs>=0&&Number.isFinite(timing.frameCallbackMs));
 console.log('SVG verified edge click latency (React commit and next requestAnimationFrame callback, not paint/FPS)',{...timing,ref:hit.ref});
 const svgPerformance=await finishProbe('native-svg-semantic-edge-click','interaction',{selectionId:hit.id,durationMs:1800});
 assert.equal(svgPerformance.webglCanvas,false);
 await command('Page.removeScriptToEvaluateOnNewDocument',{identifier:noWebGL.identifier});

 console.log(JSON.stringify({dimensions:records,strictLocale:true,exactBilingual:true,parchment:true,journey:true,relationFilter:true,zeroOverflow:true,zeroLabelOverlap:true,flyMenu:true,accessibleSvgFallback:true,fixtureRequests:requests,performance:{metric:'requestAnimationFrame callback cadence; not GPU paint FPS',regressionBounds:REGRESSION_BOUNDS,records:performanceRecords}}));
}finally{socket.close();}
