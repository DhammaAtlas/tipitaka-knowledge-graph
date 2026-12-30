import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {editorialDisplay} from './reading-model.mjs';
import {eighteenthScopesSi} from './ontology-eighteenth-editorial-si.mjs';
test('eight named defilements and one insight claim retain separate localized editorial scopes',async()=>{
 const g=JSON.parse(await readFile(new URL('../../graph/verified_graph.json',import.meta.url),'utf8'));
 const ids=new Set('resentment denigration rivalry deceit hypocrisy obstinacy contentiousness arrogance'.split(' '));
 const e=g.edges.filter(x=>!['mentions','part_of'].includes(x.relation_type)&&(ids.has(x.source_id)||ids.has(x.target_id)));
 assert.equal(e.length,9);
 for(const claim of e){
  const en=editorialDisplay(claim,'en'),si=editorialDisplay(claim,'si'),pi=editorialDisplay(claim,'pi');
  assert.equal(en.visibleScope,claim.editorial_scope);
  assert.equal(si.visibleScope,eighteenthScopesSi[claim.editorial_scope]);
  assert.match(si.visibleScope,/[\u0d80-\u0dff]/);assert.doesNotMatch(si.visibleScope,/[A-Za-z]/);
  assert.equal(si.originalScope,'');assert.deepEqual(si.originalConditions,[]);
  assert.deepEqual(si.visibleConditions,[eighteenthScopesSi[claim.editorial_scope]]);
  assert.equal(pi.visibleScope,'');assert.equal(pi.originalScope,claim.editorial_scope);
 }
});
