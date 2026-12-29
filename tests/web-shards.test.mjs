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
 const {old,core,shards,titleShards}=shardGraph(graph());
 const iti=shards.get('iti');
 assert.deepEqual(core.nodes.concat(iti.nodes),old.nodes);
 assert.deepEqual(core.edges.concat(iti.edges).sort((a,b)=>a.edge_index-b.edge_index).map(({edge_index,...e})=>e),old.edges);
 assert.deepEqual(iti.anchors,old.anchors);
 assert.equal(core.edges.length,0);assert.deepEqual(core.anchors,{});
 assert.deepEqual(titleShards.get('iti').edges,iti.edges.filter(e=>e.relation_type==='conditions'));
 assert.deepEqual(titleShards.get('iti').nodes,iti.nodes.filter(n=>n.type==='Vagga'));
 assert.equal(core.entity_attestations.example.iti,1);
 assert.deepEqual(core.entity_dossier_packs,{example:['iti']});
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
 assert.equal(shards.get('iti').nodes.length,50_001);
 assert.equal(core.edges.length,0);
 assert.deepEqual(core.record_metadata,{});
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

test('public export preserves asymmetric row locators but not source text, and rejects cross-release mixing by identity',()=>{
 const source=graph(),ref='iti1#s1';
 const source_entries={pali:[{page_idx:0,entry_idx:1},{page_idx:0,entry_idx:2}],sinhala:[{page_idx:0,entry_idx:1}]};
 Object.assign(source.record_metadata[ref],{bjt_anchor:source.anchors[ref],bjt_anchor_end:'kn-iti/0-2',source_entries});
 const first=shardGraph(source),iti=first.shards.get('iti');
 assert.deepEqual(iti.record_metadata[ref].source_entries,source_entries);
 assert.equal(iti.record_metadata[ref].bjt_anchor_end,'kn-iti/0-2');
 assert.equal(iti.schema_version,first.core.schema_version);
 assert.equal(iti.build_id,first.core.build_id);
 assert.equal(shardGraph(source).core.build_id,first.core.build_id);
 assert.notEqual(shardGraph(source,{includeQuotes:true}).core.build_id,first.core.build_id);
 source.anchors[ref]='kn-iti/0-3';
 assert.notEqual(shardGraph(source).core.build_id,first.core.build_id);
 assert.doesNotMatch(JSON.stringify(iti),/evidence_quote_|private-/);
});

test('manifest projection carries all locales, pinned source metadata and Romanized aliases',()=>{
 const source=graph();
 source.nodes[0].name_pali='නිබ්බාණ';
 const {core}=shardGraph(source);
 assert.deepEqual(core.nodes.find(n=>n.id==='example').aliases,['nibbāṇa']);
 assert.deepEqual(core.manifest.collections.iti.title,{si:'ඉතිවුත්තකය',pi:'ඉතිවුත්තක',en:'Itivuttaka'});
 assert.equal(core.manifest.collections.iti.source.reader,'iti');
 assert.match(core.manifest.collections.iti.source.url,/^https:\/\/raw\.githubusercontent\.com\/pathnirvana\/tipitaka\.lk\/[a-f\d]{40}\/public\/static\/text\/kn-iti\.json$/);
 assert.match(core.manifest.collections.iti.source.sha256,/^[a-f\d]{64}$/);
});

test('public indexes omit generic structural prose but retain names, entity descriptions and anchors',()=>{
 const source=graph();
 source.nodes[0].description='Curated concept description';
 source.nodes[2].description='Generated chapter caption';
 source.nodes[2].name_en='Chapter';
 const {core,shards}=shardGraph(source);
 assert.equal(core.nodes.find(n=>n.id==='example').description,'Curated concept description');
 const chapter=shards.get('iti').nodes.find(n=>n.id==='iti-chapter');
 assert.equal(chapter.name_en,'Chapter');
 assert.equal(Object.hasOwn(chapter,'description'),false);
 assert.equal(source.nodes[2].description,'Generated chapter caption');
 assert.equal(shards.get('iti').anchors['iti1#s1'],'kn-iti/0-1');
});
