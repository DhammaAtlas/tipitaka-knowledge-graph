import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {indexGraph,boundComparisonSamples} from './graph.mjs';
import {searchIndex} from './search.mjs';
const entity=(id,name_en,name_sinhala,node_tier)=>({id,name_en,name_sinhala,type:'Concept',node_tier});
const edge=(source_id,target_id,sutta_ref,relation_type='conditions')=>({source_id,target_id,sutta_ref,relation_type,status:'verified',evidence_quote_pali:'පාළි',evidence_quote_sinhala:'සිංහල'});
const fixture={nodes:[entity('nibbana','Nibbāna','නිවන්','canonical'),entity('dukkha','Suffering','දුක'),entity('jāti','Birth','ජාති'),entity('metta','Mettā','මෛත්‍රිය'),entity('near','Nibbana-like','x','contextual_phrase')],edges:[
 {...edge('nibbana','dukkha','dhp1'),editorial_scope:'verse-specific',editorial_conditions:['fixture qualifier']},
 edge('dukkha','jāti','ud1.1#s01'),edge('metta','jāti','iti1#s01','mentions'),edge('metta','near','iti1#s01','mentions'),
 ...Array.from({length:53},(_,i)=>edge('nibbana','dukkha','ud1.1#s'+String(i+2).padStart(2,'0'))),
],anchors:{dhp1:'kn-dhp/0-1','ud1.1#s01':'kn-ud/0-1','iti1#s01':'kn-iti/0-1'}};
for (let i=2;i<=54;i++) fixture.anchors['ud1.1#s'+String(i).padStart(2,'0')]='kn-ud/0-'+i;
test('ranked typo/diacritic aliases and scoped, compact absence',()=>{
 const g=indexGraph(fixture);
 for(const q of ['Nibbanna','Nirvana','නිවන','නිවන්'])assert.equal(g.search(q)[0].id,'nibbana');
 assert.equal(g.search('Unsatisfactoriness')[0].id,'dukkha');
 assert.equal(g.search('loving kindness')[0].id,'metta');
 assert.equal(g.search('nibbana',{collection:'Udāna',limit:1}).length,1);
 for(const q of ['Dīgha Nikāya','Satipaṭṭhāna Sutta']){
  const result=g.search(q);
  assert.deepEqual(result.results,[]);
  assert.deepEqual(result.indexed_collections,['dhp','iti','ud']);
  assert.match(result.coverage_note,/does not establish absence/);
 }
 const out=g.receipt('dhp1',{collection:'Iti'});
 assert.equal(out.reason,'outside_collection');
 assert.equal(g.receipt('AN1.1').reason,'not_indexed');
 assert.equal(g.compare('not-a-concept').reason,'unknown_concept');
 assert.deepEqual(Object.keys(g.compare('NIBBANA',{collection:'Dhammapada',limit:1}).texts),['dhp']);
 assert.equal(g.receipt('UD1.1').segments.length,10);
 assert.equal(g.receipt('UD1.1',{limit:50}).segments.length,50);
 assert.equal(g.receipt('UD1.1',{limit:50}).total_segments,54);
});
test('path limits, reverse labels, no lifted conditions, and no structural directed paths',()=>{
 const g=indexGraph(fixture);
 const r=g.path('nibbana','jati',{directed:true,limit:1});
 assert.equal(r.distance,2);
 assert.equal(r.hops.length,1);
 assert.ok(r.truncated);
 assert.equal(r.hops[0].receipt.ref,'dhp1');
 assert.deepEqual(r.hops[0].editorial_conditions,['fixture qualifier']);
 assert.equal(g.path('dukkha','nibbana').hops[0].direction,'reverse');
 assert.equal(g.path('dukkha','nibbana').hops[0].source_id,'nibbana');
 assert.equal(g.path('dukkha','nibbana',{directed:true}).reason,'no_path');
 assert.equal(g.path('metta','jati',{directed:true}).reason,'no_path');
 assert.equal(g.path('nibbana','jati',{collection:'dhp'}).reason,'outside_collection');
});
test('reference corpus golden directed receipts and unindexed query names',async t=>{
 if(!process.env.TIPITAKA_TEST_GRAPH)return t.skip('set TIPITAKA_TEST_GRAPH');
 const g=indexGraph(JSON.parse(await readFile(process.env.TIPITAKA_TEST_GRAPH,'utf8')));
 for(const [from,to,collection,ref] of [['tanha','dukkha','dhp','dhp338'],['metta','dosa','iti','iti93#s08'],['becoming','jati','ud','ud1.1#s02']]){
  const r=g.path(from,to,{collection,directed:true});
  assert.equal(r.hops[0]?.receipt.ref,ref);
 }
 for(const q of ['Dīgha Nikāya','Satipaṭṭhāna Sutta'])assert.deepEqual(g.search(q).results,[]);
 for(const [q,id] of [['Nibbanna','nibbana'],['නිවන්','nibbana'],['loving kindness','metta'],['unsatisfactoriness','dukkha']]) assert.equal(g.search(q)[0]?.id,id);
});

