import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import {editorialDisplay} from './reading-model.mjs';import {twentiethScopesSi} from './ontology-twentieth-editorial-si.mjs';
test('ten craving/seeking headwords retain nine localized scoped relationships',async()=>{
 const g=JSON.parse(await readFile(new URL('../../graph/verified_graph.json',import.meta.url),'utf8'));
 const ids=new Set('visual_form_craving sound_craving odour_craving taste_craving tactile_craving mental_object_craving sensual_seeking becoming_seeking holy_life_seeking three_seekings'.split(' '));
 const es=g.edges.filter(x=>!/^nc(?:7|8|9|10)\./.test(x.sutta_ref)&&!['mentions','part_of'].includes(x.relation_type)&&(ids.has(x.source_id)||ids.has(x.target_id)));
 assert.equal(es.length,9);assert.equal(Object.keys(twentiethScopesSi).length,9);
 for(const e of es){const si=editorialDisplay(e,'si'),en=editorialDisplay(e,'en'),pi=editorialDisplay(e,'pi');assert.equal(si.visibleScope,twentiethScopesSi[e.editorial_scope]);assert.match(si.visibleScope,/[\u0d80-\u0dff]/u);assert.doesNotMatch(si.visibleScope,/[A-Za-z]/u);assert.equal(en.visibleScope,e.editorial_scope);assert.equal(pi.originalScope,e.editorial_scope);assert.deepEqual(si.visibleConditions,[twentiethScopesSi[e.editorial_scope]]);assert.equal(e.evidence_gate,'reviewed_bilingual_fingerprint')}
});
