import assert from 'node:assert/strict';
import test from 'node:test';
import {encodeViewerCore,decodeViewerCore} from './core-transport.mjs';

const essential={source_id:'buddha',target_id:'nibbana',relation_type:'realizes',sutta_ref:'thig106.12#s33',status:'verified',edge_index:10};
const qualified={...essential,edge_index:11,editorial_scope:'Scope',editorial_conditions:['Condition','සටහන']};
const node={id:'nibbana',type:'Concept',name_pali:'නිබ්බාන',name_sinhala:'නිවන',name_en:'Nibbāna'};
const entity={...node,description:'Gloss',node_tier:'canonical',aliases:['nibbana']};

test('viewer transport round trips all records without changing old object bundles',()=>{
 const core={schema_version:2,build_id:'fixture',nodes:[node,entity],edges:[essential,qualified],anchors:{'thig106.12#s33':'kn-thig/45-3'}};
 assert.equal(decodeViewerCore(core),core);
 const {record_encoding,...unpacked}=decodeViewerCore(JSON.parse(JSON.stringify(encodeViewerCore(core))));
 assert.equal(record_encoding,'record-tuples-v1');
 assert.deepEqual(unpacked,core);
});

test('viewer transport rejects unknown encodings, truncated tuples and dropped metadata',()=>{
 const encoded=encodeViewerCore({nodes:[entity],edges:[qualified]});
 assert.throws(()=>decodeViewerCore({...encoded,record_encoding:'unknown'}),/Unsupported/);
 assert.throws(()=>decodeViewerCore({...encoded,nodes:[encoded.nodes[0].slice(1)]}),/Invalid encoded/);
 assert.throws(()=>decodeViewerCore({...encoded,edges:[encoded.edges[0].slice(1)]}),/Invalid encoded/);
 assert.throws(()=>encodeViewerCore({nodes:[entity],edges:[{...qualified,new_field:'must not silently drop'}]}),/Unexpected/);
});
