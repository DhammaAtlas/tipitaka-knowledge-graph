import {twelfthScopesSi} from "./ontology-twelfth-editorial-si.mjs";
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {eleventhScopesSi} from './ontology-eleventh-editorial-si.mjs';
import {vessantaraScopesSi} from './vessantara-editorial-si.mjs';
import {editorialDisplay,readingOrder} from './reading-model.mjs';
test('Vessantara eleven exact-key editorial translations retain conditions and original lane',()=>{
 const rules=readFileSync(new URL('../../graph/suttanipata_semantic_rules.tsv',import.meta.url),'utf8').trim().split('\n').filter(s=>s.startsWith('jat228.10#')).map(s=>s.split('\t'));
 const conds=JSON.parse(readFileSync(new URL('../../packs/editorial_conditions.json',import.meta.url),'utf8')).filter(s=>s.ref.startsWith('jat228.10#'));
 assert.equal(rules.length,11);assert.equal(conds.length,11);assert.equal(Object.keys(vessantaraScopesSi).length,9);
 for(const [ref,source,target,relation,scope] of rules){
  const rule=conds.find(x=>[x.ref,x.source_id,x.target_id,x.relation_type].every((v,i)=>v===[ref,source,target,relation][i]));assert.ok(rule);assert.deepEqual(rule.conditions,[scope]);
  const edge={editorial_scope:scope,editorial_conditions:rule.conditions},before=JSON.stringify(edge),si=editorialDisplay(edge,'si'),en=editorialDisplay(edge,'en'),pi=editorialDisplay(edge,'pi');
  assert.equal(si.visibleScope,vessantaraScopesSi[scope]??eleventhScopesSi[scope]??twelfthScopesSi[scope]);assert.match(si.visibleScope,/[\u0d80-\u0dff]/);assert.doesNotMatch(si.visibleScope,/[A-Za-z]/);assert.equal(si.originalScope,'');assert.deepEqual(si.visibleConditions,[si.visibleScope]);assert.deepEqual(si.originalConditions,[]);
  assert.equal(en.visibleScope,scope);assert.deepEqual(en.visibleConditions,[scope]);assert.equal(pi.visibleScope,'');assert.equal(pi.originalScope,scope);assert.deepEqual(pi.originalConditions,[scope]);assert.equal(JSON.stringify(edge),before);
 }
 assert.deepEqual(readingOrder('si'),['sinhala','pali']);assert.deepEqual(readingOrder('pi'),['pali','sinhala']);
});
