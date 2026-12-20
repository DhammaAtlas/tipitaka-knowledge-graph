import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {webcrypto} from 'node:crypto';
import {buildCulaLocatorMap} from './cula-source.mjs';
import {createInlineReceiptLoader} from './inline-source.mjs';
import {inferPack,normalizeManifest} from './manifest.mjs';

const source=new URL('../../data/raw/kn-snp-2.json',import.meta.url);
const file='kn-snp-2';
const url='https://raw.githubusercontent.com/pathnirvana/tipitaka.lk/0e53332d94648a5a9a57c2cf54fa3dfd22556486/public/static/text/'+file+'.json';
const sha256='66ca80e4f2fedc6126b11b7a099946ab37fb81ba26c45e36ed6019699883049f';
const pack={title:{en:'Sutta Nipāta · Cūḷavagga',si:'චූල වර්ගය',pi:'චුල්ලවග්ගො'},color:'#78d1a1',filename:file,ref_prefix:'snp2.',
 source:{url,sha256,reader:'snp-2',page_count:27,max_bytes:400000}};
const manifest=normalizeManifest({schema_version:2,build_id:'fixture',manifest:{collections:{'snp-2':pack}}});
test('every Cūḷavagga citation routes to its physical shard, never Uragavagga',()=>{
 assert.equal(inferPack('snp2.7#s23',{snp:{},...manifest.collections}),'snp-2');
 assert.equal(inferPack('snp1.7#s23',{snp:{},...manifest.collections}),'snp');
 assert.equal(inferPack('snp-2-vagga-02',manifest.collections),'snp-2');
 assert.throws(()=>normalizeManifest({schema_version:2,build_id:'fixture',manifest:{collections:{'snp-2':{...pack,ref_prefix:'snp1.'}}}}),/only the pinned/);
});
test('exact 2:1 bilingual Cūḷavagga receipt and hostile coordinate rejection',async t=>{
 let bytes;try{bytes=await readFile(source)}catch(e){if(e.code==='ENOENT')return t.skip('Pinned source not fetched');throw e;}
 const book=JSON.parse(bytes),map=buildCulaLocatorMap(book);
 assert.equal(map.size,205);
 const ref='snp2.7#s23',row=map.get(ref),{source_entries,...expected}=row;
 const record={collection:'snp-2',bjt_anchor:row.bjt_anchor,bjt_anchor_end:row.bjt_anchor_end,source_entries};
 const load=createInlineReceiptLoader({fetchSource:async actual=>{assert.equal(actual,url);return new Response(bytes);},digest:x=>webcrypto.subtle.digest('SHA-256',x)});
 assert.deepEqual(await load({manifest,record,sutta_ref:ref,bjt_anchor:row.bjt_anchor}),expected);
 assert.equal(row.pali,book.pages[11].pali.entries[8].text+'\n'+book.pages[11].pali.entries[9].text);
 assert.equal(row.sinhala,book.pages[11].sinh.entries[8].text);
 await assert.rejects(load({manifest,sutta_ref:ref,bjt_anchor:row.bjt_anchor,record:{...record,source_entries:{...source_entries,sinhala:[{page_idx:11,entry_idx:10}]}}}),/does not match/);
 await assert.rejects(load({manifest,sutta_ref:ref,bjt_anchor:row.bjt_anchor}),/does not match/);
});
