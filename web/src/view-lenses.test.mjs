import test from 'node:test';import assert from 'node:assert/strict';
import {applyTopic,includeVerifiedFocus,withLocalVerses,verseBooks,autoConceptOverviewBooks} from './view-lenses.mjs';
import {commandOptions} from './command-search.mjs';
const items=[
 {type:'Concept',id:'citta',name_pali:'චිත්ත',name_en:'Mind'},
 {type:'Concept',id:'panna',name_en:'Wisdom',aliases:['paññā']},
 {type:'Concept',id:'kamma',name_en:'Kamma'},
 {type:'Sutta',id:'ud1.1',name_en:'Awakening'},
 {type:'Verse',id:'dhp1',name_en:'Verse 1'},
 {type:'Segment',id:'ud1.1#s01',name_en:'Awakening'},
 {type:'Verse',id:'dhp2',name_en:'Verse 2'},
 {type:'Verse',id:'dhp3',name_en:'Verse 3'},
];
const e=(id,source_id,target_id,book,relation_type='mentions',status='verified')=>({id,source_id,target_id,book,sutta_ref:source_id,relation_type,status});
const edges=[e('v1','dhp1','citta','dhp'),e('x1','ud1.1#s01','citta','ud'),e('v2','dhp2','panna','dhp'),e('v3','dhp3','citta','dhp','mentions','needs_review'),e('c1','citta','panna','dhp','conditions'),e('c2','kamma','panna','dhp','conditions')];
const books={dhp:{},ud:{},iti:{}};
const graph={collection:'all',books,nodes:new Map(items.map(n=>[n.id,n])),edges,links:new Map(items.map(n=>[n.id,edges.filter(e=>e.source_id===n.id||e.target_id===n.id)])),memberships:new Map([['citta',new Set(['dhp','ud'])],['panna',new Set(['dhp'])]])};
const base={...graph,nodes:new Map(items.filter(n=>n.type==='Concept').map(n=>[n.id,n])),edges:edges.slice(-2)};
test('topic is a browse filter, with no fabricated relationships and no corpus nodes by default',()=>{
 const mind=applyTopic(base,'mind');assert.deepEqual([...mind.nodes.keys()],['citta','panna']);
 assert.deepEqual(mind.edges.map(e=>e.id),['c1']);
 assert.equal(applyTopic(base,'all'),base);
 assert.equal(applyTopic(base,'bad-value'),base);
});
test('local verses include only the current concept’s verified mentions in one collection',()=>{
 assert.deepEqual(verseBooks(graph,'citta','all'),['dhp','ud']);
 assert.deepEqual(verseBooks(graph,'citta','ud'),['ud']);
 const lens=withLocalVerses(applyTopic(base,'mind'),graph,{focus:'citta',book:'dhp'});
 assert.equal(lens.localVerseCount,1);
 assert.equal(lens.nodes.has('dhp1'),true);
 assert.equal(lens.nodes.has('ud1.1#s01'),false);
 assert.equal(lens.nodes.has('dhp2'),false);
 assert.equal(lens.nodes.has('dhp3'),false);
 assert.deepEqual(lens.edges.map(e=>e.id),['c1','v1']);
 assert.equal(base.nodes.has('dhp1'),false);
});
test('explicit route focus may reveal exact named nodes outside the current topic, never other passage nodes',()=>{
 const lens=includeVerifiedFocus(applyTopic(base,'mind'),graph,['citta'],['c2','v3']);
 assert(lens.nodes.has('kamma'));
 assert(!lens.nodes.has('dhp3'));
 assert.deepEqual(lens.edges.map(e=>e.id),['c1','c2']);
});
test('command groups retain exact normalized Roman terms and scope explicit reference lookups',()=>{
 const opts=(query,scope='all')=>commandOptions({query,nodes:items.slice(0,4),books,scope,counts:{dhp:{receipts:423}},language:'en'});
 assert.deepEqual(opts('PANNĀ').get('concept').map(x=>x.id),['panna']);
 assert.deepEqual(opts('Awakening').get('sutta').map(x=>x.id),['ud1.1']);
 assert.deepEqual(opts('Dhp 278').get('verse').map(x=>[x.id,x.book]),[['dhp278','dhp']]);
 assert.equal(opts('dhp278','ud').get('verse').length,0);
 assert.equal(opts('dhp999').get('verse').length,0);
 assert.equal(opts('ud-vagga-01').get('sutta').length,0);
});

