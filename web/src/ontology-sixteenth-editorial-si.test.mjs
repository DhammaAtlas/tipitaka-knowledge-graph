import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {editorialDisplay} from './reading-model.mjs';
import {sixteenthScopesSi} from './ontology-sixteenth-editorial-si.mjs';
const full=['full_understanding_known','full_understanding_investigation','full_understanding_abandonment'];
const bad=['sensual_thought','ill_will_thought','harmful_thought'];
const good=['renunciation_thought','non_ill_will_thought','non_harming_thought'];
test('sixteenth ontology: exactly nine scoped bilingual claims and no fabricated translation',async()=>{
 const g=JSON.parse(await readFile(new URL('../../graph/verified_graph.json',import.meta.url),'utf8'));
 const idset=new Set([...full,...bad,...good]);
 const e=g.edges.filter(x=>!/^nc(?:7|8|9|10)\./.test(x.sutta_ref)&&!['mentions','part_of'].includes(x.relation_type)&&(idset.has(x.source_id)||idset.has(x.target_id)));
 assert.equal(e.length,9);
 const expected=[...full.map(k=>['mnd2.7#s04','full_understanding',k,'described_as']),...bad.map(k=>['ud4.1#s05',k,'akusala','described_as']),...good.map(k=>['iti87#s06',k,'nibbana','leads_to'])];
 assert.deepEqual(e.map(x=>[x.sutta_ref,x.source_id,x.target_id,x.relation_type].join('|')).sort(),expected.map(x=>x.join('|')).sort());
 assert.equal(Object.keys(sixteenthScopesSi).length,3);
 for(const claim of e){
  const en=editorialDisplay(claim,'en'),si=editorialDisplay(claim,'si'),pi=editorialDisplay(claim,'pi');
  assert.equal(en.visibleScope,claim.editorial_scope);
  assert.equal(si.visibleScope,sixteenthScopesSi[claim.editorial_scope]);
  assert.match(si.visibleScope,/[\u0d80-\u0dff]/);assert.doesNotMatch(si.visibleScope,/[A-Za-z]/);
  assert.equal(si.originalScope,'');assert.deepEqual(si.originalConditions,[]);
  assert.deepEqual(si.visibleConditions,[sixteenthScopesSi[claim.editorial_scope]]);
  assert.equal(pi.visibleScope,'');assert.equal(pi.originalScope,claim.editorial_scope);
 }
});
