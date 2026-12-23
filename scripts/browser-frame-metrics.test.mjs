import test from 'node:test';
import assert from 'node:assert/strict';
import {summarizeFrameProbe,assertFrameRegression,assertClickRegression,REGRESSION_BOUNDS} from './browser-frame-metrics.mjs';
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