test('selected neighborhood keeps canonical semantic neighbors in a focused topic and gates contextual endpoints',()=>{
 const context={id:'ctx',type:'Concept',node_tier:'contextual_phrase'};
 const contextual=e('c3','panna','ctx','dhp','conditions');
 const altered={...graph,nodes:new Map([...graph.nodes,[context.id,context]]),edges:[...edges,contextual],links:new Map([...graph.links,['panna',[...graph.links.get('panna'),contextual]]])};
 const selected=includeVerifiedFocus(applyTopic(base,'mind'),altered,['panna'],[],{allowContext:false,neighborhood:'panna'});
 assert(selected.nodes.has('kamma'));
 assert(!selected.nodes.has('ctx'));
 const shown=includeVerifiedFocus(applyTopic(base,'mind'),altered,['panna'],[],{allowContext:true,neighborhood:'panna'});
 assert(shown.nodes.has('ctx'));
});

test('opening an exact verse receipt does not place source nodes in the scene unless the local lens is active',()=>{
 const chosen=includeVerifiedFocus(base,graph,['dhp1'],['v1'],{allowVerses:false});
 assert.equal(chosen.nodes.has('dhp1'),false);
 assert.equal(chosen.edges.some(e=>e.id==='v1'),false);
});

test('selecting an already-rendered verified concept and pending local lens preserves the exact scene identity',()=>{
 const placed={...items[0],galaxyHub:true,galaxyColor:'#D4AF37'};
 const view={...base,nodes:new Map(base.nodes).set('citta',placed),positions:new Map([['citta',{x:10,y:20,z:30}]])};
 assert.equal(includeVerifiedFocus(view,graph,['citta'],[],{neighborhood:'citta'}),view);
 const pending={...graph,links:new Map([...graph.links,['citta',[edges[4]]]])};
 assert.equal(withLocalVerses(view,pending,{focus:'citta',book:'dhp'}),view);
 const loaded=withLocalVerses(view,graph,{focus:'citta',book:'dhp'});
 assert.equal(loaded.nodes.get('citta'),placed);
 assert.equal(loaded.localVerseCount,1);
 assert.ok(Number.isFinite(loaded.positions.get('dhp1').x));
 assert.notDeepEqual(loaded.positions.get('dhp1'),view.positions.get('citta'));
 assert.equal(view.positions.has('dhp1'),false);
 assert.deepEqual(loaded.positions.get('dhp1'),withLocalVerses(view,graph,{focus:'citta',book:'dhp'}).positions.get('dhp1'));
});

test('global macro selection does not fan out remaining physical summaries; scoped search keeps actual coverage',()=>{
 const coverage={...graph,entityAttestations:new Map([['citta',new Map([['dhp',12],['ud',7],['iti',3]])]])};
 const loaded=book=>book==='dhp';
 assert.deepEqual(autoConceptOverviewBooks(coverage,'citta','all','galaxy',loaded),[]);
 assert.deepEqual(autoConceptOverviewBooks(coverage,'citta','all','canonical',loaded),['ud','iti']);
 assert.deepEqual(autoConceptOverviewBooks(coverage,'citta','ud','galaxy',loaded),['ud']);
 assert.deepEqual(autoConceptOverviewBooks(coverage,'dhp1','all','canonical',loaded),[]);
 assert.deepEqual([...coverage.entityAttestations.get('citta')],[['dhp',12],['ud',7],['iti',3]]);
});
