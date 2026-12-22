import test from 'node:test';import assert from 'node:assert/strict';
import {key,label,shortest,verifiedGraph} from './logic.mjs';
const sample=(s,t,status='verified')=>({source_id:s,target_id:t,status,sutta_ref:'dhp1',evidence_quote_pali:'P',evidence_quote_sinhala:'S'});
const nodes=['a','b','c','d'].map(id=>({id}));
test('case, Latin accents and joiners fold without erasing Sinhala vowel marks',()=>{
 assert.equal(key(' Nibbāṇa '),'nibbana');
 assert.equal(key('නිවන්'),key('නි\u200dවන්'));
 assert.notEqual(key('සිත'),key('සත'));
});
test('path uses only verified links, undirected for browsing',()=>{
 const g=verifiedGraph({nodes,edges:[sample('a','b'),sample('c','b'),sample('a','c','needs_review')]});
 assert.deepEqual(shortest(g,'a','c'),{nodes:['a','b','c'],edges:[0,1]});
 assert.equal(shortest(g,'a','d'),null);
});
test('missing or invalid receipts and duplicate IDs fail closed',()=>{
 assert.throws(()=>verifiedGraph({nodes,edges:[{...sample('a','b'),evidence_quote_sinhala:''}]}));
 assert.throws(()=>verifiedGraph({nodes:[nodes[0],nodes[0]],edges:[]}));
 assert.throws(()=>verifiedGraph({nodes,edges:[sample('a','unknown')]}));
});

import {preferredPath,viewGraph,hubLabels,mainCluster} from './logic.mjs';
test('semantic route beats shorter non-semantic route, preserving exact edge receipts',()=>{
 const nodes=['a','b','c','d','dhp1'].map(id=>({id,type:id==='dhp1'?'Verse':'Concept'}));
 const semantic=(a,b)=>({...sample(a,b),relation_type:'leads_to'});
 const g=verifiedGraph({nodes,edges:[sample('a','d'),semantic('a','b'),semantic('b','c'),semantic('c','d'),sample('c','dhp1')]});
 assert.deepEqual(preferredPath(g,'a','d'),{nodes:['a','b','c','d'],edges:[1,2,3],semanticOnly:true});
 assert.equal(preferredPath(g,'a','dhp1').semanticOnly,false);
 assert.equal(viewGraph(g,'concept').nodes.size,4);
 assert.equal(viewGraph(g,'concept').edges.length,3);
 assert.equal(viewGraph(g,'full').edges.length,5);
});

test('analytic names without a Pāli label expose the technical reference rather than English',()=>{assert.equal(label({id:'id',name_pali:'—',name_en:'Analytic node'},'pali'),'id');});

test('filters semantic isolates visually without removing them from search data',()=>{
 const nodes=[{id:'a',type:'Concept'},{id:'b',type:'Concept'},{id:'c',type:'Concept'},{id:'dhp1',type:'Verse'}];
 const g=verifiedGraph({nodes,edges:[{...sample('a','b'),relation_type:'causes'},{...sample('c','dhp1'),relation_type:'mentions'}]});
 assert.deepEqual([...viewGraph(g,'concept').nodes.keys()],['a','b']);
 assert.equal(viewGraph(g,'full').nodes.size,4);
 assert.equal(g.nodes.size,4);
 assert.deepEqual([...hubLabels(viewGraph(g,'concept'))],['a','b']);
 assert.deepEqual([...mainCluster(viewGraph(g,'concept'))],['a','b']);
});

import {scopeGraph,galaxyColor} from './logic.mjs';
test('collection scope keeps shared nodes and rejects out-of-scope traversal',()=>{
  const nodes=['a','shared','b'].map(id=>({id,type:'Concept'}));
  const g=verifiedGraph({nodes,edges:[{...sample('a','shared'),sutta_ref:'dhp1'},{...sample('shared','b'),sutta_ref:'ud1.1#s01'}]});
  assert.equal(g.memberships.get('shared').size,2);
  assert.equal(galaxyColor(g.nodes.get('shared'),g),'#72dfb7');
  assert.equal(preferredPath(scopeGraph(g,'dhp'),'a','b'),null);
  assert.equal(preferredPath(scopeGraph(g,'all'),'a','b').edges.length,2);
  assert.equal(preferredPath(scopeGraph(g,'ud'),'shared','b').edges.length,1);
});
test('three-way shared concepts have a distinct colour and survive each scope',()=>{
 const nodes=['d','u','i','shared'].map(id=>({id,type:'Concept'}));
 const g=verifiedGraph({nodes,edges:[{...sample('d','shared'),sutta_ref:'dhp1'},{...sample('u','shared'),sutta_ref:'ud1.1#s01'},{...sample('i','shared'),sutta_ref:'iti1#s01'}]});
 assert.equal(g.memberships.get('shared').size,3);
 assert.equal(galaxyColor(g.nodes.get('shared'),g),'#c9ff72');
 assert.equal(scopeGraph(g,'iti').nodes.size,2);
 assert.equal(preferredPath(scopeGraph(g,'iti'),'d','shared'),null);
});

test('contextual phrases remain verifiable and navigable but cannot become canonical hubs',()=>{
 const nodes=[{id:'a',type:'Concept',node_tier:'canonical'},{id:'b',type:'Concept'},{id:'p',type:'Concept',node_tier:'contextual_phrase'}];
 const link=(a,b,ref)=>({...sample(a,b),relation_type:'leads_to',sutta_ref:ref,editorial_scope:'passage_only',editorial_conditions:['Canonical label does not replace this phrase.']});
 const g=verifiedGraph({nodes,edges:[link('a','b','dhp1'),link('a','p','dhp1'),link('a','p','ud1.1#s01'),link('a','p','iti1#s01')]});
 assert.equal(viewGraph(g,'concept').edges.length,1);
 assert.equal(viewGraph(g,'concept',true).edges.length,4);
 assert.equal(viewGraph(g,'full').edges.length,4);
 assert.equal(g.memberships.get('p').size,3);
 assert.equal(galaxyColor(g.nodes.get('p'),g),'#ac9bbc');
 assert.equal(galaxyColor(g.nodes.get('a'),g),'#c9ff72');
 assert.equal(hubLabels(viewGraph(g,'full')).has('p'),false);
 const path=preferredPath(g,'p','a');
 assert.deepEqual(path,{nodes:['p','a'],edges:[1],semanticOnly:true});
 assert.equal(g.edges[path.edges[0]].source_id,'a');
 assert.equal(g.edges[path.edges[0]].evidence_quote_pali,'P');
 assert.equal(g.edges[path.edges[0]].editorial_scope,'passage_only');
});

import {constellation} from './logic.mjs';
test('canonical constellation retains cross-collection attestation hubs without fabricating relations',()=>{
 const nodes=[{id:'hub',type:'Concept',node_tier:'canonical'},...['dhp1','ud1.1#s01','iti1#s01'].map(id=>({id,type:'Verse'}))];
 const graph=verifiedGraph({nodes,edges:nodes.slice(1).map(n=>({...sample(n.id,'hub'),relation_type:'mentions',sutta_ref:n.id}))});
 assert.deepEqual([...constellation(graph,'canonical').nodes.keys()],['hub']);
 assert.equal(constellation(graph,'canonical').edges.length,0);
 assert.equal(constellation(scopeGraph(graph,'dhp'),'canonical').nodes.size,0);
 assert.equal(constellation(graph,'full').nodes.size,4);
});
