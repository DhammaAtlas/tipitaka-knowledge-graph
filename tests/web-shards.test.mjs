import test from 'node:test';
import assert from 'node:assert/strict';
import {shardGraph} from '../scripts/shard-web-graph.mjs';

function graph(size=1){
 const canonical={id:'example',type:'Concept',node_tier:'canonical'};
 const contextual={id:'phrase',type:'Concept',node_tier:'contextual_phrase'};
 const other={id:'iti-chapter',type:'Vagga'};
 const result={nodes:[canonical,contextual,other],edges:[],anchors:{},record_metadata:{},collections:{iti:{}}};
 for(let i=1;i<=size;i++){
   const ref='iti1#s'+i;
   result.nodes.push({id:ref,type:'Segment'});
   result.anchors[ref]='kn-iti/0-'+i;
   result.record_metadata[ref]={collection:'iti',sutta_id:'iti1'};
   for(const [source_id,target_id,relation_type] of [[ref,'iti-chapter','part_of'],[ref,'example','mentions'],...(i===1?[['example','phrase','conditions']]:[])]){
     result.edges.push({status:'verified',source_id,target_id,relation_type,sutta_ref:ref,
       evidence_quote_pali:'private-pali',evidence_quote_sinhala:'private-sinhala',extra:'never export'});
   }
 }
 return result;
}

test('core and collection partition preserve every node, verified edge and anchor without quoting',()=>{
 const {old,core,shards}=shardGraph(graph());
 const iti=shards.get('iti');
 assert.deepEqual(core.nodes.concat(iti.nodes),old.nodes);
 assert.deepEqual(core.edges.concat(iti.edges).sort((a,b)=>a.edge_index-b.edge_index).map(({edge_index,...e})=>e),old.edges);
 assert.deepEqual(iti.anchors,old.anchors);
 assert.equal(core.entity_attestations.example.iti,1);
 assert.equal(core.web_shards.iti,'data/collections/iti.json');
 assert.match(JSON.stringify(iti),/"mentions"/);
 assert.doesNotMatch(JSON.stringify({core,iti}),/private-|evidence_quote_|never export/);
});

test('explicit private export keeps the exact bilingual pair only in its matching shard',()=>{
 const {core,shards}=shardGraph(graph(),{includeQuotes:true});
 assert.deepEqual(shards.get('iti').receipts['iti1#s1'],{pali:'private-pali',sinhala:'private-sinhala'});
 assert.deepEqual(core.receipts,{});
});

test('50,003-node structural corpus leaves the initial corpus-independent graph under 2 kB',()=>{
 const {core,shards}=shardGraph(graph(50_000));
 assert.equal(core.graph_counts.nodes,50_003);
 assert.equal(shards.get('iti').nodes.length,50_000);
 assert.equal(core.edges.length,1);
 assert.ok(Buffer.byteLength(JSON.stringify(core))<2_000);
});

test('refuses mixed-book structural endpoints and unverified edges',()=>{
 const wrong=graph(); wrong.collections.ud={};
 wrong.record_metadata['iti1#s1']={collection:'ud'};
 wrong.nodes.push({id:'iti1#s2',type:'Segment'});
 wrong.record_metadata['iti1#s2']={collection:'iti'};
 wrong.edges[0].source_id='iti1#s2';
 assert.throws(()=>shardGraph(wrong),/Cross-shard/);
 wrong.edges[0].status='needs_review';
 assert.throws(()=>shardGraph(wrong),/Expected only verified edges/);
});
