import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {editorialDisplay} from './reading-model.mjs';
import {fifteenthScopesSi} from './ontology-fifteenth-editorial-si.mjs';
test('Fifteenth ontology exact eight scoped claims have complete Sinhala and original lanes',async()=>{
 const graph=JSON.parse(await readFile(new URL('../../graph/verified_graph.json',import.meta.url),'utf8'));
 const edges=graph.edges.filter(e=>Object.hasOwn(fifteenthScopesSi,e.editorial_scope));
 assert.equal(Object.keys(fifteenthScopesSi).length,8);assert.equal(edges.length,8);
 for(const e of edges){
  const before=JSON.stringify(e);
  const si=editorialDisplay(e,'si'),en=editorialDisplay(e,'en'),pi=editorialDisplay(e,'pi');
  assert.equal(si.visibleScope,fifteenthScopesSi[e.editorial_scope]);
  assert.match(si.visibleScope,/[\u0d80-\u0dff]/);assert.doesNotMatch(si.visibleScope,/[A-Za-z]/);
  assert.equal(si.originalScope,'');assert.deepEqual(si.visibleConditions,[si.visibleScope]);assert.deepEqual(si.originalConditions,[]);
  assert.equal(en.visibleScope,e.editorial_scope);assert.deepEqual(en.visibleConditions,e.editorial_conditions);
  assert.equal(pi.visibleScope,'');assert.equal(pi.originalScope,e.editorial_scope);assert.deepEqual(pi.originalConditions,e.editorial_conditions);
  assert.equal(e.evidence_gate,'reviewed_bilingual_fingerprint');assert.ok(e.evidence_quote_pali&&e.evidence_quote_sinhala);
  assert.equal(JSON.stringify(e),before);
 }
});
