// Isolated synthetic benchmark: deliberately invented labels, IDs and locators.
// Nothing is written to graph/, public data or production queue.
import {readFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {performance} from 'node:perf_hooks';
import {buildMcpShards} from '../mcp/shard-index.mjs';
const baseline=JSON.parse(readFileSync(new URL('../graph/verification_report.json',import.meta.url),'utf8'));
const base=baseline.total_exact_receipts;
if(!Number.isSafeInteger(base)||base<1)throw Error('Missing baseline count');
const counts=process.argv.includes('--quick')?100:base;
const gz=v=>gzipSync(JSON.stringify(v),{level:9}).byteLength;
const entity=i=>({id:'synthetic-'+i,type:'Concept',node_tier:'canonical',name_en:'Synthetic '+i,name_pali:'පරීක්ෂා',name_sinhala:'පරීක්ෂණය'});
const edge=(source_id,target_id,relation_type,sutta_ref)=>({source_id,target_id,relation_type,sutta_ref,status:'verified',evidence_quote_pali:'SYNTHETIC-NOT-A-QUOTE',evidence_quote_sinhala:'SYNTHETIC-NOT-A-QUOTE'});
const corpus=(size)=>{
 const nodes=Array.from({length:6},(_,i)=>entity(i)),edges=[],anchors={},record_metadata={};
 // Repeatedly expand the same physical collection, not the stable ontology.
 for(let i=1;i<=size;i++){
  const ref='dhp'+(1000+i),chapter='dhp-vagga-'+Math.ceil(i/400);
  if(i===1||i%400===1)nodes.push({id:chapter,type:'Vagga',name_en:'Synthetic chapter '+Math.ceil(i/400),name_pali:'පරීක්ෂා',name_sinhala:'පරීක්ෂණය'});
  nodes.push({id:ref,type:'Verse',name_pali:'පරීක්ෂා',name_sinhala:'පරීක්ෂණය',name_en:'Synthetic passage '+i});
  anchors[ref]='kn-dhp/'+Math.floor(i/100)+'-'+i%100;
  record_metadata[ref]={collection:'dhp',kind:'verse',bjt_anchor:anchors[ref],sutta_id:ref};
  edges.push(edge(ref,chapter,'part_of',ref),edge(ref,'synthetic-'+(i%6),'mentions',ref));
  if(i%14===0)edges.push(edge('synthetic-'+(i%6),'synthetic-'+((i+1)%6),'conditions',ref));
 }
 return {nodes,edges,anchors,record_metadata,collections:{dhp:{filename:'kn-dhp'}}};
};
const report=[];
for(const multiplier of [1,2,5,10]){
 const input=corpus(counts*multiplier);
 const start=performance.now(),b=buildMcpShards(input);
 const row={multiplier,receipts:counts*multiplier,nodes:input.nodes.length,semantic_edges:Math.floor(counts*multiplier/14),verified_edges:input.edges.length,
   web_core_gzip:gz(b.viewerCore),mcp_core_gzip:gz(b.mcpCore),max_mcp_partition_bytes:Math.max(...[...b.mcpShards.values()].map(x=>Buffer.byteLength(JSON.stringify(x)))),elapsed_ms:Math.round(performance.now()-start)};
 report.push(row);
 if(b.legacy.edges.length!==input.edges.length||b.mcpCore.nodes.length!==6)throw Error('Synthetic benchmark lost records or changed entity catalogue');
 if(row.web_core_gzip>Math.floor(65536*.70)||row.mcp_core_gzip>Math.floor(98304*.70))throw Error('Synthetic core headroom below 30%');
 if(global.gc)global.gc();
}
for(const key of ['web_core_gzip','mcp_core_gzip']){
 const sizes=report.map(r=>r[key]);if(Math.max(...sizes)-Math.min(...sizes)>256)throw Error('Synthetic root expands with corpus volume: '+key);
}
console.log(JSON.stringify({isolated_synthetic:true,notes:'Fixed entity and collection catalogue; receipts, chapters and claims grow. More physical collections add manifest summary overhead; no source text.',results:report},null,2));
