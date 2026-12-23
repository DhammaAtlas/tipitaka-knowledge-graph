import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createDecorativeStarBatch,createDecorativeDustBatch} from './decorative-stars.mjs';
const group=(id,x,y,z,color,stars)=>({id,origin:{x,y,z},color,stars});
const star=(x,y,z,intensity)=>({x,y,z,intensity});
test('decorative star geometry merges all world positions with independent book vertex alpha',()=>{
 const groups=[group('first',10,20,30,'#ff0000',[star(1,2,3,.8),star(2,3,4,.4)]),group('second',-10,0,8,'#00ff00',[star(1,2,3,1)])];
 const batch=createDecorativeStarBatch(THREE,groups);
 assert.ok(batch.points.isPoints);assert.equal(batch.count,3);assert.equal(batch.bookCount,2);
 assert.equal(batch.points.userData.decorative,true);
 assert.deepEqual([...batch.points.geometry.attributes.position.array],[11,22,33,12,23,34,-9,2,11]);
 const color=batch.points.geometry.attributes.color;
 assert.equal(color.itemSize,4);assert.equal(color.usage,THREE.DynamicDrawUsage);
 assert.equal(batch.points.material.opacity,1);assert.equal(batch.points.material.vertexColors,true);assert.equal(batch.points.material.depthWrite,false);
 assert.ok(Math.abs(color.array[0]-.8)<1e-6);
 assert.equal(color.array[9],1);
 const initialVersion=color.version;
 assert.equal(batch.setOpacity('first',.18),true);
 assert.equal(color.version,initialVersion);
 assert.equal(batch.commit(),true);assert.equal(color.version,initialVersion+1);
 assert.ok(Math.abs(color.array[3]-.18)<1e-6&&Math.abs(color.array[7]-.18)<1e-6);
 assert.ok(Math.abs(color.array[11]-.94)<1e-6);
 assert.equal(batch.setOpacity('first',.18),false);assert.equal(batch.setOpacity('missing',.2),false);assert.equal(batch.commit(),false);
 // no pointer target, even when overlapping a genuine graph node
 const hits=[];batch.points.raycast(new THREE.Raycaster(),hits);assert.deepEqual(hits,[]);
 batch.dispose();
});
test('batch owns exactly one geometry and material and detaches/disposes once, not shared texture',()=>{
 const map=new THREE.Texture(),scene=new THREE.Scene();
 const batch=createDecorativeStarBatch(THREE,[group('first',0,0,0,'#fff',[star(1,2,3,1)])],{map});
 scene.add(batch.points);let geometry=0,material=0,texture=0;
 batch.points.geometry.addEventListener('dispose',()=>geometry++);
 batch.points.material.addEventListener('dispose',()=>material++);
 map.addEventListener('dispose',()=>texture++);
 batch.dispose();batch.dispose();
 assert.equal(scene.children.length,0);assert.deepEqual([geometry,material,texture],[1,1,0]);
 assert.equal(batch.setOpacity('first',.2),false);assert.equal(batch.commit(),false);
});
test('empty book decorations create no draw object',()=>assert.equal(createDecorativeStarBatch(THREE,[]),null));
test('world-transformed dust quads use one textured nonpickable mesh with independent alpha and UVs',()=>{
 const base=group('first',10,20,30,'#ff0000',[]),other=group('second',-10,0,8,'#00ff00',[]);
 const map=new THREE.Texture(),dust=createDecorativeDustBatch(THREE,[{...base,radius:10,angle:0},{...other,radius:5,angle:Math.PI/2}],{map,defaultOpacity:.4});
 const attrs=dust.mesh.geometry.attributes;
 assert.equal(dust.mesh.isMesh,true);assert.equal(dust.bookCount,2);
 assert.equal(attrs.position.count,12);assert.equal(attrs.uv.count,12);assert.equal(attrs.color.itemSize,4);
 assert.deepEqual([...attrs.position.array.slice(0,3)],[-3.5,30.5,26]);
 assert.ok(Math.abs(attrs.position.array[18]-(-15.25))<1e-6); // 90 degree rotation
 assert.equal(dust.mesh.material.map,map);assert.equal(dust.mesh.material.side,THREE.DoubleSide);
 assert.equal(dust.mesh.material.depthWrite,false);
 assert.deepEqual([...attrs.uv.array.slice(0,6)],[0,1,0,0,1,1]);
 const color=attrs.color;assert.ok(Math.abs(color.array[3]-.4)<1e-6);
 dust.setOpacity('second',.1);dust.commit();assert.ok(Math.abs(color.array[27]-.1)<1e-6);
 assert.ok(Math.abs(color.array[3]-.4)<1e-6);
 const hits=[];dust.mesh.raycast(new THREE.Raycaster(),hits);assert.deepEqual(hits,[]);
 let g=0,m=0,t=0;dust.mesh.geometry.addEventListener('dispose',()=>g++);dust.mesh.material.addEventListener('dispose',()=>m++);map.addEventListener('dispose',()=>t++);
 const scene=new THREE.Scene();scene.add(dust.mesh);dust.dispose();dust.dispose();assert.deepEqual([g,m,t,scene.children.length],[1,1,0,0]);
});