test('receipt routing can accept a future manifest without a hard-coded collection',()=>{
  const ref='example1.1#s01';
  const raw={
    collections:{example:{label:'Example fixture',filename:'kn-example'}},
    nodes:[
      {id:'first',type:'Concept',name_en:'First'},
      {id:'second',type:'Concept',name_en:'Second'},
    ],
    anchors:{[ref]:'kn-example/4-12'},
    record_metadata:{[ref]:{collection:'example',kind:'segment',sutta_id:'example1.1'}},
    edges:[{source_id:'first',target_id:'second',relation_type:'causes',sutta_ref:ref,status:'verified'}],
  };
  const graph=indexGraph(raw,{sourceFree:true});
  assert.equal(graph.receipt(ref,{collection:'Example fixture'}).source_pali,'https://tipitaka.lk/kn-example/4-12/pali');
  assert.deepEqual(graph.receipt('example9.9#s01').indexed_collections,['example']);
  assert.throws(()=>indexGraph({...raw,anchors:{[ref]:'kn-elsewhere/4-12'}},{sourceFree:true}),/invalid receipt/);
});

test('fourth ontology headwords retain exact ASCII and diacritic-insensitive aliases distinct from adjacent concepts',()=>{
 const labels={identity_view:'Identity view',attachment_to_rites:'Clinging to rites',i_am_conceit:'I am conceit',conceit:'Conceit',sensual_lust:'Sensual lust',kamacchanda:'Sensual desire',restlessness:'Restlessness',restlessness_remorse:'Restlessness and remorse',mindfulness_of_breath:'Mindfulness of breath',mindfulness_foundations:'Foundations of mindfulness',bases_of_spiritual_power:'Bases of spiritual power',emptiness:'Emptiness',signlessness:'Signlessness',right_endeavour:'Right endeavours'};
 const search=searchIndex(Object.entries(labels).map(([id,name])=>entity(id,name,id,'canonical')));
 for(const [query,id] of [['sakkāyadiṭṭhi','identity_view'],['silabbataparamasa','attachment_to_rites'],['asmimana','i_am_conceit'],['mana','conceit'],['kamaraga','sensual_lust'],['kamacchanda','kamacchanda'],['uddhacca','restlessness'],['uddhaccakukkucca','restlessness_remorse'],['anapanasati','mindfulness_of_breath'],['satipaṭṭhāna','mindfulness_foundations'],['iddhipada','bases_of_spiritual_power'],['sunnata','emptiness'],['animitta','signlessness'],['sammappadhana','right_endeavour']]){
  assert.equal(search(query)[0]?.id,id,query);
 }
});

test('fifth ontology aliases stay distinct and support diacritics',()=>{
 const pairs=[["pañcakkhandha", "five_aggregates"], ["nekkhamma", "renunciation"], ["vipassanā", "insight"], ["samatha", "calm_meditation"], ["nibbidā", "disenchantment"], ["virāga", "dispassion"], ["anusaya", "latent_tendencies"], ["paṭisambhidā", "analytical_knowledges"], ["kāyagatāsati", "body_mindfulness"], ["dukkhasamudaya", "origin_suffering"], ["dukkhanirodha", "cessation_suffering"], ["paṭiccasamuppāda", "dependent_origination"]];
 const search=searchIndex(pairs.map(([q,id])=>entity(id,id,id,'canonical')));
 for(const [q,id] of pairs){assert.equal(search(q)[0]?.id,id); assert.equal(search(q.normalize('NFD').replace(/\p{M}/gu,''))[0]?.id,id);}
});

test('all-collection comparison fits the unchanged MCP transport cap without losing counts or receipt coverage',()=>{
 const texts=Object.fromEntries(Array.from({length:90},(_,i)=>['book-'+i,{
   label:'Book '+i,verified_edges:19,distinct_receipts:15,relation_counts:{mentions:19},
   examples:Array.from({length:10},(_,j)=>({ref:'example'+(i+1)+'.'+(j+1)+'#s01',sutta_id:'example'+(i+1)+'.'+(j+1),
      source_pali:'https://tipitaka.lk/kn-example/'+i+'-'+j+'/pali',source_sinhala:'https://tipitaka.lk/kn-example/'+i+'-'+j+'/sinh'}))
 }]));
 const orig={concept:entity('x','X','x','canonical'),texts,note:'Coverage note.'};
 assert.ok(Buffer.byteLength(JSON.stringify(orig))>65536);
 const out=boundComparisonSamples(orig);
 assert.ok(Buffer.byteLength(JSON.stringify(out))<=60*1024);
 assert.equal(out.examples_truncated_for_size,true);
 assert.deepEqual(Object.keys(out.texts),Object.keys(texts));
 assert.ok(out.example_limit_per_collection>=1&&out.example_limit_per_collection<10);
 for(const [id,book] of Object.entries(out.texts)){
   assert.equal(book.verified_edges,texts[id].verified_edges);
   assert.equal(book.distinct_receipts,texts[id].distinct_receipts);
   assert.deepEqual(book.relation_counts,texts[id].relation_counts);
   assert.deepEqual(book.examples,texts[id].examples.slice(0,out.example_limit_per_collection));
 }
 assert.equal(texts['book-0'].examples.length,10);
 const small={...orig,texts:{'book-0':texts['book-0']}};
 assert.equal(boundComparisonSamples(small),small);
});

