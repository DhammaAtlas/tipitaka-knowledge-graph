import test from 'node:test';
import assert from 'node:assert/strict';
import {conceptCoverage,conceptExplorer} from './concept-explorer-model.mjs';
import {scopeGraph,BOOKS} from './logic.mjs';
import {editorialDisplay} from './reading-model.mjs';
import {t} from './i18n.mjs';
import {tanhaScopesSi} from './tanha-editorial-si.mjs';
const node=id=>({id,type:'Concept',node_tier:'canonical',name_en:id,name_pali:id,name_sinhala:id});
const edge=(source_id,relation_type,target_id,sutta_ref,book='dhp',status='verified')=>({source_id,relation_type,target_id,sutta_ref,book,status});
function fixture(){
 const nodes=new Map(['tanha','feeling','dukkha','panna','fear','nibbana'].map(id=>[id,node(id)]));
 const a=edge('feeling','conditions','tanha','ud1.1#s02','ud');
 const b=edge('tanha','causes','dukkha','dhp338');
 const c=edge('panna','quells','tanha','dhp216');
 const d=edge('tanha','causes','fear','dhp338');
 const e=edge('tanha','leads_to','dukkha','dhp1','dhp','needs_review');
 const f=edge('tanha','quells','nibbana','dhp2');
 const h=edge('panna','conditions','tanha','dhp4','ud');
 const j=edge('tanha','contrasts_with','nibbana','dhp5');
 const edges=[a,b,c,d,e,f,h,j,b];
 const links=new Map();for(const e of edges)for(const id of [e.source_id,e.target_id])links.set(id,[...(links.get(id)??[]),e]);
 const anchors=new Map(['dhp1','dhp2','dhp4','dhp5','dhp216','dhp338'].map(ref=>[ref,'kn-dhp/0-1']));
 anchors.set('ud1.1#s02','kn-ud/0-9');
 const memberships=new Map([...nodes.keys()].map(id=>[id,new Set(['dhp','ud'])]));
 const graph={nodes,edges,links,anchors,memberships,records:new Map(),books:BOOKS,collection:'all',partitioned:true,entityAttestations:new Map([['tanha',new Map([['dhp',8],['ud',2],['iti',1]])]]),loadedOverviews:new Set(['dhp','ud']),loadedBooks:new Set()};
 return {graph,a,b,c,d};
}
test('verified directed links: exclude inverse, duplicates, review and wrong collection',()=>{
 const {graph,a,b,c,d}=fixture(),x=conceptExplorer(graph);
 assert.deepEqual(x.buckets.conditions.map(i=>i.edge),[a]);
 assert.deepEqual(x.buckets.outcomes.map(i=>i.edge),[b,d]);
 assert.deepEqual(x.buckets.restraints.map(i=>i.edge),[c]);
 assert.equal(x.total,4);
 assert.equal(x.buckets.conditions[0].sourceLinks.pali,'https://tipitaka.lk/kn-ud/0-9/pali');
});
test('scope and coverage distinguish unloaded summaries and do not infer absence',()=>{
 const {graph}=fixture(),scoped=scopeGraph(graph,'dhp');
 assert.deepEqual(conceptCoverage(graph),{loaded:2,total:3,missing:['iti'],canonicalBooks:3,attestedReceipts:11});
 assert.equal(conceptExplorer(scoped).total,3);
 graph.nodes.get('tanha').node_tier='contextual_phrase';assert.equal(conceptExplorer(graph).total,0);
});
test('localized UI title and nineteen modern commentary explanations',()=>{
 for(const k of ['conceptExplorerTitle','conceptCauses','conceptOutcomes','conceptRestraints','conceptComparison','conceptOpenReceipt','conceptLoadSummaries']){
 assert.notEqual(t('en',k),k);assert.match(t('sinhala',k),/[\u0d80-\u0dff]/u);assert.match(t('pali',k),/[\u0d80-\u0dff]/u);}
 assert.equal(Object.keys(tanhaScopesSi).length,19);
 for(const [scope,si] of Object.entries(tanhaScopesSi)){assert.equal(editorialDisplay({editorial_scope:scope},'sinhala').visibleScope,si);assert.equal(editorialDisplay({editorial_scope:scope},'en').visibleScope,scope);}
});
