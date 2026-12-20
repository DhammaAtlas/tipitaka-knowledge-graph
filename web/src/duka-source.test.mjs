import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {webcrypto} from 'node:crypto';
import {buildDukaLocatorMap} from './duka-source.mjs';
import {normalizeManifest,inferPack} from './manifest.mjs';
import {createInlineReceiptLoader} from './inline-source.mjs';

const bytes=await readFile(new URL('../../data/raw/kn-thag.json',import.meta.url)).catch(e=>{if(e.code==='ENOENT')return null;throw e;});
const pack=JSON.parse(await readFile(new URL('../../packs/thag-2.json',import.meta.url)));
const url='https://raw.githubusercontent.com/pathnirvana/tipitaka.lk/0e53332d94648a5a9a57c2cf54fa3dfd22556486/'+pack.source.path;
const original=JSON.parse(await readFile(new URL('../../packs/thag.json',import.meta.url)));
const manifest=normalizeManifest({schema_version:2,build_id:'fixture',manifest:{collections:{thag:{...original,source:{...original.source,url}},'thag-2':{...pack,source:{...pack.source,url}}}}});
test('Theragāthā JS locator reproduces all 146 Python-aligned receipts', {skip:!bytes},async()=>{
 const map=buildDukaLocatorMap(JSON.parse(bytes));
 const {theragatha_two:index}=JSON.parse(await readFile(new URL('../../data/processed/verses.json',import.meta.url)));
 assert.equal(map.size,146);
 assert.equal(inferPack('thag2.49#s01',manifest.collections),'thag-2');
 for(const {id,bjt_anchor,bjt_anchor_end,source_entries,pali,sinhala} of index.segments){
  assert.deepEqual(map.get(id),{sutta_ref:id,bjt_anchor,pali,sinhala,...(source_entries?{source_entries,bjt_anchor_end}:{})});
 }
});
test('Theragāthā reader rejects shifted locators and fabricated extra Sinhala rows', {skip:!bytes},async()=>{
 const sutta_ref='thag2.15#s01',pair=buildDukaLocatorMap(JSON.parse(bytes)).get(sutta_ref),{source_entries,...result}=pair;
 const load=createInlineReceiptLoader({fetchSource:async u=>{assert.equal(u,url);return new Response(bytes)},digest:x=>webcrypto.subtle.digest('SHA-256',x)});
 const locator={manifest,sutta_ref,bjt_anchor:pair.bjt_anchor,record:{source_entries,bjt_anchor_end:pair.bjt_anchor_end}};
 assert.deepEqual(await load(locator),result);
 await assert.rejects(load({...locator,record:{...locator.record,source_entries:{...source_entries,sinhala:[...source_entries.sinhala,{page_idx:29,entry_idx:2}]}}}),/does not match/);
 await assert.rejects(load({...locator,bjt_anchor:'kn-thag/29-2'}),/does not match/);
});
