// A small speculative buffer, separate from the graph's committed partitions.
// Only demand loads publish graph state, even after a successful hover prefetch.
export function createInteractionCache({limit=12,maxSpeculative=2}={}){
 const ready=new Map(),pending=new Map();
 let speculative=0;
 const get=(key,load,{prefetch=false}={})=>{
   if(ready.has(key)){const value=ready.get(key);ready.delete(key);ready.set(key,value);return Promise.resolve(value);}
   if(pending.has(key))return pending.get(key);
   if(prefetch&&speculative>=maxSpeculative)return Promise.resolve(undefined);
   if(prefetch)speculative++;
   const promise=Promise.resolve().then(load).then(value=>{
     ready.set(key,value);while(ready.size>limit)ready.delete(ready.keys().next().value);
     return value;
   }).finally(()=>{pending.delete(key);if(prefetch)speculative--;});
   pending.set(key,promise);
   return promise;
 };
 return {get,size:()=>ready.size,inflight:()=>pending.size};
}

// One dwell timer across mouse, keyboard and renderer hit targets; changing
// target or leaving the surface cancels work before it requests network data.
export function createDwellPrefetch(run,{delay=120,setTimer=setTimeout,clearTimer=clearTimeout}={}){
 let timer=null,previous=null;
 const cancel=()=>{if(timer!==null)clearTimer(timer);timer=null;previous=null;};
 return {cancel,hover:(kind,id)=>{
   if(!id){cancel();return;}
   const key=kind+':'+id;if(key===previous)return;
   cancel();previous=key;timer=setTimer(()=>{timer=null;Promise.resolve().then(()=>run(kind,id)).catch(()=>{});},delay);
 }};
}
