import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {editorialDisplay} from './reading-model.mjs';
import {vvFirstScopesSi,vvFirstConditionsSi,vvFirstKeys} from './vv-first-editorial-si.mjs';
const key=e=>[e.sutta_ref,e.source_id,e.relation_type,e.target_id].join('\t');
test('39 already verified Vimānavatthu scopes and 38 conditions have exact localized editorial counterparts',async()=>{
 const g=JSON.parse(await readFile(new URL('../../graph/verified_graph.json',import.meta.url),'utf8'));
 const rules=(await readFile(new URL('../../graph/suttanipata_semantic_rules.tsv',import.meta.url),'utf8')).split('\n').map(row=>row.split('\t'));
 const claims=new Map(g.edges.filter(e=>e.editorial_scope).map(e=>[key(e),e]));
 assert.equal(vvFirstKeys.length,39);assert.equal(Object.keys(vvFirstScopesSi).length,39);assert.equal(Object.keys(vvFirstConditionsSi).length,38);
 for(const k of vvFirstKeys){const e=claims.get(k.join('\t'));assert.ok(e,k);assert.equal(e.status,'verified');assert.equal(e.evidence_gate,'reviewed_bilingual_fingerprint');const r=rules.filter(row=>row[0]===e.sutta_ref&&row[1]===e.source_id&&row[2]===e.target_id&&row[3]===e.relation_type&&row[4]===e.editorial_scope);assert.equal(r.length,1);
  const digest=createHash('sha256').update(JSON.stringify([e.evidence_quote_pali,e.evidence_quote_sinhala])).digest('hex');assert.equal(r[0][5],digest);
  const before=JSON.stringify(e),raw=e.editorial_conditions??[],si=editorialDisplay(e,'si'),en=editorialDisplay(e,'en'),pi=editorialDisplay(e,'pi');
  assert.equal(si.visibleScope,vvFirstScopesSi[e.editorial_scope]);assert.deepEqual(si.visibleConditions,raw.map(x=>vvFirstConditionsSi[x]));assert.equal(si.originalScope,'');assert.deepEqual(si.originalConditions,[]);
  for(const t of [si.visibleScope,...si.visibleConditions]){assert.match(t,/[\u0d80-\u0dff]/u);assert.doesNotMatch(t,/[A-Za-z]/u)}
  assert.equal(en.visibleScope,e.editorial_scope);assert.deepEqual(en.visibleConditions,raw);assert.equal(pi.visibleScope,'');assert.equal(pi.originalScope,e.editorial_scope);assert.deepEqual(pi.originalConditions,raw);
  assert.equal(editorialDisplay({...e,editorial_scope:e.editorial_scope+' changed'},'si').visibleScope,'');assert.equal(JSON.stringify(e),before);
 }
 const all=[...claims.values()];assert.equal(all.length,1429+12+12+9+38+49+33);assert.equal(all.filter(e=>editorialDisplay(e,'si').visibleScope).length,1294+12+12+9+38+49+33);
 for(const e of all.filter(e=>!editorialDisplay(e,'si').visibleScope))assert.equal(editorialDisplay(e,'si').originalScope,e.editorial_scope);
 const cohort=all.filter(e=>['vv','vv-2','vv-3','vv-4'].includes(g.record_metadata[e.sutta_ref].collection));assert.equal(cohort.length,40);assert.ok(cohort.every(e=>editorialDisplay(e,'si').visibleScope));
});
