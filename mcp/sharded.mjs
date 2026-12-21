import {restoreCoreAnchors} from '../web/src/core-anchors.mjs';
import {decodeViewerCore} from '../web/src/core-transport.mjs';
import {indexGraph,lookupCollection} from './graph.mjs';
import {key} from './search.mjs';
const CORE_ROUTE='/data/mcp_core_index.json';
const noQuotes=edge=>edge.status==='verified'&&!Object.hasOwn(edge,'evidence_quote_pali')&&!Object.hasOwn(edge,'evidence_quote_sinhala');
const routeFor=book=>'/data/mcp_collections/'+book+'.json';
const isRef=/^[a-z][a-z0-9_-]*[1-9][0-9]*(?:\.[1-9][0-9]*)*(?:#s[0-9]+)?$/;
const hop=(before,current,e,receipt)=>({
 from:before,to:current,source_id:e.source_id,target_id:e.target_id,relation_type:e.relation_type,
 direction:before===e.source_id?'forward':'reverse',receipt,
 ...(e.editorial_scope?{editorial_scope:e.editorial_scope}:{}),
 ...(e.editorial_conditions?.length?{editorial_conditions:e.editorial_conditions}:{}),
});
const dependentAliases=new Set(['paticcasamuppada','paticcasamupada','dependentorigination','පටිච්චසමුප්පාදය','පටිච්චසමුප්පාද']);
const compact=x=>key(x).replace(/[\s_\p{Pd}]+/gu,'');
const browsingNote='Shortest by link count. A reverse traversal does not reverse the asserted relation.';

export function indexShardedGraph(loadAsset){
 if(typeof loadAsset!=='function')throw Error('MCP requires an asset adapter.');
 let core;
 const cached=new Map();
 function memo(map,k,fn){
   if(map.has(k)){
     const pending=map.get(k);map.delete(k);map.set(k,pending);return pending;
   }
   const pending=Promise.resolve().then(fn).catch(e=>{if(map.get(k)===pending)map.delete(k);throw e;});
   map.set(k,pending);
   if(map.size>4)map.delete(map.keys().next().value);
   return pending;
 }
 function getCore(){
  return core??=(Promise.resolve().then(()=>loadAsset(CORE_ROUTE)).then(decodeViewerCore).then(restoreCoreAnchors).then(raw=>{
   if(!raw?.compare_summary||!raw?.collection_paths||!Array.isArray(raw?.edges)||!raw.edges.every(noQuotes))throw Error('Invalid public MCP core.');
   for(const [book,path] of Object.entries(raw.collection_paths)){
    if(!Object.hasOwn(raw.collections,book)||!/^[a-z][a-z0-9_-]*$/.test(book)||path!==routeFor(book))throw Error('Invalid MCP collection route.');
   }
   return {raw,index:indexGraph(raw,{sourceFree:true})};
  }).catch(e=>{core=undefined;throw e;}));
 }
 function getBook(root,book){
  return memo(cached,book,async()=>{
   if(!Object.hasOwn(root.raw.collection_paths,book))throw Error('Unindexed collection.');
   const raw=await loadAsset(routeFor(book));
   if(raw?.collection!==book||!Array.isArray(raw.edges)||!raw.edges.every(noQuotes)||!Array.isArray(raw.nodes))throw Error('Invalid public MCP collection.');
   if(raw.edges.some(e=>lookupCollection(root.raw,e.sutta_ref,raw.record_metadata?.[e.sutta_ref])?.collection!==book))throw Error('Receipt from another collection in MCP shard.');
   return indexGraph({...raw,nodes:[...root.raw.nodes,...raw.nodes],collections:root.raw.collections},{sourceFree:true});
  });
 }
 const refBook=(root,ref)=>isRef.test(ref)?lookupCollection(root.raw,ref)?.collection:null;
 async function receipt(ref,opts={}){
   const root=await getCore(), q=key(ref);
   const selected=root.index.scope(opts.collection);
   const book=refBook(root,q);
   if(!book)return {ref:q,found:false,reason:'not_indexed',...root.index.coverage(selected)};
   // Always load the named shard. It validates existence as well as scope and range metadata.
   return (await getBook(root,book)).receipt(q,opts);
 }
 async function path(from,to,opts={}){
  const root=await getCore(), index=root.index;
  if(opts.directed)return index.path(from,to,opts);
  const selected=index.scope(opts.collection);
  const start=index.resolveId(from),end=index.resolveId(to);
  const fail=reason=>({found:false,hops:[],reason,directed:false,...index.coverage(selected)});
  if(!index.entity(start)||!index.entity(end))return fail('unknown_concept');
  if(!index.hasScope(start,selected)||!index.hasScope(end,selected))return fail('outside_collection');
  const direct=index.path(from,to,opts);
  // No structural edge connects two named entities; a 0/1-hop semantic route is already optimal.
  if(direct.found&&direct.distance<=1)return direct;
  const limit=opts.limit??10, queue=[start],prev=new Map([[start,null]]);
  for(let i=0;i<queue.length;i++){
   const id=queue[i];
   if(id===end){
    const tail=[];let distance=0;
    for(let current=id;prev.get(current);){
     const [before,e,record]=prev.get(current);
     tail.push(hop(before,current,e,record));
     if(tail.length>limit)tail.shift();
     current=before;distance++;
    }
    return {found:true,hops:tail.reverse(),distance,directed:false,truncated:distance>limit,note:browsingNote};
   }
   const summary=Object.hasOwn(root.raw.compare_summary,id)?root.raw.compare_summary[id]:null;
   // Contextual/canonical endpoints may span books; structural IDs belong to their prefix.
   const bookIds=selected?[selected]:summary?Object.keys(summary):Object.hasOwn(root.raw.structural_books??{},id)?root.raw.structural_books[id]:[refBook(root,id)].filter(Boolean);
   const books=await Promise.all(bookIds.map(book=>getBook(root,book)));
   const choices=[index,...books].flatMap(idx=>(idx.linked.get(id)??[]).map(e=>[e,idx.receipts.get(e.sutta_ref)]))
     .sort(([a],[b])=>a.edge_index-b.edge_index);
   for(const [e,r] of choices){
    if(selected&&r.collection!==selected)continue;
    const next=e.source_id===id?e.target_id:e.source_id;
    if(!prev.has(next)){prev.set(next,[id,e,r]);queue.push(next);}
   }
  }
  return fail('no_path');
 }
 return {
  search:async(query,opts)=>{
   const root=await getCore(), result=root.index.search(query,opts);
   const scope=root.index.scope(opts?.collection);
   if(!Array.isArray(result)){
    const queryKey=compact(query);
    const topic=(root.raw.topics??[]).find(j=>(!scope||scope===j.collection)&&j.aliases.some(a=>compact(a)===queryKey));
    const fallback=(!scope||scope==='ud')&&dependentAliases.has(queryKey)&&root.raw.anchors?.['ud1.1#s02']?
      {kind:'guided_journey',id:'dependent-origination',label:'Dependent Origination · Udāna 1.1',ref:'ud1.1',collection:'ud'}:null;
    const match=topic??fallback;
    if(match){const {aliases,...publicTopic}=match;return {...result,topic_matches:[{...publicTopic,note:'A reading topic, not a graph entity.'}]};}
   }
   return result;
  },
  compare:async(id,opts)=>(await getCore()).index.compare(id,opts),
  receipt,path,
 };
}
