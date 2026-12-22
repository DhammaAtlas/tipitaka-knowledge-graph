import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {webcrypto} from 'node:crypto';
import {buildBvClosingMap,buildBvTwentyTwoToTwentyFourMap,buildBvNineteenToTwentyOneMap,buildBvSixteenToEighteenMap,buildBvThirteenToFifteenMap,buildBvTenToTwelveMap,buildBvSevenToNineMap,buildBvOpeningMap,buildBvFirstThreeMap,buildBvFourToSixMap} from './bv-source.mjs';
import {normalizeManifest} from './manifest.mjs';
import {createInlineReceiptLoader} from './inline-source.mjs';

const raw=await readFile(new URL('../../data/raw/kn-bv.json',import.meta.url),'utf8').catch(()=>null);
const url='https://raw.githubusercontent.com/pathnirvana/tipitaka.lk/0e53332d94648a5a9a57c2cf54fa3dfd22556486/public/static/text/kn-bv.json';
const meta={titles:{en:'Buddhavaṃsa',si:'බුද්ධවංශය',pi:'බුද්ධවංසො'},canonical_book:'bv',color:'#daa520',
 source:{url,reader:'bv',sha256:'4031b4cb350c22f1a82d782b2fa4e6632e8adaeab3f56d4ed2791a24206960b9',page_count:123,max_bytes:1500000}};
const manifest=normalizeManifest({schema_version:2,build_id:'bv-test',manifest:{collections:{bv:meta}}});

test('Buddhavaṃsa checks every paired receipt from the exact publisher file, with one unsplit Sinhala range',{skip:!raw},async()=>{
 const b=JSON.parse(raw),m=buildBvOpeningMap(b);
 assert.equal(m.size,267);
 assert.equal(m.get('bv1#s01').bjt_anchor,'kn-bv/0-4');
 assert.equal(m.get('bv2#s187').bjt_anchor,'kn-bv/25-5');
 assert.equal(m.has('bv2#s05'),false);
 const range=m.get('bv2#s04');
 assert.equal(range.bjt_anchor_end,'kn-bv/9-5');
 assert.deepEqual(range.source_entries,{pali:[{page_idx:9,entry_idx:4},{page_idx:9,entry_idx:5}],sinhala:[{page_idx:9,entry_idx:4}]});
 let fetched=0;
 const load=createInlineReceiptLoader({digest:bytes=>webcrypto.subtle.digest('SHA-256',bytes),fetchSource:async u=>{
  assert.equal(u,url);fetched++;return new Response(raw);
 }});
 for(const {source_entries,...pair} of m.values()){
  const [page,i]=pair.bjt_anchor.split('/')[1].split('-').map(Number);
  assert.equal(pair.pali,(source_entries?b.pages[9].pali.entries.slice(4,6):[b.pages[page].pali.entries[i]]).map(r=>r.text).join('\n'));
  assert.equal(pair.sinhala,b.pages[page].sinh.entries[i].text);
  assert.deepEqual(await load({manifest,sutta_ref:pair.sutta_ref,bjt_anchor:pair.bjt_anchor,
   record:{collection:'bv',bjt_anchor_end:pair.bjt_anchor_end,source_entries}}),pair);
 }
 assert.equal(fetched,1);
 const locator={manifest,sutta_ref:range.sutta_ref,bjt_anchor:range.bjt_anchor,record:{collection:'bv',
  source_entries:{...range.source_entries,sinhala:[{page_idx:9,entry_idx:5}]},bjt_anchor_end:range.bjt_anchor_end}};
 await assert.rejects(load(locator),/pinned passage/);
});

test('Buddhavaṃsa refuses fabricated second translation and misnumbered verse',{skip:!raw},()=>{
 for(const corrupt of [b=>b.pages[9].sinh.entries[5].text='5. fabricated',b=>b.pages[0].pali.entries[4].text='2. wrong']){
  const b=JSON.parse(raw);corrupt(b);assert.throws(()=>buildBvOpeningMap(b),/Unexpected Buddhavaṃsa/);
 }
});

