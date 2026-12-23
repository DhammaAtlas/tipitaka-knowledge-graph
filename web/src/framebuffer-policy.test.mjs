import test from 'node:test';
import assert from 'node:assert/strict';
import {framebufferPolicy,MAX_FRAMEBUFFER_PIXELS} from './framebuffer-policy.mjs';
test('physical framebuffer is bounded while CSS layout keeps exact viewport dimensions',()=>{
 for(const [w,h,dpr] of [[1920,1080,1],[1440,900,2],[390,844,3],[3440,1440,2],[90,40,1]]){
    const p=framebufferPolicy(w,h,dpr);
    assert.ok(p.pixelCount<=MAX_FRAMEBUFFER_PIXELS);assert.ok(p.pixelRatio<=dpr);assert.equal(p.antialias,false);
    assert.ok(Math.abs(p.pixelWidth/w-p.pixelHeight/h)<1/Math.min(w,h));
 }
});
test('mobile with a modest DPR retains native resolution; full detail uses lower cap',()=>{
 assert.equal(framebufferPolicy(390,844,1).pixelRatio,1);
 assert.equal(framebufferPolicy(390,844,3,'full').pixelRatio,1.35);
 assert.equal(framebufferPolicy(1920,1080,1).pixelWidth,1333);
});
