import test from 'node:test';
import assert from 'node:assert/strict';
import {createCameraHomeStore} from './scene-camera-home.mjs';
test('settled macro framing survives portal mutation and is scoped to viewport',()=>{
 const homes=createCameraHomeStore(2),p={x:0,y:-1100,z:1400},target={x:0,y:0,z:2};
 assert.ok(homes.remember(1440,900,p,target));p.x=800;target.y=400;
 assert.deepEqual(homes.recall(1440,900),{position:{x:0,y:-1100,z:1400},target:{x:0,y:0,z:2}});
 const saved=homes.recall(1440,900);saved.target.x=999;assert.equal(homes.recall(1440,900).target.x,0);
 assert.equal(homes.recall(390,844),null);homes.remember(390,844,p,target);homes.remember(1920,1080,p,target);assert.equal(homes.size,2);assert.equal(homes.recall(1440,900),null);
 assert.equal(homes.remember(0,900,p,target),false);assert.equal(homes.remember(1280,720,{x:NaN,y:0,z:0},target),false);
});
