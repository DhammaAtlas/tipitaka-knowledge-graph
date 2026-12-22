/** Worker-safe immutable asset reader; paths are only from a build-generated manifest. */
import {releaseAssetType} from "./release-asset-types.mjs";
const maximum=32*1024*1024;
const cacheCeiling=16*1024*1024;
const digest=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
async function readExact(response,size){
 const stream=response.body?.getReader();
 if(!stream)throw Error('Graph asset missing body.');
 const bytes=new Uint8Array(size);
 try{
  let offset=0;
  for(;;){
   const {done,value}=await stream.read();
   if(done){
    if(offset!==size)throw Error('Graph asset shorter than manifest.');
    return bytes;
   }
   if(offset+value.byteLength>size){void stream.cancel().catch(()=>{});throw Error('Graph asset larger than manifest.');}
   bytes.set(value,offset);offset+=value.byteLength;
  }
 }finally{stream.releaseLock();}
}
export function createGraphAssetReader(manifest,{origin='',fetchImpl=fetch}={}){
 const remote=origin?new URL(origin):null;
 if(remote&&(remote.protocol!=='https:'||remote.username||remote.password||remote.search||remote.hash||!remote.pathname.endsWith('/')))throw Error('Graph asset origin requires a fixed HTTPS prefix.');
 const entries=new Map(Object.entries(manifest));
 const cache=new Map(),pending=new Map();
 let total=0;
 for(const [route,info] of entries){
  if(!releaseAssetType(route)||
    !Number.isSafeInteger(info?.size)||info.size<=0||info.size>maximum||!/^[a-f0-9]{64}$/.test(info?.sha256??''))
   throw Error('Invalid graph asset manifest entry.');
 }
 async function bytes(route,env){
  if(!entries.has(route))throw Error('Unknown graph asset.');
  const info=entries.get(route);
  if(cache.has(route)){
   const body=cache.get(route);cache.delete(route);cache.set(route,body);return body;
  }
  if(pending.has(route))return pending.get(route);
  const task=(async()=>{
   let response;
   if(env?.GRAPH_ASSETS){
     const object=await env.GRAPH_ASSETS.get(info.sha256+'/'+route.slice(1));
     if(!object||object.size!==info.size)throw Error('Graph asset unavailable.');
     response=new Response(object.body);
   }else if(remote){
     // A runtime may always supply an empty platform ASSETS binding.
     // Never let it shadow the build-pinned, explicit external release.
     const url=new URL(route.slice(1),remote);
     // Sites' current Worker compatibility profile does not support
     // redirect:'error'. Manual mode still fails closed on every non-2xx.
     response=await fetchImpl(url,{redirect:'manual',signal:AbortSignal.timeout(12000),headers:{accept:releaseAssetType(route).split(';')[0]}});
   }else if(env?.ASSETS){
     response=await env.ASSETS.fetch(new Request('https://graph-assets.invalid'+route));
   }else throw Error('No graph asset binding or origin.');
   if(!response.ok)throw Error('Graph asset unavailable ('+response.status+').');
   const body=await readExact(response,info.size);
   if((await digest(body))!==info.sha256)throw Error('Graph asset failed integrity check.');
   if(body.byteLength<=cacheCeiling){
    while(cache.size&&(cache.size>=12||total+body.byteLength>cacheCeiling)){
     const first=cache.keys().next().value;total-=cache.get(first).byteLength;cache.delete(first);
    }
    cache.set(route,body);total+=body.byteLength;
   }
   return body;
  })().finally(()=>pending.delete(route));
  pending.set(route,task);
  return task;
 }
 return {has:route=>entries.has(route),type:route=>entries.has(route)?releaseAssetType(route):null,bytes,json:async(route,env)=>{
  if(releaseAssetType(route)!=='application/json; charset=utf-8')throw Error('Not a graph JSON route.');
  return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(await bytes(route,env)));
 }};
}
