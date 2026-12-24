import {test} from 'node:test';
import assert from 'node:assert/strict';
import {polylineBounds,inPaddedBounds,createScreenPickCache,createLayoutCache} from './scene-projection-cache.mjs';
const p=(x,y,z=0)=>({x,y,z});
test('exact projected segments honor gaps and nearest real arc, prefilter far curves',()=>{
 const near={id:'near'},far={id:'far'},cross={id:'cross'};
 const curves=[{record:near,points:[p(0,0),p(20,0)]},{record:far,points:[p(100,100),p(200,100)]},{record:cross,points:[p(0,3),null,p(20,3)]}];
 const cache=createScreenPickCache({project:(x,y,z)=>Number.isFinite(x)?{x,y}:null,nodes:()=>[],curves:curves.map(c=>({...c,points:c.points.map(v=>v??p(NaN,NaN))})),radius:()=>1});
 assert.equal(cache.hit('camera1',10,1,7),near);assert.equal(cache.diagnostics().segmentChecks,1);
 assert.equal(cache.hit('camera1',12,2,7),near);assert.equal(cache.diagnostics().builds,1);
 assert.equal(cache.hit('camera2',110,100,7),far);assert.equal(cache.diagnostics().builds,2);
 assert.equal(polylineBounds([p(0,0),null,p(4,5)]),null);
 assert.ok(inPaddedBounds({left:0,right:10,top:0,bottom:10},15,5,5));
});
test('real node precedence and geometry invalidation preserved',()=>{
 const record={id:'arc'},vertices=[p(10,0),p(10,20)];let nodes=[p(10,10)];
 const cache=createScreenPickCache({project:(x,y)=>({x,y}),nodes:()=>nodes,curves:[{record,points:vertices}],radius:()=>2});
 assert.equal(cache.hit('same',10,10,7),null);
 nodes=[];cache.invalidate();assert.equal(cache.hit('same',10,10,7),record);
 assert.equal(cache.diagnostics().builds,2);
});
test('layout snapshots reused on stationary frames and invalidated during bounded transitions',()=>{
 let time=0,reads=0;const c=createLayoutCache(()=>({value:++reads}),{now:()=>time});
 assert.equal(c.get().value,1);for(let i=0;i<100;i++)assert.equal(c.get().value,1);
 c.invalidate(250);assert.equal(c.get().value,2);time=100;assert.equal(c.get().value,3);
 time=300;assert.equal(c.get().value,4);assert.equal(c.pending(),false);
 c.invalidate();assert.equal(c.get().value,5);assert.equal(c.reads(),5);
});

test('conservative control hull skips irrelevant curve sampling, with clipped controls falling back',()=>{
 const curves=Array.from({length:156},(_,i)=>{
  const x=i*30,record={id:i};return {record,controls:[p(x,0),p(x+2,0),p(x+8,0),p(x+10,0)],points:Array.from({length:37},(_,j)=>p(x+j/36*10,0))};
 });
 const cache=createScreenPickCache({project:(x,y)=>({x,y}),nodes:()=>[],curves,radius:()=>1});
 for(let i=0;i<120;i++)assert.equal(cache.hit('static',5,1,7),curves[0].record);
 const stats=cache.diagnostics();assert.equal(stats.builds,1);assert.equal(stats.sampleProjections,37);assert.equal(stats.segmentChecks,4320);
 const clipped=createScreenPickCache({project:(x,y)=>x<0?null:{x,y},nodes:()=>[],curves:[{record:curves[0].record,controls:[p(-1,0),p(1,0),p(2,0),p(10,0)],points:[p(-1,0),p(1,0),p(10,0)]}],radius:()=>1});
 assert.equal(clipped.hit('clipped',5,1,7),curves[0].record);
 assert.equal(clipped.diagnostics().sampleProjections,3);
});
