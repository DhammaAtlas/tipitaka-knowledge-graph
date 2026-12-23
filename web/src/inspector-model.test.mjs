import {strict as assert} from 'node:assert';
import test from 'node:test';
import {conceptNames,receiptWindow,receiptEvidence,receiptRequestTransition} from './inspector-model.mjs';
const sample={id:'nibbana',name_en:'Nibbāna',name_pali:'නිබ්බාන',name_sinhala:'නිවන'};
const refs=(start,end)=>Array.from({length:end-start+1},(_,i)=>({sutta_ref:'dhp'+(i+start),id:i,status:'verified'}));
test('uses active language, and marks the two secondary renderings',()=>{
 assert.deepEqual(conceptNames(sample,'en'),{primary:{value:'Nibbāna',lang:'en'},secondary:[{value:'නිවන',lang:'si'},{value:'නිබ්බාන',lang:'pi-Sinh'}]});
 assert.equal(conceptNames(sample,'pali').primary.lang,'pi-Sinh');
 assert.equal(conceptNames(sample,'sinhala').primary.value,'නිවන');
 assert.equal(conceptNames({id:'gap',name_en:'—',name_sinhala:' '},'en').primary.value,'gap');
});
test('receipt window is stable natural order, bounded and never includes unverified edges',()=>{
 const all=refs(1,20).reverse();
 const r=receiptWindow([...all,{sutta_ref:'dhp21',status:'needs_review'}],all.find(e=>e.sutta_ref==='dhp10'));
 assert.equal(r.total,20);
 assert.equal(r.index,9);
 assert.deepEqual(r.visible.map(e=>e.sutta_ref),['dhp9','dhp10','dhp11','dhp12','dhp13','dhp14','dhp15','dhp16']);
 assert.equal(r.previous.sutta_ref,'dhp9');assert.equal(r.next.sutta_ref,'dhp11');
});
test('selected cross-text receipt keeps exact edge instead of another relation with the same ID',()=>{
 const base=refs(1,2);
 const showing={sutta_ref:'dhp2',status:'verified',id:99,relation_type:'quells'};
 assert.equal(receiptWindow([...base,base[1]],showing).visible[1],showing);
 const cross={sutta_ref:'ud1.1#s02',status:'verified',id:100};
 const r=receiptWindow(base,cross);
 assert.equal(r.visible[2],cross);assert.equal(r.next,null);assert.equal(r.previous,base[1]);
});
test('forward and back cross page boundaries without changing receipt identity',()=>{
 const all=refs(1,16), r=receiptWindow(all,all[7]);
 assert.equal(r.next,all[8]);
 const n=receiptWindow(all,r.next);
 assert.equal(n.visible[0],all[8]);assert.equal(n.previous,all[7]);
 assert.equal(receiptWindow([],null).visible.length,0);
});

const entity={id:'identity_view',type:'Concept'};
const selection={kind:'node',id:entity.id};
const attestation=new Map([[entity.id,new Map([['snp-2',1],['thig-6',1]])],['other',new Map([['dhp',4]])]]);
const evidence=(opts={})=>receiptEvidence({selected:selection,node:entity,scopeBooks:['snp-2','thig-6','dhp'],attestations:attestation,...opts});
test('attested but unloaded is not no-result; scope and real citation counts are independent',()=>{
 const before=evidence();
 assert.equal(before.state,'unloaded');assert.equal(before.indexed,2);assert.equal(before.loaded,0);
 assert.equal(before.books.length,2);assert.deepEqual(before.books.map(x=>x.count),[1,1]);
 const loaded=evidence({citations:[{book:'snp-2',sutta_ref:'snp2.1#s10',status:'verified'},{book:'snp-2',sutta_ref:'snp2.1#s10',status:'verified'},{book:'thig-6',sutta_ref:'thig104.7#s03',status:'needs_review'}],shown:{book:'snp-2',sutta_ref:'snp2.1#s10',status:'verified'},loadedBooks:new Set(['snp-2'])});
 assert.equal(loaded.state,'ready');assert.equal(loaded.loaded,1);assert.equal(loaded.indexed,2);assert.deepEqual(loaded.books.map(x=>x.book),['thig-6']);
 const absent=evidence({scopeBooks:['dhp']});
 assert.equal(absent.state,'empty');assert.equal(absent.indexed,0);assert.equal(absent.loaded,0);
 const corrupt=evidence({loadedBooks:new Set(['snp-2','thig-6'])});
 assert.equal(corrupt.state,'unavailable');assert.equal(corrupt.indexed,2);
});
test('per-book in-flight, failure, mismatch, retry and stale completion states',()=>{
 let requests=receiptRequestTransition(new Map(),['snp-2'],1,'loading');
 assert.equal(evidence({requests}).state,'loading');
 requests=receiptRequestTransition(requests,['snp-2'],2,'loading');
 requests=receiptRequestTransition(requests,['snp-2'],1,'error',true);
 assert.equal(evidence({requests}).state,'loading');
 requests=receiptRequestTransition(requests,['snp-2'],2,'error',true);
 assert.equal(evidence({requests}).state,'error');
 assert.equal(evidence({requests}).books.find(x=>x.book==='snp-2').mismatch,true);
 assert.equal(evidence({requests,node:{id:'other'},selected:{kind:'node',id:'other'}}).state,'unloaded');
 requests=receiptRequestTransition(requests,['snp-2'],3,'loading');
 requests=receiptRequestTransition(requests,['snp-2'],2,'ready');
 assert.equal(evidence({requests}).state,'loading');
 requests=receiptRequestTransition(requests,['snp-2'],3,'ready');
 assert.equal(evidence({requests}).state,'unloaded');
});
test('structural ref pending or failure remains scoped, without inventing receipt count',()=>{
 let requests=receiptRequestTransition(new Map(),['snp-2'],1,'loading');
 const options={node:null,selected:{kind:'node',id:'snp2.1'},pendingSelection:true,referenceBook:'snp-2',requests};
 const busy=evidence(options);
 assert.equal(busy.state,'loading');assert.equal(busy.indexed,0);assert.equal(busy.books[0].count,null);
 requests=receiptRequestTransition(requests,['snp-2'],1,'error');
 assert.equal(evidence({...options,requests}).state,'error');
 assert.equal(evidence({...options,requests,scopeBooks:['dhp'],pendingSelection:false}).state,'empty');
});
