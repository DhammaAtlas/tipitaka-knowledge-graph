import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {editorialDisplay} from './reading-model.mjs';
import {jatFinalScopesSi} from './jat-final-editorial-si.mjs';
const keys=[["jat221.3#s4632", "kodha", "conditions", "harm"], ["jat221.3#s4632", "lobha", "conditions", "harm"], ["jat221.3#s4636", "grief", "described_as", "dukkha"], ["jat221.3#s4652", "akusala", "leads_to", "bad_destiny"], ["jat221.3#s4652", "akusala", "leads_to", "dukkha"], ["jat221.3#s4656", "harm", "described_as", "akusala"], ["jat221.3#s4657", "parental_care", "leads_to", "good_destiny"], ["jat221.3#s4730", "parental_care", "leads_to", "welfare"], ["jat221.3#s4741", "practising_dhamma", "leads_to", "sukha"], ["jat221.3#s4741", "practising_dhamma", "leads_to", "good_destiny"], ["jat221.3#s4742", "practising_dhamma", "contrasts_with", "pamada"], ["jat222.4#s4763", "akusala", "leads_to", "bad_destiny"], ["jat222.4#s4763", "practising_dhamma", "leads_to", "nibbana"], ["jat222.4#s4779", "harm", "leads_to", "bad_destiny"], ["jat222.4#s4782", "miserliness", "hinders", "dana"], ["jat222.4#s4788", "false_speech", "leads_to", "bad_destiny"], ["jat222.4#s4814", "lobha", "conditions", "harm"], ["jat222.4#s4826", "moha", "conditions", "akusala"], ["jat222.4#s4826", "wrong_view", "leads_to", "dukkha"], ["jat222.4#s4836", "dana", "offered_to", "bhikkhu"], ["jat222.4#s4874", "dana", "offered_to", "arahant"], ["jat222.4#s4850", "sila", "conditions", "gladness"], ["jat222.4#s4888", "saddha", "conditions", "practising_dhamma"], ["jat222.4#s4911", "kusala", "leads_to", "sukha"], ["jat222.4#s4911", "kusala", "restrains", "remorse"]];
test('Sāma and Nimi final 25 editorial scopes preserve precise verified evidence and qualifiers',async()=>{
 const rules=(await readFile(new URL('../../graph/suttanipata_semantic_rules.tsv',import.meta.url),'utf8')).split('\n').map(row=>row.split('\t'));
 const g=JSON.parse(await readFile(new URL('../../graph/verified_graph.json',import.meta.url),'utf8'));
 const seen=new Set();
 assert.equal(Object.keys(jatFinalScopesSi).length,25);
 for(const [ref,source,relation,target] of keys){
  const matches=g.edges.filter(e=>e.sutta_ref===ref&&e.source_id===source&&e.relation_type===relation&&e.target_id===target);
  assert.equal(matches.length,1);const e=matches[0];
  assert.equal(e.status,'verified');assert.equal(e.evidence_gate,'reviewed_bilingual_fingerprint');assert.ok(e.evidence_quote_pali&&e.evidence_quote_sinhala);
  const r=rules.filter(row=>row[0]===ref&&row[1]===source&&row[2]===target&&row[3]===relation&&row[4]===e.editorial_scope);
  assert.equal(r.length,1);assert.match(r[0][5],/^[a-f0-9]{64}$/);
  const si=editorialDisplay(e,'si'),en=editorialDisplay(e,'en'),pi=editorialDisplay(e,'pi'),before=JSON.stringify(e);
  assert.equal(si.visibleScope,jatFinalScopesSi[e.editorial_scope]);assert.ok(si.visibleScope);assert.match(si.visibleScope,/[\u0d80-\u0dff]/u);assert.doesNotMatch(si.visibleScope,/[A-Za-z]/u);
  assert.equal(si.originalScope,'');assert.deepEqual(si.originalConditions,[]);assert.equal(si.visibleConditions.length,e.editorial_conditions.length);
  for(const c of si.visibleConditions){assert.match(c,/[\u0d80-\u0dff]/u);assert.doesNotMatch(c,/[A-Za-z]/u);}
  assert.equal(en.visibleScope,e.editorial_scope);assert.deepEqual(en.visibleConditions,e.editorial_conditions);
  assert.equal(pi.visibleScope,'');assert.equal(pi.originalScope,e.editorial_scope);assert.deepEqual(pi.originalConditions,e.editorial_conditions);
  assert.equal(editorialDisplay({...e,editorial_scope:e.editorial_scope+' changed'},'si').visibleScope,'');assert.equal(JSON.stringify(e),before);seen.add(e.editorial_scope);
 }
 assert.equal(seen.size,25);
 const jat=g.edges.filter(e=>e.editorial_scope&&e.sutta_ref.startsWith('jat'));
 assert.equal(jat.length,372);assert.ok(jat.every(e=>editorialDisplay(e,'si').visibleScope));
});
