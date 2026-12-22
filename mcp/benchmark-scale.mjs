/** Isolated MCP scaling probe; synthetic fixture is never written to graph/data,
 * the corpus queue, public assets, or the release tree. */
import assert from 'node:assert/strict';
import {gzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {performance} from 'node:perf_hooks';
import {buildMcpIndex} from './shard-index.mjs';
const baseline=21408, bookCount=74, entityCount=157;
const bytes=x=>gzipSync(JSON.stringify(x),{level:9}).byteLength;
const id=(prefix,n)=>prefix+String(n).padStart(3,'0');
function fixture(multiplier){
 const nodes=[],edges=[],anchors={},record_metadata={},collections={};
 const entities=Array.from({length:entityCount},(_,i)=>{
   const key=id('concept',i);
   nodes.push({id:key,type:'Concept',name_en:'Synthetic concept '+i,name_pali:'කල්පිත '+i,name_sinhala:'ආදර්ශ '+i,node_tier:'canonical'});
   return key;
 });
 const books=Array.from({length:bookCount},(_,i)=>{
   const key=id('fixture-',i);
   collections[key]={label:'Synthetic book '+i,filename:'kn-'+key};
   nodes.push({id:key+'-vagga',type:'Vagga',name_en:'Synthetic heading '+i,name_pali:'කල්පිත '+i,name_sinhala:'ආදර්ශ '+i});
   return key;
 });
 // Full stable coverage by giving each canonical entity a synthetic mention in
 // every book in the 1x case. Extra passages and semantic claims then vary.
 for(let i=0;i<baseline*multiplier;i++){
   const book=books[i%bookCount],concept=entities[Math.floor(i/bookCount)%entityCount],ref=book+(i+1);
   nodes.push({id:ref,type:'Verse',name_en:'Synthetic verse '+i,name_pali:'පාලි ආදර්ශ '+i,name_sinhala:'සිංහල ආදර්ශ '+i});
   anchors[ref]=collections[book].filename+'/'+i+'-1';
   record_metadata[ref]={collection:book,kind:'verse',sutta_id:ref,bjt_anchor:anchors[ref]};
   const fromEntity=entities[(i+1)%entityCount];
   let source_id,target_id,relation_type;
   if(i<bookCount*entityCount||i%3===0){source_id=ref;target_id=concept;relation_type='mentions';}
   else if(i%3===1){source_id=concept;target_id=fromEntity;relation_type='conditions';}
   else {source_id=ref;target_id=book+'-vagga';relation_type='part_of';}
   edges.push({source_id,target_id,relation_type,sutta_ref:ref,status:'verified'});
 }
 return {nodes,edges,anchors,record_metadata,collections};
}
const results=[];
for(const multiplier of [1,2,5,10]){
 const start=performance.now(),fixtureGraph=fixture(multiplier);
 const release={schema_version:2,build_id:createHash('sha256').update('isolated-mcp-scale-'+multiplier).digest('hex')};
 const {mcpCore,mcpShards}=buildMcpIndex(fixtureGraph,fixtureGraph,release);
 const root_gzip=bytes(mcpCore);
 const rootRaw=Buffer.byteLength(JSON.stringify(mcpCore));
 const largestShard=Math.max(...[...mcpShards.values()].map(s=>Buffer.byteLength(JSON.stringify(s))));
 const result={multiplier,synthetic_edges:fixtureGraph.edges.length,synthetic_receipts:Object.keys(fixtureGraph.anchors).length,
   semantic_edges:fixtureGraph.edges.filter(e=>e.relation_type==='conditions').length,root_raw:rootRaw,root_gzip,largest_partition_raw:largestShard,
   elapsed_ms:Math.round(performance.now()-start)};
 results.push(result);console.log(JSON.stringify(result));
 // Optional explicit GC is solely for reproducible isolated benchmarking.
 if(globalThis.gc)globalThis.gc();
}
assert.ok(results.every(r=>r.root_gzip<96*1024*.7),'30% root headroom gate failed');
assert.ok(Math.max(...results.map(r=>r.root_gzip))-Math.min(...results.map(r=>r.root_gzip))<=32,'Root grew with receipt data');
assert.ok(results.every(r=>r.largest_partition_raw<=32*1024*1024),'Individual shard exceeded immutable asset reader limit');
