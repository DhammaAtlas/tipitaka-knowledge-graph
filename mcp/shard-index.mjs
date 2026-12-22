import {compactCoreNodeColumns} from '../web/src/core-node-columns.mjs';
import {compactCoreFrontcode} from '../web/src/core-frontcode.mjs';
import {compactCoreEditorial} from '../web/src/core-editorial.mjs';
import {compactViewerScript} from '../web/src/core-script.mjs';
import {compactCoreAnchors} from '../web/src/core-anchors.mjs';
import {compactCoreMetadata} from '../web/src/core-metadata.mjs';
/** Build-only, source-free MCP assets from the same trusted viewer export. */
import {encodePublicViewerCore,shardGraph} from '../scripts/shard-web-graph.mjs';
import {encodeViewerCore} from '../web/src/core-transport.mjs';
import {indexGraph,lookupCollection,receiptRange} from './graph.mjs';

export const CORE_ROUTE='/data/mcp_core_index.json';
export const shardRoute=book=>'/data/mcp_collections/'+book+'.json';

export function buildMcpShards(ordinary){
 const {old,core,shards,titleShards}=shardGraph(ordinary);
 const publicIndex=indexGraph(old,{sourceFree:true});
 const collections=core.collections, anchorRows=(records)=>Object.fromEntries(Object.entries(records).map(([ref,m])=>[
   ref,{...m,...receiptRange(ordinary.record_metadata?.[ref]??{},lookupCollection(old,ref,m)?.allowed)},
 ]));
 const compare_summary=Object.fromEntries(core.nodes
   .filter(n=>n.type==='Concept'||n.type==='Person')
   .map(n=>[n.id,Object.fromEntries(Object.entries(publicIndex.compare(n.id,{limit:50}).texts)
      .filter(([,book])=>book.verified_edges>0).map(([id,{label,...summary}])=>[id,{...summary,
       examples:summary.examples.map(({ref,sutta_id,source_entries,bjt_anchor_end})=>source_entries?[ref,old.anchors[ref],sutta_id===ref.split('#')[0]?null:sutta_id,{source_entries,bjt_anchor_end}]:[ref,old.anchors[ref],...(sutta_id===ref.split('#')[0]?[]:[sutta_id])]),
      }]))])
   .filter(([,summary])=>Object.keys(summary).length));
 const collection_paths=Object.fromEntries(Array.from(shards.keys(),book=>[book,shardRoute(book)]));
 const structural_books={};
 const structuralIds=new Set(core.nodes.filter(n=>n.type!=='Concept'&&n.type!=='Person').map(n=>n.id));
 for(const [book,shard] of shards) for(const e of shard.edges)for(const id of [e.source_id,e.target_id]){
   if(structuralIds.has(id)){
    structural_books[id]??=[];
    if(!structural_books[id].includes(book))structural_books[id].push(book);
   }
 }
 const aliasById=new Map(ordinary.nodes.filter(n=>Array.isArray(n.aliases)).map(n=>[n.id,n.aliases.filter(a=>typeof a==='string'&&a.length<=120).slice(0,32)]));
 const topics=(core.manifest?.journeys??[]).filter(j=>Array.isArray(j.aliases)&&j.steps?.length).flatMap(j=>{
  const ref=j.steps[0].sutta_ref, row=old.record_metadata[ref];
  return row?[{kind:'guided_journey',id:j.id,label:j.title,ref:row.sutta_id??ref.split('#')[0],collection:row.collection,
    aliases:j.aliases.filter(a=>typeof a==='string'&&a.length<=120).slice(0,32)}]:[];
 });
 const mcpCore={topics,structural_books,nodes:core.nodes.map(n=>aliasById.has(n.id)?{...n,aliases:aliasById.get(n.id)}:n),edges:core.edges,anchors:core.anchors,record_metadata:anchorRows(core.record_metadata),collections,collection_paths,compare_summary};
 const mcpShards=new Map(Array.from(shards,([book,{collection,nodes,edges,anchors,record_metadata}])=>[
    book,{collection,nodes,edges,anchors,record_metadata:anchorRows(record_metadata)},
 ]));
 return {mcpCore:compactCoreNodeColumns(compactCoreFrontcode(compactCoreEditorial(compactViewerScript(compactCoreMetadata(compactCoreAnchors(encodeViewerCore(mcpCore)),{packMcpLocators:true}))))),mcpShards,viewerCore:encodePublicViewerCore(core),viewerShards:shards,titleShards,legacy:old};
}
