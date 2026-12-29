import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {resolve,sep} from 'node:path';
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
const rootData=process.env.GRAPH_TEST_DATA?pathToFileURL(resolve(process.env.GRAPH_TEST_DATA)+sep):new URL('../public/data/',import.meta.url);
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

test('bounded inactive shard LRU keeps explicit selected pins and rehydrates exact evidence',async()=>{
 const calls=[],loader=createGraphLoader({base,fetcher:fake(calls),shardLimit:1});
 await loader.loadCore();loader.setPins({shards:['dhp']});
 const initial=await loader.loadShard('dhp'),edge=initial.edges[0];
 await loader.loadShard('ud');await loader.loadShard('iti');
 assert.equal(loader.cacheState().shards,2);
 assert.equal(loader.hasBook('dhp'),true);assert.equal(loader.hasBook('ud'),false);
 assert.equal(initial.nodes.has('ud1.1#s01'),false); // immutable earlier snapshot
 assert.equal(loader.snapshot().edges[0],edge); // untouched validated edge identity
 const receipt=await loader.loadReceipt('dhp1','kn-dhp/0-0');
 assert.equal(receipt.anchor,'kn-dhp/0-0');
 loader.setPins({});assert.equal(loader.cacheState().shards,1);
 const full=await loader.loadScope('all');
 assert.deepEqual([...full.loadedBooks].sort(),['dhp','iti','ud']);
 assert.equal(full.edges.length,3);
 assert.equal(loader.metrics().at(-1).phase,'loadScope');
 loader.setPins({shards:['dhp']});assert.ok(loader.hasBook('dhp'));
 assert.equal((await loader.loadReceipt('dhp1','kn-dhp/0-0')).anchor,receipt.anchor);
 assert.ok(loader.metrics().length<=32);
});

test('invalid delta cannot mutate prior snapshot or evict a valid shard',async()=>{
 const files=structuredClone(fileMap);files['data/collections/ud.json'].nodes.push({id:'a',type:'Verse'});
 const loader=createGraphLoader({base,fetcher:fake([],files),shardLimit:1});
 const prior=await loader.loadShard('dhp');
 await assert.rejects(loader.loadShard('ud'),/Conflicting node type/);
 assert.equal(loader.snapshot(),prior);
 assert.equal(loader.hasBook('dhp'),true);
 assert.equal(loader.hasBook('ud'),false);
 assert.ok(!loader.snapshot().nodes.has('ud1.1#s01'));
});
test('duplicate conflicting edge evidence in the same delta fails closed',async()=>{
 const files=structuredClone(fileMap);files['data/collections/dhp.json'].edges.push({...files['data/collections/dhp.json'].edges[0],edge_index:999});
 const loader=createGraphLoader({base,fetcher:fake([],files)});
 const core=await loader.loadCore();
 await assert.rejects(loader.loadShard('dhp'),/Conflicting verified edge identity/);
 assert.equal(loader.snapshot(),core);
});

test('versioned overview batch rollback is atomic despite explicit pins, but preserves independent success',{skip:!existsSync(new URL('core_graph.json',rootData))},async()=>{
 const files=new Map();
 const fetcher=async url=>{
   const asset=new URL(url).pathname.replace('/study/data/','');
   if(!files.has(asset))files.set(asset,JSON.parse(readFileSync(new URL(asset,rootData),'utf8')));
   const body=structuredClone(files.get(asset));
   if(asset==='titles/ud.json')body.build_id='not-this-release',body.schema_version=99;
   return {ok:true,json:async()=>body};
 };
 const loader=createGraphLoader({base,fetcher});
 await loader.loadCore();loader.setPins({overviews:['ud','dhp']});
 await assert.rejects(loader.loadOverviewBooks(['dhp','ud']),{name:'ManifestMismatch'});
 assert.equal(loader.hasOverview('dhp'),false);assert.equal(loader.hasOverview('ud'),false);
 assert.equal(loader.snapshot().edges.length,0);
 const [batch,independent]=await Promise.allSettled([loader.loadOverviewBooks(['dhp','ud']),loader.loadOverview('dhp')]);
 assert.equal(batch.status,'rejected');assert.equal(independent.status,'fulfilled');assert.ok(loader.hasOverview('dhp'));
 assert.ok(loader.snapshot().edges.length>0);
});
test('overview LRU + concurrent receipt request preserve exact source locators and title coverage',{skip:!existsSync(new URL('core_graph.json',rootData))},async()=>{
 const loader=createGraphLoader({base,shardLimit:1,overviewLimit:1,fetcher:async url=>({
   ok:true,json:async()=>JSON.parse(readFileSync(new URL(new URL(url).pathname.replace('/study/data/',''),rootData),'utf8'))
 })});
 const core=await loader.loadCore();loader.setPins({shards:['dhp']});
 await loader.loadOverview('ud');await loader.loadOverview('iti');
 assert.ok(!loader.hasOverview('ud'));assert.ok(loader.hasOverview('iti'));
 const [receipt,other]=await Promise.all([loader.loadReceipt('dhp1'),loader.loadShard('ud')]);
 assert.equal(receipt.anchor,loader.snapshot().anchors.get('dhp1'));assert.ok(other.loadedBooks.has('ud'));
 await assert.rejects(loader.loadReceipt('dhp1','bad-anchor'),/verified passage locator/);
 assert.equal((await loader.loadReceipt('dhp1')).anchor,receipt.anchor);
 assert.equal(core.anchors.size,0);
 const expected=JSON.parse(readFileSync(new URL('titles/dhp.json',rootData),'utf8')).nodes.filter(n=>n.type==='Sutta').map(n=>n.id).sort();
 assert.deepEqual((await loader.loadTitleIndex('dhp')).map(n=>n.id).sort(),expected);
});

test('dossier pack hint is optional for older core but validated against canonical attestation membership',async()=>{
 const files=structuredClone(fileMap),core=files['data/core_graph.json'];
 core.nodes.find(n=>n.id==='a').node_tier='canonical';
 core.entity_dossier_packs={a:['dhp']};
 const calls=[],loader=createGraphLoader({base,fetcher:fake(calls,files)});
 const graph=await loader.loadCore();
 assert.deepEqual(calls,['data/core_graph.json']);
 assert.deepEqual([...graph.entityDossierPacks.get('a')],['dhp']);
 for(const invalid of [{a:['missing']},{a:['dhp','dhp']},{a:[]},{b:['dhp']}]) {
   files['data/core_graph.json'].entity_dossier_packs=invalid;
   await assert.rejects(createGraphLoader({base,fetcher:fake([],files)}).loadCore(),/Invalid dossier seed coverage/);
 }
});
