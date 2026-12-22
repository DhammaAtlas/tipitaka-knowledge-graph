import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {gzipSync} from 'node:zlib';
import test from 'node:test';
import {indexGraph} from './graph.mjs';
import {createGraphAssetReader} from './graph-assets.mjs';
import {buildMcpShards,buildMcpIndex,CORE_ROUTE,shardRoute} from './shard-index.mjs';
import {adjacencyId,adjacencyIds,encodeMembership,decodeMembership} from './partitions.mjs';
import {decodeMcpPartition,encodeMcpPartition} from './partition-codec.mjs';
import {indexShardedGraph} from './sharded.mjs';

const nodes=[
 {id:'a',type:'Concept',node_tier:'canonical',name_en:'First',name_pali:'පාලි',name_sinhala:'පළමු',aliases:['Ādi']},
 {id:'b',type:'Concept',node_tier:'canonical',name_en:'Second',name_pali:'දුතිය',name_sinhala:'දෙවැනි'},
 {id:'c',type:'Concept',node_tier:'canonical',name_en:'Third',name_pali:'තතිය',name_sinhala:'තුන්වැනි'},
 {id:'dhp1',type:'Verse'},{id:'dhp2',type:'Verse'},{id:'dhp-vagga-1',type:'Vagga',name_en:'First chapter',name_pali:'පඨම වග්ග',name_sinhala:'පළමු පරිච්ඡේදය'},
 {id:'ud1.1#s02',type:'Segment'}, {id:'iti1#s01',type:'Segment'},
];
const edge=(source_id,target_id,relation_type,sutta_ref)=>({source_id,target_id,relation_type,sutta_ref,status:'verified',evidence_quote_pali:'p',evidence_quote_sinhala:'s'});
const anchors={dhp1:'kn-dhp/0-1',dhp2:'kn-dhp/0-2','ud1.1#s02':'kn-ud/0-1','iti1#s01':'kn-iti/0-1'};
const entries={pali:[{page_idx:0,entry_idx:1},{page_idx:1,entry_idx:0}],sinhala:[{page_idx:0,entry_idx:1},{page_idx:1,entry_idx:0}]};
const fixture={
 nodes, anchors, collections:{dhp:{filename:'kn-dhp'},ud:{filename:'kn-ud'},iti:{filename:'kn-iti'}},
 edges:[edge('dhp1','a','mentions','dhp1'),edge('dhp2','b','mentions','dhp2'),
   edge('dhp1','dhp-vagga-1','part_of','dhp1'),edge('dhp2','dhp-vagga-1','part_of','dhp2'),
   edge('ud1.1#s02','c','mentions','ud1.1#s02'),edge('iti1#s01','c','mentions','iti1#s01'),
   edge('a','c','conditions','ud1.1#s02')],
 record_metadata:Object.fromEntries(Object.keys(anchors).map(ref=>[ref,{bjt_anchor:anchors[ref],collection:ref.match(/^[a-z]+/)[0],kind:ref.includes('#')?'segment':'verse',
  sutta_id:ref.split('#')[0],...(ref==='dhp1'?{bjt_anchor_end:'kn-dhp/1-0',source_entries:entries}:{})}])),
};
function setup(raw=fixture){
 const {mcpCore,mcpShards,legacy}=buildMcpShards(raw);
 const seen=[];
 const graph=indexShardedGraph(async route=>{
  seen.push(route);
  if(route===CORE_ROUTE)return mcpCore;
  for(const [book,shard] of mcpShards)if(route===shardRoute(book))return shard;
  throw Error('unexpected route: '+route);
 });
 return {seen,graph,legacy,mcpCore,mcpShards};
}
test('cold discovery touches nothing, search uses only root, scoped queries open one book, cross-book queries open only incident partitions',async()=>{
 const {graph,seen,mcpCore}=setup();
 assert.deepEqual(seen,[]);
 assert.equal((await graph.search('Adi'))[0].id,'a');
 assert.equal((await graph.search('paṭiccasamuppāda')).topic_matches[0].id,'dependent-origination');
 assert.deepEqual(seen,[CORE_ROUTE]);
 assert.equal((await graph.compare('a',{limit:2,collection:'dhp'})).texts.dhp.distinct_receipts,1);
 assert.deepEqual(seen,[CORE_ROUTE,shardRoute('dhp')]);
 assert.equal((await graph.compare('a',{limit:2})).texts.dhp.distinct_receipts,1);
 assert.deepEqual(seen,[CORE_ROUTE,shardRoute('dhp'),shardRoute(adjacencyId('a'))]);
 assert.equal((await graph.path('a','c',{directed:true})).hops[0].receipt.ref,'ud1.1#s02');
 assert.deepEqual(seen,[CORE_ROUTE,shardRoute('dhp'),shardRoute(adjacencyId('a'))]);
 for(const key of ['edges','anchors','record_metadata','compare_summary','structural_books'])assert.ok(!Object.hasOwn(mcpCore,key));
});
test('one-book receipt and structural browsing are lazy and ranges preserve source entries',async()=>{
 const {graph,seen}=setup();
 const r=await graph.receipt('dhp1');
 assert.deepEqual(r.source_entries,entries);
 assert.equal(r.bjt_anchor_end,'kn-dhp/1-0');
 assert.equal(r.source_pali,'https://tipitaka.lk/kn-dhp/0-1/pali');
 assert.equal(r.pali,undefined);
 assert.deepEqual(seen,[CORE_ROUTE,shardRoute('dhp')]);
 const path=await graph.path('a','b',{collection:'dhp'});
 assert.equal(path.distance,4);assert.deepEqual(seen,[CORE_ROUTE,shardRoute('dhp')]);
 const r2=await graph.path('a','b');
 assert.equal(r2.distance,4);
 assert.ok(seen.slice(2).every(route=>adjacencyIds.some(id=>shardRoute(id)===route)));
 assert.equal(new Set(seen.slice(2)).size,seen.slice(2).length);
 assert.equal((await graph.receipt('mn10')).reason,'not_indexed');
});
test('external bytes validated and coincident requests deduplicate; tampering is not cached',async()=>{
 const route='/data/core_graph.json', content=Buffer.from('{"ok":true}'), sha256=createHash('sha256').update(content).digest('hex');
 let calls=0;
 const good=createGraphAssetReader({[route]:{size:content.length,sha256}},{origin:'https://assets.example/release/',fetchImpl:async(url,opts)=>{
  calls++;assert.equal(url.href,'https://assets.example/release/data/core_graph.json');assert.equal(opts.redirect,'manual');return new Response(content);
 }});
 assert.deepEqual(await Promise.all([good.json(route),good.json(route)]),[{ok:true},{ok:true}]);assert.equal(calls,1);
 assert.throws(()=>createGraphAssetReader({'/etc/private':{size:1,sha256}}),/Invalid/);
 const bad=createGraphAssetReader({[route]:{size:content.length,sha256}},{fetchImpl:()=>{throw Error('unsafe fallback');}});
 const fs={fetch:async()=>{calls++;return new Response('{"ok":null}');}};
 await assert.rejects(bad.json(route,{ASSETS:fs}),/integrity/);
 await assert.rejects(bad.json(route,{ASSETS:fs}),/integrity/);
 assert.equal(calls,3);
});
test('cold actual corpus responses preserve full-index evidence and ordering',async t=>{
 if(!process.env.TIPITAKA_TEST_GRAPH)return t.skip('set TIPITAKA_TEST_GRAPH');
 const input=JSON.parse(await readFile(process.env.TIPITAKA_TEST_GRAPH,'utf8'));
 const {graph,legacy}=setup(input), full=indexGraph(legacy,{sourceFree:true});
 for(const id of ['nibbana','citta','tanha','dukkha','metta'])assert.deepEqual(await graph.compare(id),full.compare(id));
 for(const [from,to,options] of [['tanha','dukkha',{}],['nibbana','dukkha',{}],['metta','citta',{}],['tanha','citta',{collection:'dhp'}],['becoming','jati',{directed:true}]]){
  assert.deepEqual(await graph.path(from,to,options),full.path(from,to,options));
 }
});

