import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {buildMndParamaMap} from './mnd-parama-source.mjs';import {createInlineReceiptLoader} from './inline-source.mjs';import {normalizeManifest} from './manifest.mjs';import {receiptLinks} from './reading-model.mjs';
const raw=readFileSync(new URL('../../data/raw/kn-mn.json',import.meta.url)),book=JSON.parse(raw);
function manifest(){const collections={};for(const id of ['mnd','mnd-2','mnd-3','mnd-4','mnd-5']){const v=JSON.parse(readFileSync(new URL('../../packs/'+id+'.json',import.meta.url)));collections[id]={...v,source:{...v.source,url:'https://raw.githubusercontent.com/pathnirvana/tipitaka.lk/0e53332d94648a5a9a57c2cf54fa3dfd22556486/public/static/text/kn-mn.json',reader:v.source_reader,page_count:v.page_count}};}return {schema_version:2,build_id:'mnd-parama-test',manifest:{collections}};}
test('Paramaṭṭhaka exact native row coverage and fail-closed boundaries',()=>{
 const m=buildMndParamaMap(book);assert.equal(m.size,40);assert.equal(m.get('mnd5.1#s01').bjt_anchor,'kn-mn/69-9');assert.equal(m.get('mnd5.8#s09').bjt_anchor,'kn-mn/79-0');
 for(const r of m.values()){const [p,i]=r.bjt_anchor.split('/')[1].split('-').map(Number);assert.equal(r.pali,book.pages[p].pali.entries[i].text);assert.equal(r.sinhala,book.pages[p].sinh.entries[i].text);assert.ok(!r.source_entries);}
 for(const [p,i,l,v] of [[69,6,'pali','bad heading'],[69,7,'pali','bad attribution'],[79,3,'sinh','bad closing'],[70,4,'sinh','false reprise'],[75,4,'pali','bad marker'],[77,0,'pali','5. 9.']]){const b=JSON.parse(raw);b.pages[p][l].entries[i].text=v;assert.throws(()=>buildMndParamaMap(b),/alignment/);}
});
test('Paramaṭṭhaka inline all 40 exact pairs and shared-source scope',async()=>{
 const m=normalizeManifest(manifest()),rs=buildMndParamaMap(book),load=createInlineReceiptLoader({fetchSource:async()=>new Response(raw)});
 for(const r of rs.values()){const record={collection:'mnd-5'};const got=await load({manifest:m,sutta_ref:r.sutta_ref,bjt_anchor:r.bjt_anchor,record});assert.equal(got.pali,r.pali);assert.equal(got.sinhala,r.sinhala);}
 const r=rs.get('mnd5.1#s01'),record={collection:'mnd-5'};assert.deepEqual(receiptLinks(r.sutta_ref,r.bjt_anchor,m,record),{pali:'https://tipitaka.lk/kn-mn/69-9/pali',sinhala:'https://tipitaka.lk/kn-mn/69-9/sinh'});
 await assert.rejects(load({manifest:m,sutta_ref:r.sutta_ref,bjt_anchor:'kn-mn/69-0',record}),/does not match/);
 await assert.rejects(load({manifest:m,sutta_ref:'mnd2.8#s16',bjt_anchor:'kn-mn/69-0',record}),/Invalid citation/);
});
