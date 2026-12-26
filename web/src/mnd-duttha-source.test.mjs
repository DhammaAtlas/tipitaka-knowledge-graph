import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {buildMndDutthaMap} from './mnd-duttha-source.mjs';import {createInlineReceiptLoader} from './inline-source.mjs';import {normalizeManifest} from './manifest.mjs';import {receiptLinks} from './reading-model.mjs';
const raw=readFileSync(new URL('../../data/raw/kn-mn.json',import.meta.url)),book=JSON.parse(raw);
function manifest(){const collections={};for(const id of ['mnd','mnd-2','mnd-3']){const v=JSON.parse(readFileSync(new URL('../../packs/'+id+'.json',import.meta.url)));collections[id]={...v,source:{...v.source,url:'https://raw.githubusercontent.com/pathnirvana/tipitaka.lk/0e53332d94648a5a9a57c2cf54fa3dfd22556486/public/static/text/kn-mn.json',reader:v.source_reader,page_count:v.page_count}};}return {schema_version:2,build_id:'mnd-duttha-test',manifest:{collections}};}
test('Duṭṭhaṭṭhaka exact native row coverage and fail-closed boundaries',()=>{
 const m=buildMndDutthaMap(book);assert.equal(m.size,45);assert.equal(m.get('mnd3.1#s01').bjt_anchor,'kn-mn/42-8');assert.equal(m.get('mnd3.8#s05').bjt_anchor,'kn-mn/56-2');
 for(const r of m.values()){const [p,i]=r.bjt_anchor.split('/')[1].split('-').map(Number);assert.equal(r.pali,book.pages[p].pali.entries[i].text);assert.equal(r.sinhala,book.pages[p].sinh.entries[i].text);assert.ok(!r.source_entries);}
 for(const [p,i,l,v] of [[42,5,'pali','bad heading'],[56,5,'sinh','bad closing'],[57,1,'sinh','wrong next'],[45,3,'sinh','false reprise'],[48,1,'pali','bad lemma'],[55,3,'pali','3. 9.']]){const b=JSON.parse(raw);b.pages[p][l].entries[i].text=v;assert.throws(()=>buildMndDutthaMap(b),/alignment/);}
});
test('Duṭṭhaṭṭhaka inline all 45 exact pairs and shared-source scope',async()=>{
 const m=normalizeManifest(manifest()),rs=buildMndDutthaMap(book),load=createInlineReceiptLoader({fetchSource:async()=>new Response(raw)});
 for(const r of rs.values()){const record={collection:'mnd-3'};const got=await load({manifest:m,sutta_ref:r.sutta_ref,bjt_anchor:r.bjt_anchor,record});assert.equal(got.pali,r.pali);assert.equal(got.sinhala,r.sinhala);}
 const r=rs.get('mnd3.1#s01'),record={collection:'mnd-3'};assert.deepEqual(receiptLinks(r.sutta_ref,r.bjt_anchor,m,record),{pali:'https://tipitaka.lk/kn-mn/42-8/pali',sinhala:'https://tipitaka.lk/kn-mn/42-8/sinh'});
 await assert.rejects(load({manifest:m,sutta_ref:r.sutta_ref,bjt_anchor:'kn-mn/42-0',record}),/does not match/);
 await assert.rejects(load({manifest:m,sutta_ref:'mnd2.8#s16',bjt_anchor:'kn-mn/42-0',record}),/Invalid citation/);
});
