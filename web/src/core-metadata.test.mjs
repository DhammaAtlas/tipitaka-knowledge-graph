import test from 'node:test';
import assert from 'node:assert/strict';
import {compactCoreMetadata,restoreCoreMetadata} from './core-metadata.mjs';
const simple='vv4.1#s01',range='vv3.1#s01',bjt_anchor='kn-vv/29-2',bjt_anchor_end='kn-vv/29-3';
const source_entries={pali:[{page_idx:29,entry_idx:2},{page_idx:29,entry_idx:3}],sinhala:[{page_idx:29,entry_idx:2}]};
const fixture={collections:{'vv-4':{filename:'kn-vv'},'vv-3':{filename:'kn-vv'}},
 record_metadata:{[simple]:{collection:'vv-4',kind:'segment',sutta_id:'vv4.1',bjt_anchor:'kn-vv/44-2'},
 [range]:{collection:'vv-3',kind:'segment',sutta_id:'vv3.1',bjt_anchor,bjt_anchor_end,source_entries}},
 compare_summary:{dana:{'vv-3':{verified_edges:2,distinct_receipts:1,relation_counts:{mentions:1,leads_to:1},
 examples:[[range,bjt_anchor,null,{source_entries,bjt_anchor_end}]]}}}};
test('scoped locator transport round trips exact range order, metadata and comparison examples',()=>{
 const packed=compactCoreMetadata(fixture);
 assert.deepEqual(packed.record_metadata[simple],[0,1,'44-2']);
 assert.equal(packed.example_dictionary['vv-3'][0][2],'29-2');
 const restored=restoreCoreMetadata(JSON.parse(JSON.stringify(packed)));
 assert.deepEqual(restored,fixture);
 assert.deepEqual(Object.keys(restored.record_metadata),Object.keys(fixture.record_metadata));
 assert.equal(restoreCoreMetadata(fixture),fixture);
});
test('bad offsets, invalid paths or dropped evidence fields fail closed',()=>{
 const packed=compactCoreMetadata(fixture);
 assert.throws(()=>restoreCoreMetadata({...packed,metadata_encoding:'unexpected'}),/Invalid packed/);
 for(const value of [[4,1,'44-2'],[0,5,'44-2'],[0,1,'../../raw'],[0,1,'44-2',null,{}]])assert.throws(
   ()=>restoreCoreMetadata({...packed,record_metadata:{...packed.record_metadata,[simple]:value}}),/Invalid packed/);
 assert.throws(()=>compactCoreMetadata({...fixture,record_metadata:{[simple]:{...fixture.record_metadata[simple],injected:'no'}}}),/Invalid packed/);
});

test('prior v1 arrays remain readable and corrupt v2 dictionary indexes are rejected',()=>{
 const packed=compactCoreMetadata(fixture);
 const {example_dictionary,...legacy}=structuredClone(packed);
 legacy.metadata_encoding='scoped-locators-v1';
 const pool=[[range,'29-2',null,{source_entries,bjt_anchor_end}]];
 legacy.compare_summary.dana['vv-3'][3]=pool;
 const prior=structuredClone(packed);prior.metadata_encoding='scoped-locators-v2';
 prior.example_dictionary['vv-3']=pool;
 assert.deepEqual(restoreCoreMetadata(prior),fixture);
 assert.deepEqual(restoreCoreMetadata(legacy),fixture);
 for(const malformed of ['z','A','x!','-1',[]]){
  const wire=structuredClone(packed);wire.compare_summary.dana['vv-3'][3]=malformed;
  assert.throws(()=>restoreCoreMetadata(wire),/Invalid packed/);
 }
});

test('v3 preserves similarly prefixed receipt IDs and rejects corrupt prefix locators',()=>{
 const multi=structuredClone(fixture);
 multi.compare_summary.dana['vv-3'].examples.push(['vv3.1#s02','kn-vv/29-4']);
 const pack=compactCoreMetadata(multi),pool=pack.example_dictionary['vv-3'];
 assert.deepEqual(pool[1],[8,'2','29-4']);
 assert.deepEqual(restoreCoreMetadata(pack),multi);
 for(const [n,suffix] of [[20,'2'],[-1,'bad'],[0,{}],[0,'vv3.1#s02']]){
  const x=structuredClone(pack);x.example_dictionary['vv-3'][1]=[n,suffix,'29-4'];
  assert.throws(()=>restoreCoreMetadata(x),/Invalid packed/);
 }
});

test('browser locator transport preserves record-index order, external anchors and range tails',()=>{
 const {compare_summary,...input}=structuredClone(fixture);
 input.record_metadata['vv3.1#s12']={...input.record_metadata[range],bjt_anchor:'kn-other/2-9'};
 input.record_metadata['vv4.1#s02']={...input.record_metadata[simple],bjt_anchor:'kn-vv/2-1'};
 const wire=compactCoreMetadata(input);
 assert.equal(wire.metadata_encoding,'browser-locators-v1');
 assert.deepEqual(restoreCoreMetadata(wire),input);
 assert.deepEqual(Object.keys(restoreCoreMetadata(wire).record_metadata),Object.keys(input.record_metadata));
 for(const change of [x=>x[1][0]=999,x=>x[2][2]='a!../../raw',x=>x.pop()&&x[0].push(null,null)]){
  const rows=structuredClone(wire.record_metadata);change(rows);
  assert.throws(()=>restoreCoreMetadata({...wire,record_metadata:rows}),/Invalid packed/);
 }
});

test('v5 MCP locator columns preserve exact ordered metadata, comparison examples and v3 compatibility',()=>{
 const packed=compactCoreMetadata(fixture,{packMcpLocators:true});
 assert.equal(packed.metadata_encoding,'scoped-locators-v5');
 assert.ok(Array.isArray(packed.record_metadata));
 assert.deepEqual(restoreCoreMetadata(JSON.parse(JSON.stringify(packed))),fixture);
 assert.deepEqual(restoreCoreMetadata(compactCoreMetadata(fixture)),fixture);
 assert.deepEqual(Object.keys(restoreCoreMetadata(packed).record_metadata),Object.keys(fixture.record_metadata));
 const bad=structuredClone(packed);bad.record_metadata[0][2]='a!../../bad';
 assert.throws(()=>restoreCoreMetadata(bad),/Invalid packed/);
});

test('v5 example anchor deltas preserve ranges, backward page movement and external anchors; v4 still reads',()=>{
 const input=structuredClone(fixture);
 input.compare_summary.dana['vv-3'].examples.push(['vv3.1#s02','kn-vv/2-0'],['vv3.1#s03','kn-other/3-20'],['vv3.1#s04','kn-vv/55-9']);
 const wire=compactCoreMetadata(input,{packMcpLocators:true});
 assert.deepEqual(restoreCoreMetadata(wire),input);
 const legacy=compactCoreMetadata(input);
 const v4={...wire,metadata_encoding:'scoped-locators-v4',example_dictionary:legacy.example_dictionary};
 assert.deepEqual(restoreCoreMetadata(v4),input);
 for(const value of ['0','zzzz','!../../raw','0!9','zz0']){
   const bad=structuredClone(wire);bad.example_dictionary['vv-3'][0][2]=value;
   assert.throws(()=>restoreCoreMetadata(bad),/Invalid packed/);
 }
});
