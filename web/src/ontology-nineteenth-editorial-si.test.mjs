import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import {editorialDisplay} from './reading-model.mjs';import {nineteenthScopesSi} from './ontology-nineteenth-editorial-si.mjs';
test('eight worldly/health entities retain ten exact localized scopes',async()=>{
 const g=JSON.parse(await readFile(new URL('../../graph/verified_graph.json',import.meta.url),'utf8'));
 const ids=new Set('gains loss_of_gain reputation disrepute blame praise health illness'.split(' '));
 const es=g.edges.filter(x=>!/^nc(?:15|16|17)\./.test(x.sutta_ref)&&!['mentions','part_of'].includes(x.relation_type)&&(ids.has(x.source_id)||ids.has(x.target_id)));
 assert.equal(es.length,10);assert.equal(Object.keys(nineteenthScopesSi).length,10);
 for(const e of es){const si=editorialDisplay(e,'si'),en=editorialDisplay(e,'en'),pi=editorialDisplay(e,'pi');assert.equal(si.visibleScope,nineteenthScopesSi[e.editorial_scope]);assert.match(si.visibleScope,/[\u0d80-\u0dff]/u);assert.doesNotMatch(si.visibleScope,/[A-Za-z]/u);assert.equal(en.visibleScope,e.editorial_scope);assert.equal(pi.originalScope,e.editorial_scope);assert.deepEqual(si.visibleConditions,[nineteenthScopesSi[e.editorial_scope]]);assert.equal(e.evidence_gate,'reviewed_bilingual_fingerprint')}
});
