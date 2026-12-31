import {nineteenthScopesSi} from './ontology-nineteenth-editorial-si.mjs';
import {test} from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import {editorialDisplay} from './reading-model.mjs';import {mndAttadandaScopesSi} from './mnd-attadanda-editorial-si.mjs';
test('All new chapter-fifteen exact editorial keys localize without altering source receipts',async()=>{
 const graph=JSON.parse(await readFile(new URL('../../graph/verified_graph.json',import.meta.url),'utf8'));
 const edges=graph.edges.filter(e=>e.sutta_ref.startsWith('mnd15.')&&e.editorial_scope&&!(Object.hasOwn(nineteenthScopesSi,e.editorial_scope)));
 assert.equal(edges.length,14);assert.equal(Object.keys(mndAttadandaScopesSi).length,14);
 for(const e of edges){const si=editorialDisplay(e,'si'),en=editorialDisplay(e,'en'),pi=editorialDisplay(e,'pi');assert.equal(si.visibleScope,mndAttadandaScopesSi[e.editorial_scope]);assert.ok(si.visibleScope);assert.doesNotMatch(si.visibleScope,/[A-Za-z]/u);assert.equal(en.visibleScope,e.editorial_scope);assert.equal(pi.originalScope,e.editorial_scope);assert.equal(e.evidence_gate,'reviewed_bilingual_fingerprint');assert.ok(e.evidence_quote_pali&&e.evidence_quote_sinhala)}
});
