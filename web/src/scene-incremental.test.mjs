import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fixedPositionsChanged,canPatchFixedGalaxy,reconcileFixedNodes,reconcileVerifiedLinks,headingLayoutChanged} from './scene-incremental.mjs';
const hub={id:'tanha',type:'Concept',name_en:'Craving',node_tier:'canonical',galaxyHub:true};
const root={id:'galaxy:dhp',type:'Collection'};
const root2={id:'galaxy:ud',type:'Collection'};
const h={id:'dhp1',type:'Sutta'},h2={id:'dhp2',type:'Sutta'};
const pos=(x,y=0,z=0)=>({x,y,z});
const view=(nodes=[hub,root,root2,h],positions=[pos(1),pos(10),pos(-10),pos(9)],extra={})=>({
 collection:'all',nodes:new Map(nodes.map(n=>[n.id,n])),positions:new Map(nodes.map((n,i)=>[n.id,positions[i]])),galaxyFrame:{rx:100,ry:70},decorations:new Map(),filaments:[],...extra});
const bridge=()=>false;
test('macro permits fixed heading append/removal/move and evidence updates while retaining hub/root objects',()=>{
 const a=view(),b=view([hub,root,root2,h,h2],[pos(1),pos(10),pos(-10),pos(8),pos(7)]);
 assert.equal(canPatchFixedGalaxy(a,b,'galaxy','galaxy',bridge),true);
 assert.equal(headingLayoutChanged(a,b),true);
 assert.equal(canPatchFixedGalaxy(b,a,'galaxy','galaxy',bridge),true);
 const models=reconcileFixedNodes([],a.nodes,a.positions),next=reconcileFixedNodes(models,b.nodes,b.positions);
 assert.equal(next[0],models[0]);assert.equal(next[1],models[1]);assert.equal(next[3],models[3]);
 assert.equal(next[3].fx,8);assert.equal(next[4].x,7);
 assert.equal(next.length,5);
});
test('concept/portal/orbit/filament changes require scoped content rebuild, not incremental masquerade',()=>{
 const a=view(),moved=view([hub,root,root2,h],[pos(2),pos(10),pos(-10),pos(9)]);
 for(const b of [moved,view([hub,root,h],[pos(1),pos(10),pos(9)]),view(undefined,undefined,{filaments:[{id:'a',count:2}]}),view(undefined,undefined,{galaxyFrame:{rx:99,ry:70}})])assert.equal(canPatchFixedGalaxy(a,b,'galaxy','galaxy',bridge),false);
 assert.equal(canPatchFixedGalaxy(a,a,'galaxy','full',bridge),false);
 const portal=view([hub,root,h],[pos(1),pos(10),pos(9)],{collection:'dhp'});
 assert.equal(canPatchFixedGalaxy(portal,view([hub,root,h,h2],[pos(1),pos(10),pos(9),pos(8)],{collection:'dhp'}),'galaxy','galaxy',bridge),false);
});
test('metadata-only refresh has no heading batch rebuild; topic dim is removed and evidence identities persist',()=>{
 const a=view(),b=view([hub,root,root2,{...h,topicDim:true}]);
 assert.equal(canPatchFixedGalaxy(a,b,'galaxy','galaxy',bridge),true);assert.equal(headingLayoutChanged(a,b),false);
 const old=reconcileFixedNodes([],b.nodes,b.positions),next=reconcileFixedNodes(old,a.nodes,a.positions);
 assert.equal(next[3],old[3]);assert.equal('topicDim' in next[3],false);
 const e={id:'edge1',source_id:'tanha',target_id:'dhp1',status:'verified',sutta_ref:'dhp1'};
 const existing=reconcileVerifiedLinks([],[e]);
 existing[0].source=next[0];existing[0].target=next[3];
 const newer=reconcileVerifiedLinks(existing,[e,{...e,id:'edge2',target_id:'dhp2'}]);
 assert.equal(newer[0],existing[0]);assert.equal(newer[0].source,next[0]);assert.equal(newer[0].sutta_ref,'dhp1');
 assert.equal(newer[1].target,'dhp2');
});
test('hydration may append a real non-hub entity without changing central orbital geometry',()=>{
 const a=view(),local={id:'local',type:'Concept',node_tier:'canonical'};
 const b=view([hub,root,root2,h,local],[pos(1),pos(10),pos(-10),pos(9),pos(2)]);
 assert.equal(canPatchFixedGalaxy(a,b,'galaxy','galaxy',bridge),true);
 // Removing a nonheading custom object can dispose shared materials in the
 // underlying graph library; a content-only rebuild is safer.
 assert.equal(canPatchFixedGalaxy(b,a,'galaxy','galaxy',bridge),false);
});

test('retained nonhub fixed entities may relocate; protected curve endpoints and roots may not',()=>{
 const local={id:'local',type:'Person',galaxy:'dhp'},items=[hub,root,root2,h,local];
 const a=view(items,[pos(1),pos(10),pos(-10),pos(9),pos(2)]);
 const b=view(items,[pos(1),pos(10),pos(-10),pos(9),pos(3)]);
 assert.equal(canPatchFixedGalaxy(a,b,'galaxy','galaxy',bridge),true);
 assert.equal(fixedPositionsChanged(a,b),true);assert.equal(headingLayoutChanged(a,b),false);
 const old=reconcileFixedNodes([],a.nodes,a.positions),next=reconcileFixedNodes(old,b.nodes,b.positions);
 assert.equal(old[4],next[4]);assert.equal(next[4].x,3);assert.equal(next[4].fx,3);
 const edge={id:'arc',source_id:'local',target_id:root.id};
 assert.equal(canPatchFixedGalaxy({...a,filaments:[edge]},{...b,filaments:[edge]},'galaxy','galaxy',bridge),false);
 assert.equal(canPatchFixedGalaxy(a,view(items,[pos(1),pos(11),pos(-10),pos(9),pos(2)]),'galaxy','galaxy',bridge),false);
});
