import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {buildNcParayanaBatchMap} from './nc-parayana-batch-source.mjs';import {createInlineReceiptLoader} from './inline-source.mjs';import {normalizeManifest} from './manifest.mjs';import {editorialDisplay} from './reading-model.mjs';
const raw=readFileSync(new URL('../../data/raw/kn-nc-5.json',import.meta.url)),book=JSON.parse(raw);
const ids=['nc-10','nc-11','nc-12','nc-13'],keys=['culaniddesa_kappa','culaniddesa_jatukanni','culaniddesa_bhadravudha','culaniddesa_udaya'],totals=[27,30,23,50],bounds=[54,61,67,77];
test('Four extra native windows preserve all 130 exact receipts and boundary witnesses',async()=>{
 for(let i=0;i<4;i++){const m=await buildNcParayanaBatchMap(book,ids[i]);assert.equal(m.size,totals[i]);const bad=JSON.parse(raw);bad.pages[bounds[i]].sinh.entries[0].text+='x';await assert.rejects(buildNcParayanaBatchMap(bad,ids[i]),/alignment/);}
 const collections={};for(const id of ['nc',...ids]){const v=JSON.parse(readFileSync(new URL('../../packs/'+id+'.json',import.meta.url)));collections[id]={...v,source:{...v.source,url:'https://raw.githubusercontent.com/pathnirvana/tipitaka.lk/0e53332d94648a5a9a57c2cf54fa3dfd22556486/'+v.source.path,reader:v.source_reader,page_count:v.page_count}};}
 const manifest=normalizeManifest({schema_version:2,build_id:'nc-second-batch-test',manifest:{collections}}),load=createInlineReceiptLoader({fetchSource:async()=>new Response(raw)}),source=JSON.parse(readFileSync(new URL('../../data/processed/verses.json',import.meta.url)));
 for(let i=0;i<4;i++){const id=ids[i],rs=source[keys[i]].segments;assert.equal(rs.length,totals[i]);for(const r of rs){const got=await load({manifest,sutta_ref:r.id,bjt_anchor:r.bjt_anchor,record:{collection:id}});assert.equal(got.pali,r.pali);assert.equal(got.sinhala,r.sinhala);}}
});
test('All 49 new reviewed scopes are available in English, Sinhala and disclosed original in Pali mode',()=>{
 const g=JSON.parse(readFileSync(new URL('../../graph/verified_graph.json',import.meta.url)));const claims=g.edges.filter(e=>/^nc(?:11|12|13|14)\./.test(e.sutta_ref)&&e.editorial_scope);
 assert.equal(claims.length,49);for(const e of claims){const si=editorialDisplay(e,'si'),en=editorialDisplay(e,'en'),pi=editorialDisplay(e,'pi');assert.ok(si.visibleScope);assert.match(si.visibleScope,/[\u0d80-\u0dff]/u);assert.equal(en.visibleScope,e.editorial_scope);assert.equal(pi.originalScope,e.editorial_scope);assert.equal(si.visibleConditions.length,e.editorial_conditions.length)}
});
