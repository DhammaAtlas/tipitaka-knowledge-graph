import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createShaderWarmup} from './shader-warmup.mjs';
test('single renderer precompiles representative shader materials and initializes each distinct program once',async()=>{
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera();scene.add(new THREE.DirectionalLight(),new THREE.HemisphereLight());
 const programs=[{getUniforms(){this.calls=(this.calls??0)+1;}},{getUniforms(){this.calls=(this.calls??0)+1;}}];
 let compileCalls=0,materials=[],disposed=0;
 const renderer={properties:{get:()=>({programs:new Map(programs.map((p,i)=>[i,p]))})},compileAsync(group,cam,target){
   compileCalls++;assert.equal(cam,camera);assert.equal(target,undefined);assert.equal(group.isScene,true);assert.equal(group.parent,null);
   group.traverse(o=>{if(o.material){materials.push(o.material);o.material.addEventListener('dispose',()=>disposed++);}});
   return Promise.resolve(group);
 }};
 const decoration=new THREE.Group(),sourceGeometry=new THREE.BufferGeometry(),sourceMaterial=new THREE.PointsMaterial();decoration.add(new THREE.Points(sourceGeometry,sourceMaterial));
 const warm=createShaderWarmup(THREE,renderer,camera,scene,[],decoration);
 const proof=await warm.ready;
 assert.equal(compileCalls,1);assert.equal(scene.children.length,2);assert.equal(proof.lights,2);assert.equal(proof.programs,2);
 assert.deepEqual(programs.map(p=>p.calls),[1,1]);assert.equal(disposed,0);
 assert.ok(proof.materials>=20);assert.equal(proof.retainedDecorations,1);assert.equal(decoration.children[0].geometry,sourceGeometry);assert.equal(decoration.children[0].material,sourceMaterial);warm.dispose();warm.dispose();assert.equal(disposed,materials.length);
});