test('Buddhavaṃsa numbered chapters route the whole publisher range without a duplicate', {skip:!raw},async()=>{
 const book=JSON.parse(raw),map=buildBvFirstThreeMap(book);
 assert.equal(map.size,116);assert(!map.has('bv3.1#s24'));
 const next=normalizeManifest({schema_version:2,build_id:'bv-test-2',manifest:{collections:{bv:meta,
  'bv-1-3':{...meta,ref_prefix:'bv3.',source:{...meta.source,reader:'bv-1-3'}}}}});
 const load=createInlineReceiptLoader({digest:bytes=>webcrypto.subtle.digest('SHA-256',bytes),fetchSource:async()=>new Response(raw)});
 for(const {source_entries,...pair} of map.values()){
  const record={collection:'bv-1-3',bjt_anchor_end:pair.bjt_anchor_end,source_entries};
  assert.deepEqual(await load({manifest:next,sutta_ref:pair.sutta_ref,bjt_anchor:pair.bjt_anchor,record}),pair);
 }
 const pair=map.get('bv3.1#s23');
 await assert.rejects(load({manifest:next,sutta_ref:pair.sutta_ref,bjt_anchor:pair.bjt_anchor,
  record:{collection:'bv-1-3',bjt_anchor_end:'kn-bv/28-1'}}),/pinned passage/);
 book.pages[28].sinh.entries[1].text='24. fabricated';
 assert.throws(()=>buildBvFirstThreeMap(book),/Unexpected Buddhavaṃsa/);
});

test('Buddhavaṃsa 4–6 browser replays all 128 exact paired receipts', {skip:!raw},async()=>{
 const book=JSON.parse(raw),map=buildBvFourToSixMap(book);
 assert.equal(map.size,128);
 assert.equal(map.get('bv4.4#s01').bjt_anchor,'kn-bv/37-1');
 assert.equal(map.get('bv4.6#s41').bjt_anchor,'kn-bv/48-7');
 const manifest=normalizeManifest({schema_version:2,build_id:'bv46-test',manifest:{collections:{bv:meta,
   'bv-4-6':{...meta,ref_prefix:'bv4.',source:{...meta.source,reader:'bv-4-6'}}}}});
 const load=createInlineReceiptLoader({digest:bytes=>webcrypto.subtle.digest('SHA-256',bytes),fetchSource:async()=>new Response(raw)});
 for(const pair of map.values()){
   const [page,row]=pair.bjt_anchor.split('/')[1].split('-').map(Number);
   assert.equal(pair.pali,book.pages[page].pali.entries[row].text);
   assert.equal(pair.sinhala,book.pages[page].sinh.entries[row].text);
   assert.deepEqual(await load({manifest,sutta_ref:pair.sutta_ref,bjt_anchor:pair.bjt_anchor,record:{collection:'bv-4-6'}}),pair);
 }
 book.pages[44].sinh.entries[4].text='40. wrong number';
 assert.throws(()=>buildBvFourToSixMap(book),/Unexpected Buddhavaṃsa/);
});

test('Buddhavaṃsa 7–9 resolves all 127 native paired receipts without crossing into chapter 10', {skip:!raw},async()=>{
 const book=JSON.parse(raw),map=buildBvSevenToNineMap(book);
 assert.equal(map.size,127);
 assert.equal(map.get('bv7.7#s01').bjt_anchor,'kn-bv/49-1');
 assert.equal(map.get('bv7.9#s45').bjt_anchor,'kn-bv/59-11');
 const manifest=normalizeManifest({schema_version:2,build_id:'bv79-test',manifest:{collections:{bv:meta,
   'bv-7-9':{...meta,ref_prefix:'bv7.',source:{...meta.source,reader:'bv-7-9'}}}}});
 const load=createInlineReceiptLoader({digest:bytes=>webcrypto.subtle.digest('SHA-256',bytes),fetchSource:async()=>new Response(raw)});
 for(const pair of map.values()){
   const [page,row]=pair.bjt_anchor.split('/')[1].split('-').map(Number);
   assert.equal(pair.pali,book.pages[page].pali.entries[row].text);
   assert.equal(pair.sinhala,book.pages[page].sinh.entries[row].text);
   assert.deepEqual(await load({manifest,sutta_ref:pair.sutta_ref,bjt_anchor:pair.bjt_anchor,record:{collection:'bv-7-9'}}),pair);
 }
 book.pages[60].sinh.entries[0].text='9. Wrong boundary';
 assert.throws(()=>buildBvSevenToNineMap(book),/Unexpected Buddhavaṃsa/);
});

