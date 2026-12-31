import {twentiethScopesSi} from './ontology-twentieth-editorial-si.mjs';
import {vvFirstScopesSi} from './vv-first-editorial-si.mjs';
import {jatFinalScopesSi} from './jat-final-editorial-si.mjs';
import {eighteenthScopesSi} from './ontology-eighteenth-editorial-si.mjs';
import {pvFinalScopesSi} from './pv-final-editorial-si.mjs';
import {seventeenthScopesSi} from './ontology-seventeenth-editorial-si.mjs';
import {sixteenthScopesSi} from './ontology-sixteenth-editorial-si.mjs';
import {fifteenthScopesSi} from './ontology-fifteenth-editorial-si.mjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {editorialDisplay} from './reading-model.mjs';
import {thigFinalScopesSi} from './thig-final-editorial-si.mjs';
import {fourteenthScopesSi} from './ontology-fourteenth-editorial-si.mjs';
import {pvFirstScopesSi} from './pv-first-editorial-si.mjs';

test('Thirty new Sinhala editorial explanations bind exact reviewed bilingual claims; no citation or predicate changes',async()=>{
 const rules=(await readFile(new URL('../../graph/suttanipata_semantic_rules.tsv',import.meta.url),'utf8')).split('\n').filter(row=>/^(thig|pv)/.test(row)).map(row=>row.split('\t'));
 const conditions=JSON.parse(await readFile(new URL('../../packs/editorial_conditions.json',import.meta.url),'utf8'));
 const graph=JSON.parse(await readFile(new URL('../../graph/verified_graph.json',import.meta.url),'utf8'));
 for(const [prefix,scopes] of [['thig',thigFinalScopesSi],['pv',pvFirstScopesSi]]){
  assert.equal(Object.keys(scopes).length,15);const refs=new Set();
  for(const [scope,translated] of Object.entries(scopes)){
   const matches=rules.filter(row=>row[0].startsWith(prefix)&&row[4]===scope);assert.equal(matches.length,1);const [ref,source,target,relation,,fingerprint]=matches[0];assert.match(fingerprint,/^[a-f0-9]{64}$/);
   const raw=conditions.find(row=>row.ref===ref&&row.source_id===source&&row.relation_type===relation&&row.target_id===target)?.conditions??[];
   const edge=graph.edges.find(e=>e.sutta_ref===ref&&e.source_id===source&&e.target_id===target&&e.relation_type===relation);assert.ok(edge);assert.equal(edge.status,'verified');assert.equal(edge.editorial_scope,scope);assert.deepEqual(edge.editorial_conditions??[],raw);
   assert.ok(edge.evidence_quote_pali&&edge.evidence_quote_sinhala);assert.equal(edge.evidence_gate,'reviewed_bilingual_fingerprint');
   const before=JSON.stringify(edge),si=editorialDisplay(edge,'si');
   assert.equal(si.visibleScope,translated);assert.equal(si.visibleConditions.length,raw.length);assert.equal(si.originalScope,'');assert.deepEqual(si.originalConditions,[]);
   for(const value of [translated,...si.visibleConditions]){assert.match(value,/[\u0d80-\u0dff]/u);assert.doesNotMatch(value,/[A-Za-z]/u);}
   const en=editorialDisplay(edge,'en');assert.equal(en.visibleScope,scope);assert.deepEqual(en.visibleConditions,raw);
   const pi=editorialDisplay(edge,'pi');assert.equal(pi.visibleScope,'');assert.equal(pi.originalScope,scope);assert.deepEqual(pi.originalConditions,raw);
   assert.equal(editorialDisplay({...edge,editorial_scope:scope+' changed'},'si').visibleScope,'');assert.equal(JSON.stringify(edge),before);refs.add(ref);
  }
  assert.equal(refs.size,15);
 }
 const thig=graph.edges.filter(e=>e.sutta_ref.startsWith('thig')&&e.editorial_scope),pv=graph.edges.filter(e=>e.sutta_ref.startsWith('pv')&&e.editorial_scope);
 assert.equal(thig.length,101);assert.equal(thig.filter(e=>!editorialDisplay(e,'si').visibleScope).length,0);
 assert.equal(pv.length,39);assert.equal(pv.filter(e=>!editorialDisplay(e,'si').visibleScope||Object.hasOwn(pvFinalScopesSi,e.editorial_scope)).length,24);
 assert.equal(pv.filter(e=>Object.hasOwn(pvFinalScopesSi,e.editorial_scope)).length,24);
 assert.ok(pv.filter(e=>Object.hasOwn(pvFinalScopesSi,e.editorial_scope)).every(e=>editorialDisplay(e,'en').visibleScope===e.editorial_scope));
});

