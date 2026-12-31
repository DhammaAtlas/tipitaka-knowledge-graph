import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {buildNcParayanaBatchMap,parayanaBatchReaders} from './nc-parayana-batch-source.mjs';import {createInlineReceiptLoader} from './inline-source.mjs';import {normalizeManifest} from './manifest.mjs';import {editorialDisplay} from './reading-model.mjs';
const raw=readFileSync(new URL('../../data/raw/kn-nc-5.json',import.meta.url)),book=JSON.parse(raw);
const keys=['culaniddesa_upasiva','culaniddesa_nanda','culaniddesa_hemaka','culaniddesa_todeyya'],total=[47,58,24,22],bounds=[24,36,42,47];
test('All four source windows exact, boundary mutation fails closed',async()=>{
 for(let i=0;i<4;i++){const id=parayanaBatchReaders[i],m=await buildNcParayanaBatchMap(book,id);assert.equal(m.size,total[i]);const bad=JSON.parse(raw);bad.pages[bounds[i]].sinh.entries[0].text+='x';await assert.rejects(buildNcParayanaBatchMap(bad,id),/alignment/);}
 const n=await buildNcParayanaBatchMap(book,'nc-7');const r=n.get('nc8.5#s01');assert.equal(r.source_entries.pali.length,2);assert.equal(r.source_entries.sinhala.length,1);assert.equal(r.bjt_anchor_end,'kn-nc-5/30-2');
});
test('All 151 inline receipts reproduce exact Python index; bad ranges refused',async()=>{
 const collections={};for(const id of ['nc',...parayanaBatchReaders]){const v=JSON.parse(readFileSync(new URL('../../packs/'+id+'.json',import.meta.url)));collections[id]={...v,source:{...v.source,url:'https://raw.githubusercontent.com/pathnirvana/tipitaka.lk/0e53332d94648a5a9a57c2cf54fa3dfd22556486/'+v.source.path,reader:v.source_reader,page_count:v.page_count}};}
 const manifest=normalizeManifest({schema_version:2,build_id:'nc-batch-test',manifest:{collections}}),load=createInlineReceiptLoader({fetchSource:async()=>new Response(raw)}),source=JSON.parse(readFileSync(new URL('../../data/processed/verses.json',import.meta.url)));
 for(let i=0;i<4;i++){const id=parayanaBatchReaders[i],rs=source[keys[i]].segments;assert.equal(rs.length,total[i]);for(const r of rs){const record={collection:id,...(r.source_entries?{source_entries:r.source_entries,bjt_anchor_end:r.bjt_anchor_end}:{})};const got=await load({manifest,sutta_ref:r.id,bjt_anchor:r.bjt_anchor,record});assert.equal(got.pali,r.pali);assert.equal(got.sinhala,r.sinhala);}}
 const r=source.culaniddesa_nanda.segments.find(x=>x.id==='nc8.5#s01');await assert.rejects(load({manifest,sutta_ref:r.id,bjt_anchor:r.bjt_anchor,record:{collection:'nc-7'}}),/does not match/);
 const record={collection:'nc-7',source_entries:{...r.source_entries,sinhala:r.source_entries.pali},bjt_anchor_end:r.bjt_anchor_end};await assert.rejects(load({manifest,sutta_ref:r.id,bjt_anchor:r.bjt_anchor,record}),/does not match/);
});
test('All reviewed new scopes have localized Sinhala and separately disclosed original Pāli-mode note',()=>{
 const g=JSON.parse(readFileSync(new URL('../../graph/verified_graph.json',import.meta.url)));const claims=g.edges.filter(e=>/^nc(?:7|8|9|10)\./.test(e.sutta_ref)&&e.editorial_scope);
 assert.equal(claims.length,38);for(const e of claims){const si=editorialDisplay(e,'si'),en=editorialDisplay(e,'en'),pi=editorialDisplay(e,'pi');assert.ok(si.visibleScope);assert.match(si.visibleScope,/[\u0d80-\u0dff]/u);assert.equal(en.visibleScope,e.editorial_scope);assert.equal(pi.originalScope,e.editorial_scope);assert.equal(si.visibleConditions.length,e.editorial_conditions.length)}
});
