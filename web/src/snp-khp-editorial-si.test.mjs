import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {snpKhpScopesSi} from './snp-khp-editorial-si.mjs';
import {editorialDisplay,readingOrder} from './reading-model.mjs';
test('all existing Sutta Nipāta and Khuddakapāṭha scoped relations present exact-key Sinhala, without changing evidence',async()=>{
 const packs=['snp','snp-2','snp-3','snp-4','snp-5','khp'];
 const mirror=(await Promise.all(packs.map(async id=>JSON.parse(await readFile(new URL('../../release-assets/data/collections/'+id+'.json',import.meta.url),'utf8')).edges))).flat().filter(e=>e.status==='verified'&&e.editorial_scope);
 const key=e=>JSON.stringify([e.source_id,e.relation_type,e.target_id,e.sutta_ref,e.editorial_scope,e.editorial_conditions??[]]);
 assert.ok(mirror.filter(e=>e.sutta_ref.startsWith('snp')).length>=67);
 assert.ok(mirror.filter(e=>e.sutta_ref.startsWith('khp')).length>=11);
 let graph;try{graph=JSON.parse(await readFile(new URL('../../graph/verified_graph.json',import.meta.url),'utf8'));}catch(e){if(e.code!=='ENOENT')throw e;}
 const current=graph?graph.edges.filter(e=>e.status==='verified'&&e.editorial_scope&&/^(snp|khp)\d/.test(e.sutta_ref)):mirror;
 if(graph){const currentKeys=new Set(current.map(key));for(const e of mirror)assert.ok(currentKeys.has(key(e)),e.sutta_ref+' preserved');}
 const keys=new Set(mirror.map(e=>e.editorial_scope));assert.equal(Object.keys(snpKhpScopesSi).length,26);
 for(const [k,v] of Object.entries(snpKhpScopesSi)){assert.ok(keys.has(k),k);assert.match(v,/[\u0d80-\u0dff]/u);assert.doesNotMatch(v,/[A-Za-z]/u);}
 for(const e of current){
  const snapshot=JSON.stringify(e),si=editorialDisplay(e,'si'),en=editorialDisplay(e,'en'),pi=editorialDisplay(e,'pi');
  assert.match(si.visibleScope,/[\u0d80-\u0dff]/u,e.sutta_ref);assert.doesNotMatch(si.visibleScope,/[A-Za-z]/u);assert.equal(si.originalScope,'');
  assert.deepEqual(si.originalConditions,[]);assert.equal(si.visibleConditions.length,(e.editorial_conditions??[]).length);
  assert.equal(en.visibleScope,e.editorial_scope);assert.deepEqual(en.visibleConditions,e.editorial_conditions??[]);
  assert.equal(pi.visibleScope,'');assert.equal(pi.originalScope,e.editorial_scope);assert.deepEqual(pi.originalConditions,e.editorial_conditions??[]);
  assert.equal(JSON.stringify(e),snapshot);
 }
 assert.deepEqual(readingOrder('si'),['sinhala','pali']);assert.deepEqual(readingOrder('pi'),['pali','sinhala']);
});
test('unknown editorial notes preserve optional original rather than speculative translation',()=>{
 const edge={editorial_scope:Object.keys(snpKhpScopesSi)[0]+' Unknown addition.',editorial_conditions:['Unknown qualifier.']};
 assert.equal(editorialDisplay(edge,'si').visibleScope,'');assert.equal(editorialDisplay(edge,'si').originalScope,edge.editorial_scope);
 assert.deepEqual(editorialDisplay(edge,'si').originalConditions,edge.editorial_conditions);
});