test('Complete corpus scope coverage grows by exactly thirty existing claims; remaining English originals stay marked',async()=>{
 const graph=JSON.parse(await readFile(new URL('../../graph/verified_graph.json',import.meta.url),'utf8'));
 const nc=graph.edges.filter(e=>e.editorial_scope&&!Object.hasOwn(twentiethScopesSi,e.editorial_scope)&&e.sutta_ref.startsWith("nc1."));assert.equal(nc.length,14);for(const e of nc){const parallel=graph.edges.find(p=>p.sutta_ref.startsWith("snp5.")&&p.source_id===e.source_id&&p.target_id===e.target_id&&p.relation_type===e.relation_type&&p.editorial_scope===e.editorial_scope);assert.ok(parallel);assert.deepEqual(editorialDisplay(e,"si"),editorialDisplay(parallel,"si"));}
 const scopes=graph.edges.filter(e=>e.editorial_scope&&!Object.hasOwn(twentiethScopesSi,e.editorial_scope)&&!e.sutta_ref.startsWith("nc1.")&&!e.sutta_ref.startsWith("nc2.")&&!e.sutta_ref.startsWith("nc3.")&&!e.sutta_ref.startsWith("nc4.")&&!e.sutta_ref.startsWith("nc5.")&&!e.sutta_ref.startsWith("nc6.")&&!e.sutta_ref.startsWith("nc7.")&&!e.sutta_ref.startsWith("nc8.")&&!e.sutta_ref.startsWith("nc9.")&&!e.sutta_ref.startsWith("nc10.")&&!/^nc(?:11|12|13|14|15|16|17)\./.test(e.sutta_ref)&&!e.sutta_ref.startsWith("mnd9.")&&!e.sutta_ref.startsWith("mnd10.")&&!e.sutta_ref.startsWith("mnd11.")&&!e.sutta_ref.startsWith("mnd12.")&&!e.sutta_ref.startsWith("mnd13.")&&!e.sutta_ref.startsWith("mnd14.")&&!e.sutta_ref.startsWith("mnd15.")&&!e.sutta_ref.startsWith("mnd16.")&&!Object.hasOwn(fourteenthScopesSi,e.editorial_scope)&&!Object.hasOwn(fifteenthScopesSi,e.editorial_scope)&&!Object.hasOwn(sixteenthScopesSi,e.editorial_scope)&&!Object.hasOwn(seventeenthScopesSi,e.editorial_scope)&&!Object.hasOwn(eighteenthScopesSi,e.editorial_scope));assert.equal(scopes.length,1200);
 assert.equal(scopes.filter(e=>Object.hasOwn(jatFinalScopesSi,e.editorial_scope)).length,25);
 const local=scopes.filter(e=>editorialDisplay(e,'si').visibleScope&&!Object.hasOwn(pvFinalScopesSi,e.editorial_scope)&&!Object.hasOwn(jatFinalScopesSi,e.editorial_scope)&&!Object.hasOwn(vvFirstScopesSi,e.editorial_scope));
 assert.equal(local.length,977);
 assert.equal(scopes.filter(e=>!editorialDisplay(e,'si').visibleScope||Object.hasOwn(pvFinalScopesSi,e.editorial_scope)||Object.hasOwn(jatFinalScopesSi,e.editorial_scope)||Object.hasOwn(vvFirstScopesSi,e.editorial_scope)).length,223);
 for(const e of scopes.filter(e=>!editorialDisplay(e,'si').visibleScope))assert.equal(editorialDisplay(e,'si').originalScope,e.editorial_scope);
});
