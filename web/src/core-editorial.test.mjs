import test from 'node:test';
import assert from 'node:assert/strict';
import {compactCoreEditorial,restoreCoreEditorial} from './core-editorial.mjs';
const sample={record_encoding:'column-records-v4',edges:[[],[],Array.from({length:24},(_,i)=>
 i%2?['The careful reader compares the differing passages before drawing conclusions.', ['අර්ථය', 'A valid ^ note # includes ~ punctuation.']]:
 [null,['The careful reader compares the different conditions before drawing conclusions.']])]};
test('editorial encoding is deterministic and losslessly preserves field shape, language and escapes',()=>{
 const wire=compactCoreEditorial(sample);
 assert.equal(wire.editorial_encoding[0],'editorial-words-v1');
 assert.deepEqual(compactCoreEditorial(sample),wire);
 assert.deepEqual(restoreCoreEditorial(JSON.parse(JSON.stringify(wire))),sample);
 assert.equal(restoreCoreEditorial(sample), sample);
});
test('editorial decoder rejects bad dictionaries and malformed escapes',()=>{
 const wire=compactCoreEditorial(sample);
 assert.throws(()=>restoreCoreEditorial({...wire,editorial_encoding:['wrong',null,null]}),/Invalid encoded/);
 const copy=structuredClone(wire);
 copy.edges[2][1][0]='^';
 assert.throws(()=>restoreCoreEditorial(copy),/Invalid encoded/);
});
