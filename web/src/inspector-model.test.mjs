import {strict as assert} from 'node:assert';
import test from 'node:test';
import {conceptNames,receiptWindow} from './inspector-model.mjs';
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
