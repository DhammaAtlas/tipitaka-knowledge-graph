import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {buildNcParayanaBatchMap} from './nc-parayana-batch-source.mjs';import {createInlineReceiptLoader} from './inline-source.mjs';import {normalizeManifest} from './manifest.mjs';import {editorialDisplay} from './reading-model.mjs';
const raw=readFileSync(new URL('../../data/raw/kn-nc-5.json',import.meta.url)),book=JSON.parse(raw);
const ids=['nc-14','nc-15','nc-16'],keys=['culaniddesa_posala','culaniddesa_mogharaja','culaniddesa_pingiya'],totals=[32,53,27],bounds=[86,102,109];
test('Three exact native windows preserve all 112 receipts including the three explicit Mogharāja ranges',async()=>{
 const collections={};for(const id of ['nc',...ids]){const v=JSON.parse(readFileSync(new URL('../../packs/'+id+'.json',import.meta.url)));collections[id]={...v,source:{...v.source,url:'https://raw.githubusercontent.com/pathnirvana/tipitaka.lk/0e53332d94648a5a9a57c2cf54fa3dfd22556486/'+v.source.path,reader:v.source_reader,page_count:v.page_count}};}
 const manifest=normalizeManifest({schema_version:2,build_id:'nc-third-batch-test',manifest:{collections}}),load=createInlineReceiptLoader({fetchSource:async()=>new Response(raw)}),source=JSON.parse(readFileSync(new URL('../../data/processed/verses.json',import.meta.url)));
 for(let i=0;i<3;i++){const id=ids[i],rs=source[keys[i]].segments,m=await buildNcParayanaBatchMap(book,id);assert.equal(m.size,totals[i]);const bad=JSON.parse(raw);bad.pages[bounds[i]].sinh.entries[0].text+='x';await assert.rejects(buildNcParayanaBatchMap(bad,id),/alignment/);
  for(const r of rs){const record={collection:id,...(r.source_entries?{source_entries:r.source_entries,bjt_anchor_end:r.bjt_anchor_end}:{})};const got=await load({manifest,sutta_ref:r.id,bjt_anchor:r.bjt_anchor,record});assert.equal(got.pali,r.pali);assert.equal(got.sinhala,r.sinhala);if(r.source_entries){assert.equal(got.bjt_anchor_end,r.bjt_anchor_end);const bad=structuredClone(record);bad.source_entries.pali[0].entry_idx++;await assert.rejects(load({manifest,sutta_ref:r.id,bjt_anchor:r.bjt_anchor,record:bad}));}}
 }
});
test('All 33 reviewed scopes are available in English, Sinhala and disclosed original in Pali mode',()=>{
 const g=JSON.parse(readFileSync(new URL('../../graph/verified_graph.json',import.meta.url)));const claims=g.edges.filter(e=>/^nc(?:15|16|17)\./.test(e.sutta_ref)&&e.editorial_scope);assert.equal(claims.length,33);for(const e of claims){const si=editorialDisplay(e,'si'),en=editorialDisplay(e,'en'),pi=editorialDisplay(e,'pi');assert.match(si.visibleScope,/[\u0d80-\u0dff]/u);assert.equal(en.visibleScope,e.editorial_scope);assert.equal(pi.originalScope,e.editorial_scope);assert.equal(si.visibleConditions.length,e.editorial_conditions.length)}
});
