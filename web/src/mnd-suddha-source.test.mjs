import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {buildMndSuddhaMap} from './mnd-suddha-source.mjs';import {createInlineReceiptLoader} from './inline-source.mjs';import {normalizeManifest} from './manifest.mjs';import {receiptLinks} from './reading-model.mjs';
const raw=readFileSync(new URL('../../data/raw/kn-mn.json',import.meta.url)),book=JSON.parse(raw);
function manifest(){const collections={};for(const id of ['mnd','mnd-2','mnd-3','mnd-4']){const v=JSON.parse(readFileSync(new URL('../../packs/'+id+'.json',import.meta.url)));collections[id]={...v,source:{...v.source,url:'https://raw.githubusercontent.com/pathnirvana/tipitaka.lk/0e53332d94648a5a9a57c2cf54fa3dfd22556486/public/static/text/kn-mn.json',reader:v.source_reader,page_count:v.page_count}};}return {schema_version:2,build_id:'mnd-suddha-test',manifest:{collections}};}
test('Suddhaṭṭhaka exact native row coverage and fail-closed boundaries',()=>{
 const m=buildMndSuddhaMap(book);assert.equal(m.size,59);assert.equal(m.get('mnd4.1#s01').bjt_anchor,'kn-mn/57-4');assert.equal(m.get('mnd4.8#s04').bjt_anchor,'kn-mn/69-1');
 for(const r of m.values()){const [p,i]=r.bjt_anchor.split('/')[1].split('-').map(Number);assert.equal(r.pali,book.pages[p].pali.entries[i].text);assert.equal(r.sinhala,book.pages[p].sinh.entries[i].text);assert.ok(!r.source_entries);}
 for(const [p,i,l,v] of [[57,1,'pali','bad heading'],[69,4,'sinh','bad closing'],[69,6,'sinh','wrong next'],[61,5,'sinh','false reprise'],[68,1,'pali','bad marker'],[68,3,'pali','4. 9.']]){const b=JSON.parse(raw);b.pages[p][l].entries[i].text=v;assert.throws(()=>buildMndSuddhaMap(b),/alignment/);}
});
test('Suddhaṭṭhaka inline all 59 exact pairs and shared-source scope',async()=>{
 const m=normalizeManifest(manifest()),rs=buildMndSuddhaMap(book),load=createInlineReceiptLoader({fetchSource:async()=>new Response(raw)});
 for(const r of rs.values()){const record={collection:'mnd-4'};const got=await load({manifest:m,sutta_ref:r.sutta_ref,bjt_anchor:r.bjt_anchor,record});assert.equal(got.pali,r.pali);assert.equal(got.sinhala,r.sinhala);}
 const r=rs.get('mnd4.1#s01'),record={collection:'mnd-4'};assert.deepEqual(receiptLinks(r.sutta_ref,r.bjt_anchor,m,record),{pali:'https://tipitaka.lk/kn-mn/57-4/pali',sinhala:'https://tipitaka.lk/kn-mn/57-4/sinh'});
 await assert.rejects(load({manifest:m,sutta_ref:r.sutta_ref,bjt_anchor:'kn-mn/57-0',record}),/does not match/);
 await assert.rejects(load({manifest:m,sutta_ref:'mnd2.8#s16',bjt_anchor:'kn-mn/57-0',record}),/Invalid citation/);
});
