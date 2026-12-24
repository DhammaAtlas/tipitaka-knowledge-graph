import assert from 'node:assert/strict';

// The aspirational design cadence is one callback every 16.7ms. The gates
// below are deliberately looser catastrophic-regression bounds for CI's
// software-rendered Chromium, not a universal 60fps guarantee.
export const FRAME_TARGET_MS=1000/60;
export const REGRESSION_BOUNDS=Object.freeze({
 idle:Object.freeze({minIntervals:8,medianMs:180,p95Ms:500,maxMs:1800,firstCallbackMs:1000}),
 interaction:Object.freeze({minIntervals:6,medianMs:240,p95Ms:800,maxMs:2500,firstCallbackMs:1800}),
 // Physical browser input to React DOM commit and the following RAF callback,
 // not paint time; tolerate an occasional busy software-rendered CI runner.
 click:Object.freeze({commitMs:500,frameCallbackMs:1500,eventToCommitObservedMs:1000,eventToFrameObservedMs:2000}),
});

export function summarizeFrameProbe(raw){
 const {intervals,elapsedMs,firstCallbackMs,visibilityStart,visibilityEnd}=raw;
 assert.ok(Array.isArray(intervals)&&intervals.length>0,'RAF interval samples required');
 assert.ok(intervals.every(ms=>Number.isFinite(ms)&&ms>0),'RAF intervals must be finite positive durations');
 assert.ok(Number.isFinite(elapsedMs)&&elapsedMs>0&&Number.isFinite(firstCallbackMs)&&firstCallbackMs>=0,'invalid probe duration');
 assert.equal(visibilityStart,'visible','sample must start in a foreground tab');
 assert.equal(visibilityEnd,'visible','sample must finish in a foreground tab');
 const sorted=[...intervals].sort((a,b)=>a-b),n=sorted.length;
 const percentile=p=>sorted[Math.max(0,Math.ceil(n*p)-1)];
 const median=n%2?sorted[(n-1)/2]:(sorted[n/2-1]+sorted[n/2])/2;
 const ms=intervals.reduce((sum,x)=>sum+x,0);
 const rounded=x=>Number(x.toFixed(2));
 return {
   intervals:n,elapsedMs:rounded(elapsedMs),firstCallbackMs:rounded(firstCallbackMs),
   medianMs:rounded(median),p95Ms:rounded(percentile(.95)),maxMs:rounded(sorted[n-1]),
   averageCallbackHz:rounded(1000*n/ms),
   framesOver20ms:intervals.filter(x=>x>20).length,
   slowFramesOver33ms:intervals.filter(x=>x>1000/30).length,
   framesOver50ms:intervals.filter(x=>x>50).length,
   framesOver100ms:intervals.filter(x=>x>100).length,
   targetMs:rounded(FRAME_TARGET_MS),
 };
}
export function assertFrameRegression(summary,phase){
 const bound=REGRESSION_BOUNDS[phase];
 assert.ok(bound,'unknown phase');
 assert.ok(summary.intervals>=bound.minIntervals,phase+' frame callback starvation: '+JSON.stringify(summary));
 for(const field of ['medianMs','p95Ms','maxMs','firstCallbackMs']){
   assert.ok(summary[field]<=bound[field],phase+' '+field+' regression: '+JSON.stringify({observed:summary[field],bound:bound[field]}));
 }
}
export function summarizeLongTasks(tasks,clickedAt=null){
 assert.ok(Array.isArray(tasks),'Chromium long-task observer samples required');
 const relevant=tasks.filter(x=>clickedAt===null||x.startTime+x.duration>=clickedAt);
 assert.ok(relevant.every(x=>Number.isFinite(x.startTime)&&Number.isFinite(x.duration)&&x.duration>=50),'invalid Long Task');
 return {count:relevant.length,maxMs:relevant.reduce((n,x)=>Math.max(n,x.duration),0),over200ms:relevant.filter(x=>x.duration>200).length};
}
export function assertClickLongTasks(tasks,id){
 assert.ok(tasks&&Number.isFinite(tasks.maxMs),'missing native click Long Tasks for '+id);
 assert.equal(tasks.over200ms,0,'native click/hydration Long Task exceeded 200ms: '+id+' '+JSON.stringify(tasks));
}

export function assertClickRegression(click,id){
 assert.equal(click.id,id,'observed the wrong selected identity');
 assert.equal(click.trusted,true,'only native trusted pointer clicks qualify');
 for(const field of ['commitMs','frameCallbackMs','eventToCommitObservedMs','eventToFrameObservedMs']){
   assert.ok(Number.isFinite(click[field])&&click[field]>=0,'missing click timing '+field);
   assert.ok(click[field]<=REGRESSION_BOUNDS.click[field],'click '+field+' regression: '+JSON.stringify(click));
 }
 // Exact handler instrumentation; observer times are upper bounds including
 // native event dispatch and MutationObserver delivery. Do not call it paint.
 assert.ok(click.frameCallbackMs>=click.commitMs,'callback preceded React DOM commit');
 assert.ok(click.eventToFrameObservedMs>=click.eventToCommitObservedMs,'observed callback preceded commit');
}

