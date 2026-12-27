import {thigFinalScopesSi} from './thig-final-editorial-si.mjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {editorialDisplay} from './reading-model.mjs';
import {thigSecondScopesSi} from './thig-second-editorial-si.mjs';

test('Thirty additional Therīgāthā explanations localize only exact fingerprinted scopes',async()=>{
 const rules=(await readFile(new URL('../../graph/suttanipata_semantic_rules.tsv',import.meta.url),'utf8')).split('\n').filter(row=>row.startsWith('thig')).map(row=>row.split('\t'));
 const conditions=JSON.parse(await readFile(new URL('../../packs/editorial_conditions.json',import.meta.url),'utf8'));
 const graph=JSON.parse(await readFile(new URL('../../graph/verified_graph.json',import.meta.url),'utf8'));
 assert.equal(Object.keys(thigSecondScopesSi).length,30);
 let count=0;const refs=new Set();
 for(const [scope,translated] of Object.entries(thigSecondScopesSi)){
  const matches=rules.filter(row=>row[4]===scope);assert.equal(matches.length,1);const [ref,source,target,relation,,fingerprint]=matches[0];assert.match(fingerprint,/^[a-f0-9]{64}$/);
  const raw=conditions.find(row=>row.ref===ref&&row.source_id===source&&row.relation_type===relation&&row.target_id===target)?.conditions??[];
  const edge=graph.edges.find(e=>e.sutta_ref===ref&&e.source_id===source&&e.target_id===target&&e.relation_type===relation);assert.ok(edge);assert.equal(edge.status,'verified');assert.equal(edge.editorial_scope,scope);assert.deepEqual(edge.editorial_conditions??[],raw);
  assert.ok(edge.evidence_quote_pali&&edge.evidence_quote_sinhala);const before=JSON.stringify(edge);
  const si=editorialDisplay(edge,'si');assert.equal(si.visibleScope,translated);assert.equal(si.visibleConditions.length,raw.length);assert.equal(si.originalScope,'');assert.deepEqual(si.originalConditions,[]);
  for(const value of [translated,...si.visibleConditions]){assert.match(value,/[\u0d80-\u0dff]/u);assert.doesNotMatch(value,/[A-Za-z]/u);}
  const en=editorialDisplay(edge,'en');assert.equal(en.visibleScope,scope);assert.deepEqual(en.visibleConditions,raw);
  const pi=editorialDisplay(edge,'pi');assert.equal(pi.visibleScope,'');assert.equal(pi.originalScope,scope);assert.deepEqual(pi.originalConditions,raw);
  assert.equal(editorialDisplay({...edge,editorial_scope:scope+' changed'},'si').visibleScope,'');assert.equal(JSON.stringify(edge),before);count++;refs.add(ref);
 }
 assert.equal(count,30);assert.equal(refs.size,26);
 const thig=graph.edges.filter(e=>e.sutta_ref.startsWith('thig')&&e.editorial_scope);
 assert.equal(thig.filter(e=>!editorialDisplay(e,'si').visibleScope||Object.hasOwn(thigFinalScopesSi,e.editorial_scope)).length,15);
});