test('an implicit platform ASSETS binding cannot shadow the pinned release URL',async()=>{
 const route='/data/core_graph.json',content=Buffer.from('{"id":"pinned-release"}');
 const sha256=createHash('sha256').update(content).digest('hex');
 const reader=createGraphAssetReader({[route]:{size:content.length,sha256}},{
   origin:'https://assets.example/release/',
   fetchImpl:async url=>{assert.equal(url.href,'https://assets.example/release/data/core_graph.json');return new Response(content);},
 });
 const env={ASSETS:{fetch:()=>{throw Error('Default platform assets must not be used.');}}};
 assert.deepEqual(await reader.json(route,env),{id:'pinned-release'});
});

test('a release object redirect is rejected without following it',async()=>{
 const route='/data/core_graph.json',content=Buffer.from('{}');
 const sha256=createHash('sha256').update(content).digest('hex');
 let calls=0;
 const reader=createGraphAssetReader({[route]:{size:content.length,sha256}},{
   origin:'https://assets.example/release/',
   fetchImpl:async (url,opts)=>{calls++;assert.equal(opts.redirect,'manual');return new Response(null,{status:302,headers:{location:'https://example.net/'}});},
 });
 await assert.rejects(reader.json(route),/302/);
 assert.equal(calls,1);
});

