import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {createGraphLoader} from './graph-loader.mjs';
import {conceptExplorer} from './concept-explorer-model.mjs';
import {compareAcrossTexts} from './cross-text-model.mjs';
import {verifiedFlyStops} from './fly-path-model.mjs';
import {dossierText} from './dossier-copy.mjs';

const fake=(source_id,relation_type,target_id,sutta_ref='dhp1',status='verified')=>({source_id,relation_type,target_id,sutta_ref,book:'dhp',status,id:JSON.stringify([source_id,relation_type,target_id,sutta_ref])});
const a=fake('mind','conditions','craving'), b=fake('craving','causes','suffering','dhp2'),c=fake('suffering','mentions','mind','dhp3'),d=fake('mind','quells','craving','dhp4','needs_review');
const graph={edges:[a,b,c,d],nodes:new Map(['mind','craving','suffering'].map(id=>[id,{id}])),anchors:new Map([['dhp1','kn-dhp/0-1'],['dhp2','kn-dhp/0-2'],['dhp3','kn-dhp/0-3'],['dhp4','kn-dhp/0-4']]),records:new Map()};
test('verified Fly Path retains exact original receipts and refuses incomplete or reverse routes',()=>{
 const A={edge:a,anchor:'kn-dhp/0-1'},B={edge:b,anchor:'kn-dhp/0-2'};
 assert.deepEqual(verifiedFlyStops(graph,[A,B]).stops.map(s=>s.edge),[a,b]);
 for(const wrong of [{...B,reverse:true},{edge:c},{edge:d},{...B,anchor:'kn-dhp/9-9'},{...B,available:false},{edge:{...b,id:'invented'}},{edge:fake('mind','causes','suffering')}]){
  const res=verifiedFlyStops(graph,[A,wrong]);assert.equal(res.stops.length,0);assert.equal(res.missing,1);
 }
 assert.equal(verifiedFlyStops(graph,[B,A]).stops.length,0,'disconnected/reordered route cannot fly');
 const guide=verifiedFlyStops(graph,[A,{available:false},B],'journey');assert.equal(guide.missing,1);assert.deepEqual(guide.stops.map(s=>s.index),[0,2]);
});
test('dossier and fly controls have all three presentation languages; no Taṇhā-specific label on another concept',()=>{
 for(const k of ['title','causes','causesDescription','outcomes','outcomesDescription','restraints','restraintsDescription','paper','night','fly','flyDescription','unavailable','progress','start','play','pause','previous','next','close','motion']){
  for(const lang of ['en','si','pi'])assert.notEqual(dossierText(lang,k,{name:'Nibbāna',total:2,current:1}),k);
 }
 assert.equal(dossierText('en','title',{name:'Nibbāna'}),'Concept dossier: Nibbāna');assert.doesNotMatch(dossierText('en','causes'),/craving/i);
});
test('all 74 canonical entities have a dossier with exactly source-grounded directional claims; single-book comparisons stay visible',async()=>{
 const loader=createGraphLoader({base:'https://local.example/',fetcher:async url=>({ok:true,json:async()=>JSON.parse(await fs.readFile(new URL('../public'+new URL(url).pathname,import.meta.url),'utf8'))})});
 let g=await loader.loadCore();g=await loader.loadOverviewBooks(Object.keys(g.books));
 const entities=[...g.nodes.values()].filter(n=>n.node_tier==='canonical');const report=JSON.parse(await fs.readFile(new URL('../../graph/verification_report.json',import.meta.url),'utf8'));assert.equal(entities.length,report.node_tiers.canonical);assert.ok(entities.length>=74);
 let all=0,withSingle=0;
 for(const n of entities){const m=conceptExplorer(g,n.id);all+=m.total;
  const expected=(g.links.get(n.id)??[]).filter(e=>e.status==='verified'&&e.source_id!==e.target_id&&(
   e.target_id===n.id&&['causes','conditions','leads_to','quells','restrains'].includes(e.relation_type)||
   e.source_id===n.id&&['causes','conditions','leads_to'].includes(e.relation_type)));
  assert.equal(m.total,expected.length,n.id);
  for(const item of [...m.buckets.conditions,...m.buckets.outcomes,...m.buckets.restraints]){
   assert.ok(item.sourceLinks.pali.endsWith('/pali'));assert.ok(item.sourceLinks.sinhala.endsWith('/sinh'));
   assert.equal(g.anchors.get(item.edge.sutta_ref),item.anchor);
  }
  assert.deepEqual(m.coverage.missing,[],n.id);
  if(m.coverage.attestedReceipts){const compare=compareAcrossTexts(g,n,{includeSingle:true});assert.ok(compare,n.id);if(compare.bookCount===1)withSingle++;}
 }
 assert.ok(all>400);console.info('all canonical dossier claims',all,'single-book',withSingle);
});
