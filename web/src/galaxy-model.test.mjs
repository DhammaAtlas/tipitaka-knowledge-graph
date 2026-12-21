import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {canonicalGroups,canonicalName,scopePacks} from './canonical-books.mjs';
import {createGraphLoader} from './graph-loader.mjs';
import {defaultGalaxyLabels,galaxyFrame,galaxyOverview,GALAXY_CLEARANCE_RADIUS,showGalaxyNodeLabel} from './galaxy-model.mjs';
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

test('default hub labels prioritize all-book bridges, then descending degree, and reveal on intent',()=>{
 const nodes=new Map(), memberships=new Map(), links=new Map(), entityAttestations=new Map(),books={one:{},two:{},three:{}};
 nodes.set('galaxy:one',{id:'galaxy:one',type:'Collection'});
 for(let i=0;i<24;i++){
  const id='c'+String(i).padStart(2,'0'); nodes.set(id,{id,type:'Concept',galaxyHub:true,node_tier:i===23?'contextual_phrase':'canonical'});
  memberships.set(id,new Set(i<2?['one','two','three']:['one','two']));
  links.set(id,[]);entityAttestations.set(id,new Map([['one',i]]));
 }
 const ranked=[...defaultGalaxyLabels({nodes,memberships,links,entityAttestations,books})];
 assert.equal(ranked.length,14);
 assert.deepEqual(ranked.slice(0,3),['c01','c00','c22']);
 assert.equal(ranked.includes('c23'),false);
 const idle={topic:'all',zoom:1,canonical:true};
 assert.equal(showGalaxyNodeLabel(idle),false);
 for(const change of [{zoom:1.2},{topic:'mind'},{hovered:true},{focused:true},{heading:true},{ranked:true}])
  assert.equal(showGalaxyNodeLabel({...idle,...change}),true);
});
test('dynamic ring clears all neighboring cluster bounds for 20–32 books',()=>{
 for(const count of [20,24,32]){
  const books=Object.fromEntries(Array.from({length:count},(_,i)=>['book'+i,{label:'Book '+i,color:'#ffffff'}]));
  const graph=galaxyOverview({books,collection:'all',nodes:new Map(),links:new Map(),memberships:new Map(),edges:[]});
  const all=[...graph.positions.values()];
  assert.equal(all.length,count);
  assert.deepEqual(graph.galaxyFrame,galaxyFrame(count));
  assert.ok(galaxyFrame(count).ry>galaxyFrame(8).ry);
  for(let i=0;i<all.length;i++)for(let j=i+1;j<all.length;j++)
   assert.ok(Math.hypot(all[i].x-all[j].x,all[i].y-all[j].y)>=2*GALAXY_CLEARANCE_RADIUS+19);
 }
});
