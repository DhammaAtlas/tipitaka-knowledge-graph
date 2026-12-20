import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {webcrypto} from 'node:crypto';
import {buildMahaLocatorMap} from './maha-source.mjs';
import {createInlineReceiptLoader} from './inline-source.mjs';
import {inferPack,normalizeManifest} from './manifest.mjs';
const raw=new URL('../../data/raw/kn-snp-3.json',import.meta.url),processed=new URL('../../data/processed/verses.json',import.meta.url);
const file='kn-snp-3';
const url='https://raw.githubusercontent.com/pathnirvana/tipitaka.lk/0e53332d94648a5a9a57c2cf54fa3dfd22556486/public/static/text/'+file+'.json';
const pack={title:{en:'Mahāvagga',si:'මහා වර්ගය',pi:'මහාවග්ගො'},color:'#d2ac78',filename:file,ref_prefix:'snp3.',
 source:{url,sha256:'e69163f02c61805625282b9fd3efb9a7c83aed70ae93eee787f2c7ba5e64618c',reader:'snp-3',page_count:60,max_bytes:650000}};
const manifest=normalizeManifest({schema_version:2,build_id:'fixture',manifest:{collections:{'snp-3':pack}}});
test('native Mahāvagga routing does not claim Uragavagga or Cūḷavagga IDs',()=>{
 assert.equal(inferPack('snp3.11#s05',{snp:{},...manifest.collections}),'snp-3');
 assert.equal(inferPack('snp1.11#s05',{snp:{},...manifest.collections}),'snp');
 assert.throws(()=>normalizeManifest({schema_version:2,build_id:'fixture',manifest:{collections:{'snp-3':{...pack,ref_prefix:'snp2.'}}}}),/only the pinned/);
});
test('Mahāvagga browser replays exact source rows, rejects mismatched anchors and invented ranges',async t=>{
 let bytes;try{bytes=await readFile(raw)}catch(e){if(e.code==='ENOENT')return t.skip('Pinned source not fetched');throw e;}
 const map=buildMahaLocatorMap(JSON.parse(bytes));
 assert.equal(map.size,459);
 const index=JSON.parse(await readFile(processed));
 for(const s of index.mahavagga_snp.segments)assert.deepEqual(map.get(s.id),{sutta_ref:s.id,bjt_anchor:s.bjt_anchor,pali:s.pali,sinhala:s.sinhala});
 const ref='snp3.11#s05',pair=map.get(ref);
 const load=createInlineReceiptLoader({fetchSource:async actual=>{assert.equal(actual,url);return new Response(bytes)},digest:x=>webcrypto.subtle.digest('SHA-256',x)});
 assert.deepEqual(await load({manifest,sutta_ref:ref,bjt_anchor:'kn-snp-3/46-0'}),pair);
 await assert.rejects(load({manifest,sutta_ref:ref,bjt_anchor:'kn-snp-3/46-1'}),/does not match/);
 await assert.rejects(load({manifest,sutta_ref:ref,bjt_anchor:'kn-snp-3/46-0',record:{source_entries:{pali:[{page_idx:46,entry_idx:0}],sinhala:[{page_idx:46,entry_idx:0}]}}}),/Invalid Mahāvagga/);
});
