import test from 'node:test';
import assert from 'node:assert/strict';
import {summarizeFrameProbe,assertFrameRegression,assertClickRegression,summarizeLongTasks,assertClickLongTasks,REGRESSION_BOUNDS} from './browser-frame-metrics.mjs';
const sample=intervals=>({intervals,elapsedMs:1800,firstCallbackMs:12,visibilityStart:'visible',visibilityEnd:'visible'});
test('reports median/p95 and slow callback counts without promising 60fps',()=>{
 const s=summarizeFrameProbe(sample([15,16,16,16,17,18,21,35,52,110]));
 assert.equal(s.medianMs,17.5);assert.equal(s.p95Ms,110);assert.equal(s.maxMs,110);
 assert.equal(s.framesOver20ms,4);assert.equal(s.slowFramesOver33ms,3);assert.equal(s.framesOver50ms,2);assert.equal(s.framesOver100ms,1);
 assert.notEqual(s.averageCallbackHz,60);assert.doesNotThrow(()=>assertFrameRegression(s,'idle'));
});
test('rejects starvation, background-tab samples and invalid durations',()=>{
 assert.throws(()=>assertFrameRegression(summarizeFrameProbe(sample([400,450,500])),'idle'),/starvation/);
 const bad=summarizeFrameProbe(sample(Array(12).fill(REGRESSION_BOUNDS.idle.medianMs+1)));
 assert.throws(()=>assertFrameRegression(bad,'idle'),/medianMs/);
 assert.throws(()=>summarizeFrameProbe({...sample([16]),visibilityEnd:'hidden'}),/foreground/);
 assert.throws(()=>summarizeFrameProbe(sample([16,0,Infinity])),/finite positive/);
});
test('trusted click receipt timing is separate from frame cadence and fails stale/invalid observations',()=>{
 const click={id:'tanha',trusted:true,commitMs:16,frameCallbackMs:42,eventToCommitObservedMs:20,eventToFrameObservedMs:46};
 assert.doesNotThrow(()=>assertClickRegression(click,'tanha'));
 assert.throws(()=>assertClickRegression(click,'wrong'),/wrong selected identity/);
 assert.throws(()=>assertClickRegression({...click,trusted:false},'tanha'),/native trusted/);
 assert.throws(()=>assertClickRegression({...click,eventToFrameObservedMs:2100},'tanha'),/regression/);
 assert.throws(()=>assertClickRegression({...click,frameCallbackMs:5},'tanha'),/preceded/);
});

import vm from 'node:vm';
import {startBrowserFrameProbe} from './browser-frame-metrics.mjs';
test('serialized browser probe ignores stale DOM/untrusted click and records fresh native event commit and frame callback',()=>{
 let now=0,seq=0,observer=null,observedElement=null,disconnected=false;
 const callbacks=new Map(),listeners=new Map();
 const element={dataset:{selectionId:'tanha',selectionCommitMs:'99',selectionFrameCallbackMs:'100'}};
 const doc={visibilityState:'visible',getElementById:id=>id==='graph-inspector'?element:null,addEventListener:(name,fn)=>listeners.set(name,fn),removeEventListener:(name,fn)=>{if(listeners.get(name)===fn)listeners.delete(name);}};
 class Observer{
   constructor(fn){observer=fn;}
   observe(el){observedElement=el;}
   disconnect(){disconnected=true;}
 }
 const window={};
 const context=vm.createContext({window,document:doc,performance:{now:()=>now},requestAnimationFrame:fn=>{const id=++seq;callbacks.set(id,fn);return id;},cancelAnimationFrame:id=>callbacks.delete(id),MutationObserver:Observer});
 const run=vm.runInContext('('+startBrowserFrameProbe.toString()+')',context);
 assert.equal(run({durationMs:64,selectionId:'tanha',selector:'.concept'}),true);
 assert.equal(observedElement,element);
 observer([{attributeName:'data-selection-id'}]); // stale previous selection
 assert.equal(window.__tipitakaFrameProbe.click,null);
 now=2;listeners.get('click')({isTrusted:false,target:{closest:()=>true},timeStamp:1});
 now=3;listeners.get('click')({isTrusted:true,target:{closest:()=>false},timeStamp:2});
 assert.equal(window.__tipitakaFrameProbe.click,null);
 now=4;listeners.get('click')({isTrusted:true,target:{closest:()=>true},timeStamp:3});
 delete element.dataset.selectionFrameCallbackMs;element.dataset.selectionCommitMs='4';
 now=8;observer([{attributeName:'data-selection-id'},{attributeName:'data-selection-commit-ms'}]);
 assert.equal(window.__tipitakaFrameProbe.click.eventToCommitObservedMs,5);
 element.dataset.selectionFrameCallbackMs='11';
 now=16;observer([{attributeName:'data-selection-frame-callback-ms'}]);
 assert.equal(window.__tipitakaFrameProbe.click.eventToFrameObservedMs,13);
 assert.equal(window.__tipitakaFrameProbe.click.frameCallbackMs,11);assert.equal(disconnected,true);
 for(const elapsed of [16,32,48,64]){
   now=elapsed;const [key,fn]=callbacks.entries().next().value;callbacks.delete(key);fn(now);
 }
 const probe=window.__tipitakaFrameProbe;assert.equal(probe.done,true);
 assert.deepEqual(Array.from(probe.result.intervals),[16,16,16]);assert.equal(probe.result.firstCallbackMs,16);
 assert.equal(listeners.size,0);assert.equal(callbacks.size,0);assertClickRegression(probe.click,'tanha');
});

