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

test('Bilingual label prefixes stay exact and prior viewer cores still decode',()=>{
 const source={record_encoding:'column-records-v4',nodes:[
  ['x',0,'~:abcdefghijkl','~:abcdefghijkl-m','One'],
  ['y',0,'~:abcdefg12345','~:abcdefg12345-z','Two'],
 ],edges:[[],[],[['Scoped claim',['Scoped claim']]]]};
 const encoded=compactCoreFrontcode(source);
 assert.equal(encoded.frontcode_encoding,'front-code-v2');
 assert.deepEqual(encoded.nodes[0][3],[14,'-m',1]);
 assert.deepEqual(restoreCoreFrontcode(encoded),source);
 const legacy={...encoded,frontcode_encoding:'front-code-v1',nodes:source.nodes};
 assert.deepEqual(restoreCoreFrontcode(legacy),source);
 assert.throws(()=>restoreCoreFrontcode({...encoded,frontcode_encoding:'front-code-v1'}),/Invalid front-coded/);
 const corrupted=structuredClone(encoded);
 corrupted.nodes[0][3]=[500,'-m',1];
 assert.throws(()=>restoreCoreFrontcode(corrupted),/Invalid front-coded/);
});
