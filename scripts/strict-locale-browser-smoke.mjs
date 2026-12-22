import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {t,localizedJourney} from '../web/src/i18n.mjs';
import {JOURNEYS} from '../web/src/journeys.mjs';
const root=new URL('../',import.meta.url);
const base=process.env.TIPITAKA_URL??'http://127.0.0.1:4317/';
const debug=process.env.TIPITAKA_CDP??'http://127.0.0.1:9317/';
const pin=JSON.parse(await readFile(new URL('packs/source.json',root))).pin;
const pack=JSON.parse(await readFile(new URL('packs/ud.json',root)));
const fixture=await readFile(new URL('data/raw/kn-ud.json',root));assert.equal(createHash('sha256').update(fixture).digest('hex'),pack.source.sha256);
const core=JSON.parse(await readFile(new URL('web/dist/data/core_graph.json',root))),counts=core.collection_counts;
const canonicalCount=new Set(Object.entries(core.manifest.collections).map(([id,c])=>c.canonical_book??id)).size;
const expected=JSON.parse(await readFile(new URL('graph/verified_graph.json',root))).edges.find(e=>e.source_id==='feeling'&&e.target_id==='tanha'&&e.sutta_ref==='ud1.1#s02'&&e.status==='verified');assert.ok(expected);
const tabs=await(await fetch(new URL('json',debug))).json();const socket=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);await new Promise(r=>socket.addEventListener('open',r,{once:true}));let seq=0;
function command(method,params={}){return new Promise((resolve,reject)=>{const id=++seq,listen=e=>{const p=JSON.parse(e.data);if(p.id!==id)return;socket.removeEventListener('message',listen);p.error?reject(Error(p.error.message)):resolve(p.result);};socket.addEventListener('message',listen);socket.send(JSON.stringify({id,method,params}));});}
async function evaluate(expression){const r=await command('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.text);return r.result.value;}
async function wait(p){for(let i=0;i<180;i++){if(await evaluate(p))return;await new Promise(r=>setTimeout(r,180));}throw Error('Timed out: '+p);}
const prefix='https://raw.githubusercontent.com/pathnirvana/tipitaka.lk/'+pin+'/public/static/text/';let requests=0,errors=[];
socket.addEventListener('message',async e=>{const m=JSON.parse(e.data);if(m.method!=='Fetch.requestPaused')return;const q=m.params;try{if(q.request.url===prefix+'kn-ud.json'&&q.request.method==='GET'){requests++;await command('Fetch.fulfillRequest',{requestId:q.requestId,responseCode:200,responseHeaders:[{name:'content-type',value:'application/json'},{name:'access-control-allow-origin',value:'*'}],body:fixture.toString('base64')});}else await command('Fetch.continueRequest',{requestId:q.requestId});}catch(e){errors.push(String(e));}});
await command('Page.enable');await command('Fetch.enable',{patterns:[{urlPattern:prefix+'*'}]});await command('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
const noOverflow=()=>evaluate("document.documentElement.scrollWidth<=document.documentElement.clientWidth+1 && [...document.querySelectorAll('.inspector-scroll,.filter-drawer:not([hidden])')].every(e=>e.scrollWidth<=e.clientWidth+1)");
const englishLeak=()=>evaluate(`(()=>{const excluded='.language-buttons,blockquote[lang=si],blockquote[lang="pi-Sinh"],.inspector-secondary-names';const visible=e=>e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden';const found=[];const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);for(let n=w.nextNode();n;n=w.nextNode()){const e=n.parentElement;if(e&&!e.closest(excluded)&&visible(e)&&/\\p{Script=Sinhala}/u.test(n.nodeValue))found.push(n.nodeValue.trim());}for(const e of document.querySelectorAll('[aria-label],[placeholder],[title],select option,select optgroup')){if(e.closest(excluded)||(!visible(e)&&!visible(e.closest('select')??e)))continue;for(const str of [e.getAttribute('aria-label'),e.getAttribute('placeholder'),e.getAttribute('title'),e.tagName==='OPTION'||e.tagName==='OPTGROUP'?e.label:null])if(str&&/\\p{Script=Sinhala}/u.test(str))found.push(str);}return found.slice(0,20)})()`);
const labelState=()=>evaluate(`(()=>{const els=[...document.querySelectorAll('.scene-label-layer .scene-label')];const boxes=els.map(e=>e.getBoundingClientRect());return {count:els.length,book:els.filter(e=>e.dataset.emphasis==='book').length,bridge:els.filter(e=>e.dataset.emphasis==='bridge').length,langs:[...new Set(els.map(e=>e.lang))],inBounds:boxes.every(b=>b.left>=0&&b.top>=0&&b.right<=innerWidth&&b.bottom<=innerHeight),offenders:boxes.flatMap((b,i)=>b.left<0||b.top<0||b.right>innerWidth||b.bottom>innerHeight?[{id:els[i].dataset.labelId,left:b.left,top:b.top,right:b.right,bottom:b.bottom}]:[]),viewport:[innerWidth,innerHeight],nonoverlap:!boxes.some((a,i)=>boxes.slice(i+1).some(b=>a.left<b.right-1&&a.right>b.left+1&&a.top<b.bottom-1&&a.bottom>b.top+1))}})()`);
// Wait for the *rendered* coordinate system and active language, not merely
// viewport emulation/React state. Strict actual DOM bounds are asserted below.
const settledLayout=lang=>`(()=>{const layer=document.querySelector('.scene-label-layer');if(!layer)return false;const rect=layer.getBoundingClientRect(),d=layer.dataset,els=[...layer.querySelectorAll('.scene-label')];return Number(d.layoutWidth)===Math.floor(rect.width)&&Number(d.layoutHeight)===Math.floor(rect.height)&&d.layoutLocale===${JSON.stringify(lang)}&&els.length>0&&els.every(e=>e.lang===${JSON.stringify(lang)})})()`;
const dimensions=[[1440,900,false],[1920,1080,false],[390,844,true]];
const langs=[['en','en',0],['sinhala','si',1],['pali','pi-Sinh',2]];
const records=[];
try{
 await command('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false});
 await command('Page.navigate',{url:base});await wait("document.querySelector('.scene canvas')&&Number(document.querySelector('.scene')?.dataset.cameraElevation)>=35&&Number(document.querySelector('.scene')?.dataset.cameraElevation)<=40&&document.querySelectorAll('.scene-label-layer .scene-label').length>=3");
 assert.equal(await evaluate("document.documentElement.lang"),'en');
 assert.ok(Number(await evaluate("document.querySelector('.sacred').dataset.visibleAttestations"))>0);
 assert.ok(Number(await evaluate("document.querySelector('.sacred').dataset.visibleAttestations"))<=2*canonicalCount);
 await wait("Number(document.querySelector('.scene').dataset.luminousGalaxies)==="+canonicalCount);
 for(const [width,height,mobile] of dimensions){
  await command('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile});await wait("window.innerWidth==="+width);
  for(const [language,htmlLang,index] of langs){
   await evaluate("document.querySelectorAll('.language-buttons button')["+index+"].click()");await wait("document.documentElement.lang==="+JSON.stringify(htmlLang));
   await wait(settledLayout(htmlLang));
   assert.equal(await evaluate("document.querySelector('.site-id h1').textContent"),t(language,'siteTitle'));
   assert.equal(await evaluate("document.querySelector('.command-launch input').placeholder"),t(language,'commandPlaceholder'));if(language==='en')assert.deepEqual(await englishLeak(),[]);
   const lab=await labelState();assert.ok(lab.count>0);assert.ok(lab.nonoverlap);assert.ok(lab.inBounds,JSON.stringify({width,language,viewport:lab.viewport,offenders:lab.offenders}));assert.deepEqual(lab.langs,[htmlLang]);assert.ok(lab.bridge<=(mobile?4:10));
   await evaluate("document.querySelector('.filter-launch').click()");await wait("!document.querySelector('#heritage-filter-drawer').hidden");
   assert.equal(await evaluate("document.querySelector('.filter-heading h2').textContent"),t(language,'filterDrawer'));
   assert.ok(await evaluate("document.querySelector('.collection-filter optgroup').label.length>0"));
   assert.ok((await evaluate("document.querySelector('.collection-filter option[value=ud]').textContent")).includes(t(language,'verifiedLinks',{count:counts.ud.edges.toLocaleString('en-GB')})));if(language==='en')assert.deepEqual(await englishLeak(),[]);
   await evaluate("document.querySelector('.filter-heading button').click()");await evaluate("document.querySelector('.menu-launch').click()");await wait("!document.querySelector('#heritage-menu-drawer').hidden");
   assert.equal(await evaluate("document.querySelector('#heritage-menu-heading').textContent"),t(language,'menu'));
   assert.equal(await evaluate("document.querySelector('.journey-list button').textContent"),localizedJourney(JOURNEYS[0],language).title);if(language==='en')assert.deepEqual(await englishLeak(),[]);
   assert.ok(await noOverflow(),width+' '+language);
   await evaluate("document.querySelector('#heritage-menu-drawer .filter-heading button').click()");
   records.push({width,language,labels:lab.count,bookLabels:lab.book,bridgeLabels:lab.bridge});
  }
 }
 await command('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false});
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
 const noWebGL=await command('Page.addScriptToEvaluateOnNewDocument',{source:`const __canvasContext=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(kind,...args){if(['webgl','webgl2','experimental-webgl'].includes(kind))return null;return __canvasContext.call(this,kind,...args);};`});
 await command('Page.navigate',{url:new URL('?collection=ud&relation=causal&lang=en',base).href});await wait("document.querySelector('.galaxy-fallback svg')&&Number(document.querySelector('.sacred').dataset.visibleVerifiedEdges)>0");
 assert.equal(await evaluate("document.querySelector('.sacred').dataset.visibleAttestations"),'0');assert.ok(await evaluate("document.querySelector('.galaxy-fallback svg path')!==null"));assert.ok(await evaluate("document.querySelector('.galaxy-fallback-choices button')!==null"));assert.ok(await noOverflow());assert.deepEqual(await englishLeak(),[]);
 await command('Page.removeScriptToEvaluateOnNewDocument',{identifier:noWebGL.identifier});

 console.log(JSON.stringify({dimensions:records,strictLocale:true,exactBilingual:true,parchment:true,journey:true,relationFilter:true,zeroOverflow:true,zeroLabelOverlap:true,flyMenu:true,accessibleSvgFallback:true,fixtureRequests:requests}));
}finally{socket.close();}