import {readBrowserLabels,waitForLabelSnapshot} from './browser-label-snapshot.mjs';
const labelFixture=()=>{
 const els=[{lang:'en',dataset:{emphasis:'bridge',labelId:'node:tanha'},getBoundingClientRect:()=>({left:10,top:10,right:40,bottom:30})}];
 const layer={dataset:{layoutWidth:'390',layoutHeight:'844',layoutLocale:'en'},getBoundingClientRect:()=>({width:390,height:844}),querySelectorAll:()=>els};
 const env={document:{querySelector:()=>layer},innerWidth:390,innerHeight:844};
 return {els,layer,env};
};
test('atomic label readiness refuses empty, stale viewport, stale dimensions and wrong locale',async()=>{
 const {els,layer,env}=labelFixture(),want={width:390,lang:'en'},label=els[0];
 assert.equal(readBrowserLabels(want,env).count,1);
 env.innerWidth=1440;assert.equal(readBrowserLabels(want,env),null);env.innerWidth=390;
 layer.dataset.layoutHeight='900';assert.equal(readBrowserLabels(want,env),null);layer.dataset.layoutHeight='844';
 layer.dataset.layoutLocale='si';assert.equal(readBrowserLabels(want,env),null);layer.dataset.layoutLocale='en';
 label.lang='si';assert.equal(readBrowserLabels(want,env),null);label.lang='en';
 // Simulate a resize/remount between a former ready check and subsequent CDP read.
 els.pop();delete layer.dataset.layoutWidth;
 assert.equal(readBrowserLabels(want,env),null);
 await assert.rejects(waitForLabelSnapshot(()=>readBrowserLabels(want,env),{attempts:3,pause:async()=>{}}),/Timed out/);
 const result=await waitForLabelSnapshot(()=>readBrowserLabels(want,env),{attempts:3,pause:async()=>{els.push(label);layer.dataset.layoutWidth='390';}});
 assert.equal(result.count,1);assert.equal(result.nonoverlap,true);
});
test('ready but incorrect actual layout is returned immediately, never hidden by polling',async()=>{
 const {els,env}=labelFixture(),want={width:390,lang:'en'};
 els.push({lang:'en',dataset:{emphasis:'book',labelId:'book'},getBoundingClientRect:()=>({left:20,top:15,right:410,bottom:32})});
 let reads=0;
 const result=await waitForLabelSnapshot(()=>{reads++;return readBrowserLabels(want,env);},{pause:()=>{throw Error('incorrect geometry must not trigger polling');}});
 assert.equal(reads,1);assert.equal(result.count,2);assert.equal(result.nonoverlap,false);assert.equal(result.inBounds,false);assert.deepEqual(result.offenders.map(x=>x.id),['book']);
});

