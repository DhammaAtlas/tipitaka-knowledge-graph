import {twentiethScopesSi} from './ontology-twentieth-editorial-si.mjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {editorialDisplay} from './reading-model.mjs';
import {jatFinalScopesSi} from './jat-final-editorial-si.mjs';
import {pvFinalScopesSi} from './pv-final-editorial-si.mjs';
const refs=['pv2.9#s71','pv2.9#s72','pv2.11#s01','pv2.13#s19','pv3.1#s15','pv3.1#s20','pv3.2#s02','pv3.2#s11','pv3.3#s08','pv3.6#s15','pv3.7#s07','pv3.8#s07','pv3.8#s11','pv4.1#s08','pv4.1#s28','pv4.1#s32','pv4.1#s77','pv4.1#s79','pv4.1#s80','pv4.2#s27','pv4.3#s40','pv4.3#s49','pv4.3#s50','pv4.13#s01'];
test('Final Petavatthu Sinhala explanations bind exactly 24 verified bilingual fingerprinted claims',async()=>{
 const rules=(await readFile(new URL('../../graph/suttanipata_semantic_rules.tsv',import.meta.url),'utf8')).split('\n').filter(row=>row.startsWith('pv')).map(row=>row.split('\t'));
 const conditions=JSON.parse(await readFile(new URL('../../packs/editorial_conditions.json',import.meta.url),'utf8'));
 const graph=JSON.parse(await readFile(new URL('../../graph/verified_graph.json',import.meta.url),'utf8'));const seen=[];
 assert.equal(Object.keys(pvFinalScopesSi).length,24);
 for(const [scope,translated] of Object.entries(pvFinalScopesSi)){
   const matches=rules.filter(row=>row[4]===scope);assert.equal(matches.length,1);
   const [ref,source,target,relation,,fingerprint]=matches[0];seen.push(ref);assert.match(fingerprint,/^[a-f0-9]{64}$/);
   const raw=conditions.find(row=>row.ref===ref&&row.source_id===source&&row.relation_type===relation&&row.target_id===target)?.conditions??[];
   const edge=graph.edges.find(e=>e.sutta_ref===ref&&e.source_id===source&&e.target_id===target&&e.relation_type===relation);
   assert.ok(edge&&edge.status==='verified'&&edge.evidence_gate==='reviewed_bilingual_fingerprint');
   assert.ok(edge.evidence_quote_pali&&edge.evidence_quote_sinhala);assert.equal(edge.editorial_scope,scope);assert.deepEqual(edge.editorial_conditions??[],raw);
   const before=JSON.stringify(edge),si=editorialDisplay(edge,'si');
   assert.equal(si.visibleScope,translated);assert.equal(si.visibleConditions.length,raw.length);assert.equal(si.originalScope,'');assert.deepEqual(si.originalConditions,[]);
   for(const value of [translated,...si.visibleConditions]){assert.match(value,/[\u0d80-\u0dff]/u);assert.doesNotMatch(value,/[A-Za-z]/u);}
   const en=editorialDisplay(edge,'en');assert.equal(en.visibleScope,scope);assert.deepEqual(en.visibleConditions,raw);
   const pi=editorialDisplay(edge,'pi');assert.equal(pi.visibleScope,'');assert.equal(pi.originalScope,scope);assert.deepEqual(pi.originalConditions,raw);
   assert.equal(editorialDisplay({...edge,editorial_scope:scope+' changed'},'si').visibleScope,'');assert.equal(JSON.stringify(edge),before);
 }
 assert.deepEqual(seen.sort(),[...refs].sort());
});
test('Petavatthu coverage completes without promoting any unmatched scope',async()=>{
 const graph=JSON.parse(await readFile(new URL('../../graph/verified_graph.json',import.meta.url),'utf8'));
 const scopes=graph.edges.filter(e=>e.editorial_scope&&!Object.hasOwn(twentiethScopesSi,e.editorial_scope)&&!e.sutta_ref.startsWith('nc1.')&&!e.sutta_ref.startsWith('nc2.')&&!e.sutta_ref.startsWith('nc3.')&&!e.sutta_ref.startsWith('nc4.')&&!e.sutta_ref.startsWith('nc5.')&&!e.sutta_ref.startsWith('nc6.')&&!e.sutta_ref.startsWith('nc7.')&&!e.sutta_ref.startsWith('nc8.')&&!e.sutta_ref.startsWith('nc9.')&&!e.sutta_ref.startsWith('nc10.')&&!/^nc(?:11|12|13|14|15|16|17)\./.test(e.sutta_ref)),pv=scopes.filter(e=>e.sutta_ref.startsWith('pv'));
 assert.equal(pv.length,39);assert.ok(pv.every(e=>editorialDisplay(e,'si').visibleScope));
 assert.equal(scopes.length,1369);assert.equal(scopes.filter(e=>editorialDisplay(e,'si').visibleScope).length,1234);
 assert.equal(scopes.filter(e=>editorialDisplay(e,'si').visibleScope&&!Object.hasOwn(jatFinalScopesSi,e.editorial_scope)).length,1209);
 assert.equal(scopes.filter(e=>!editorialDisplay(e,'si').visibleScope).length,135);
 for(const e of scopes.filter(e=>!editorialDisplay(e,'si').visibleScope))assert.equal(editorialDisplay(e,'si').originalScope,e.editorial_scope);
});
