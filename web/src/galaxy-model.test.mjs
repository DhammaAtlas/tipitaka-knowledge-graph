import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import test from 'node:test';
import {canonicalGroups,canonicalName,scopePacks} from './canonical-books.mjs';
import {createGraphLoader} from './graph-loader.mjs';
import {defaultGalaxyLabels,galaxyFrame,galaxyOverview,GALAXY_CLEARANCE_RADIUS,showGalaxyNodeLabel,galaxyDecoration,spiralStars,displayedGalaxyLinks} from './galaxy-model.mjs';
import {scopeGraph,bookOf} from './logic.mjs';
import {inferPack} from './manifest.mjs';
import {compareAcrossTexts} from './cross-text-model.mjs';
import {parseUrlState,serializeUrlState} from './url-state.mjs';

const baseline=new URL('../../release-assets/',import.meta.url);
const generated=new URL('../public/',import.meta.url);
const fixtures=[['published mirror',baseline],...(existsSync(new URL('data/core_graph.json',generated))?[['freshly generated candidate',generated]]:[])];
const load=(root=baseline)=>{
 const seen=[];
 const loader=createGraphLoader({base:'https://example.test/',fetcher:async u=>{
   const path=u.pathname.slice(1);seen.push(path);
   return new Response(await readFile(new URL(path,root)));
 }});
 return {seen,loader};
};
for(const [fixture,root] of fixtures)test('default overview opens every indexed canonical book with one core read; cells are real headings ('+fixture+')',async()=>{
 const {seen,loader}=load(root),g=await loader.loadCore(),v=galaxyOverview(g);
 assert.deepEqual(seen,['data/core_graph.json']);
 const roots=[...v.nodes.values()].filter(n=>n.type==='Collection');
 const renderedIds=roots.map(n=>n.id);
 const indexedIds=[...new Set(Object.entries(g.books).map(([id,pack])=>pack.canonical_book??id))];
 assert.deepEqual([...renderedIds].sort(),indexedIds.map(id=>'galaxy:'+id).sort());
 const established=['dhp','ud','iti','snp','khp','thag','thig'].map(id=>'galaxy:'+id);
 assert.deepEqual(renderedIds.filter(id=>established.includes(id)),established);
 assert.equal(new Set(roots.map(n=>n.galaxyColor)).size,roots.length);
 // Deferral moves real sutta titles to exact lazy shards; a fixed count of
 // eager headings no longer describes coverage. Require every actual core
 // heading, correct routing, and a populated constellation for every book.
 const headings=[...g.nodes.values()].filter(n=>['Vagga','Sutta'].includes(n.type));
 const rendered=[...v.nodes.values()].filter(n=>['Vagga','Sutta'].includes(n.type));
 assert.deepEqual(rendered.map(n=>n.id).sort(),headings.map(n=>n.id).sort());
 for(const n of rendered){
   const pack=bookOf(n.id,g.books);assert.ok(pack,n.id);
   assert.equal(n.galaxy,g.books[pack].canonical_book??pack,n.id);
   assert.ok(v.positions.has(n.id));
 }
 if(g.partitioned){
   assert.equal(headings.length,0);assert.equal(g.edges.length,0);assert.equal(g.anchors.size,0);
   assert.ok(roots.every(r=>v.filaments.some(f=>f.target_id===r.id)), 'every book has evidence-backed summary filaments');
   const expanded=galaxyOverview(await loader.loadOverviewScope('all'));
   for(const root of roots)assert.ok([...expanded.nodes.values()].some(n=>['Sutta','Vagga'].includes(n.type)&&n.galaxy===root.galaxy),root.id);
   assert.equal(loader.snapshot().loadedBooks.size,0);
 }else for(const root of roots)assert.ok(rendered.some(n=>n.galaxy===root.galaxy),root.id);
 assert.ok(Math.abs(v.positions.get('nibbana').x)<110);
 assert.equal(v.nodes.get('nibbana').galaxyHub,true);
 assert.ok(v.filaments.some(f=>f.target_id==='galaxy:thag'&&f.source_id==='nibbana'));
 for(const e of v.edges)assert.ok(g.edges.includes(e)&&g.anchors.has(e.sutta_ref));
 assert.ok(v.filaments.every(e=>!e.status&&!e.sutta_ref&&!e.relation_type));
 assert.ok(v.filaments.length<=roots.length*13);
 assert.ok(v.filaments.length>=roots.length*10);
 assert.equal(new Set(v.filaments.map(f=>f.id)).size,v.filaments.length);
 for(const f of v.filaments){
   const expected=[...(g.entityAttestations.get(f.source_id)??new Map())].filter(([pack])=>(g.books[pack].canonical_book??pack)===f.target_id.slice(7)).reduce((n,[,count])=>n+count,0);
   assert.equal(f.count,expected,f.id);assert.ok(f.count>0);
 }

});
for(const [fixture,root] of fixtures)test('deferred titles are exact, complete and lazy ('+fixture+')',async()=>{
 const {seen,loader}=load(root),g=await loader.loadCore();
 const deferred=Object.entries(g.books).filter(([,pack])=>g.partitioned||pack.defer_suttas).map(([id])=>id);
 assert.ok(deferred.length>0);
 const expected=[];
 for(const id of deferred){
   const shard=JSON.parse(await readFile(new URL('data/collections/'+id+'.json',root)));
   const titles=JSON.parse(await readFile(new URL('data/titles/'+id+'.json',root)));
   const real=shard.nodes.filter(n=>n.type==='Sutta');
   assert.equal(titles.build_id,shard.build_id);
   if(g.books[id].defer_suttas)assert.equal(real.length,g.collectionCounts[id].suttas,id);
   assert.deepEqual(titles.nodes.filter(n=>n.type==='Sutta'),real,id);
   if(g.partitioned){
     assert.deepEqual(titles.nodes,shard.nodes.filter(n=>['Sutta','Vagga'].includes(n.type)),id);
     assert.deepEqual(titles.edges,shard.edges.filter(e=>!['mentions','part_of'].includes(e.relation_type)),id);
   }
   for(const n of real){assert.equal(bookOf(n.id,g.books),id);assert.ok(!g.nodes.has(n.id),n.id);}
   expected.push(...real);
 }
 const loaded=await loader.loadTitleIndex('all');
 assert.deepEqual(loaded.map(n=>n.id).sort(),expected.map(n=>n.id).sort());
 assert.equal(new Set(loaded.map(n=>n.id)).size,loaded.length);
 assert.deepEqual(seen.slice(1).sort(),deferred.map(id=>'data/titles/'+id+'.json').sort());
 assert.equal(loader.snapshot().loadedBooks.size,0);
});
test('native hierarchy IDs resolve exact physical packs without inventing passage IDs',()=>{
 const books={iti:{},khp:{},jat:{ref_prefix:'jat1.'},'jat-6':{ref_prefix:'jat6.'},'jat-7':{ref_prefix:'jat7.'}};
 assert.equal(inferPack('iti-vagga-1-2',books),'iti');
 assert.equal(inferPack('khp-book',books),'khp');
 assert.equal(inferPack('jat6-vagga-02',books),'jat-6');
 assert.equal(inferPack('jat7-vagga-01',books),'jat-7');
 for(const ref of ['jat99-vagga-01','jat7-vagga-','iti-vagga-1-1-extra','khp-book#s01'])assert.equal(inferPack(ref,books),null);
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
 assert.equal(ranked.length,12);
 assert.deepEqual(ranked.slice(0,3),['c01','c00','c22']);
 assert.equal(ranked.includes('c23'),false);
 const idle={topic:'all',zoom:1,canonical:true};
 assert.equal(showGalaxyNodeLabel(idle),false);
 for(const change of [{zoom:1.4},{topic:'mind'},{hovered:true},{focused:true},{heading:true},{ranked:true}])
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

test('gallery lighting is bounded, reproducible and scaled by verified corpus totals',()=>{
 const group={id:'jat',packs:['a','b']},counts={a:{receipts:50,suttas:5},b:{receipts:1800,suttas:70}};
 const small=galaxyDecoration(group,counts,new Set(['a'])),large=galaxyDecoration(group,counts,new Set(['a','b']));
 assert.deepEqual([small.receipts,large.receipts],[50,1850]);
 assert.ok(large.count>small.count&&large.radius>small.radius);
 const stars=spiralStars('galaxy:jat',large,.23);
 assert.equal(stars.length,large.count);assert.deepEqual(stars,spiralStars('galaxy:jat',large,.23));
 assert.ok(stars.every(x=>Math.hypot(x.x,x.y)<=large.radius&&Number.isFinite(x.z)));
 assert.deepEqual(spiralStars('missing',galaxyDecoration(group,{},new Set(['a']))),[]);
 assert.ok(galaxyDecoration(group,{a:{receipts:1e9}},new Set(['a'])).count<=165);
});
test('displayed links counts real semantic edges and only visible summary filaments',()=>{
 const nodes=new Map([['a',{}],['b',{}]]);
 const view={nodes,edges:[{id:'r',status:'verified'}],filaments:[{source_id:'a',target_id:'b'},{source_id:'a',target_id:'hidden'}]};
 assert.deepEqual(displayedGalaxyLinks(view),{total:2,edges:1,filaments:1});
 assert.deepEqual(displayedGalaxyLinks(null),{total:0,edges:0,filaments:0});
});

test('flagship names are given default label priority only when they are actual cross-text hubs',()=>{
 const nodes=new Map([['galaxy:one',{type:'Collection'}],['nibbana',{id:'nibbana',type:'Concept',galaxyHub:true}],['tanha',{id:'tanha',type:'Concept',galaxyHub:true}],['other',{id:'other',type:'Concept',galaxyHub:true}]]);
 const memberships=new Map([['nibbana',new Set(['one','two'])],['tanha',new Set(['one'])],['other',new Set(['one','two'])]]);
 const entityAttestations=new Map([['other',new Map([['one',99]])]]);
 const ranked=[...defaultGalaxyLabels({nodes,memberships,links:new Map(),entityAttestations,books:{one:{},two:{}}})];
 assert.deepEqual(ranked,['nibbana','other','tanha']);
});

test('heritage palette retains established colors and supplies distinct new galaxies beyond twelve',async()=>{
 const {bookGalaxyColor}=await import('./galaxy-model.mjs');
 const prior=['dhp','ud','iti','snp','vv','khp','thag','thig','bv','cp','jat','pv'].map(id=>({id}));
 const expanded=[...prior.slice(0,7),{id:'mnd'},...prior.slice(7),...Array.from({length:15},(_,i)=>({id:'new'+i}))];
 assert.equal(new Set(expanded.map(g=>bookGalaxyColor(g.id,expanded))).size,expanded.length);
 assert.deepEqual(prior.map(g=>bookGalaxyColor(g.id,expanded)),prior.map(g=>bookGalaxyColor(g.id,prior)));
});

test('canonical 13 jewel palette is exact and independent of insertion order',async()=>{
 const {bookGalaxyColor,JEWEL_BOOK_COLORS}=await import('./galaxy-model.mjs');
 const expected={dhp:'#E5B84B',ud:'#4E9AA8',iti:'#C9684B',snp:'#5B9E7D',jat:'#D69E4E',thag:'#C48B5C',thig:'#B87382',mnd:'#6E7EB8',khp:'#9BA8B4',vv:'#8BA86B',pv:'#B8864E',bv:'#5C9E9A',cp:'#9478B0'};
 assert.deepEqual(JEWEL_BOOK_COLORS,expected);for(const [book,color] of Object.entries(expected))assert.equal(bookGalaxyColor(book,[]),color);
});
