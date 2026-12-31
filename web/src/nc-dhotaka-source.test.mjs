import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {buildNcDhotakaMap} from './nc-dhotaka-source.mjs';import {createInlineReceiptLoader} from './inline-source.mjs';import {normalizeManifest} from './manifest.mjs';import {editorialDisplay} from './reading-model.mjs';
const raw=readFileSync(new URL('../../data/raw/kn-nc-5.json',import.meta.url)),book=JSON.parse(raw);
test('Dhotaka exact 59 paired locators and rejection of chapter boundary mutation',async()=>{
 const m=await buildNcDhotakaMap(book);assert.equal(m.size,59);assert.equal(m.get('nc6.1#s01').bjt_anchor,'kn-nc-5/0-2');assert.equal(m.get('nc6.8#s06').bjt_anchor,'kn-nc-5/12-8');
 const bad=JSON.parse(raw);bad.pages[13].sinh.entries[0].text+='x';await assert.rejects(buildNcDhotakaMap(bad),/alignment/);
});
test('Dhotaka inline reproduces every Python bilingual pair and refuses wrong native anchor',async()=>{
 const collections={};for(const id of ['nc','nc-5']){const v=JSON.parse(readFileSync(new URL('../../packs/'+id+'.json',import.meta.url)));collections[id]={...v,source:{...v.source,url:'https://raw.githubusercontent.com/pathnirvana/tipitaka.lk/0e53332d94648a5a9a57c2cf54fa3dfd22556486/'+v.source.path,reader:v.source_reader,page_count:v.page_count}};}
 const manifest=normalizeManifest({schema_version:2,build_id:'nc-dhotaka-test',manifest:{collections}});
 const load=createInlineReceiptLoader({fetchSource:async()=>new Response(raw)}),rs=await buildNcDhotakaMap(book);
 const source=JSON.parse(readFileSync(new URL('../../data/processed/verses.json',import.meta.url))).culaniddesa_dhotaka.segments;
 for(const r of source){const got=await load({manifest,sutta_ref:r.id,bjt_anchor:r.bjt_anchor,record:{collection:'nc-5',...(r.source_entries?{source_entries:r.source_entries,bjt_anchor_end:r.bjt_anchor_end}:{})}});assert.equal(got.pali,r.pali);assert.equal(got.sinhala,r.sinhala);}
 await assert.rejects(load({manifest,sutta_ref:'nc6.1#s01',bjt_anchor:'kn-nc-5/0-3',record:{collection:'nc-5'}}),/does not match/);
});
test('Dhotaka editorial language invariant: twelve exact reviewed Sinhala explanations',()=>{
 const graph=JSON.parse(readFileSync(new URL('../../graph/verified_graph.json',import.meta.url)));
 const claims=graph.edges.filter(e=>e.sutta_ref.startsWith('nc6.')&&e.editorial_scope);
 assert.equal(claims.length,12);assert.ok(claims.every(e=>editorialDisplay(e,'si').visibleScope));
});
