import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { centralRadius, portalRadius, orbitRadius, createArmillary, createBookGlass, advanceArmillary, portalCoordinates, createPortalOrbits } from './armillary-geometry.mjs';

const nodes=new Map([
 ['galaxy:dhp',{id:'galaxy:dhp',galaxy:'dhp',type:'Collection'}],
 ['nibbana',{id:'nibbana',galaxyHub:true}],
 ['x',{id:'x',galaxy:'dhp',type:'Sutta'}],
 ['y',{id:'y',galaxy:'ud',type:'Sutta'}],
]);
const positions=new Map([['galaxy:dhp',{x:0,y:0,z:0}],['nibbana',{x:145,y:0,z:30}],['x',{x:300,y:0,z:0}],['y',{x:1e6,y:0,z:0}]]);
test('central armillary uses existing hub coordinates, ignoring unrelated books',()=> {
 assert.ok(centralRadius(nodes,positions)>195);
 assert.equal(centralRadius(new Map(),positions),0);
});
test('book/portal bounds scale from real data and exclude other canonical books',()=> {
 assert.equal(orbitRadius({radius:100}),65);
 assert.equal(orbitRadius({radius:100},true),180);
 assert.equal(portalRadius(nodes.get('galaxy:dhp'),nodes,positions,100),328);
 assert.equal(orbitRadius({radius:-1}),0);
});
test('rings are deterministic, bounded, non-pickable and disposable',()=>{
 const {group,resources,materials}=createArmillary(THREE,200);
 assert.equal(group.children.length,12);
 assert.equal(group.userData.armillaryRings,3);
 for(const ring of group.children) {
  const picks=[];ring.raycast(new THREE.Raycaster(),picks);assert.deepEqual(picks,[]);
  assert.ok(ring.geometry.attributes.position.count<=258);
 }
 assert.equal(resources.length,15);
 assert.equal(materials.length,3);
 resources.forEach(x=>x.dispose());
});
test('portal glaze cannot intercept inside sutta picks; macro uses actual book hit area',()=>{
 const geometry=new THREE.SphereGeometry(1,24,16), macro=createBookGlass(THREE,geometry,65), dive=createBookGlass(THREE,geometry,328,{portal:true});
 assert.equal(macro.mesh.scale.x,65);
 const picks=[];dive.mesh.raycast(new THREE.Raycaster(),picks);assert.deepEqual(picks,[]);
 macro.setDim(true);assert.equal(macro.material.uniforms.opacity.value,.20);
 macro.setDim(false);assert.equal(macro.material.uniforms.opacity.value,1);
 [...macro.resources,...dive.resources,geometry].forEach(x=>x.dispose());
});

test('motion is subtle, bounded and pauses without resetting',()=>{
 const group=new THREE.Group();
 advanceArmillary(group,16);const z=group.rotation.z;assert.ok(z>0&&z<.001);
 advanceArmillary(group,100000,true);assert.equal(group.rotation.z,z);
 advanceArmillary(group,100000,false);assert.ok(group.rotation.z-z<.001);
});

test('real hydrated members get deterministic concentric tiers',()=>{
 const members=[{id:'c1',type:'Concept'},{id:'v1',type:'Vagga'},...Array.from({length:550},(_,i)=>({id:'s'+i,type:'Sutta'}))];
 const coords=portalCoordinates(members),reverse=portalCoordinates([...members].reverse());
 assert.deepEqual(coords,reverse);assert.equal(coords.size,552);
 const rings=new Set([...coords.values()].map(p=>Math.round(Math.hypot(p.x,p.y))));
 assert.ok(rings.size>3&&rings.size<30);
 assert.ok(Math.hypot(coords.get('c1').x,coords.get('c1').y)<Math.hypot(coords.get('s1').x,coords.get('s1').y));
});

test('interior decorative portal guides follow true member radii without intercepting clicks',()=>{
 const guides=createPortalOrbits(THREE,nodes.get('galaxy:dhp'),nodes,positions);
 assert.equal(guides.group.children.length,1);
 assert.equal(guides.group.children[0].geometry.attributes.position.getX(0),300);
 const picks=[];guides.group.children[0].raycast(new THREE.Raycaster(),picks);
 assert.deepEqual(picks,[]);guides.resources.forEach(x=>x.dispose());
});