test('synthetic 2x/5x/10x corpus grows receipts and semantic edges while startup root stays flat',()=>{
 const size=n=>gzipSync(JSON.stringify(n),{level:9}).byteLength;
 const results=[];
 for(const multiplier of [1,2,5,10]){
   const raw=structuredClone(fixture);
   // Independently verified synthetic fixture only; never emitted as live assets.
   // Add both structural and semantic edges, locators and nodes. Membership
   // remains identical across multipliers and IDs/labels are deliberately unique.
   for(let i=1;i<=100*multiplier;i++){
     const ref='dhp'+(i+1000);
     raw.nodes.push({id:ref,type:'Verse'});
     raw.anchors[ref]='kn-dhp/'+i+'-1';
     raw.record_metadata[ref]={collection:'dhp',kind:'verse',sutta_id:ref,bjt_anchor:raw.anchors[ref]};
     raw.edges.push(edge(ref,'a','mentions',ref),edge(ref,'dhp-vagga-1','part_of',ref),edge('a','b','conditions',ref));
   }
   const {mcpCore,mcpShards}=buildMcpShards(raw);
   // Build ID is a fixed-length digest; allow small entropy fluctuation.
   results.push(size(mcpCore));
   assert.equal(mcpShards.get('dhp').edges.length,4+300*multiplier);
   assert.equal(mcpCore.nodes.length,3);
   assert.equal(Object.keys(mcpCore.entity_books).length,3);
 }
 assert.ok(Math.max(...results)-Math.min(...results)<32,JSON.stringify(results));
 console.log('Synthetic root gzip bytes (1x,2x,5x,10x): '+results.join(', '));
});
test('partition rejects cross-release rows and wrong route ownership',async()=>{
 const {mcpCore,mcpShards}=setup();
 const get=route=>route===CORE_ROUTE?mcpCore:mcpShards.get(route.split('/').at(-1).replace('.json',''));
 const stale=indexShardedGraph(async route=>{const raw=get(route);return route===shardRoute('dhp')?{...raw,build_id:'wrong'}:raw;});
 await assert.rejects(stale.receipt('dhp1'),/mismatched/);
 const wrong=indexShardedGraph(async route=>{const raw=get(route);if(route!==shardRoute('dhp'))return raw;const decoded=decodeMcpPartition(raw);const edge=decodeMcpPartition(get(shardRoute('ud'))).edges[0];const meta=decodeMcpPartition(get(shardRoute('ud'))).record_metadata[edge.sutta_ref];decoded.edges.push({...decoded.edges[0],edge_index:1000,sutta_ref:edge.sutta_ref});decoded.anchors[edge.sutta_ref]=meta.bjt_anchor;decoded.record_metadata[edge.sutta_ref]=meta;return encodeMcpPartition(decoded);});
 await assert.rejects(wrong.receipt('dhp1'),/Misrouted/);
});

test('MCP partition tuple codec is lossless and fails closed on invalid dictionaries',()=>{
 const {mcpShards}=setup();
 for(const wire of mcpShards.values()){
   const decoded=decodeMcpPartition(wire);
   assert.deepEqual(encodeMcpPartition(decoded),wire);
 }
 const wire=mcpShards.get('dhp');
 assert.throws(()=>decodeMcpPartition({...wire,edges:[[999999999,0,0,0,0]]}),/Invalid MCP partition/);
 assert.throws(()=>decodeMcpPartition({...wire,endpoint_ids:[...wire.endpoint_ids,wire.endpoint_ids[0]]}),/Invalid MCP partition/);
 assert.doesNotMatch(JSON.stringify([...mcpShards.values()]),/evidence_quote_/);
});

test('all checked-in golden tool queries preserve exact monolithic responses, including path ties and range anchors',async t=>{
 if(!process.env.TIPITAKA_TEST_GRAPH)return t.skip('set TIPITAKA_TEST_GRAPH');
 const input=JSON.parse(await readFile(process.env.TIPITAKA_TEST_GRAPH,'utf8'));
 const cases=JSON.parse(await readFile(new URL('../evals/golden_queries.json',import.meta.url),'utf8')).cases;
 const {graph,legacy}=setup(input),full=indexGraph(legacy,{sourceFree:true});
 const call=(idx,c)=>{
   const {query,ref,concept_id,from_concept,to_concept,...options}=c.args;
   switch(c.tool){
     case 'search_concepts':return idx.search(query,options);
     case 'get_verse_receipt':return idx.receipt(ref,options);
     case 'compare_concept_across_texts':return idx.compare(concept_id,options);
     case 'find_sutta_path':return idx.path(from_concept,to_concept,options);
     default:throw Error('Unknown golden test tool.');
   }
 };
 for(const c of cases)assert.deepEqual(await call(graph,c),call(full,c),c.id);
 console.log('Exact golden response parity: '+cases.length+'/'+cases.length);
});

test('compact membership bitsets preserve exact collection membership and reject unknown/padded values',()=>{
 const books=Array.from({length:740},(_,i)=>'book-'+String(i).padStart(3,'0'));
 const selected=books.filter((_,i)=>i%7===0||i===739);
 const bits=encodeMembership(selected,books);
 assert.deepEqual(decodeMembership(bits,books),selected);
 assert.equal(bits.length,186);
 assert.throws(()=>encodeMembership(['not-indexed'],books),/Unknown collection/);
 assert.throws(()=>decodeMembership(bits.slice(0,-2),books),/bitset/);
 assert.throws(()=>decodeMembership(bits.slice(0,-2)+'ff',books),/padding/);
});
