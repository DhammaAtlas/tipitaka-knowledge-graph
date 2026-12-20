import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {createHash,webcrypto} from 'node:crypto';
import {buildSnpLocatorMap} from './snp-source.mjs';
import {normalizeManifest} from './manifest.mjs';
import {createInlineReceiptLoader} from './inline-source.mjs';

const SHA='29e8ad5afe66696a46cd281bd1f20840e0890d72439701745bb76f3b06c21d77';
const PIN='0e53332d94648a5a9a57c2cf54fa3dfd22556486';
const url='https://raw.githubusercontent.com/pathnirvana/tipitaka.lk/'+PIN+'/public/static/text/kn-snp.json';
const pack={
 title:{si:'සුත්තනිපාතය — උරගවග්ගය',pi:'Suttanipāta — Uragavagga',en:'Sutta Nipāta — Uragavagga'},
 color:'#627b98',source:{url,sha256:SHA,page_count:33,reader:'snp',max_bytes:350000}
};
const sourcePath=process.env.TIPITAKA_SNP_SOURCE??new URL('../../data/raw/kn-snp.json',import.meta.url);
const manifestFor=collection=>normalizeManifest({schema_version:2,build_id:'test',manifest:{collections:collection,journeys:[]}});
const manifest=manifestFor({snp:pack});

test('Sn adapter cannot be registered to a different collection, file, or page count',()=>{
 assert.throws(()=>manifestFor({sn:pack}),/only the pinned BJT Uragavagga/);
 assert.throws(()=>manifestFor({snp:{...pack,source:{...pack.source,url:url.replace('kn-snp','kn-iti')}}}),/only the pinned BJT Uragavagga/);
 assert.throws(()=>manifestFor({snp:{...pack,source:{...pack.source,page_count:35}}}),/only the pinned BJT Uragavagga/);
 assert.throws(()=>buildSnpLocatorMap({filename:'kn-snp',pages:[]}),/Invalid Sutta Nipāta Uragavagga/);
});

test('invalid Sn refs and native locators reject before any source request',async()=>{
 let fetches=0;
 const load=createInlineReceiptLoader({fetchSource:async()=>{fetches++;throw Error('must not fetch');}});
 const explicit=(ref,anchor)=>load({sutta_ref:ref,bjt_anchor:anchor,manifest});
 await assert.rejects(explicit('snp2.1#s01','kn-snp/0-6'),/Invalid Uragavagga citation/);
 await assert.rejects(explicit('snp1.13#s01','kn-snp/0-6'),/Invalid Uragavagga citation/);
 await assert.rejects(explicit('snp1.8','kn-snp/22-2'),/Invalid Uragavagga citation/);
 await assert.rejects(explicit('snp1.8#s08','kn-snp/33-2'),/Invalid citation receipt locator/);
 await assert.rejects(explicit('snp1.8#s08','kn-iti/22-2'),/Invalid citation receipt locator/);
 assert.equal(fetches,0);
});

test('actual pinned Sn Uragavagga: replay all 262 original aligned rows, exact first/mettā/last, reject cross-ref substitution and tampering',{skip:!existsSync(sourcePath)},async()=>{
 const bytes=readFileSync(sourcePath);
 assert.equal(createHash('sha256').update(bytes).digest('hex'),SHA);
 const source=JSON.parse(bytes);
 const map=buildSnpLocatorMap(source);
 assert.equal(map.size,262);
 assert.equal(new Set([...map.keys()].map(ref=>ref.split('#')[0])).size,12);
 const expected=[
   ['snp1.1#s01',0,6],['snp1.8#s01',21,2],['snp1.8#s08',22,2],['snp1.12#s15',32,6],
 ];
 for(const [ref,page,entry] of expected){
   assert.deepEqual(map.get(ref),{
     sutta_ref:ref,bjt_anchor:'kn-snp/'+page+'-'+entry,
     pali:source.pages[page].pali.entries[entry].text,sinhala:source.pages[page].sinh.entries[entry].text,
   });
 }
 const digest=data=>webcrypto.subtle.digest('SHA-256',data);
 let fetches=0;
 const buf=bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength);
 const load=createInlineReceiptLoader({digest,fetchSource:async requested=>{
   assert.equal(requested,url);fetches++;
   return {ok:true,arrayBuffer:async()=>buf};
 }});
 await Promise.all(expected.map(async([ref])=>{
   const row=map.get(ref);assert.deepEqual(await load({...row,manifest}),row);
 }));
 assert.equal(fetches,1);
 await assert.rejects(load({sutta_ref:'snp1.8#s08',bjt_anchor:'kn-snp/21-2',manifest}),/does not match/);
 await assert.rejects(load({sutta_ref:'snp1.8#s01',bjt_anchor:'kn-snp/22-2',manifest}),/does not match/);
 await assert.rejects(load({sutta_ref:'snp1.12#s16',bjt_anchor:'kn-snp/32-10',manifest}),/does not match/);
 const bad=buf.slice(0);new Uint8Array(bad)[0]^=1;
 const altered=createInlineReceiptLoader({digest,fetchSource:async()=>({ok:true,arrayBuffer:async()=>bad})});
 await assert.rejects(altered({sutta_ref:'snp1.8#s08',bjt_anchor:'kn-snp/22-2',manifest}),/integrity check failed/);

 // Ensure the replay independently rejects mismatched numbered gāthā even
 // when it is called on parsed input without the download SHA guard.
 const changed=JSON.parse(bytes);
 changed.pages[12].sinh.entries[1].text='83 '+changed.pages[12].sinh.entries[1].text;
 assert.throws(()=>buildSnpLocatorMap(changed),/verse numbers disagree/);
});
