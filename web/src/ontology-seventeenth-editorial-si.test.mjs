import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {editorialDisplay} from './reading-model.mjs';
import {seventeenthScopesSi} from './ontology-seventeenth-editorial-si.mjs';
const miser=['dwelling_miserliness','family_miserliness','gain_miserliness','praise_miserliness','teaching_miserliness'];
const recol=['recollection_buddha','recollection_dhamma','recollection_sangha','recollection_virtue','recollection_generosity','recollection_deities','mindfulness_death'];
test('seventeenth ontology has twelve exact scoped bilingual claims',async()=>{
 const g=JSON.parse(await readFile(new URL('../../graph/verified_graph.json',import.meta.url),'utf8'));
 const ids=new Set([...miser,...recol]);
 const e=g.edges.filter(x=>!['mentions','part_of'].includes(x.relation_type)&&(ids.has(x.source_id)||ids.has(x.target_id)));
 const expected=[...miser.map(k=>['mnd2.3#s05','miserliness',k,'described_as']),...recol.map(k=>['mnd1.3#s11',k,'sati','conditions'])];
 assert.deepEqual(e.map(x=>[x.sutta_ref,x.source_id,x.target_id,x.relation_type].join('|')).sort(),expected.map(x=>x.join('|')).sort());
 for(const claim of e){
  const en=editorialDisplay(claim,'en'),si=editorialDisplay(claim,'si'),pi=editorialDisplay(claim,'pi');
  assert.equal(en.visibleScope,claim.editorial_scope);
  assert.equal(si.visibleScope,seventeenthScopesSi[claim.editorial_scope]);
  assert.match(si.visibleScope,/[\u0d80-\u0dff]/);assert.doesNotMatch(si.visibleScope,/[A-Za-z]/);
  assert.equal(si.originalScope,'');assert.deepEqual(si.originalConditions,[]);
  assert.deepEqual(si.visibleConditions,[seventeenthScopesSi[claim.editorial_scope]]);
  assert.equal(pi.visibleScope,'');assert.equal(pi.originalScope,claim.editorial_scope);
 }
});
