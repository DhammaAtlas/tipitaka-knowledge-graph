import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {canonicalGroups,canonicalName,scopePacks} from './canonical-books.mjs';
import {createGraphLoader} from './graph-loader.mjs';
import {galaxyOverview} from './galaxy-model.mjs';
import {scopeGraph} from './logic.mjs';
import {compareAcrossTexts} from './cross-text-model.mjs';
import {parseUrlState,serializeUrlState} from './url-state.mjs';

const baseline=new URL('../../release-assets/',import.meta.url);
const load=()=>{
 const seen=[];
 const loader=createGraphLoader({base:'https://example.test/',fetcher:async u=>{
   const path=u.pathname.slice(1);seen.push(path);
   return new Response(await readFile(new URL(path,baseline)));
 }});
 return {seen,loader};
};
test('default overview opens every indexed canonical book with one core read; cells are real headings',async()=>{
 const {seen,loader}=load(),g=await loader.loadCore(),v=galaxyOverview(g);
 assert.deepEqual(seen,['data/core_graph.json']);
 const roots=[...v.nodes.values()].filter(n=>n.type==='Collection');
 const renderedIds=roots.map(n=>n.id);
 const indexedIds=[...new Set(Object.entries(g.books).map(([id,pack])=>pack.canonical_book??id))];
 assert.deepEqual([...renderedIds].sort(),indexedIds.map(id=>'galaxy:'+id).sort());
 const established=['dhp','ud','iti','snp','khp','thag','thig'].map(id=>'galaxy:'+id);
 assert.deepEqual(renderedIds.filter(id=>established.includes(id)),established);
 assert.equal(new Set(roots.map(n=>n.galaxyColor)).size,roots.length);
 assert.ok([...v.nodes.values()].filter(n=>['Vagga','Sutta'].includes(n.type)).length>500);
 assert.ok(Math.abs(v.positions.get('nibbana').x)<110);
 assert.equal(v.nodes.get('nibbana').galaxyHub,true);
 assert.ok(v.filaments.some(f=>f.target_id==='galaxy:thag'&&f.source_id==='nibbana'));
 for(const e of v.edges)assert.ok(g.edges.includes(e)&&g.anchors.has(e.sutta_ref));
 assert.ok(v.filaments.every(e=>!e.status&&!e.sutta_ref&&!e.relation_type));
});
test('canonical scopes preserve first shard selection, parse in URL and load only the selected book',async()=>{
 const {seen,loader}=load(),g=await loader.loadCore();
 const groups=canonicalGroups(g.books);
 const snp=groups.find(x=>x.id==='snp');assert.equal(canonicalName(snp,'en'),'Sutta Nipāta');
 assert.deepEqual(scopePacks('snp',g.books),['snp']);
 assert.equal(scopePacks('book-snp',g.books).length,5);
 const query=serializeUrlState({mode:'full',collection:'book-snp',language:'si'},{manifest:g.manifest});
 assert.deepEqual(parseUrlState(query,{manifest:g.manifest}),{node:'',from:'',to:'',mode:'full',collection:'book-snp',language:'si',journey:''});
 const scoped=scopeGraph(await loader.loadScope('book-snp'),'book-snp');
 assert.equal(seen.length,6);
 assert.ok([...scoped.nodes.values()].some(n=>n.id==='snp5.5'));
 assert.ok(scoped.edges.every(e=>snp.packs.includes(e.book)));
 const comparison=compareAcrossTexts(g,'dukkha');
 assert.equal(comparison.sections.length,groups.length);
 assert.equal(comparison.sections.find(x=>x.id==='snp').chapters.length,5);
});
