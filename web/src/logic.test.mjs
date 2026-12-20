import test from 'node:test';import assert from 'node:assert/strict';
import {key,shortest,verifiedGraph} from './logic.mjs';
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
