import test from 'node:test';
import assert from 'node:assert/strict';
import {compareAcrossTexts,isSemanticComparison} from './cross-text-model.mjs';

const focus={id:'nibbana',type:'Concept'};
const edge=(ref,book,relation_type='mentions',status='verified')=>({
  source_id:relation_type==='mentions'?ref:'appamada',target_id:'nibbana',sutta_ref:ref,book,relation_type,status,
});
const concept=edge('dhp21','dhp','leads_to');
const conditioned={...edge('dhp23','dhp','described_as'),editorial_scope:'Specific verse clause',editorial_conditions:['Only this clause']};
const linked=[
  edge('dhp21','dhp'), concept, conditioned, concept, edge('ud1.1#s02','ud'),
  edge('iti1#s01','iti','mentions','needs_review'),
  edge('dhp90','dhp','mentions'), // invalid anchor
];
const base={nodes:new Map([[focus.id,focus]]),links:new Map([[focus.id,linked]]),anchors:new Map([
  ['dhp21','kn-dhp/2-4'],['dhp23','kn-dhp/2-6'],['dhp90','kn-ud/38-0'],
  ['ud1.1#s02','kn-ud/0-9'],['iti1#s01','kn-iti/0-6'],
]),records:new Map([['ud1.1#s02',{collection:'ud',kind:'segment'}]])};

test('compares actual links per book and puts scoped semantic edges first',()=>{
 const result=compareAcrossTexts(base,focus);
 assert.equal(result.bookCount,2);
 const [dhp,ud,iti]=result.sections;
 assert.deepEqual(dhp.items.map(x=>x.ref),['dhp23','dhp21','dhp21']);
 assert.equal(dhp.receiptCount,2);
 assert.equal(dhp.semanticCount,2);
 assert.equal(dhp.items[0].edge.source_id,'appamada');
 assert.deepEqual(dhp.items[0].edge.editorial_conditions,['Only this clause']);
 assert.equal(ud.items[0].sourcePali,'https://tipitaka.lk/kn-ud/0-9/pali');
 assert.equal(ud.items[0].sourceSinhala,'https://tipitaka.lk/kn-ud/0-9/sinh');
 assert.ok(!isSemanticComparison(ud.items[0].edge));
 assert.equal(iti.items.length,0);
});

test('no comparison is generated for unknown nodes, structural nodes, or one-book data',()=>{
 assert.equal(compareAcrossTexts(base,'unknown'),null);
 assert.equal(compareAcrossTexts({...base,nodes:new Map([[focus.id,{...focus,type:'Verse'}]])},focus),null);
 assert.equal(compareAcrossTexts({...base,links:new Map([[focus.id,[concept]]])},focus),null);
});

test('all thirteen bridge hubs have bilingual source links in every collection',async t=>{
 const {readFile}=await import('node:fs/promises');
 let raw;
 try {raw=JSON.parse(await readFile(new URL('../../graph/verified_graph.json',import.meta.url),'utf8'));}
 catch(e){if(e.code==='ENOENT')return t.skip('Build the verified graph.');throw e;}
 for(const id of ['nibbana','dukkha','tanha','citta','metta','panna','sati','sila','kamma','appamada','sukha','jara','marana']){
  const comparison=compareAcrossTexts(raw,id);assert.equal(comparison.bookCount,3,id);
  assert.ok(comparison.sections.every(text=>text.receiptCount>0&&text.items.every(r=>r.sourceSinhala.endsWith('/sinh')&&r.sourcePali.endsWith('/pali'))));
 }
 assert.ok(compareAcrossTexts(raw,'tanha').sections.some(b=>b.items.some(x=>x.edge.editorial_conditions?.length)));
});
