import {test} from 'node:test';import assert from 'node:assert/strict';
import {filterRelationView,nikayaInventory,nikayaOf} from './filter-model.mjs';
test('Nikāya inventory groups physical shards and sums only known exact counts',()=>{
 const books={'snp-1':{canonical_book:'snp',filename:'kn-snp'},'snp-2':{canonical_book:'snp',filename:'kn-snp'},'mn-1':{canonical_book:'mn',filename:'mn-1',titles:{en:'Majjhima',si:'මජ්ඣිම',pi:'මජ්ඣිමො'}}};
 const rows={'snp-1':{receipts:10,suttas:2,edges:4},'snp-2':{receipts:20,suttas:3,edges:8},'mn-1':{receipts:5}};
 const groups=nikayaInventory(books,rows);
 assert.deepEqual(groups.map(g=>g.id),['mn','kn']);assert.deepEqual(groups[1].groups[0].totals,{receipts:30,suttas:5,edges:12});assert.equal(groups[0].groups[0].totals.suttas,null);assert.equal(nikayaOf('an-3',{}),'an');
});
test('relation filters do not reinterpret attestation summaries or mutate graph data',()=>{
 const a={id:'a',relation_type:'causes'},b={id:'b',relation_type:'quells'},c={id:'c',relation_type:'mentions'},f={count:8};
 const graph={nodes:new Map(),edges:[a,b,c],filaments:[f]};
 assert.equal(filterRelationView(graph,'all'),graph);
 assert.deepEqual(filterRelationView(graph,'causal').edges,[a]);assert.deepEqual(filterRelationView(graph,'causal').filaments,[]);
 assert.deepEqual(filterRelationView(graph,'lexical').edges,[c]);assert.deepEqual(filterRelationView(graph,'lexical').filaments,[f]);
 assert.deepEqual(filterRelationView(graph,'release',['a']).edges,[a,b]);assert.deepEqual(graph.edges,[a,b,c]);
});

test('restraint is liberating, not a causal-filter predicate',()=>{
 const e={id:'mnd10.8#s02-equanimity-lust',source_id:'upekkha',target_id:'lust',relation_type:'restrains'};
 const view={edges:[e],filaments:[]};
 assert.deepEqual(filterRelationView(view,'release').edges,[e]);
 assert.deepEqual(filterRelationView(view,'causal').edges,[]);
});
