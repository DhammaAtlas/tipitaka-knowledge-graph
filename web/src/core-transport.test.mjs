import assert from 'node:assert/strict';
import test from 'node:test';
import {encodeViewerCore,decodeViewerCore} from './core-transport.mjs';

const essential={source_id:'buddha',target_id:'nibbana',relation_type:'realizes',sutta_ref:'thig106.12#s33',status:'verified',edge_index:10};
const qualified={...essential,edge_index:11,editorial_scope:'Scope',editorial_conditions:['Condition','සටහන']};
const node={id:'buddha',type:'Person',name_pali:'බුද්ධ',name_sinhala:'බුදුන්',name_en:'Buddha'};
const entity={id:'nibbana',type:'Concept',name_pali:'නිබ්බාන',name_sinhala:'නිවන',name_en:'Nibbāna',description:'Gloss',node_tier:'canonical',aliases:['nibbana']};
const ref=essential.sutta_ref;
const fixture={schema_version:2,build_id:'fixture',nodes:[node,entity],edges:[essential,qualified],
 record_metadata:{[ref]:{bjt_anchor:'kn-thig/45-3'}}};

test('browser and MCP core transport round trips records and preserves object bundles',()=>{
 assert.equal(decodeViewerCore(fixture),fixture);
 const {record_encoding,...rest}=decodeViewerCore(JSON.parse(JSON.stringify(encodeViewerCore(fixture))));
 assert.equal(record_encoding,'varint-columns-v5');
 assert.deepEqual(rest,fixture);
});

test('old tuple format remains readable',()=>{
 const encoded={...fixture,record_encoding:'record-tuples-v1',
  nodes:[['buddha','Person','බුද්ධ','බුදුන්','Buddha',null,null,null]],
  edges:[['buddha','nibbana','realizes',ref,'verified',11,'Scope',['Condition','සටහන']]]};
 const restored=decodeViewerCore(encoded);
 assert.deepEqual(restored.nodes,[node]);
 assert.deepEqual(restored.edges,[qualified]);
});

test('transport rejects malformed dictionaries, invalid offsets, and dropped metadata',()=>{
 const encoded=encodeViewerCore(fixture);
 assert.throws(()=>decodeViewerCore({...encoded,record_encoding:'unknown'}),/Unsupported/);
 assert.throws(()=>decodeViewerCore({...encoded,nodes:[encoded.nodes[0].slice(1)]}),/Invalid encoded/);
 assert.throws(()=>decodeViewerCore({...encoded,edges:[encoded.edges[0].slice(1)]}),/Invalid encoded/);
 assert.throws(()=>decodeViewerCore({...encoded,relation_dictionary:['realizes','realizes']}),/Invalid encoded/);
 assert.throws(()=>decodeViewerCore({...encoded,edges:[['99',...encoded.edges[0].slice(1)],...encoded.edges.slice(1)]}),/edge index/);
 assert.throws(()=>encodeViewerCore({...fixture,record_metadata:{}}),/no matching endpoint or source/);
 assert.throws(()=>encodeViewerCore({...fixture,edges:[{...qualified,new_field:'must not silently drop'}]}),/Unexpected/);
});

test('indexed v2 remains readable and the current format reversibly packs signed offsets and implicit status',()=>{
 const legacy={...fixture,record_encoding:'indexed-records-v2',relation_dictionary:['realizes'],
  nodes:[['buddha','Person','බුද්ධ','බුදුන්','Buddha',null,null,null],['nibbana','Concept','නිබ්බාන','නිවන','Nibbāna','Gloss','canonical',['nibbana']]],
  edges:[[0,1,0,0,'verified',10,null,null],[0,1,0,0,'verified',11,'Scope',['Condition','සටහන']]]};
 assert.deepEqual(decodeViewerCore(legacy).edges,fixture.edges);
 const input={...fixture,edges:[{...qualified,edge_index:560},essential]};
 const encoded=encodeViewerCore(input);
 assert.deepEqual(encoded.edges[1],[560,-550]);
 assert.deepEqual(decodeViewerCore(encoded).edges,input.edges);
 assert.throws(()=>decodeViewerCore({...encoded,edges:[encoded.edges[0],[-1,1],encoded.edges[2]]}),/Invalid encoded core edge/);
 assert.throws(()=>encodeViewerCore({...fixture,edges:[{...essential,status:'needs_review'}]}),/Invalid verified core edge/);
});

test('delta v3 remains readable and the current format rejects malformed column payloads',()=>{
 const {nodes,relation_dictionary}=encodeViewerCore(fixture);
 const prior={...fixture,record_encoding:'delta-records-v3',relation_dictionary,
  nodes:nodes.map(([id,kind,...rest],i)=>[id,i?'Concept':'Person',...rest]),
  edges:[[0,1,0,0,10],[0,1,0,0,1,'Scope',['Condition','සටහන']]]};
 assert.deepEqual(decodeViewerCore(prior).edges,fixture.edges);
 const base=encodeViewerCore(fixture);
 for(const mutate of [x=>x.edges[0][0]='!',x=>x.edges[2]=[],x=>x.node_type_dictionary=[]]){
  const x=structuredClone(base);mutate(x);assert.throws(()=>decodeViewerCore(x),/Invalid encoded/);
 }
});

test('fixed-width v4 remains readable and v5 preserves changing source references',()=>{
 const encoded=encodeViewerCore(fixture);
 const fixed={...encoded,record_encoding:'column-records-v4',
  edges:[[[1,'00'],[1,'11'],[1,'00'],[1,'00']],encoded.edges[1],encoded.edges[2]]};
 assert.deepEqual(decodeViewerCore(fixed).edges,fixture.edges);
 const additional=Object.fromEntries(Array.from({length:76},(_,i)=>['extra'+i,{}]));
 const edge=(r,i)=>({...essential,sutta_ref:r,edge_index:i});
 const graph={...fixture,record_metadata:{...fixture.record_metadata,...additional},
  edges:[edge(ref,0),edge('extra75',1),edge('extra2',2),edge('extra34',3)]};
 assert.deepEqual(decodeViewerCore(encodeViewerCore(graph)).edges,graph.edges);
 for(const bad of ['v','v00','001','!1']){
  const x=structuredClone(encoded); x.edges[0][0]=bad;
  assert.throws(()=>decodeViewerCore(x),/Invalid encoded/);
 }
});
