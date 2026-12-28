import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {editorialDisplay} from './reading-model.mjs';
import {fourteenthScopesSi} from './ontology-fourteenth-editorial-si.mjs';
test('Eleven new bilingual-receipt claims use exact reviewed editorial scopes, never source translations',async()=>{
 const graph=JSON.parse(await readFile(new URL('../../graph/verified_graph.json',import.meta.url),'utf8'));
 const edges=graph.edges.filter(e=>Object.hasOwn(fourteenthScopesSi,e.editorial_scope));
 assert.equal(Object.keys(fourteenthScopesSi).length,11);assert.equal(edges.length,11);
 for(const e of edges){
   assert.equal(e.evidence_gate,'reviewed_bilingual_fingerprint');assert.equal(e.status,'verified');assert.ok(e.evidence_quote_pali&&e.evidence_quote_sinhala);
   const si=editorialDisplay(e,'si'),en=editorialDisplay(e,'en'),pi=editorialDisplay(e,'pi');
   assert.equal(si.visibleScope,fourteenthScopesSi[e.editorial_scope]);assert.deepEqual(si.originalConditions,[]);assert.doesNotMatch(si.visibleScope,/[A-Za-z]/u);assert.equal(si.originalScope,'');
   assert.equal(en.visibleScope,e.editorial_scope);assert.equal(pi.visibleScope,'');assert.equal(pi.originalScope,e.editorial_scope);
   assert.equal(editorialDisplay({...e,editorial_scope:e.editorial_scope+' changed'},'si').visibleScope,'');
 }
});
