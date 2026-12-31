import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {buildNcMettaguMap} from './nc-mettagu-source.mjs';import {createInlineReceiptLoader} from './inline-source.mjs';import {normalizeManifest} from './manifest.mjs';import {editorialDisplay} from './reading-model.mjs';
const raw=readFileSync(new URL('../../data/raw/kn-nc.json',import.meta.url)),book=JSON.parse(raw);
test('Mettagu exact 123 paired locators and rejection of chapter boundary mutation',async()=>{
 const m=await buildNcMettaguMap(book);assert.equal(m.size,123);assert.equal(m.get('nc5.1#s01').bjt_anchor,'kn-nc/66-2');assert.equal(m.get('nc5.12#s08').bjt_anchor,'kn-nc/95-3');
 const bad=JSON.parse(raw);bad.pages[95].sinh.entries[4].text+='x';await assert.rejects(buildNcMettaguMap(bad),/alignment/);
});
test('Mettagu inline reproduces every Python bilingual pair and refuses wrong native anchor',async()=>{
 const collections={};for(const id of ['nc','nc-4']){const v=JSON.parse(readFileSync(new URL('../../packs/'+id+'.json',import.meta.url)));collections[id]={...v,source:{...v.source,url:'https://raw.githubusercontent.com/pathnirvana/tipitaka.lk/0e53332d94648a5a9a57c2cf54fa3dfd22556486/public/static/text/kn-nc.json',reader:v.source_reader,page_count:v.page_count}};}
 const manifest=normalizeManifest({schema_version:2,build_id:'nc-mettagu-test',manifest:{collections}});
 const load=createInlineReceiptLoader({fetchSource:async()=>new Response(raw)}),rs=await buildNcMettaguMap(book);
 const source=JSON.parse(readFileSync(new URL('../../data/processed/verses.json',import.meta.url))).culaniddesa_mettagu.segments;
 for(const r of source){const got=await load({manifest,sutta_ref:r.id,bjt_anchor:r.bjt_anchor,record:{collection:'nc-4',...(r.source_entries?{source_entries:r.source_entries,bjt_anchor_end:r.bjt_anchor_end}:{})}});assert.equal(got.pali,r.pali);assert.equal(got.sinhala,r.sinhala);}
 await assert.rejects(load({manifest,sutta_ref:'nc5.1#s01',bjt_anchor:'kn-nc/66-3',record:{collection:'nc-4'}}),/does not match/);
});
test('Mettagu editorial language invariant: twelve exact reviewed Sinhala explanations',()=>{
 const graph=JSON.parse(readFileSync(new URL('../../graph/verified_graph.json',import.meta.url)));
 const claims=graph.edges.filter(e=>e.sutta_ref.startsWith('nc5.')&&e.editorial_scope);
 assert.equal(claims.length,12);assert.ok(claims.every(e=>editorialDisplay(e,'si').visibleScope));
});
