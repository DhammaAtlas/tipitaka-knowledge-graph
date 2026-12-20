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
