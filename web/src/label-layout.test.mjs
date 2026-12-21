import assert from 'node:assert/strict';
import test from 'node:test';
import {LABEL_ZOOM,layoutLabels} from './label-layout.mjs';

const viewport={width:1100,height:700,mode:'full',zoom:1};
const label=(id,x,y,flags={})=>({id,x,y,width:65,height:18,...flags});
const ids=r=>r.labels.map(n=>n.id);
const intersection=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;
function check(result,settings,obstacles=[]){
 for(const [index,a] of result.labels.entries()){
   assert.ok(a.left>=0&&a.right<=settings.width&&a.top>=0&&a.bottom<=settings.height,a.id+' bounds');
   assert.ok(obstacles.every(o=>!intersection(a,o)),a.id+' obstacle');
   assert.ok(result.labels.slice(0,index).every(b=>!intersection(a,b)),a.id+' overlap');
 }
}
test('bridge-only full Cosmos at far zoom; local/high visibility and explicit override',()=>{
 const nodes=[label('bridge',100,100,{bridge:true,canonical:true}),
  label('local-verse',200,100,{local:true}),label('concept',300,100,{canonical:true}),
  label('vagga',400,100,{vagga:true}),label('contextual',500,100,{contextual:true})];
 assert.deepEqual(ids(layoutLabels(nodes,viewport)),['bridge']);
 assert.deepEqual(ids(layoutLabels(nodes,{...viewport,zoom:LABEL_ZOOM.local})),['bridge','local-verse']);
 assert.deepEqual(ids(layoutLabels(nodes,{...viewport,zoom:LABEL_ZOOM.detail})),['bridge','local-verse','concept','vagga','contextual']);
 assert.deepEqual(ids(layoutLabels(nodes,{...viewport,showAllCanonical:true})),['bridge','concept']);
 assert.deepEqual(ids(layoutLabels(nodes,{...viewport,mode:'canonical'})),['bridge','concept']);
});
test('focused labels get alternate placements before dense hubs and the result is deterministic',()=>{
 const same=(id,flags)=>label(id,450,300,flags);
 const nodes=[...Array.from({length:24},(_,i)=>same('hub'+i,{bridge:true,degree:50-i})),
  same('selected',{selected:true}),same('endpoint',{endpoint:true}),same('path',{path:true}),
  ...Array.from({length:5},(_,i)=>same('neighbor'+i,{neighbor:true}))];
 const placed=layoutLabels(nodes,viewport);
 assert.deepEqual(placed.hiddenMandatory,[]);
 assert.deepEqual(ids(placed).slice(0,8),['selected','endpoint','path','neighbor0','neighbor1','neighbor2','neighbor3','neighbor4']);
 assert.ok(placed.labels.find(n=>n.id==='neighbor4').displaced);
 assert.deepEqual(placed,layoutLabels([...nodes].reverse(),viewport));
 check(placed,viewport);
});
test('position slots persist when a node moves slightly; no stale rectangle or collisions',()=>{
 const nodes=[label('active',200,200,{selected:true}),label('n',200,200,{neighbor:true})];
 const first=layoutLabels(nodes,viewport);
 const previous=new Map(first.labels.map(n=>[n.id,n]));
 const moved=layoutLabels(nodes.map(n=>({...n,x:n.x+6,y:n.y+4})),{...viewport,previous});
 assert.deepEqual(first.labels.map(n=>n.slot),moved.labels.map(n=>n.slot));
 for(const [i,n] of moved.labels.entries()){
   assert.equal(n.left,first.labels[i].left+6);
   assert.equal(n.top,first.labels[i].top+4);
 }
 check(moved,viewport);
});
test('respects blocked panels/viewport; reports physically impossible mandatory labels',()=>{
 const settings={...viewport,width:235,height:112};
 const obstacles=[{left:100,top:0,right:235,bottom:112}];
 const nodes=[label('selected',42,40,{selected:true}),
  label('offscreen',-20,40,{endpoint:true}),
  label('oversized',24,82,{neighbor:true,width:300}),
  label('crowded',122,50,{neighbor:true}),label('another',43,42,{neighbor:true}),
  label('bridge',41,41,{bridge:true})];
 const result=layoutLabels(nodes,{...settings,obstacles});
 assert.ok(ids(result).includes('selected'));
 for(const id of ['offscreen','oversized'])assert.ok(result.hiddenMandatory.includes(id));
 for(const n of nodes.filter(x=>x.selected||x.endpoint||x.neighbor))assert.ok(ids(result).includes(n.id)||result.hiddenMandatory.includes(n.id));
 check(result,settings,obstacles);
});
test('2,245 nodes at detailed zoom terminate with only bounded safe placements',()=>{
 const settings={...viewport,width:390,height:700,zoom:2};
 const nodes=Array.from({length:2245},(_,i)=>label('n'+i,(i*47)%390,(i*67)%700,{canonical:true,bridge:i%40===0,neighbor:i<25,width:35+i%82}));
 const result=layoutLabels(nodes,settings);
 assert.ok(result.labels.length>25&&result.labels.length<400);
 assert.equal(result.hiddenMandatory.length+result.labels.filter(n=>n.neighbor).length,25);
 assert.equal(result.omittedOptional+result.hiddenMandatory.length+result.labels.length,nodes.length);
 check(result,settings);
});
test('a hovered lower-degree node gets a placement before dense Galaxy hubs',()=>{
 const settings={...viewport,mode:'galaxy',width:420,height:240};
 const dense=Array.from({length:14},(_,i)=>label('bridge'+i,210,120,{bridge:true,degree:200-i}));
 const node=label('lower-degree',210,120,{hovered:true,degree:1,canonical:true});
 const layout=layoutLabels([...dense,node],settings);
 assert.equal(layout.labels[0].id,'lower-degree');
 check(layout,settings);
});
