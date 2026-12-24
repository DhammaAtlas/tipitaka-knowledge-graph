import test from 'node:test';
import assert from 'node:assert/strict';
import {createLabelGestureGuard} from './label-gesture.mjs';
const pointer=(x=40,y=41,id=7)=>({button:0,isPrimary:true,pointerId:id,clientX:x,clientY:y});
function fixture(){let time=0,sequence=0;const jobs=new Map();const guard=createLabelGestureGuard({now:()=>time,setTimer:fn=>{jobs.set(++sequence,fn);return sequence;},clearTimer:id=>jobs.delete(id)});return {guard,advance:n=>{time+=n;},flush:()=>{for(const [id,fn] of [...jobs]){jobs.delete(id);fn();}}};}
test('label is held across bounded hover, moving camera and delayed native click',()=>{
 const {guard:g,advance,flush}=fixture();g.enter('jat');assert.ok(g.locked());advance(251);assert.equal(g.locked(),false);
 assert.ok(g.begin('jat',pointer()));advance(800);assert.ok(g.locked());g.leave('jat');assert.ok(g.locked());
 g.end('jat',pointer(44,43));assert.ok(g.locked());assert.ok(g.activate('jat',{detail:1}));assert.equal(g.locked(),false);flush();
});
test('drag, pointercancel and wrong pointer never activate; keyboard remains available',()=>{
 const {guard:g,flush,advance}=fixture();g.begin('jat',pointer());g.end('jat',pointer(40,41,8));assert.ok(g.locked());
 g.end('jat',pointer(55,41));assert.equal(g.activate('jat',{detail:1}),false);
 g.begin('jat',pointer());g.end('jat',pointer(),true);flush();assert.equal(g.activate('jat',{detail:1}),false);
 assert.equal(g.activate('jat',{detail:0}),true);advance(501);assert.ok(g.activate('jat',{detail:1}));g.cancel();assert.equal(g.locked(),false);
});
