import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {eleventhScopesSi} from './ontology-eleventh-editorial-si.mjs';
import {editorialDisplay} from './reading-model.mjs';
test('Eighteen new reviewed condition/scope notes retain unchanged receipts across languages',async()=>{
 const graph=JSON.parse(await readFile(new URL('../../graph/verified_graph.json',import.meta.url),'utf8'));
 assert.equal(Object.keys(eleventhScopesSi).length,18);
 for(const [scope,siText] of Object.entries(eleventhScopesSi)){
  const row=graph.edges.find(e=>e.editorial_scope===scope);
  assert.ok(row,scope);assert.equal(row.status,'verified');assert.equal(row.evidence_gate,'reviewed_bilingual_fingerprint');
  const before=JSON.stringify(row), si=editorialDisplay(row,'si'),en=editorialDisplay(row,'en'),pi=editorialDisplay(row,'pi');
  assert.equal(si.visibleScope,siText);assert.doesNotMatch(si.visibleScope,/[A-Za-z]/);assert.equal(si.originalScope,'');assert.equal(en.visibleScope,scope);assert.equal(pi.originalScope,scope);assert.equal(JSON.stringify(row),before);
 }
});
