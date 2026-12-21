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
 assert.equal(packed.example_dictionary['vv-3'][0][1],'29-2');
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
 legacy.compare_summary.dana['vv-3'][3]=example_dictionary['vv-3'];
 assert.deepEqual(restoreCoreMetadata(legacy),fixture);
 for(const malformed of ['z','A','x!','-1',[]]){
  const wire=structuredClone(packed);wire.compare_summary.dana['vv-3'][3]=malformed;
  assert.throws(()=>restoreCoreMetadata(wire),/Invalid packed/);
 }
});
