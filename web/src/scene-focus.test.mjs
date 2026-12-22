import test from 'node:test';import assert from 'node:assert/strict';
import {sceneFocus} from './scene-focus.mjs';
const e=(id,source_id,target_id,relation_type='conditions',status='verified')=>({id,source_id,target_id,relation_type,status});
const links=[e(1,'a','b'),e(2,'c','a'),e(3,'a','b'),e(4,'a','b','mentions'),e(5,'a','x','conditions','needs_review'),e(6,'f','h')];
test('selected node includes all verified inbound and outbound neighbors and deduplicates repeated relation pills',()=>{
 const s=sceneFocus(links,{selected:{kind:'node',id:'a'}});
 assert.deepEqual([...s.neighbors],['b','c']); assert.deepEqual([...s.focusEdges],[1,2,3,4]); assert.deepEqual([...s.pillEdges],[1,2,4]);
 assert(!s.nodeIds.has('x'));
});
test('verified path and journey keep only links available in the view, including selected edge endpoints',()=>{
 const s=sceneFocus(links,{selected:{kind:'edge',id:6},path:{nodes:['a','x'],edges:[1,5]},journeyEdgeIds:[2,199]});
 assert.deepEqual([...s.pillEdges],[1,2,6,3,4]);
 assert.deepEqual([...s.endpoints],['f','h']);
 assert(!s.nodeIds.has('x'));
});

test('a verified route brings genuine one-hop nodes into focus without treating them as route assertions',()=>{
 const list=[e(1,'a','b'),e(2,'b','c'),e(3,'c','d'),e(4,'z','a'),e(5,'a','x','conditions','needs_review')];
 const s=sceneFocus(list,{path:{edges:[1]}});
 assert.deepEqual([...s.routeNodes],['a','b']);
 assert.deepEqual([...s.neighbors],['c','z']);
 assert.deepEqual([...s.focusEdges],[1,2,4]);
 assert.equal(s.nodeIds.has('d'),false);
 assert.equal(s.nodeIds.has('x'),false);
});
test('Fly Path lights only the exact route, selected stop endpoints and no unrelated neighbor galaxies',()=>{
 const links=[e(1,'a','b'),e(2,'b','c'),e(3,'a','z'),e(4,'b','d'),e(5,'c','x','conditions','needs_review')];
 const s=sceneFocus(links,{selected:{kind:'edge',id:1},path:{edges:[1,2]},flyEdgeId:2});
 assert.equal(s.flight,true);assert.deepEqual([...s.focusEdges],[1,2]);assert.deepEqual([...s.endpoints],['b','c']);assert.deepEqual([...s.routeNodes],['a','b','c']);assert.equal(s.neighbors.size,0);assert.equal(s.nodeIds.has('z'),false);assert.equal(s.nodeIds.has('x'),false);
 assert.equal(sceneFocus(links,{path:{edges:[1,2]},flyEdgeId:5}).flight,false);
});