import {readBrowserFallback} from './browser-label-snapshot.mjs';
const fallbackFixture=()=>{
 const counts={'svg path':4,'svg path.semantic-svg-hit[data-edge-id]':2,'.galaxy-fallback-choices button':3};
 const fallback={querySelectorAll:sel=>Array(counts[sel]??0)};
 const sacred={dataset:{labelLanguage:'en',relationFamily:'causal',viewMode:'galaxy',inspecting:'false',loadingParts:'0',visibleVerifiedEdges:'2',visibleAttestations:'0'}};
 const filter={value:'ud'},doc={readyState:'complete',documentElement:{lang:'en'},querySelector:sel=>({'.sacred':sacred,'.collection-filter select':filter,'.galaxy-fallback':fallback}[sel]??null)};
 const env={document:doc,location:{search:'?collection=ud&relation=causal&lang=en'},innerWidth:1440,innerHeight:900,__tipitakaFallbackDocument:'fresh'};
 const expected={documentToken:'fresh',collection:'ud',relation:'causal',lang:'en',width:1440,height:900};
 return {counts,sacred,filter,doc,env,expected};
};
test('SVG readiness rejects prior document, wrong route/locale/selection, pending hydration and stale viewport',()=>{
 const {sacred,filter,doc,env,expected}=fallbackFixture();
 assert.equal(readBrowserFallback(expected,env).semanticPaths,2);
 env.__tipitakaFallbackDocument='old';assert.equal(readBrowserFallback(expected,env),null);env.__tipitakaFallbackDocument='fresh';
 env.location.search='?collection=ud&relation=causal&lang=en&node=tanha';assert.equal(readBrowserFallback(expected,env),null);env.location.search='?collection=ud&relation=causal&lang=en';
 doc.documentElement.lang='si';assert.equal(readBrowserFallback(expected,env),null);doc.documentElement.lang='en';
 filter.value='dhp';assert.equal(readBrowserFallback(expected,env),null);filter.value='ud';
 sacred.dataset.loadingParts='1';assert.equal(readBrowserFallback(expected,env),null);sacred.dataset.loadingParts='0';
 sacred.dataset.inspecting='true';assert.equal(readBrowserFallback(expected,env),null);sacred.dataset.inspecting='false';
 env.innerHeight=844;assert.equal(readBrowserFallback(expected,env),null);
});
test('persistent missing verified SVG path or choice fails bounded readiness; wrong attestation count is never retried',async()=>{
 const {counts,sacred,env,expected}=fallbackFixture();
 for(const selector of ['svg path','svg path.semantic-svg-hit[data-edge-id]','.galaxy-fallback-choices button']){
  const prior=counts[selector];counts[selector]=0;
  await assert.rejects(waitForLabelSnapshot(()=>readBrowserFallback(expected,env),{attempts:3,pause:async()=>{},description:'fresh accessible SVG'}),/Timed out waiting for fresh accessible SVG/);
  counts[selector]=prior;
 }
 sacred.dataset.visibleAttestations='1';
 let reads=0;const ready=await waitForLabelSnapshot(()=>{reads++;return readBrowserFallback(expected,env);},{pause:()=>{throw Error('bad visible count must not be retried');}});
 assert.equal(reads,1);assert.equal(ready.visibleAttestations,'1');assert.equal(ready.semanticPaths,2);
});

test('native long-task gate includes tasks overlapping the click and refuses a 201ms task',()=>{
 const a=summarizeLongTasks([{startTime:0,duration:80},{startTime:100,duration:120},{startTime:250,duration:199}],180);
 assert.deepEqual(a,{count:2,maxMs:199,over200ms:0});assert.doesNotThrow(()=>assertClickLongTasks(a,'tanha'));
 assert.throws(()=>assertClickLongTasks(summarizeLongTasks([{startTime:100,duration:201}],180),'dhp'),/exceeded 200ms/);
 assert.throws(()=>assertClickLongTasks(null,'jat'),/missing native/);
});
