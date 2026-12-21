import test from 'node:test';
import assert from 'node:assert/strict';
import {compactViewerCatalog,restoreViewerCatalog} from './core-catalog.mjs';
const core={
 collections:{dhp:{label:'Dhammapada',filename:'kn-dhp'},'vv-5':{label:'Mahārathavagga',filename:'kn-vv',canonical_book:'vv',ref_prefix:'vv5.'}},
 web_shards:{dhp:'data/collections/dhp.json','vv-5':'data/collections/vv-5.json'},
 manifest:{collections:{dhp:{id:'dhp',title:{en:'Dhammapada'},filename:'kn-dhp'},'vv-5':{
  id:'vv-5',title:{en:'Mahārathavagga'},filename:'kn-vv',canonical_book:'vv',ref_prefix:'vv5.'}}},
};
test('losslessly derives duplicate viewer catalogs from the manifest',()=>{
 const wire=compactViewerCatalog(core);
 assert.ok(!('collections' in wire)&&!('web_shards' in wire));
 const runtime=restoreViewerCatalog(JSON.parse(JSON.stringify(wire)));
 assert.deepEqual(runtime,core);
 assert.deepEqual(Object.keys(runtime.collections),Object.keys(core.collections));
 assert.equal(restoreViewerCatalog(core),core);
});
test('does not omit custom routes or unexpected fields',()=>{
 for(const other of [
  {...core,web_shards:{...core.web_shards,dhp:'other.json'}},
  {...core,collections:{...core.collections,dhp:{...core.collections.dhp,scope:'custom'}}},
  {...core,collections:Object.fromEntries(Object.entries(core.collections).reverse())},
 ]) assert.equal(compactViewerCatalog(other),other);
});
test('rejects catalog ambiguity or malformed runtime metadata',()=>{
 const wire=compactViewerCatalog(core);
 for(const override of [{catalog_encoding:'other'},{collections:{}},{manifest:{collections:{}}}]){
  assert.throws(()=>restoreViewerCatalog({...wire,...override}),/Invalid viewer catalog/);
 }
});

test('round-trips exact positive attestation counts with ordered dictionary indices',()=>{
 const input={...core,nodes:[['abc'],['xyz']],entity_attestations:{xyz:{'vv-5':3,dhp:1},abc:{dhp:9}}};
 const wire=compactViewerCatalog(input);
 assert.deepEqual(wire.entity_attestations,[[1,'13'],[0,'90']]);
 assert.deepEqual(restoreViewerCatalog(JSON.parse(JSON.stringify(wire))),input);
 for(const malformed of [[[0,[[2,99]]]],[[0,[[0,0]]]],[[0,[]],[0,[]]]]){
  assert.throws(()=>restoreViewerCatalog({...wire,entity_attestations:malformed}),/Invalid viewer catalog/);
 }
});

test('decodes prior sparse counts and rejects corrupt dense counts',()=>{
 const original={...core,nodes:[['x']],entity_attestations:{x:{'vv-5':12345}}};
 const wire=compactViewerCatalog(original);
 assert.deepEqual(restoreViewerCatalog(wire),original);
 const legacy={...wire,catalog_encoding:'manifest-catalog-v1',entity_attestations:[[0,[[1,12345]]]]};
 assert.deepEqual(restoreViewerCatalog(legacy),original);
 for(const counts of ['0','00?', 'W0', 'WWW','000','___________0']){
  assert.throws(()=>restoreViewerCatalog({...wire,entity_attestations:[[0,counts]]}),/Invalid viewer catalog/);
 }
});
