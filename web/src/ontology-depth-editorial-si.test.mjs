import {test} from 'node:test';
import assert from 'node:assert/strict';
import {ontologyDepthScopesSi} from './ontology-depth-editorial-si.mjs';
import {editorialDisplay} from './reading-model.mjs';
test('Eight scoped ontology-depth explanations retain exact English and reviewed Sinhala and never present editorials as Pāli source',()=>{
 assert.equal(Object.keys(ontologyDepthScopesSi).length,8);
 for(const [en,si] of Object.entries(ontologyDepthScopesSi)){
  assert.match(si,/[\u0d80-\u0dff]/);const e={editorial_scope:en,editorial_conditions:[en]};
  const english=editorialDisplay(e,'en');assert.equal(english.visibleScope,en);assert.deepEqual(english.visibleConditions,[en]);
  const sinhala=editorialDisplay(e,'si');assert.equal(sinhala.visibleScope,si);assert.deepEqual(sinhala.visibleConditions,[si]);assert.equal(sinhala.originalScope,'');
  const pali=editorialDisplay(e,'pi');assert.equal(pali.visibleScope,'');assert.equal(pali.originalScope,en);
 }
});
