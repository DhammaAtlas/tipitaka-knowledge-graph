import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {webcrypto} from 'node:crypto';
import {buildParaLocatorMap} from './para-source.mjs';
import {normalizeManifest, inferPack} from './manifest.mjs';
import {createInlineReceiptLoader} from './inline-source.mjs';
const bytes=await readFile(new URL('../../data/raw/kn-snp-5.json',import.meta.url)).catch(e=>{if(e.code==='ENOENT')return null;throw e;});
const url='https://raw.githubusercontent.com/pathnirvana/tipitaka.lk/0e53332d94648a5a9a57c2cf54fa3dfd22556486/public/static/text/kn-snp-5.json';
const collection={title:{en:'Pārāyanavagga',si:'පාරායන වර්ගය',pi:'පාරායනවග්ගො'},color:'#e59b7a',filename:'kn-snp-5',ref_prefix:'snp5.',
 source:{url,sha256:'bdc7e71069a50ba3db73129b4b4fb596e9591890f6414f3aedcc1af7d107343d',reader:'snp-5',page_count:24,max_bytes:350000}};
const manifest=normalizeManifest({schema_version:2,build_id:'fixture',manifest:{collections:{'snp-5':collection}}});
test('Pārāyanavagga routes independently and replays every exact bilingual row', {skip:!bytes},async()=>{
 assert.equal(inferPack('snp5.19#s06',manifest.collections),'snp-5');
 const map=buildParaLocatorMap(JSON.parse(bytes));
 const {parayanavagga_snp:index}=JSON.parse(await readFile(new URL('../../data/processed/verses.json',import.meta.url)));
 assert.equal(map.size,171);
 for(const {id,bjt_anchor,bjt_anchor_end,source_entries,pali,sinhala} of index.segments){
  assert.deepEqual(map.get(id),{sutta_ref:id,bjt_anchor,pali,sinhala,...(source_entries?{source_entries,bjt_anchor_end}:{})});
 }
});
test('Pārāyanavagga will not silently shorten a three-Pāli-row receipt', {skip:!bytes},async()=>{
 const sutta_ref='snp5.1#s31',pair=buildParaLocatorMap(JSON.parse(bytes)).get(sutta_ref);
 const {source_entries,...result}=pair;
 const load=createInlineReceiptLoader({fetchSource:async u=>{assert.equal(u,url);return new Response(bytes)},digest:x=>webcrypto.subtle.digest('SHA-256',x)});
 const locator={manifest,sutta_ref,bjt_anchor:pair.bjt_anchor,record:{source_entries,bjt_anchor_end:pair.bjt_anchor_end}};
 assert.deepEqual(await load(locator),result);
 await assert.rejects(load({...locator,record:{source_entries,bjt_anchor_end:'kn-snp-5/2-9'}}),/does not match/);
 await assert.rejects(load({...locator,record:{...locator.record,source_entries:{...source_entries,pali:source_entries.pali.slice(0,2)}}}),/does not match/);
});