test('Buddhavaṃsa 10–12 resolves all 134 native paired receipts without crossing into chapter 13', {skip:!raw},async()=>{
 const book=JSON.parse(raw),map=buildBvTenToTwelveMap(book);
 assert.equal(map.size,134);
 assert.equal(map.get('bv10.10#s01').bjt_anchor,'kn-bv/60-1');
 assert.equal(map.get('bv10.12#s48').bjt_anchor,'kn-bv/71-12');
 const manifest=normalizeManifest({schema_version:2,build_id:'bv1012-test',manifest:{collections:{bv:meta,
   'bv-10-12':{...meta,ref_prefix:'bv10.',source:{...meta.source,reader:'bv-10-12'}}}}});
 const load=createInlineReceiptLoader({digest:bytes=>webcrypto.subtle.digest('SHA-256',bytes),fetchSource:async()=>new Response(raw)});
 for(const pair of map.values()){
   const [page,row]=pair.bjt_anchor.split('/')[1].split('-').map(Number);
   assert.equal(pair.pali,book.pages[page].pali.entries[row].text);
   assert.equal(pair.sinhala,book.pages[page].sinh.entries[row].text);
   assert.deepEqual(await load({manifest,sutta_ref:pair.sutta_ref,bjt_anchor:pair.bjt_anchor,record:{collection:'bv-10-12'}}),pair);
 }
 book.pages[72].sinh.entries[0].text='12. Wrong boundary';
 assert.throws(()=>buildBvTenToTwelveMap(book),/Unexpected Buddhavaṃsa/);
});

test('Buddhavaṃsa 13–15 resolves all 114 native paired receipts without crossing into chapter 16', {skip:!raw},async()=>{
 const book=JSON.parse(raw),map=buildBvThirteenToFifteenMap(book);
 assert.equal(map.size,114);
 assert.equal(map.get('bv13.13#s01').bjt_anchor,'kn-bv/72-1');
 assert.equal(map.get('bv13.15#s37').bjt_anchor,'kn-bv/80-11');
 const manifest=normalizeManifest({schema_version:2,build_id:'bv1315-test',manifest:{collections:{bv:meta,
   'bv-13-15':{...meta,ref_prefix:'bv13.',source:{...meta.source,reader:'bv-13-15'}}}}});
 const load=createInlineReceiptLoader({digest:bytes=>webcrypto.subtle.digest('SHA-256',bytes),fetchSource:async()=>new Response(raw)});
 for(const pair of map.values()){
   const [page,row]=pair.bjt_anchor.split('/')[1].split('-').map(Number);
   assert.equal(pair.pali,book.pages[page].pali.entries[row].text);
   assert.equal(pair.sinhala,book.pages[page].sinh.entries[row].text);
   assert.deepEqual(await load({manifest,sutta_ref:pair.sutta_ref,bjt_anchor:pair.bjt_anchor,record:{collection:'bv-13-15'}}),pair);
 }
 book.pages[81].sinh.entries[0].text='15. Wrong boundary';
 assert.throws(()=>buildBvThirteenToFifteenMap(book),/Unexpected Buddhavaṃsa/);
});

test('Buddhavaṃsa 16–18 retains the native 2:1 Tissa range in both graph and browser', {skip:!raw},async()=>{
 const book=JSON.parse(raw),map=buildBvSixteenToEighteenMap(book);
 assert.equal(map.size,112);
 assert(!map.has('bv16.17#s02'));
 const manifest=normalizeManifest({schema_version:2,build_id:'bv1618-test',manifest:{collections:{bv:meta,
   'bv-16-18':{...meta,ref_prefix:'bv16.',source:{...meta.source,reader:'bv-16-18'}}}}});
 const load=createInlineReceiptLoader({digest:bytes=>webcrypto.subtle.digest('SHA-256',bytes),fetchSource:async()=>new Response(raw)});
 for(const pair of map.values()){
  const [page,row]=pair.bjt_anchor.split('/')[1].split('-').map(Number);
  const [pali,si]=['pali','sinh'].map(k=>book.pages[page][k].entries);
  assert.equal(pair.pali,pair.bjt_anchor_end?[pali[row].text,pali[row+1].text].join('\n'):pali[row].text);
  assert.equal(pair.sinhala,si[row].text);
  const opts={manifest,sutta_ref:pair.sutta_ref,bjt_anchor:pair.bjt_anchor,record:{collection:'bv-16-18',
   ...(pair.bjt_anchor_end?{source_entries:pair.source_entries,bjt_anchor_end:pair.bjt_anchor_end}:{})}};
  const {source_entries,...visible}=pair;
  assert.deepEqual(await load(opts),visible);
  if(source_entries)assert.deepEqual(source_entries,{pali:[{page_idx:84,entry_idx:1},{page_idx:84,entry_idx:2}],sinhala:[{page_idx:84,entry_idx:1}]});
 }
 const range=map.get('bv16.17#s01');
 assert.equal(range.bjt_anchor_end,'kn-bv/84-2');
 assert.equal(map.get('bv16.18#s37').bjt_anchor,'kn-bv/90-12');
 book.pages[84].sinh.entries[2].text='Unexpected continuation';
 assert.throws(()=>buildBvSixteenToEighteenMap(book),/Unexpected Buddhavaṃsa/);
});

