import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {createGraphLoader,graphAsset,bookForReference} from './graph-loader.mjs';
import {scopeGraph} from './logic.mjs';
import {renderBudget} from './render-budget.mjs';
import {compareAcrossTexts} from './cross-text-model.mjs';
const base='https://example.test/study/index.html?lang=si';
const concept=id=>({type:'Concept',id,name_en:id});
const e=(source_id,target_id,sutta_ref,relation_type)=>({source_id,target_id,sutta_ref,relation_type,status:'verified'});
const fileMap={
 'data/core_graph.json':{
   nodes:[concept('a'),concept('b'),concept('c')],
   edges:[e('a','b','dhp1','conditions')],
   anchors:{dhp1:'kn-dhp/0-0'},
   graph_counts:{edges:3},collection_counts:{dhp:{suttas:1,receipts:1,edges:2}},
   entity_attestations:{a:{dhp:1,ud:1,iti:2},b:{dhp:1}},
   web_shards:{dhp:'data/collections/dhp.json',ud:'data/collections/ud.json',iti:'data/collections/iti.json'},
 },
 'data/collections/dhp.json':{collection:'dhp',nodes:[{type:'Verse',id:'dhp1'}],edges:[e('dhp1','b','dhp1','mentions')],anchors:{dhp1:'kn-dhp/0-0'},receipts:{dhp1:{pali:'Pāli',sinhala:'සිංහල'}}},
 'data/collections/ud.json':{collection:'ud',nodes:[{type:'Segment',id:'ud1.1#s01'}],edges:[e('ud1.1#s01','a','ud1.1#s01','mentions')],anchors:{'ud1.1#s01':'kn-ud/1-0'},receipts:{'ud1.1#s01':{pali:'Pāli',sinhala:'සිංහල'}}},
 'data/collections/iti.json':{collection:'iti',nodes:[],edges:[],receipts:{}},
};
const fake=(events,files=fileMap)=>async url=>{
 const path=new URL(url).pathname.replace('/study/','');
 events.push(path);
 const body=files[path];
 return {ok:!!body,json:async()=>structuredClone(body)};
};
test('Canonical bootstrap hits only core; attestation memberships and cross-text counts are not inferred edges',async()=>{
 const calls=[],loader=createGraphLoader({base,fetcher:fake(calls)});
 const graph=await loader.loadCore();
 assert.deepEqual(calls,['data/core_graph.json']);
 assert.equal(graph.edges.length,1);
 assert.equal(graph.loadedBooks.size,0);
 assert.equal(graph.memberships.get('a').size,3);
 assert.equal(compareAcrossTexts(graph,'a').bookCount,3);
 assert.ok(compareAcrossTexts(graph,'a').sections[1].needsLoad);
 const scoped=scopeGraph(graph,'ud');assert.ok(scoped.nodes.has('a'));assert.equal(scoped.edges.length,0);
});
test('explicit passage coalesces matching shard fetch; merge preserves core semantic edge identity',async()=>{
 const calls=[],loader=createGraphLoader({base,fetcher:fake(calls)});
 const graph=await loader.loadCore();
 const source=await Promise.all([loader.loadReceipt('dhp1','kn-dhp/0-0'),loader.loadShard('dhp'),loader.loadShard('dhp')]);
 assert.equal(source[0].anchor,'kn-dhp/0-0');
 assert.equal(source[0].pali,undefined); // public mode always reads source separately
 assert.deepEqual(calls,['data/core_graph.json','data/collections/dhp.json']);
 assert.equal(loader.snapshot().edges[0].id,graph.edges[0].id);
 await loader.loadScope('all');
 assert.deepEqual(new Set(calls),new Set(Object.keys(fileMap)));
 assert.equal(loader.snapshot().edges.length,3);
 assert.equal(loader.snapshot().edges[0].id,graph.edges[0].id);
});
test('local private shard pairs retain original Unicode, while source anchor mismatch rejects',async()=>{
 const calls=[],loader=createGraphLoader({base,fetcher:fake(calls),linked:false});
 assert.deepEqual(await loader.loadReceipt('dhp1','kn-dhp/0-0'),{anchor:'kn-dhp/0-0',pali:'Pāli',sinhala:'සිංහල',record:undefined,manifest:null});
 await assert.rejects(loader.loadReceipt('dhp1','kn-dhp/1-1'),/verified passage locator/);
});
test('shards with conflicting anchors are not published into an otherwise healthy graph',async()=>{
 const files=structuredClone(fileMap);files['data/collections/dhp.json'].anchors.dhp1='kn-dhp/7-2';
 const calls=[],loader=createGraphLoader({base,fetcher:fake(calls,files)});
 await loader.loadCore();
 await assert.rejects(loader.loadShard('dhp'),/Conflicting source locators/);
 assert.equal(loader.snapshot().nodes.has('dhp1'),false);
 assert.equal(loader.snapshot().edges.length,1);
});
test('graph asset manifests are relative, same-origin and constrained to data directory',()=>{
 assert.equal(graphAsset(base,'data/collections/dhp.json').pathname,'/study/data/collections/dhp.json');
 for(const path of ['https://untrusted.test/data.json','../data/core_graph.json','data/a/../dhp.json','data/dhp.json?x=y','data/%2e%2e/dhp.json','data/dhp.json#anchor'])
   assert.throws(()=>graphAsset(base,path),/Invalid graph file path/);
 assert.equal(bookForReference('ud1.1#s02'),'ud');
 assert.equal(bookForReference('Dhp 23'),'dhp');
 assert.equal(bookForReference('ITI-vagga-04'),'iti');
 assert.equal(bookForReference('regular search'),null);
});
test('renderer budget keeps explicit focus and never discards complete searchable graph data',async()=>{
 const loader=createGraphLoader({base,fetcher:fake([])});
 const graph=await loader.loadScope('all');
 const important=graph.edges.find(e=>e.sutta_ref==='ud1.1#s01');
 const bounded=renderBudget(graph,{nodeLimit:2,edgeLimit:1,keepEdges:[important.id]});
 assert.equal(bounded.renderLimited,true);
 assert.ok(bounded.nodes.has(important.source_id)&&bounded.nodes.has(important.target_id));
 assert.deepEqual(bounded.edges.map(e=>e.id),[important.id]);
 assert.ok(graph.nodes.has('dhp1'));
});
const rootData=new URL('../public/data/',import.meta.url);
test('generated public web assets are core-only on startup and merge to complete original verified totals',{skip:!existsSync(new URL('core_graph.json',rootData))},async()=>{
 const calls=[],loader=createGraphLoader({base,fetcher:async url=>{
   const asset=new URL(url).pathname.replace('/study/data/','');calls.push(asset);
   return {ok:true,json:async()=>JSON.parse(readFileSync(new URL(asset,rootData),'utf8'))};
 }});
 const core=await loader.loadCore();
 assert.deepEqual(calls,['core_graph.json']);
 assert.ok(core.nodes.size<core.corpusCounts.nodes);
 assert.equal(core.edges.length,0);assert.equal(core.anchors.size,0);
 const overview=await loader.loadOverview('dhp');
 assert.equal(overview.loadedBooks.size,0);assert.ok(overview.loadedOverviews.has('dhp'));
 assert.ok(overview.edges.length>0);assert.ok(overview.edges.every(e=>!['mentions','part_of'].includes(e.relation_type)));
 const same=overview.edges[0].id;
 const merged=await loader.loadScope('all');
 assert.equal(merged.edges.length,core.corpusCounts.edges);
 assert.equal(merged.nodes.size,core.corpusCounts.nodes);
 assert.equal(merged.anchors.size,core.corpusCounts.receipts);
 assert.ok(merged.edges.some(e=>e.id===same));
 assert.deepEqual([...merged.loadedBooks].sort(),Object.keys(core.books).sort());
});
