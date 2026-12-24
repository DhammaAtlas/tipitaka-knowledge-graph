const dbName='tipitaka-source-v1',storeName='verified-source-by-sha256';
// Only byte arrays indexed by the expected hash. Loading code rehashes bytes
// after every IndexedDB retrieval; IndexedDB itself is never a trust boundary.
export function indexedSourceCache(storage=globalThis.indexedDB){
 if(!storage)return null;
 let pending;
 const open=()=>pending??=new Promise((resolve,reject)=>{
   const request=storage.open(dbName,1);
   request.onupgradeneeded=()=>{if(!request.result.objectStoreNames.contains(storeName))request.result.createObjectStore(storeName);};
   request.onsuccess=()=>resolve(request.result);
   request.onerror=()=>reject(request.error??Error('IndexedDB is unavailable.'));
   request.onblocked=()=>reject(Error('IndexedDB is blocked.'));
 }).catch(error=>{pending=null;throw error;});
 const action=async(mode,operation)=>{
   const db=await open();
   return new Promise((resolve,reject)=>{
     const tx=db.transaction(storeName,mode);
     const request=operation(tx.objectStore(storeName));
     tx.oncomplete=()=>resolve(request.result);
     tx.onerror=()=>reject(tx.error??request.error??Error('Cache transaction failed.'));
     tx.onabort=()=>reject(tx.error??Error('Cache transaction aborted.'));
   });
 };
 return {get:hash=>action('readonly',s=>s.get(hash)),put:(hash,bytes)=>action('readwrite',s=>s.put(bytes,hash)),delete:hash=>action('readwrite',s=>s.delete(hash))};
}

// Parsed sources retain verified object graphs, not trusting a cached digest.
// Bound by entry count and original byte length (a conservative proxy for
// parsed cost); oversized sources can still serve the current request.
export function createParsedSourceCache({limit=4,maxSourceBytes=12*1024*1024}={}){
 const ready=new Map(),pending=new Map();
 let bytes=0;
 const get=(key,load)=>{
   if(ready.has(key)){const entry=ready.get(key);ready.delete(key);ready.set(key,entry);return Promise.resolve(entry.value);}
   if(pending.has(key))return pending.get(key);
   const task=Promise.resolve().then(load).then(({value,sourceBytes})=>{
     if(Number.isSafeInteger(sourceBytes)&&sourceBytes>0&&sourceBytes<=maxSourceBytes&&limit>0){
       ready.set(key,{value,sourceBytes});bytes+=sourceBytes;
       while(ready.size>limit||bytes>maxSourceBytes){const oldest=ready.keys().next().value;bytes-=ready.get(oldest).sourceBytes;ready.delete(oldest);}
     }
     return value;
   }).finally(()=>pending.delete(key));
   pending.set(key,task);return task;
 };
 return {get,stats:()=>({entries:ready.size,sourceBytes:bytes,inflight:pending.size})};
}
