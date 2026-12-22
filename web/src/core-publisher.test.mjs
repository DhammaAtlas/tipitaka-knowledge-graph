import test from 'node:test';
import assert from 'node:assert/strict';
import {packPublisherSources,restorePublisherSources} from './core-publisher.mjs';
const pin={url:'https://raw.githubusercontent.com/pathnirvana/tipitaka.lk/'+'1'.repeat(40)+'/public/static/text/kn-bv.json',sha256:'a'.repeat(64),page_count:123,max_bytes:1300000};
const c={manifest:{collections:{
 'bv-16-18':{id:'bv-16-18',source:{...pin,reader:'bv-16-18'}},
 'bv-13-15':{id:'bv-13-15',source:{...pin,reader:'bv-13-15'}},
 custom:{id:'custom',source:{...pin,reader:'bv'}},
}}};
test('publisher tuples preserve complete logical manifests and reader overrides',()=>{
 const w=packPublisherSources(c);
 assert.equal(w.publisher_source_catalog[1].length,1);
 assert.deepEqual(restorePublisherSources(JSON.parse(JSON.stringify(w))),c);
 assert.equal(restorePublisherSources(c),c);
 const mismatched=structuredClone(w);mismatched.manifest.collections.custom.source=[10,'bv'];
 assert.throws(()=>restorePublisherSources(mismatched),/Invalid publisher/);
 const unpinned=structuredClone(w);unpinned.publisher_source_catalog[1][0][1]='other';
 assert.throws(()=>restorePublisherSources(unpinned),/Invalid publisher/);
});
