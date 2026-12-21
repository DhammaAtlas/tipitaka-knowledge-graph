import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {indexGraph} from './graph.mjs';
import {createGraphAssetReader} from './graph-assets.mjs';
import {buildMcpShards,CORE_ROUTE,shardRoute} from './shard-index.mjs';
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
 return {seen,graph,legacy};
}
test('cold discovery touches nothing; search, compare and directed path only read core',async()=>{
 const {graph,seen}=setup();
 assert.deepEqual(seen,[]);
 assert.equal((await graph.search('Adi'))[0].id,'a');
 assert.equal((await graph.compare('a',{limit:2})).texts.dhp.distinct_receipts,1);
 assert.equal((await graph.path('a','c',{directed:true})).hops[0].receipt.ref,'ud1.1#s02');
 assert.equal((await graph.search('paṭiccasamuppāda')).topic_matches[0].id,'dependent-origination');
 assert.deepEqual(seen,[CORE_ROUTE]);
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
