import {test} from 'node:test';import assert from 'node:assert/strict';import * as THREE from 'three';
import {createCanonicalOrbBatch,createCanonicalOrbProxy} from './canonical-orb-batch.mjs';
const make=(id,x=0,opts={})=>({id,type:'Concept',node_tier:'canonical',x,y:0,z:0,...opts});
const opts=()=>({highGeometry:new THREE.SphereGeometry(1,32,32),lowGeometry:new THREE.SphereGeometry(1,10,8),radius:()=>2,color:n=>n.id==='b'?'#E9C36B':'#F5DDA5',detail:()=> 'low'});
test('fixed canonical orbs retain instance colors, focus/gold, dim and exact transforms in four bounded buckets',()=>{
 const a=make('a',1),b=make('b',3),other=make('x',4,{node_tier:'contextual_phrase'}),o=opts(),batch=createCanonicalOrbBatch(THREE,[a,b,other],o);
 assert.equal(batch.count,2);assert.equal(batch.drawObjects,1);assert.equal(batch.meshes.lowLit.count,2);assert.equal(batch.has('x'),false);
 const m=new THREE.Matrix4(),c=new THREE.Color();batch.meshes.lowLit.getMatrixAt(0,m);assert.equal(m.elements[12],1);batch.meshes.lowLit.getColorAt(1,c);assert.equal(c.getHexString(),'e9c36b');
 batch.setStyle('a',{size:3,color:'#e9c36b',detail:'high',dim:false});batch.setStyle('b',{size:2,color:'#f5dda5',detail:'low',dim:true});batch.commit();
 assert.equal(batch.drawObjects,2);assert.equal(batch.meshes.highLit.count,1);assert.equal(batch.meshes.lowDim.count,1);assert.equal(batch.meshes.lowLit.count,0);
 batch.setDimOpacity(.14);assert.equal(batch.meshes.lowDim.material.opacity,.14);
 const shader={fragmentShader:'#include <emissivemap_fragment>'};batch.meshes.highLit.material.onBeforeCompile(shader);assert.match(shader.fragmentShader,/totalEmissiveRadiance \*= vColor.rgb/);
 batch.dispose();o.highGeometry.dispose();o.lowGeometry.dispose();
});
test('reconcile retains proxy membership, moves fixed coordinates and allocates capacity without dropping additions',()=>{
 const existing=make('a',1),unfixed=make('x',NaN),o=opts(),batch=createCanonicalOrbBatch(THREE,[existing,unfixed],o);
 existing.x=9;unfixed.x=4;const added=Array.from({length:32},(_,i)=>make('new'+i,i+20));
 batch.reconcile([existing,unfixed,...added]);assert.equal(batch.count,33);assert.equal(batch.has('x'),false);assert.ok(batch.commit());assert.equal(batch.meshes.lowLit.count,33);
 const m=new THREE.Matrix4();batch.meshes.lowLit.getMatrixAt(0,m);assert.equal(m.elements[12],9);assert.equal(batch.commit(),false);
 batch.reconcile([existing]);batch.commit();assert.equal(batch.count,1);assert.equal(batch.meshes.lowLit.count,1);
 batch.dispose();o.highGeometry.dispose();o.lowGeometry.dispose();
});
test('native proxy sphere hit uses exact real graph root and batched graphics cannot steal picks',()=>{
 const p=createCanonicalOrbProxy(THREE,2);p.position.set(5,0,0);p.updateMatrixWorld(true);
 const ray=new THREE.Raycaster(new THREE.Vector3(5,0,10),new THREE.Vector3(0,0,-1));const hit=ray.intersectObject(p,false);
 assert.equal(hit.length,1);assert.equal(hit[0].object,p);assert.equal(hit[0].distance,8);
 p.userData.hitRadius=3;assert.equal(ray.intersectObject(p,false)[0].distance,7);
});

test('invisible exact bounds remain available to ForceGraph camera fitter without extra draw or pick',()=>{
 const geo=new THREE.BoxGeometry(2,2,2),mat=new THREE.MeshBasicMaterial({visible:false});
 const p=createCanonicalOrbProxy(THREE,2,geo,mat);p.position.set(10,0,0);p.updateMatrixWorld(true);
 const mesh=p.bboxProxy;assert.equal(mesh.visible,false);assert.deepEqual(new THREE.Box3().setFromObject(mesh).min.toArray(),[8,-2,-2]);
 p.setHitRadius(3);p.updateMatrixWorld(true);assert.deepEqual(new THREE.Box3().setFromObject(mesh).max.toArray(),[13,3,3]);assert.equal(p.userData.hitRadius,3);
 geo.dispose();mat.dispose();
});
