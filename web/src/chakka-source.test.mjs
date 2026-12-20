import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {webcrypto} from 'node:crypto';
import {buildChakkaLocatorMap} from './chakka-source.mjs';
import {normalizeManifest,inferPack} from './manifest.mjs';
import {createInlineReceiptLoader} from './inline-source.mjs';

const bytes=await readFile(new URL('../../data/raw/kn-thag.json',import.meta.url)).catch(e=>{if(e.code==='ENOENT')return null;throw e;});
const pack=JSON.parse(await readFile(new URL('../../packs/thag-6.json',import.meta.url)));
const url='https://raw.githubusercontent.com/pathnirvana/tipitaka.lk/0e53332d94988a5a9a57c2cf54fa3dfd22559886/'+pack.source.path;
const original=JSON.parse(await readFile(new URL('../../packs/thag.json',import.meta.url)));
const manifest=normalizeManifest({schema_version:2,build_id:'fixture',manifest:{collections:{thag:{...original,source:{...original.source,url}},'thag-6':{...pack,source:{...pack.source,url}}}}});
test('Theragāthā JS locator reproduces all 98 Python-aligned receipts', {skip:!bytes},async()=>{
 const map=buildChakkaLocatorMap(JSON.parse(bytes));
 const {theragatha_six:index}=JSON.parse(await readFile(new URL('../../data/processed/verses.json',import.meta.url)));
 assert.equal(map.size,98);
 assert.equal(inferPack('thag6.14#s01',manifest.collections),'thag-6');
 for(const {id,bjt_anchor,bjt_anchor_end,source_entries,pali,sinhala} of index.segments){
  assert.deepEqual(map.get(id),{sutta_ref:id,bjt_anchor,pali,sinhala,...(source_entries?{source_entries,bjt_anchor_end}:{})});
 }
});
test('Chakkanipāta receipt refuses substitution from the same pinned source', {skip:!bytes},async()=>{
 const sutta_ref='thag6.1#s01',pair=buildChakkaLocatorMap(JSON.parse(bytes)).get(sutta_ref);
 const load=createInlineReceiptLoader({fetchSource:async u=>{assert.equal(u,url);return new Response(bytes)},digest:x=>webcrypto.subtle.digest('SHA-256',x)});
 const locator={manifest,sutta_ref,bjt_anchor:pair.bjt_anchor,record:{}};
 assert.deepEqual(await load(locator),pair);
 await assert.rejects(load({...locator,bjt_anchor:'kn-thag/58-3'}),/does not match/);
});
