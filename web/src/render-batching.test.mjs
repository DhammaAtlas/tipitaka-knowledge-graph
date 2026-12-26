import test from 'node:test';import assert from 'node:assert/strict';import * as THREE from 'three';
import {createHeadingBatch,createHeadingHitProxy} from './heading-batch.mjs';
import {createFilamentBatch} from './filament-batch.mjs';
test('660 real fixed headings use at most two instance draws, preserve color/scale/dim and exact hit roots',()=>{
 const nodes=Array.from({length:660},(_,i)=>({id:'sut'+i,type:i%7?'Sutta':'Vagga',x:i*3,y:0,z:0}));
 const b=createHeadingBatch(THREE,nodes,{radius:()=>2,color:()=> '#ffccaa'});
 assert.equal(b.count,660);assert.equal(b.group.children.length,2);assert.equal(b.lit.count,660);assert.equal(b.dim.count,0);assert.equal(b.dim.visible,false);
 b.setStyle('sut1',{size:3,color:'#D4AF37',dim:true});assert.ok(b.commit());assert.equal(b.lit.count,659);assert.equal(b.dim.count,1);
 const matrix=new THREE.Matrix4(),rgb=new THREE.Color();b.dim.getMatrixAt(0,matrix);b.dim.getColorAt(0,rgb);assert.equal(matrix.elements[0],3);assert.equal(matrix.elements[12],3);assert.equal(rgb.getHexString(),'d4af37');
 // ForceGraph's raycaster traverses the real graph root rather than the nonpickable scene instance.
 const hit=createHeadingHitProxy(THREE,3);hit.position.set(3,0,0);hit.updateMatrixWorld(true);
 const ray=new THREE.Raycaster(new THREE.Vector3(3,0,10),new THREE.Vector3(0,0,-1));
 assert.equal(ray.intersectObject(hit,true)[0].object,hit);assert.equal(ray.intersectObject(b.group,true).length,0);
 hit.userData.hitRadius=1;assert.equal(ray.intersectObject(hit,true)[0].distance,9);assert.equal(b.commit(),false);
 const scene=new THREE.Scene();scene.add(b.group);b.dispose();b.dispose();assert.equal(scene.children.length,0);
});
test('156 real arc curves retain exact references, independent alpha, two nonpickable render objects',()=>{
 const entries=Array.from({length:156},(_,i)=>({e:{id:'arc'+i,count:i+1},curve:new THREE.CubicBezierCurve3(new THREE.Vector3(i,0,0),new THREE.Vector3(i,2,3),new THREE.Vector3(i,8,3),new THREE.Vector3(i,10,0)),opacity:.5,weight:.5}));
 const b=createFilamentBatch(THREE,entries);assert.equal(b.count,156);assert.equal(b.group.children.length,2);assert.equal(b.records.length,312);
 assert.equal(b.records.filter(x=>x.curve).length,156);assert.equal(b.records[0].curve,entries[0].curve);assert.equal(b.records[2].e.id,'arc1');
 b.records[2].mat.opacity=.2;assert.equal(b.records[0].mat.opacity,.5);assert.ok(b.commit());assert.equal(b.commit(),false);
 const c=b.line.geometry.attributes.color;assert.ok(Math.abs(c.array[64*4+3]-.2)<1e-5);assert.equal(c.array[3],.5);assert.equal(b.glow.geometry.index.count,156*20*3*6);
 const scene=new THREE.Scene();scene.add(b.group);b.dispose();b.dispose();assert.equal(scene.children.length,0);
});

test('summary arc interpolates gold to book tint at exact idle and active alpha',()=>{
 const curve=new THREE.CubicBezierCurve3(new THREE.Vector3(0,0,0),new THREE.Vector3(1,1,0),new THREE.Vector3(2,1,0),new THREE.Vector3(3,0,0));
 const batch=createFilamentBatch(THREE,[{e:{id:'arc',color:'#4E9AA8'},curve,weight:.5,opacity:.24}],{color:'#D4AF37'});
 const values=batch.line.geometry.attributes.color.array,a=new THREE.Color('#D4AF37'),b=new THREE.Color('#4E9AA8');
 for(const [x,y] of [[values[0],a.r],[values[1],a.g],[values[2],a.b],[values[252],b.r],[values[253],b.g],[values[254],b.b],[values[3],.24]])assert.ok(Math.abs(x-y)<1e-6);
 batch.records[0].mat.opacity=.88;assert.ok(batch.commit());assert.ok(Math.abs(values[255]-.88)<1e-6);batch.dispose();
});
