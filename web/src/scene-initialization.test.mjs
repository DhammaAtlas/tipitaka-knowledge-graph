import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {FIXED_GALAXY_LAYOUT_TICKS,createSettledGalaxyFit} from './scene-initialization.mjs';

// This is the real locked transitive dependency used by 3d-force-graph,
// not an imitation D3 engine. The window shim only enables its Node import.
globalThis.window??={};
const {default:ThreeForceGraph}=await import('three-forcegraph');
const nodes=()=>[{id:'left',x:-500,y:0,z:0,fx:-500,fy:0,fz:0},{id:'right',x:500,y:50,z:0,fx:500,fy:50,fz:0}];
async function fixture(ticks,stop){
 const geometry=new THREE.SphereGeometry(10,8,6),material=new THREE.MeshBasicMaterial();
 const graph=new ThreeForceGraph().cooldownTicks(ticks).onEngineStop(()=>stop(graph))
   .nodeThreeObject(()=>new THREE.Mesh(geometry,material)).graphData({nodes:nodes(),links:[{source:'left',target:'right'}]});
 graph.d3Force('charge',null);graph.d3Force('center',null);graph.d3Force('link')?.strength(0);
 // Kapsule's actual graphData digest is asynchronous.
 for(let i=0;i<100&&!graph.getGraphBbox();i++)await new Promise(r=>setTimeout(r,5));
 assert.ok(graph.getGraphBbox(),'real ForceGraph geometry initialized');
 return graph;
}
test('actual zero-tick engine reproduces origin-only stop bbox, then publishes true fixed positions',async()=>{
 let premature;
 const graph=await fixture(0,g=>{premature=g.getGraphBbox();});
 graph.tickFrame();
 assert.deepEqual(premature.x,[-10,10],'stop fires before render object transforms');
 graph.updateMatrixWorld(true);
 assert.deepEqual(graph.getGraphBbox().x,[-510,510],'same engine publishes actual extent only after tick/world update');
});
test('bounded galaxy initialization schedules camera fit after actual transform publication',async()=>{
 const queued=new Map();let next=0,committed=null,fitCalls=0,stops=0;
 let graph;
 const fitter=createSettledGalaxyFit({
   requestFrame:fn=>{const id=++next;queued.set(id,fn);return id;},
   cancelFrame:id=>queued.delete(id),
   isAlive:()=>true,updateWorld:()=>graph.updateMatrixWorld(true),
   commitFit:()=>{committed=graph.getGraphBbox();fitCalls++;}
 });
 graph=await fixture(FIXED_GALAXY_LAYOUT_TICKS,()=>{stops++;fitter.schedule();});
 // Same order as 3d-force-graph's RAF loop: tickFrame, then renderer
 // world matrices, then the next deferred frame.
 assert.equal(FIXED_GALAXY_LAYOUT_TICKS,2);
 for(let i=0;i<=FIXED_GALAXY_LAYOUT_TICKS;i++){graph.tickFrame();graph.updateMatrixWorld(true);}
 assert.equal(stops,1);assert.equal(fitCalls,0,'fit cannot run inside engine stop');
 assert.equal(queued.size,1);const [id,cb]=queued.entries().next().value;queued.delete(id);cb();
 assert.equal(fitCalls,1);assert.deepEqual(committed.x,[-510,510]);assert.deepEqual(committed.y,[-10,60]);
 assert.equal(graph.graphData().links[0].source.id,'left','zero-strength link force still resolves real endpoint IDs');
});
test('deferred fit deduplicates requests and cancels stale scene callbacks on cleanup',()=>{
 let next=0,alive=true,committed=0;const queued=new Map();
 const fitter=createSettledGalaxyFit({requestFrame:fn=>{const id=++next;queued.set(id,fn);return id;},cancelFrame:id=>queued.delete(id),isAlive:()=>alive,updateWorld:()=>{},commitFit:()=>committed++});
 fitter.schedule();fitter.schedule();assert.equal(queued.size,1);
 fitter.cancel();assert.equal(queued.size,0);
 fitter.schedule();alive=false;const [id,cb]=queued.entries().next().value;queued.delete(id);cb();assert.equal(committed,0);
});
