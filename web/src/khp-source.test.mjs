import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {webcrypto} from 'node:crypto';
import {buildKhpLocatorMap} from './khp-source.mjs';
import {normalizeManifest,inferPack} from './manifest.mjs';
import {createInlineReceiptLoader} from './inline-source.mjs';
const bytes=await readFile(new URL('../../data/raw/kn-khp.json',import.meta.url)).catch(e=>{if(e.code==='ENOENT')return null;throw e;});
const url='https://raw.githubusercontent.com/pathnirvana/tipitaka.lk/0e53332d94648a5a9a57c2cf54fa3dfd22556486/public/static/text/kn-khp.json';
const pack={title:{en:'Khuddakapāṭha',si:'ඛුද්දකපාඨය',pi:'ඛුද්දකපාඨො'},filename:'kn-khp',color:'#84b6d8',source:{url,sha256:'cd714974c8c0ed007d2a56e52deb574e9cb76fbf63996f883442189a08f70096',reader:'khp',page_count:11,max_bytes:150000}};
const manifest=normalizeManifest({schema_version:2,build_id:'fixture',manifest:{collections:{khp:pack}}});
test('Khuddakapāṭha replays all nine exact bilingual texts', {skip:!bytes},async()=>{
 assert.equal(inferPack('khp7#s03',manifest.collections),'khp');
 const map=buildKhpLocatorMap(JSON.parse(bytes));
 const {khuddakapatha:index}=JSON.parse(await readFile(new URL('../../data/processed/verses.json',import.meta.url)));
 assert.equal(map.size,96);
 for(const {id,bjt_anchor,bjt_anchor_end,source_entries,pali,sinhala} of index.segments){
  assert.deepEqual(map.get(id),{sutta_ref:id,bjt_anchor,pali,sinhala,...(source_entries?{source_entries,bjt_anchor_end}:{})});
 }
});
test('Khuddakapāṭha refuses new coordinates on its single three-verse range', {skip:!bytes},async()=>{
 const sutta_ref='khp7#s03',pair=buildKhpLocatorMap(JSON.parse(bytes)).get(sutta_ref),{source_entries,...result}=pair;
 const load=createInlineReceiptLoader({fetchSource:async u=>{assert.equal(u,url);return new Response(bytes)},digest:x=>webcrypto.subtle.digest('SHA-256',x)});
 const locator={manifest,sutta_ref,bjt_anchor:pair.bjt_anchor,record:{source_entries,bjt_anchor_end:pair.bjt_anchor_end}};
 assert.deepEqual(await load(locator),result);
 await assert.rejects(load({...locator,record:{...locator.record,source_entries:{...source_entries,sinhala:[{page_idx:6,entry_idx:7}]}}}),/does not match/);
});
