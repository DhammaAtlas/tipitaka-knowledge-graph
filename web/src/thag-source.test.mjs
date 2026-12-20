import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {webcrypto} from 'node:crypto';
import {buildThagLocatorMap} from './thag-source.mjs';
import {normalizeManifest,inferPack} from './manifest.mjs';
import {createInlineReceiptLoader} from './inline-source.mjs';

const bytes=await readFile(new URL('../../data/raw/kn-thag.json',import.meta.url)).catch(e=>{if(e.code==='ENOENT')return null;throw e;});
const pack=JSON.parse(await readFile(new URL('../../packs/thag.json',import.meta.url)));
const url='https://raw.githubusercontent.com/pathnirvana/tipitaka.lk/0e53332d94648a5a9a57c2cf54fa3dfd22556486/'+pack.source.path;
const manifest=normalizeManifest({schema_version:2,build_id:'fixture',manifest:{collections:{thag:{...pack,source:{...pack.source,url}}}}});
test('Theragāthā JS locator reproduces all 240 Python-aligned receipts', {skip:!bytes},async()=>{
 const map=buildThagLocatorMap(JSON.parse(bytes));
 const {theragatha_one:index}=JSON.parse(await readFile(new URL('../../data/processed/verses.json',import.meta.url)));
 assert.equal(map.size,240);
 assert.equal(inferPack('thag1.120#s01',manifest.collections),'thag');
 for(const {id,bjt_anchor,bjt_anchor_end,source_entries,pali,sinhala} of index.segments){
  assert.deepEqual(map.get(id),{sutta_ref:id,bjt_anchor,pali,sinhala,...(source_entries?{source_entries,bjt_anchor_end}:{})});
 }
});
test('Theragāthā reader rejects shifted locators and omitted alternative Sinhala', {skip:!bytes},async()=>{
 const sutta_ref='thag1.1#s01',pair=buildThagLocatorMap(JSON.parse(bytes)).get(sutta_ref),{source_entries,...result}=pair;
 const load=createInlineReceiptLoader({fetchSource:async u=>{assert.equal(u,url);return new Response(bytes)},digest:x=>webcrypto.subtle.digest('SHA-256',x)});
 const locator={manifest,sutta_ref,bjt_anchor:pair.bjt_anchor,record:{source_entries,bjt_anchor_end:pair.bjt_anchor_end}};
 assert.deepEqual(await load(locator),result);
 await assert.rejects(load({...locator,record:{...locator.record,source_entries:{...source_entries,sinhala:source_entries.sinhala.slice(0,1)}}}),/does not match/);
 await assert.rejects(load({...locator,bjt_anchor:'kn-thag/0-15'}),/does not match/);
});
