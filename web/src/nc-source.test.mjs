import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {buildNcMap} from './nc-source.mjs';import {createInlineReceiptLoader} from './inline-source.mjs';import {normalizeManifest} from './manifest.mjs';
const raw=readFileSync(new URL('../../data/raw/kn-nc.json',import.meta.url)),book=JSON.parse(raw);
test('opening recension exact paired and range locators',async()=>{
 const m=await buildNcMap(book);assert.equal(m.size,170);assert.equal(m.get('nc1.1#s01').bjt_anchor,'kn-nc/0-6');assert.equal(m.get('nc1.19#s16').bjt_anchor,'kn-nc/25-6');
 const r=m.get('nc1.19#s06');assert.equal(r.pali,[book.pages[24].pali.entries[0].text,book.pages[24].pali.entries[1].text].join('\n'));assert.equal(r.sinhala,book.pages[24].sinh.entries[0].text);assert.equal(r.bjt_anchor_end,'kn-nc/24-1');
 const bad=JSON.parse(raw);bad.pages[26].sinh.entries[0].text+='x';await assert.rejects(buildNcMap(bad),/alignment/);
});
test('browser inline loader uses exact native ranges and rejects false anchors',async()=>{
 const v=JSON.parse(readFileSync(new URL('../../packs/nc.json',import.meta.url)));
 const manifest=normalizeManifest({schema_version:2,build_id:'nc-test',manifest:{collections:{nc:{...v,source:{...v.source,url:'https://raw.githubusercontent.com/pathnirvana/tipitaka.lk/0e53332d94648a5a9a57c2cf54fa3dfd22556486/public/static/text/kn-nc.json',reader:v.source_reader,page_count:v.page_count}}}}});
 const load=createInlineReceiptLoader({fetchSource:async()=>new Response(raw)}),rs=await buildNcMap(book);
 for(const r of rs.values()){
  const record={collection:'nc',...(r.source_entries?{source_entries:r.source_entries,bjt_anchor_end:r.bjt_anchor_end}:{})};
  const got=await load({manifest,sutta_ref:r.sutta_ref,bjt_anchor:r.bjt_anchor,record});
  assert.equal(got.pali,r.pali);assert.equal(got.sinhala,r.sinhala);
 }
 const ref='nc1.19#s06';await assert.rejects(load({manifest,sutta_ref:ref,bjt_anchor:'kn-nc/24-0',record:{collection:'nc'}}),/does not match/);
});