test('Buddhavaṃsa 19–21 replays every exact pair and excludes Kakusandha', {skip:!raw},async()=>{
 const book=JSON.parse(raw),map=buildBvNineteenToTwentyOneMap(book);
 assert.equal(map.size,123);
 assert.equal(map.get('bv19.19#s01').bjt_anchor,'kn-bv/91-1');
 assert.equal(map.get('bv19.21#s42').bjt_anchor,'kn-bv/102-9');
 assert(!map.has('bv19.22#s01'));
 const manifest=normalizeManifest({schema_version:2,build_id:'bv1921-test',manifest:{collections:{bv:meta,
   'bv-19-21':{...meta,ref_prefix:'bv19.',source:{...meta.source,reader:'bv-19-21'}}}}});
 const load=createInlineReceiptLoader({digest:bytes=>webcrypto.subtle.digest('SHA-256',bytes),fetchSource:async()=>new Response(raw)});
 for(const r of map.values()){
  const [p,i]=r.bjt_anchor.split('/')[1].split('-').map(Number);
  assert.equal(r.pali,book.pages[p].pali.entries[i].text);
  assert.equal(r.sinhala,book.pages[p].sinh.entries[i].text);
  assert.deepEqual(await load({manifest,sutta_ref:r.sutta_ref,bjt_anchor:r.bjt_anchor,record:{collection:'bv-19-21'}}),r);
 }
 book.pages[99].sinh.entries[1].text='2. Wrong verse number';
 assert.throws(()=>buildBvNineteenToTwentyOneMap(book),/Unexpected Buddhavaṃsa/);
});

test('Buddhavaṃsa 22–24 replays 131 exact pairs and excludes Gotama', {skip:!raw},async()=>{
 const book=JSON.parse(raw),map=buildBvTwentyTwoToTwentyFourMap(book);
 assert.equal(map.size,131);
 assert.equal(map.get('bv22.22#s01').bjt_anchor,'kn-bv/103-1');
 assert.equal(map.get('bv22.24#s51').bjt_anchor,'kn-bv/115-4');
 assert(!map.has('bv22.25#s01'));
 const manifest=normalizeManifest({schema_version:2,build_id:'bv2224-test',manifest:{collections:{bv:meta,
   'bv-22-24':{...meta,ref_prefix:'bv22.',source:{...meta.source,reader:'bv-22-24'}}}}});
 const load=createInlineReceiptLoader({digest:bytes=>webcrypto.subtle.digest('SHA-256',bytes),fetchSource:async()=>new Response(raw)});
 for(const r of map.values()){
  const [p,i]=r.bjt_anchor.split('/')[1].split('-').map(Number);
  assert.equal(r.pali,book.pages[p].pali.entries[i].text);
  assert.equal(r.sinhala,book.pages[p].sinh.entries[i].text);
  assert.deepEqual(await load({manifest,sutta_ref:r.sutta_ref,bjt_anchor:r.bjt_anchor,record:{collection:'bv-22-24'}}),r);
 }
 book.pages[116].pali.entries[0].text='26. Incorrect next chapter';
 assert.throws(()=>buildBvTwentyTwoToTwentyFourMap(book),/Unexpected Buddhavaṃsa/);
});

test('Buddhavaṃsa closing reproduces all 55 exact pairs but never quotes the colophon as a verse',{skip:!raw},async()=>{
 const book=JSON.parse(raw),map=buildBvClosingMap(book);
 assert.equal(map.size,55);
 assert.equal(map.get('bv25.25#s01').bjt_anchor,'kn-bv/116-1');
 assert.equal(map.get('bv25.27#s13').bjt_anchor,'kn-bv/122-3');
 assert(!map.has('bv25.27#s14'));
 const manifest=normalizeManifest({schema_version:2,build_id:'bv-closing-test',manifest:{collections:{bv:meta,
   'bv-closing':{...meta,ref_prefix:'bv25.',source:{...meta.source,reader:'bv-closing'}}}}});
 const load=createInlineReceiptLoader({digest:bytes=>webcrypto.subtle.digest('SHA-256',bytes),fetchSource:async()=>new Response(raw)});
 for(const r of map.values()){
  const [p,i]=r.bjt_anchor.split('/')[1].split('-').map(Number);
  assert.equal(r.pali,book.pages[p].pali.entries[i].text);
  assert.equal(r.sinhala,book.pages[p].sinh.entries[i].text);
  assert.deepEqual(await load({manifest,sutta_ref:r.sutta_ref,bjt_anchor:r.bjt_anchor,record:{collection:'bv-closing'}}),r);
 }
 book.pages[122].pali.entries[5].text='Different book colophon';
 assert.throws(()=>buildBvClosingMap(book),/Unexpected Buddhavaṃsa/);
});
