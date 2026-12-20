import {readFile} from 'node:fs/promises';
import test from 'node:test';
import assert from 'node:assert/strict';
import {connectedConceptGroups} from './connection-model.mjs';
import {scopeGraph,verifiedGraph} from './logic.mjs';
import {relationLabel,t} from './i18n.mjs';
import {normalizeManifest} from './manifest.mjs';
const readGraphManifest=async()=>normalizeManifest(JSON.parse(await readFile(new URL('../public/data/core_graph.json',import.meta.url),'utf8')));

const concept=id=>({id,type:'Concept'});
const edge=(source_id,target_id,relation_type,sutta_ref,status='verified')=>({source_id,target_id,relation_type,sutta_ref,status});
test('grouping preserves input predicate directions, dedupes receipts, and omits unverified/structural neighbors',()=>{
 const focus='mind', nodes=new Map([[focus,concept(focus)],['b',concept('b')],['c',concept('c')],['v',{id:'v',type:'Verse'}]]);
 const links=new Map([[focus,[edge('mind','b','leads_to','dhp11'),edge('mind','b','leads_to','dhp2'),edge('mind','b','leads_to','dhp2'),
   edge('c','mind','guards','ud4.1#s03'),edge('v','mind','mentions','dhp10'),edge('mind','c','causes','dhp13','needs_review')]]]);
 const groups=connectedConceptGroups({nodes,links},focus);
 assert.deepEqual(groups.map(g=>[g.relation,g.outgoing]),[['leads_to',true],['guards',false]]);
 assert.deepEqual(groups[0].items[0].receipts.map(e=>e.sutta_ref),['dhp2','dhp11']);
 assert.equal(groups[1].items[0].receipts[0].source_id,'c');
});
test('all released relation labels have distinct Pāli renderings and Sinhala/English parity',async tctx=>{
 let graph,manifest;try{graph=JSON.parse(await readFile(new URL('../../graph/verified_graph.json',import.meta.url),'utf8'));manifest=await readGraphManifest();}
 catch(e){if(e.code==='ENOENT')return tctx.skip('Build the verified graph.');throw e;}
 for(const relation of new Set(graph.edges.map(e=>e.relation_type))){
   const en=relationLabel(relation,'en'),si=relationLabel(relation,'si'),pi=relationLabel(relation,'pi');
   assert.match(si,/[\u0d80-\u0dff]/,relation);assert.match(pi,/[\u0d80-\u0dff]/,relation);assert.match(en,/[A-Za-z]/,relation);
   assert.notEqual(si,pi,relation);
 }
 assert.equal(relationLabel('straightens','si'),'සෘජු කරයි');
 assert.equal(relationLabel('straightens','pi'),'උජුං කරොති');
 assert.equal(t('si','connectedConcepts'),'සම්බන්ධ ධර්ම කරුණු');
 const verified=verifiedGraph(graph,{manifest});const scope=scopeGraph(verified,'dhp');
 const pandita=connectedConceptGroups(scope,'pandita');
 for(const g of pandita)for(const item of g.items)for(const e of item.receipts)assert.equal(e.book,'dhp');
 assert.deepEqual(pandita.find(g=>g.relation==='straightens').items.map(x=>[x.node.id,x.receipts[0].sutta_ref]),[['citta','dhp33']]);
 const contrast=pandita.find(g=>g.relation==='contrasts_with');
 assert.equal(contrast.outgoing,false);
 assert.deepEqual(contrast.items.map(x=>[x.node.id,x.receipts[0].sutta_ref]),[['bala','dhp63']]);
});

test('canonical focus adds only existing one-hop semantic edges; show-all restores real canonical isolates',async tctx=>{
 const {constellation}=await import('./logic.mjs');
 const {expandCanonicalFocus}=await import('./connection-model.mjs');
 let graph,manifest;try{graph=JSON.parse(await readFile(new URL('../../graph/verified_graph.json',import.meta.url),'utf8'));manifest=await readGraphManifest();}
 catch(e){if(e.code==='ENOENT')return tctx.skip('Build the verified graph.');throw e;}
 const dhp=scopeGraph(verifiedGraph(graph,{manifest}),'dhp'),base=constellation(dhp,'canonical');
 assert.equal(expandCanonicalFocus(base,dhp),base);
 const expanded=expandCanonicalFocus(base,dhp,{focusIds:['pandita']});
 assert.ok(expanded.nodes.has('solid_rock'));
 assert.ok(expanded.edges.some(e=>e.source_id==='pandita'&&e.target_id==='solid_rock'&&e.sutta_ref==='dhp81'));
 assert.ok(expanded.edges.every(e=>e.status==='verified'&&e.book==='dhp'&&e.relation_type!=='mentions'));
 assert.ok(!expanded.nodes.has('dhp81'));
 const all=expandCanonicalFocus(base,dhp,{showAll:true});
 assert.deepEqual(all.edges,base.edges);
 assert.ok([...dhp.nodes.values()].filter(n=>n.node_tier==='canonical').every(n=>all.nodes.has(n.id)));
});
