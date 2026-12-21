import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {webcrypto} from 'node:crypto';
import {buildBvOpeningMap} from './bv-source.mjs';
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
