import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {webcrypto} from 'node:crypto';
import {buildAtthaLocatorMap} from './attha-source.mjs';
import {createInlineReceiptLoader} from './inline-source.mjs';
import {inferPack,normalizeManifest} from './manifest.mjs';
const raw=new URL('../../data/raw/kn-snp-4.json',import.meta.url),processed=new URL('../../data/processed/verses.json',import.meta.url);
const file='kn-snp-4';
const url='https://raw.githubusercontent.com/pathnirvana/tipitaka.lk/0e53332d94648a5a9a57c2cf54fa3dfd22556486/public/static/text/'+file+'.json';
const pack={title:{en:'Aṭṭhakavagga',si:'මහා වර්ගය',pi:'මහාවග්ගො'},color:'#d2ac78',filename:file,ref_prefix:'snp4.',
 source:{url,sha256:'2dedb7ed00ee5969ac436a45df124475f7a33a7b221de5c7c8e5793761617f7e',reader:'snp-4',page_count:32,max_bytes:350000}};
const manifest=normalizeManifest({schema_version:2,build_id:'fixture',manifest:{collections:{'snp-4':pack}}});
test('native Aṭṭhakavagga routing does not claim Uragavagga or Cūḷavagga IDs',()=>{
 assert.equal(inferPack('snp4.11#s09',{snp:{},...manifest.collections}),'snp-4');
 assert.equal(inferPack('snp1.11#s05',{snp:{},...manifest.collections}),'snp');
 assert.throws(()=>normalizeManifest({schema_version:2,build_id:'fixture',manifest:{collections:{'snp-4':{...pack,ref_prefix:'snp2.'}}}}),/only the pinned/);
});
test('Aṭṭhakavagga browser replays exact source rows, rejects mismatched anchors and invented ranges',async t=>{
 let bytes;try{bytes=await readFile(raw)}catch(e){if(e.code==='ENOENT')return t.skip('Pinned source not fetched');throw e;}
 const map=buildAtthaLocatorMap(JSON.parse(bytes));
 assert.equal(map.size,210);
 const index=JSON.parse(await readFile(processed));
 for(const s of index.atthakavagga_snp.segments)assert.deepEqual(map.get(s.id),{sutta_ref:s.id,bjt_anchor:s.bjt_anchor,pali:s.pali,sinhala:s.sinhala});
 const ref='snp4.11#s09',pair=map.get(ref);
 const load=createInlineReceiptLoader({fetchSource:async actual=>{assert.equal(actual,url);return new Response(bytes)},digest:x=>webcrypto.subtle.digest('SHA-256',x)});
 assert.deepEqual(await load({manifest,sutta_ref:ref,bjt_anchor:'kn-snp-4/16-10'}),pair);
 await assert.rejects(load({manifest,sutta_ref:ref,bjt_anchor:'kn-snp-4/16-11'}),/does not match/);
 await assert.rejects(load({manifest,sutta_ref:ref,bjt_anchor:'kn-snp-4/16-10',record:{source_entries:{pali:[{page_idx:16,entry_idx:10}],sinhala:[{page_idx:16,entry_idx:10}]}}}),/Invalid Aṭṭhakavagga/);
});