// Serialized into the tested browser by CDP. No application changes or
// instrumentation shipped to the production UI. One probe per page at a time.
export function startBrowserFrameProbe({durationMs=1800,selectionId=null,selector=null}={}){
 if(window.__tipitakaFrameProbe?.cleanup)window.__tipitakaFrameProbe.cleanup();
 const startAt=performance.now(),intervals=[],visibilityStart=document.visibilityState;
 let previous=null,firstCallbackMs=null,raf=0,observer=null,listener=null,done=false,clickedAt=null,click=null,readyToRead=false,hiddenDuringProbe=false;
 const longTasks=[],longTaskSupported=typeof PerformanceObserver!=='undefined'&&PerformanceObserver.supportedEntryTypes?.includes('longtask');
 const collect=entries=>{for(const entry of entries)longTasks.push({startTime:entry.startTime,duration:entry.duration});};
 const longObserver=longTaskSupported?new PerformanceObserver(list=>collect(list.getEntries())):null;
 longObserver?.observe({type:'longtask',buffered:false});
 const probe={done:false,result:null,click:null,longTaskSupported,longTasks,clickedAt:null};
 const visibilityChanged=()=>{if(document.visibilityState!=='visible')hiddenDuringProbe=true;};
 document.addEventListener('visibilitychange',visibilityChanged);
 function flushLongTasks(){if(longObserver){collect(longObserver.takeRecords());longObserver.disconnect();}}
 function cleanup(stopLongObserver=true){
   cancelAnimationFrame(raf);observer?.disconnect(); if(stopLongObserver)flushLongTasks();
   if(listener)document.removeEventListener('click',listener,true);
   document.removeEventListener('visibilitychange',visibilityChanged);
 }
 probe.cleanup=cleanup;probe.flushLongTasks=flushLongTasks;window.__tipitakaFrameProbe=probe;
 if(selectionId!==null){
   const el=document.getElementById('graph-inspector');
   if(!el)throw Error('Inspector instrumentation absent');
   listener=e=>{
     if(clickedAt!==null||!e.isTrusted||selector&&!e.target.closest?.(selector))return;
     // Browser's event timestamp measures native click dispatch. Bound it
     // defensively to the monotonic clock for older Chromium configurations.
     const now=performance.now();
     clickedAt=Number.isFinite(e.timeStamp)&&e.timeStamp>=startAt&&e.timeStamp<=now?e.timeStamp:now;
     click={id:selectionId,trusted:true,inputDispatchMs:now-clickedAt};probe.click=click;probe.clickedAt=clickedAt;
   };
   document.addEventListener('click',listener,true);
   observer=new MutationObserver(mutations=>{
     if(clickedAt===null||el.dataset.selectionId!==selectionId)return;
     const now=performance.now(),commit=el.dataset.selectionCommitMs,frame=el.dataset.selectionFrameCallbackMs;
     // A fresh selection-id/commit mutation is required, even when reselecting
     // the same identity; stale pre-click DOM data cannot satisfy this probe.
     if(!readyToRead&&mutations.some(m=>m.attributeName==='data-selection-id'||m.attributeName==='data-selection-commit-ms')&&commit!==undefined){
       readyToRead=true;click.commitMs=Number(commit);click.eventToCommitObservedMs=now-clickedAt;
     }
     if(readyToRead&&frame!==undefined&&mutations.some(m=>m.attributeName==='data-selection-frame-callback-ms')){
       click.frameCallbackMs=Number(frame);click.eventToFrameObservedMs=now-clickedAt;
       probe.click=click;observer.disconnect();
       if(done)cleanup(false);
     }
   });
   observer.observe(el,{attributes:true,attributeFilter:['data-selection-id','data-selection-commit-ms','data-selection-frame-callback-ms']});
 }
 function sample(timestamp){
   if(firstCallbackMs===null)firstCallbackMs=Math.max(0,performance.now()-startAt);
   if(previous!==null&&timestamp>previous)intervals.push(timestamp-previous);
   previous=timestamp;
   if(performance.now()-startAt<durationMs){raf=requestAnimationFrame(sample);return;}
   done=true;probe.done=true;probe.result={intervals,firstCallbackMs,elapsedMs:performance.now()-startAt,visibilityStart,visibilityEnd:hiddenDuringProbe?'hidden':document.visibilityState};
   if(selectionId===null||click?.frameCallbackMs!==undefined)cleanup(false);
 }
 raf=requestAnimationFrame(sample);
 return true;
}