test('sixth ontology aliases remain independently ranked and normalized',()=>{
 const pairs=[['pañcindriya','five_faculties'],['pañcabala','five_powers'],['pañcanīvaraṇa','five_hindrances'],['sotāpatti','stream_entry'],['sakadāgāmī','once_returning'],['anāgāmī','non_returning'],['asaṅkhata','unconditioned'],['macchariya','miserliness'],['kalyāṇamittatā','good_friendship'],['sikkhāpada','training_precepts'],['adhisīla','higher_virtue'],['adhicitta','higher_mind']];
 const search=searchIndex(pairs.map(([q,id])=>entity(id,id,id,'canonical')));
 for(const [q,id] of pairs){assert.equal(search(q)[0]?.id,id);assert.equal(search(q.normalize('NFD').replace(/\p{M}/gu,''))[0]?.id,id);}
});

test('seventh ontology aliases normalize and rank independently',()=>{
 const pairs=[["ahirika", "ahirika"], ["anottappa", "anottappa"], ["akusalamūla", "unwholesome_roots"], ["kusalamūla", "wholesome_roots"], ["cāga", "generosity"], ["adhiṭṭhāna", "determination"], ["kataññutā", "gratitude"], ["santuṭṭhi", "contentment"], ["pātimokkha", "patimokkha"], ["appamaññā", "immeasurables"], ["bāhusacca", "learnedness"], ["uposatha", "uposatha_observance"]];
 const search=searchIndex(pairs.map(([q,id])=>entity(id,id,id,'canonical')));
 for(const [q,id] of pairs){assert.equal(search(q)[0]?.id,id);assert.equal(search(q.normalize('NFD').replace(/\p{M}/gu,''))[0]?.id,id);}
});

test('tenth ontology search distinguishes numbered attainments and the two higher fetters',async t=>{
 if(!process.env.TIPITAKA_TEST_GRAPH)return t.skip('set TIPITAKA_TEST_GRAPH');
 const g=indexGraph(JSON.parse(await readFile(process.env.TIPITAKA_TEST_GRAPH,'utf8')));
 for(const [id,alias,si] of [["first_jhana", "paṭhamajjhāna", "ප්‍රථම ධ්‍යානය"], ["second_jhana", "dutiyajjhāna", "ද්විතීය ධ්‍යානය"], ["third_jhana", "tatiyajjhāna", "තෘතීය ධ්‍යානය"], ["fourth_jhana", "catutthajjhāna", "චතුර්ථ ධ්‍යානය"], ["infinite_space", "ākāsānañcāyatana", "ආකාසානඤ්චායතනය"], ["infinite_consciousness", "viññāṇañcāyatana", "විඤ්ඤාණඤ්චායතනය"], ["nothingness_base", "ākiñcaññāyatana", "ආකිඤ්චඤ්ඤායතනය"], ["neither_perception_nor_nonperception", "nevasaññānāsaññāyatana", "නේවසඤ්ඤානාසඤ්ඤායතනය"], ["form_lust", "rūparāga", "රූපරාගය"], ["formless_lust", "arūparāga", "අරූපරාගය"], ["right_mindfulness", "sammāsati", "සම්‍යක් ස්මෘතිය"], ["five_clinging_aggregates", "pañcupādānakkhandha", "පංච උපාදානස්කන්ධ"]]){
  assert.equal(g.search(alias)[0]?.id,id,alias);
  assert.equal(g.search(si)[0]?.id,id,si);
 }
 const r=g.path('third_jhana','upekkha',{collection:'mnd-2',directed:true});
 assert.equal(r.hops[0]?.receipt.ref,'mnd2.4#s04');
 assert.equal(r.hops[0]?.relation_type,'described_as');
});

test('nineteenth ontology aliases distinguish opposite worldly conditions and health',async t=>{
 if(!process.env.TIPITAKA_TEST_GRAPH)return t.skip('set TIPITAKA_TEST_GRAPH');
 const g=indexGraph(JSON.parse(await readFile(process.env.TIPITAKA_TEST_GRAPH,'utf8')));
 for(const [q,id] of [['lābha','gains'],['alābha','loss_of_gain'],['yasa','reputation'],['ayasa','disrepute'],['nindā','blame'],['pasaṃsā','praise'],['ārogya','health'],['byādhi','illness'],['vyādhi','illness']]){
  assert.equal(g.search(q)[0]?.id,id,q);
  assert.equal(g.search(q.normalize('NFD').replace(/\p{M}/gu,''))[0]?.id,id,q);
 }
});
