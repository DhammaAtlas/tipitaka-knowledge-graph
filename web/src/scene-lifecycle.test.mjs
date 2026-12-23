import {test} from 'node:test';
import assert from 'node:assert/strict';
import {onceSceneTeardown} from './scene-lifecycle.mjs';
test('partial constructor DOM is removed even if no renderer handle exists',()=>{
 const host={children:['scene-nav-info'],replaceChildren(){this.children=[];}};
 let renderer,alive=true;
 const cleanup=onceSceneTeardown(()=>{alive=false;},()=>renderer?.pauseAnimation?.(),()=>renderer?._destructor?.(),()=>host.replaceChildren());
 assert.deepEqual(cleanup(),[]);assert.equal(alive,false);assert.deepEqual(host.children,[]);assert.deepEqual(cleanup(),[]);
});
test('mid-init exception cannot block later release steps or duplicate destructor',()=>{
 const calls=[];const cleanup=onceSceneTeardown(()=>calls.push('stop'),()=>{calls.push('failed dispose');throw Error('simulated failure');},()=>calls.push('destructor'),()=>calls.push('clear host'),()=>calls.push('clear API'));
 assert.equal(cleanup().length,1);assert.deepEqual(cleanup(),[]);assert.deepEqual(calls,['stop','failed dispose','destructor','clear host','clear API']);
});
