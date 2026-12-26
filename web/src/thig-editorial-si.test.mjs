import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {editorialDisplay} from './reading-model.mjs';
import {thigScopesSi} from './thig-editorial-si.mjs';

test('Therīgāthā reviewed Sinhala explanations preserve exact scoped claims and qualifiers',async()=>{
 const rules=(await readFile(new URL('../../graph/suttanipata_semantic_rules.tsv',import.meta.url),'utf8')).split('\n').filter(row=>row.startsWith('thig')).map(row=>row.split('\t'));
 const conditions=JSON.parse(await readFile(new URL('../../packs/editorial_conditions.json',import.meta.url),'utf8')).filter(row=>row.ref.startsWith('thig'));
 assert.equal(Object.keys(thigScopesSi).length,20);
 for(const [scope,translated] of Object.entries(thigScopesSi)){
  const rule=rules.find(row=>row[4]===scope);
  assert.ok(rule,'exact reviewed fingerprinted rule required');
  const qualifier=conditions.find(row=>row.ref===rule[0]&&row.source_id===rule[1]&&row.relation_type===rule[3]&&row.target_id===rule[2]);
  assert.ok(qualifier,'exact scoped qualifier required');
  const edge={editorial_scope:scope,editorial_conditions:qualifier.conditions,evidence_quote_pali:'පාළි',evidence_quote_sinhala:'සිංහල'};
  const before=JSON.stringify(edge);
  const displayed=editorialDisplay(edge,'si');
  assert.equal(displayed.visibleScope,translated);
  assert.equal(displayed.visibleConditions.length,qualifier.conditions.length);
  assert.equal(displayed.originalScope,'');assert.deepEqual(displayed.originalConditions,[]);
  for(const value of [translated,...displayed.visibleConditions]){assert.match(value,/[\u0d80-\u0dff]/u);assert.doesNotMatch(value,/[A-Za-z]/u);}
  assert.equal(editorialDisplay(edge,'en').visibleScope,scope);
  assert.deepEqual(editorialDisplay(edge,'en').visibleConditions,qualifier.conditions);
  assert.equal(editorialDisplay(edge,'pi').visibleScope,'');
  assert.equal(editorialDisplay(edge,'pi').originalScope,scope);
  assert.deepEqual(editorialDisplay(edge,'pi').originalConditions,qualifier.conditions);
  assert.equal(editorialDisplay({...edge,editorial_scope:scope+' changed'},'si').visibleScope,'');
  assert.equal(JSON.stringify(edge),before);
 }
});
