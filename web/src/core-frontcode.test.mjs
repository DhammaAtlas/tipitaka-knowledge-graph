import test from 'node:test';
import assert from 'node:assert/strict';
import {compactCoreFrontcode,restoreCoreFrontcode} from './core-frontcode.mjs';

const base={record_encoding:'column-records-v4',nodes:[
 ['book.1',0,'පුස්තකය එක','පොත එක','Condensed title one'],
 ['book.2',0,'පුස්තකය දෙක','පොත දෙක','Condensed title two'],
],edges:[[],[1,1,1,1],[['Scope',['Scope']],['Scope',['Scope','Other']],[null,['Separate']],[]]]};
test('front coding is lossless for multilingual labels and repeated editorial conditions',()=>{
 const encoded=compactCoreFrontcode(base);
 assert(Array.isArray(encoded.nodes[1][4]));
 assert.equal(encoded.edges[2][0][1],0);
 assert.deepEqual(encoded.edges[2][1][1],[0,'Other']);
 assert.deepEqual(restoreCoreFrontcode(JSON.parse(JSON.stringify(encoded))),base);
 assert.equal(restoreCoreFrontcode(base),base);
});
test('invalid prefix lengths and editorial back references fail closed',()=>{
 const a=compactCoreFrontcode(base);
 a.nodes[1][4]=[200,'x'];
 assert.throws(()=>restoreCoreFrontcode(a),/Invalid front-coded/);
 const b=compactCoreFrontcode(base);
 b.edges[2][2]=[null,0];
 assert.throws(()=>restoreCoreFrontcode(b),/Invalid front-coded/);
});
