import {indexGraph,lookupCollection} from './graph.mjs';
import {key} from './search.mjs';
import {decodeMcpPartition} from './partition-codec.mjs';
import {CORE_ROUTE,shardRoute,adjacencyIds,adjacencyId,entityType,MCP_PARTITION_VERSION,membershipEncoding,decodeMembership} from './partitions.mjs';
const noQuotes=edge=>edge.status==='verified'&&!Object.hasOwn(edge,'evidence_quote_pali')&&!Object.hasOwn(edge,'evidence_quote_sinhala');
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
const directedNote='Follows asserted directions of semantic edges only. A path is not a logical proof.';
const validId=id=>typeof id==='string'&&/^[a-z][a-z0-9_-]*$/.test(id);
const own=(x,id)=>Object.hasOwn(x,id);
const object=x=>Boolean(x)&&typeof x==='object'&&!Array.isArray(x);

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
  return core??=(Promise.resolve().then(()=>loadAsset(CORE_ROUTE)).then(raw=>{
   if(raw?.mcp_partition_version!==MCP_PARTITION_VERSION||typeof raw.build_id!=='string'||!Number.isSafeInteger(raw.schema_version)||
      !Array.isArray(raw.nodes)||!raw.nodes.every(entityType)||!object(raw.collections)||!object(raw.entity_books)||
      !object(raw.collection_paths)||!object(raw.adjacency_paths)||raw.membership_encoding!==membershipEncoding||['edges','anchors','record_metadata','compare_summary','structural_books'].some(k=>own(raw,k)))
     throw Error('Invalid or unsupported public MCP root.');
   const bookIds=Object.keys(raw.collections);
   if(Object.keys(raw.collection_paths).length!==bookIds.length||bookIds.some(id=>!validId(id)||raw.collection_paths[id]!==shardRoute(id)))
     throw Error('Invalid MCP collection route.');
   if(Object.keys(raw.adjacency_paths).length!==adjacencyIds.length||adjacencyIds.some(id=>raw.adjacency_paths[id]!==shardRoute(id)||own(raw.collection_paths,id)))
     throw Error('Invalid MCP adjacency route.');
   const entityIds=new Set(raw.nodes.map(n=>n.id)),orderedBooks=bookIds.sort();
   const entityBooks=Object.entries(raw.entity_books).map(([id,encoded])=>[id,decodeMembership(encoded,orderedBooks)]);
   if(entityIds.size!==raw.nodes.length||entityBooks.some(([id,books])=>!entityIds.has(id)||!books.length))
     throw Error('Invalid MCP entity coverage.');
   // Reuse indexGraph's existing ranking, aliases, scope/coverage and public
   // entity shape. Membership stubs are not exposed as evidence comparisons:
   // compare always reads the complete authoritative shard for positive hits.
   const compare_summary=Object.fromEntries(entityBooks.map(([id,books])=>[id,Object.fromEntries(books.map(book=>[book,{verified_edges:1,examples:[]}]))]));
   return {raw,index:indexGraph({nodes:raw.nodes,edges:[],collections:raw.collections,compare_summary},{sourceFree:true})};
  }).catch(e=>{core=undefined;throw e;}));
 }
 function validateShard(root,raw,id,kind){
   if(raw?.kind!==kind||raw[kind==='collection'?'collection':'partition']!==id||
      raw.mcp_partition_version!==root.raw.mcp_partition_version||raw.build_id!==root.raw.build_id||raw.schema_version!==root.raw.schema_version||
      !Array.isArray(raw.edges)||!raw.edges.every(noQuotes)||!Array.isArray(raw.nodes)||raw.nodes.some(entityType)||
      !object(raw.anchors)||!object(raw.record_metadata))
     throw Error('Invalid or mismatched public MCP partition.');
   const indexes=new Set();
   for(const e of raw.edges){
     const book=lookupCollection(root.raw,e.sutta_ref,raw.record_metadata[e.sutta_ref])?.collection;
     if(!book||!own(raw.anchors,e.sutta_ref)||!own(raw.record_metadata,e.sutta_ref)||
        !Number.isSafeInteger(e.edge_index)||e.edge_index<0||indexes.has(e.edge_index)||
        (kind==='collection'?book!==id:adjacencyId(e.source_id)!==id&&adjacencyId(e.target_id)!==id))
       throw Error('Misrouted MCP evidence edge.');
     indexes.add(e.edge_index);
   }
 }
 function getShard(root,id,kind,semanticOnly=false){
  const paths=kind==='collection'?root.raw.collection_paths:root.raw.adjacency_paths;
  if(!own(paths,id))throw Error('Unindexed graph partition.');
  const cacheKey=semanticOnly?id+'#semantic':id;
  // If the complete bucket was just read for comparison/navigation, reuse it.
  if(semanticOnly&&cached.has(id))return cached.get(id);
  return memo(cached,cacheKey,async()=>{
   const raw=decodeMcpPartition(await loadAsset(paths[id]));
   validateShard(root,raw,id,kind);
   // Global edge order is retained in each partition. indexGraph's stable
   // ordering determines ties exactly as the original monolithic graph.
   const edges=(semanticOnly?raw.edges.filter(e=>root.index.entity(e.source_id)&&root.index.entity(e.target_id)&&!['part_of','mentions'].includes(e.relation_type)):[...raw.edges]).sort((a,b)=>a.edge_index-b.edge_index);
   // A global directed traversal needs only semantic edges. Keep only their
   // nodes and exact locators after validation, rather than retaining the much
   // larger navigation adjacency in memory for all touched partitions.
   if(semanticOnly){
     const refs=[...new Set(edges.map(e=>e.sutta_ref))];
     const subset=records=>Object.fromEntries(refs.map(ref=>[ref,records[ref]]));
     return indexGraph({edges,nodes:root.raw.nodes,collections:root.raw.collections,anchors:subset(raw.anchors),record_metadata:subset(raw.record_metadata)},{sourceFree:true});
   }
   return indexGraph({...raw,edges,nodes:[...root.raw.nodes,...raw.nodes],collections:root.raw.collections},{sourceFree:true});
  });
 }
 const getBook=(root,book)=>getShard(root,book,'collection');
 const getAdjacency=(root,id,directed=false)=>getShard(root,id,'adjacency',directed);
 const refBook=(root,ref)=>isRef.test(ref)?lookupCollection(root.raw,ref)?.collection:null;
 async function receipt(ref,opts={}){
   const root=await getCore(),q=key(ref);
   const selected=root.index.scope(opts.collection);
   const book=refBook(root,q);
   if(!book)return {ref:q,found:false,reason:'not_indexed',...root.index.coverage(selected)};
   return (await getBook(root,book)).receipt(q,opts);
 }
 async function compare(id,opts={}){
   const root=await getCore(),index=root.index,selected=index.scope(opts.collection),resolved=index.resolveId(id);
   if(!index.entity(resolved)||!index.hasScope(resolved,selected))return index.compare(id,opts);
   return (await (selected?getBook(root,selected):getAdjacency(root,adjacencyId(resolved)))).compare(id,opts);
 }
 async function path(from,to,opts={}){
   const root=await getCore(),index=root.index,directed=Boolean(opts.directed);
   const selected=index.scope(opts.collection);
   const start=index.resolveId(from),end=index.resolveId(to);
   const fail=reason=>({found:false,hops:[],reason,directed,...index.coverage(selected)});
   if(!index.entity(start)||!index.entity(end))return fail('unknown_concept');
   if(!index.hasScope(start,selected)||!index.hasScope(end,selected))return fail('outside_collection');
   if(selected)return (await getBook(root,selected)).path(from,to,opts);
   const limit=opts.limit??10,queue=[start],prev=new Map([[start,null]]);
   const finish=()=>{
     const tail=[];let distance=0;
     for(let current=end;prev.get(current);){
       const [before,e,record]=prev.get(current);
       tail.push(hop(before,current,e,record));
       if(tail.length>limit)tail.shift();
       current=before;distance++;
     }
     return {found:true,hops:tail.reverse(),distance,directed,truncated:distance>limit,note:directed?directedNote:browsingNote};
   };
   if(start===end)return finish();
   // A request retains only the partitions actually visited. The fixed 16
   // routes bound unique upstream reads independently of the book count; fetch
   // one bucket at a time instead of issuing an unbounded fan-out.
   const loaded=new Map();
   for(let i=0;i<queue.length;i++){
     const id=queue[i],partition=adjacencyId(id);
     if(!loaded.has(partition))loaded.set(partition,await getAdjacency(root,partition,directed));
     const part=loaded.get(partition);
     for(const e of part.linked.get(id)??[]){
       if(directed&&(e.source_id!==id||!index.entity(e.target_id)||!index.entity(e.source_id)||['part_of','mentions'].includes(e.relation_type)))continue;
       const next=e.source_id===id?e.target_id:e.source_id;
       if(!prev.has(next)){
         prev.set(next,[id,e,part.receipts.get(e.sutta_ref)]);
         // The first discovery, in the preserved edge order, is the exact
         // shortest path chosen by BFS. Don't open other queued partitions
         // after that path has already been found.
         if(next===end)return finish();
         queue.push(next);
       }
     }
   }
   return fail('no_path');
 }
 return {
   search:async(query,opts)=>{
     const root=await getCore(),result=root.index.search(query,opts);
     const scope=root.index.scope(opts?.collection);
     if(!Array.isArray(result)){
       const queryKey=compact(query);
       const topic=(root.raw.topics??[]).find(j=>(!scope||scope===j.collection)&&j.aliases.some(a=>compact(a)===queryKey));
       const fallback=(!scope||scope==='ud')&&dependentAliases.has(queryKey)&&root.raw.has_dependent_origination?
         {kind:'guided_journey',id:'dependent-origination',label:'Dependent Origination · Udāna 1.1',ref:'ud1.1',collection:'ud'}:null;
       const match=topic??fallback;
       if(match){const {aliases,...publicTopic}=match;return {...result,topic_matches:[{...publicTopic,note:'A reading topic, not a graph entity.'}]};}
     }
     return result;
   },
   compare,receipt,path,
 };
}
