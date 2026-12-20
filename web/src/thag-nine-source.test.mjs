import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {webcrypto} from 'node:crypto';
import {buildThagNineLocatorMap} from './thag-nine-source.mjs';
import {normalizeManifest,inferPack} from './manifest.mjs';
import {createInlineReceiptLoader} from './inline-source.mjs';

const bytes=await readFile(new URL('../../data/raw/kn-thag.json',import.meta.url)).catch(e=>{if(e.code==='ENOENT')return null;throw e;});
const pack=JSON.parse(await readFile(new URL('../../packs/thag-9.json',import.meta.url)));
const url='https://raw.githubusercontent.com/pathnirvana/tipitaka.lk/0e53332d94408a5a9a57c2cf54fa3dfd22554086/'+pack.source.path;
const original=JSON.parse(await readFile(new URL('../../packs/thag.json',import.meta.url)));
const manifest=normalizeManifest({schema_version:2,build_id:'fixture',manifest:{collections:{thag:{...original,source:{...original.source,url}},'thag-9':{...pack,source:{...pack.source,url}}}}});
test('Theragāthā JS locator reproduces all 10 Python-aligned receipts', {skip:!bytes},async()=>{
 const map=buildThagNineLocatorMap(JSON.parse(bytes));
 const {theragatha_nine:index}=JSON.parse(await readFile(new URL('../../data/processed/verses.json',import.meta.url)));
 assert.equal(map.size,10);
 assert.equal(inferPack('thag9.1#s10',manifest.collections),'thag-9');
 for(const {id,bjt_anchor,bjt_anchor_end,source_entries,pali,sinhala} of index.segments){
  assert.deepEqual(map.get(id),{sutta_ref:id,bjt_anchor,pali,sinhala,...(source_entries?{source_entries,bjt_anchor_end}:{})});
 }
});
test('Navakanipāta receipt refuses substitution from the same pinned source', {skip:!bytes},async()=>{
 const sutta_ref='thag9.1#s01',pair=buildThagNineLocatorMap(JSON.parse(bytes)).get(sutta_ref);
 const load=createInlineReceiptLoader({fetchSource:async u=>{assert.equal(u,url);return new Response(bytes)},digest:x=>webcrypto.subtle.digest('SHA-256',x)});
 const locator={manifest,sutta_ref,bjt_anchor:pair.bjt_anchor,record:{}};
 assert.deepEqual(await load(locator),pair);
 await assert.rejects(load({...locator,bjt_anchor:'kn-thag/73-3'}),/does not match/);
});
