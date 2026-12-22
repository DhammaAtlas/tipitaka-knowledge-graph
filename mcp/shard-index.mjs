/** Build-only, source-free MCP assets from the same verified viewer export.
 *
 * The startup root has no passages, graph edges or example receipts. Ordinary
 * collection shards contain all evidence for scoped queries. Fixed-fanout
 * cross-collection adjacency shards index incident edges for each hashed
 * endpoint, enabling exact global BFS/comparisons without opening every book.
 */
import {encodePublicViewerCore,shardGraph} from '../scripts/shard-web-graph.mjs';
import {lookupCollection,receiptRange} from './graph.mjs';
import {encodeMcpPartition} from './partition-codec.mjs';
import {MCP_PARTITION_VERSION,CORE_ROUTE,shardRoute,adjacencyIds,adjacencyId,entityType,membershipEncoding,encodeMembership} from './partitions.mjs';
export {CORE_ROUTE,shardRoute} from './partitions.mjs';

const nodeFields=['id','type','name_pali','name_sinhala','name_en','node_tier','aliases'];
const nodeSummary=node=>Object.fromEntries(nodeFields.filter(k=>Object.hasOwn(node,k)).map(k=>[k,node[k]]));

export function buildMcpIndex(old,ordinary,release){
 const {collections}=old, {build_id,schema_version}=release;
 const collection_paths=Object.fromEntries(Object.keys(collections).map(book=>[book,shardRoute(book)]));
 const adjacency_paths=Object.fromEntries(adjacencyIds.map(id=>[id,shardRoute(id)]));
 const aliasById=new Map(ordinary.nodes.filter(n=>Array.isArray(n.aliases)).map(n=>[n.id,n.aliases.filter(a=>typeof a==='string'&&a.length<=120).slice(0,32)]));
 const endpoints=new Map(old.nodes.map(n=>[n.id,n]));
 const entities=old.nodes.filter(entityType).map(node=>nodeSummary(aliasById.has(node.id)?{...node,aliases:aliasById.get(node.id)}:node));
 const entityBooks=new Map();
 const version={schema_version,build_id,mcp_partition_version:MCP_PARTITION_VERSION};
 const newBucket=(kind,id)=>({kind,...(kind==='collection'?{collection:id}:{partition:id}),...version,nodes:[],edges:[],anchors:{},record_metadata:{}});
 const mcpShards=new Map([
   ...Object.keys(collections).map(book=>[book,newBucket('collection',book)]),
   ...adjacencyIds.map(id=>[id,newBucket('adjacency',id)]),
 ]);
 // No collision between physical book routes and fixed cross-collection index routes.
 if(mcpShards.size!==Object.keys(collections).length+adjacencyIds.length)throw Error('MCP partition name collision.');
 const nodeSets=new Map([...mcpShards.keys()].map(k=>[k,new Set()]));
 function append(id,e,nodes,metadata,anchor){
   const bucket=mcpShards.get(id),seen=nodeSets.get(id);
   bucket.edges.push(e);
   bucket.anchors[e.sutta_ref]=anchor;
   bucket.record_metadata[e.sutta_ref]=metadata;
   for(const n of nodes)if(!entityType(n)&&!seen.has(n.id)){
     seen.add(n.id);bucket.nodes.push(bucket.kind==='collection'?nodeSummary(n):{id:n.id,type:n.type});
   }
 }
 for(const [edge_index,edge] of old.edges.entries()){
   const ref=edge.sutta_ref,record=old.record_metadata[ref],book=record?.collection;
   const anchor=old.anchors[ref],pack=lookupCollection(old,ref,record);
   if(!pack||pack.collection!==book||!Object.hasOwn(collection_paths,book)||!anchor)throw Error('MCP edge missing its collection receipt: '+ref);
   const expanded={...edge,edge_index};
   const ns=[endpoints.get(edge.source_id),endpoints.get(edge.target_id)];
   if(ns.some(n=>!n))throw Error('MCP edge missing an endpoint.');
   const metadata={...record,...receiptRange(ordinary.record_metadata?.[ref]??{},pack.allowed)};
   for(const n of ns)if(entityType(n)){
     if(!entityBooks.has(n.id))entityBooks.set(n.id,new Set());
     entityBooks.get(n.id).add(book);
   }
   append(book,expanded,ns,metadata,anchor);
   const partitions=new Set(ns.map(n=>adjacencyId(n.id)));
   for(const id of partitions)append(id,expanded,ns,metadata,anchor);
 }
 const topics=(release.manifest?.journeys??[]).filter(j=>Array.isArray(j.aliases)&&j.steps?.length).flatMap(j=>{
   const ref=j.steps[0].sutta_ref,row=old.record_metadata[ref];
   return row?[{kind:'guided_journey',id:j.id,label:j.title,ref:row.sutta_id??ref.split('#')[0],collection:row.collection,
     aliases:j.aliases.filter(a=>typeof a==='string'&&a.length<=120).slice(0,32)}]:[];
 });
 // Collection-level coverage membership is intentionally the only graph-derived
 // entity data in root. Its size depends on catalogue/collection count, never
 // on how many distinct verse receipts or semantic edges a collection has.
 const orderedBooks=Object.keys(collection_paths).sort();
 const entity_books=Object.fromEntries([...entityBooks].map(([id,books])=>[id,encodeMembership(books,orderedBooks)]));
 const mcpCore={...version,nodes:entities,collections,collection_paths,adjacency_paths,entity_books,membership_encoding:membershipEncoding,topics,
   has_dependent_origination:Boolean(old.anchors['ud1.1#s02'])};
 return {mcpCore,mcpShards:new Map([...mcpShards].map(([id,bucket])=>[id,encodeMcpPartition(bucket)]))};
}
export function buildMcpShards(ordinary){
 const {old,core,shards,titleShards}=shardGraph(ordinary);
 const {mcpCore,mcpShards}=buildMcpIndex(old,ordinary,core);
 return {mcpCore,mcpShards,viewerCore:encodePublicViewerCore(core),viewerShards:shards,titleShards,legacy:old};
}
