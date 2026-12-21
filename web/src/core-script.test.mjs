import {test} from 'node:test';
import assert from 'node:assert/strict';
import {compactViewerScript,restoreViewerScript} from './core-script.mjs';
test('Sinhala wire label alphabet preserves mixed digits, escapes and literal non-Sinhala labels',()=>{
 const raw={record_encoding:'delta-records-v3',nodes:[
  ['x','Sutta','පෙතවත්ථු 1. “ñāṇa” ~ \\','ප්‍රේතවස්තු (01) — 🙂','English'],
  ['y','Concept','~:plain','name','Name'],
  ['z','Concept',String.fromCharCode(...Array.from({length:128},(_,i)=>0x0d80+i)),'—','Name']
 ]};
 const wire=compactViewerScript(raw);
 assert.notEqual(wire.nodes[0][2],raw.nodes[0][2]);
 assert.deepEqual(restoreViewerScript(JSON.parse(JSON.stringify(wire))),raw);
 assert.equal(restoreViewerScript(raw),raw);
});
test('Sinhala wire label encoding refuses damaged markers and escaping',()=>{
 for(const label of ['~x','~:abc~','~:ද'])assert.throws(()=>restoreViewerScript({
  record_encoding:'delta-records-v3',script_encoding:'sinhala-labels-v1',nodes:[['x','Concept',label,'s','e']]
 }),/Invalid packed Sinhala core label/);
});
