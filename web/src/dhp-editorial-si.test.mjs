import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {dhpScopesSi} from './dhp-editorial-si.mjs';
import {editorialDisplay,readingOrder} from './reading-model.mjs';

test('Dhammapada scope notes: all 82 exact verified claims localize, no source mutation',async()=>{
 const mirror=JSON.parse(await readFile(new URL('../../release-assets/data/collections/dhp.json',import.meta.url),'utf8'));
 const additions=[{"source_id": "magga", "target_id": "purification", "relation_type": "leads_to", "sutta_ref": "dhp274", "editorial_scope": "This verse identifies the path as the way to purification of vision, not purification by any physical route. The Sinhala specifies path-and-fruit vision.", "editorial_conditions": ["This verse identifies the path as the way to purification of vision, not purification by any physical route. The Sinhala specifies path-and-fruit vision."], "status": "verified"}];
 const oldOrNew=mirror.edges.filter(e=>e.status==='verified'&&typeof e.editorial_scope==='string'&&e.editorial_scope);
 const keyOf=e=>JSON.stringify([e.source_id,e.relation_type,e.target_id,e.sutta_ref,e.editorial_scope]);
 const added=new Set(additions.map(keyOf)); const prior=oldOrNew.filter(e=>!added.has(keyOf(e)));
 assert.equal(prior.length,81); const present=oldOrNew.filter(e=>added.has(keyOf(e)));
 assert.ok(present.length===0||present.length===additions.length); if(present.length)assert.deepEqual(present.map(keyOf).sort(),additions.map(keyOf).sort());
 const claims=[...prior,...additions];
 // CI has the independent freshly rebuilt corpus: check the mirrored scopes against it.
 let graph;try{graph=JSON.parse(await readFile(new URL('../../graph/verified_graph.json',import.meta.url),'utf8'));}catch(e){if(e.code!=='ENOENT')throw e;}
 if(graph){const current=graph.edges.filter(e=>/^dhp[0-9]+$/.test(e.sutta_ref)&&e.status==='verified'&&e.editorial_scope);
  const key=e=>JSON.stringify([e.source_id,e.relation_type,e.target_id,e.sutta_ref,e.editorial_scope]);
  assert.deepEqual(current.map(key).sort(),claims.map(key).sort());}
 assert.equal(claims.length,82);
 assert.equal(Object.keys(dhpScopesSi).length,72);
 const keys=new Set(claims.map(e=>e.editorial_scope));
 for(const [key,value] of Object.entries(dhpScopesSi)){
  assert.ok(keys.has(key),key);
  assert.match(value,/[\u0d80-\u0dff]/u);
  assert.doesNotMatch(value,/[A-Za-z]/u);
 }
 for(const edge of claims){
  const snapshot=JSON.stringify(edge);
  const si=editorialDisplay(edge,'si'),en=editorialDisplay(edge,'en'),pi=editorialDisplay(edge,'pi');
  assert.match(si.visibleScope,/[\u0d80-\u0dff]/u,edge.sutta_ref);
  assert.doesNotMatch(si.visibleScope,/[A-Za-z]/u,edge.sutta_ref);
  assert.equal(si.originalScope,'',edge.sutta_ref);
  assert.equal(en.visibleScope,edge.editorial_scope);
  assert.equal(pi.visibleScope,'');assert.equal(pi.originalScope,edge.editorial_scope);
  assert.equal(JSON.stringify(edge),snapshot);
 }
 assert.deepEqual(readingOrder('si'),['sinhala','pali']);
 assert.deepEqual(readingOrder('pi'),['pali','sinhala']);
});

test('Dhammapada localized context is exact-key only; unknown notes remain in optional original lane',()=>{
 const key=Object.keys(dhpScopesSi)[0];const edge={editorial_scope:key+' Extra qualification.',evidence_quote_pali:'පාළි',evidence_quote_sinhala:'සිංහල'};
 const original=JSON.stringify(edge);const si=editorialDisplay(edge,'si');
 assert.equal(si.visibleScope,'');assert.equal(si.originalScope,edge.editorial_scope);
 assert.equal(JSON.stringify(edge),original);
});
