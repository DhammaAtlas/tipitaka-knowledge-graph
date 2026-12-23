import test from 'node:test';import assert from 'node:assert/strict';import * as THREE from 'three';
import {linkWidthFor,nodeDetailFor,emphasizedParticleIds} from './focus-render-policy.mjs';
globalThis.window??={};
const {default:ThreeForceGraph}=await import('three-forcegraph');
test('real semantic/lexical edges stay present; background uses batched lines and focus/hover preserves emphasis',()=>{
 assert.equal(linkWidthFor({mode:'galaxy'}),0);
 assert.equal(linkWidthFor({mode:'galaxy',focusActive:true}),0);
 assert.equal(linkWidthFor({mode:'galaxy',focused:true}),1.15);
 assert.equal(linkWidthFor({mode:'galaxy',hovered:true}),2.3);
 assert.equal(linkWidthFor({mode:'canonical',focusActive:true}),.07);
 assert.equal(linkWidthFor({mode:'galaxy',flying:true}),2.25);
 assert.equal(nodeDetailFor({mode:'galaxy',node:{type:'Concept'},focused:false,bridge:true}),'low');
 assert.equal(nodeDetailFor({mode:'galaxy',node:{type:'Concept'},focused:true,bridge:true}),'high');
 assert.equal(nodeDetailFor({mode:'galaxy',node:{type:'Collection'}}),'high');
 const links=Array.from({length:30},(_,i)=>({id:'e'+i,semantic:i%2===0})),ids=new Set(links.map(e=>e.id));
 assert.equal(emphasizedParticleIds(links,ids,e=>e.semantic).size,12);
 assert.equal(links.length,30);
});
test('actual locked ForceGraph bundled curved line raycasts retain exact semantic edge identity',async()=>{
 const nodes=[{id:'a',x:-100,y:0,z:0},{id:'b',x:100,y:0,z:0},{id:'c',x:-100,y:120,z:0},{id:'d',x:100,y:120,z:0}].map(n=>({...n,fx:n.x,fy:n.y,fz:n.z}));
 const links=[{id:'real-ref-one',source:'a',target:'b'},{id:'real-ref-two',source:'c',target:'d'}];
 const graph=new ThreeForceGraph().optimizeLinkRendering(true).linkColor('#D4AF37').linkWidth(0).linkCurvature(.18).cooldownTicks(2).graphData({nodes,links});
 graph.d3Force('charge',null);graph.d3Force('center',null);graph.d3Force('link')?.strength(0);
 for(let i=0;i<100&&!graph.getGraphBbox();i++)await new Promise(r=>setTimeout(r,5));
 for(let i=0;i<3;i++){graph.tickFrame();graph.updateMatrixWorld(true);}
 const bundle=links[0].__bundledObj;assert.ok(bundle?.isLineSegments);assert.equal(links[1].__bundledObj,bundle);
 for(const edge of links){
   const p=edge.__curve.getPoint(.5);
   const ray=new THREE.Raycaster(new THREE.Vector3(p.x,p.y,p.z+100),new THREE.Vector3(0,0,-1));
   ray.params.Line.threshold=2;
   const hits=ray.intersectObject(bundle,true);
   assert.ok(hits.length>0);
   assert.equal(graph.getIntersectionData(hits[0]).id,edge.id);
 }
 // A focus width change creates an instanced thick curved link; explicitly
 // reheat fixed layout (as scene style does) so its real transforms are updated.
 const realRoot=nodes[0].__threeObj;
 graph.linkWidth(e=>linkWidthFor({mode:'galaxy',focused:e.id===links[0].id})).graphData({nodes,links});
 await new Promise(r=>setTimeout(r,20));
 for(let i=0;i<3;i++){graph.tickFrame();graph.updateMatrixWorld(true);}
 const thick=links[0].__bundledObj;
 assert.ok(thick?.isInstancedMesh);assert.equal(graph.getIntersectionData({object:thick,instanceId:0}),links[0]);
 assert.ok(links[1].__bundledObj?.isLineSegments);
 assert.equal(graph.graphData().links.length,2);assert.equal(nodes[0].__threeObj,realRoot,'same-identity graph-data digest retains original hit root');
});
