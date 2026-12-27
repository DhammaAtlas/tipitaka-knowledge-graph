import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {buildMndJaraMap} from './mnd-jara-source.mjs';import {createInlineReceiptLoader} from './inline-source.mjs';import {normalizeManifest} from './manifest.mjs';import {receiptLinks} from './reading-model.mjs';
const raw=readFileSync(new URL('../../data/raw/kn-mn-6.json',import.meta.url)),book=JSON.parse(raw);
function manifest(){const collections={};for(const id of ['mnd','mnd-6']){const v=JSON.parse(readFileSync(new URL('../../packs/'+id+'.json',import.meta.url)));collections[id]={...v,source:{...v.source,url:'https://raw.githubusercontent.com/pathnirvana/tipitaka.lk/0e53332d94648a5a9a57c2cf54fa3dfd22556486/public/static/text/'+v.filename+'.json',reader:v.source_reader,page_count:v.page_count}};}return {schema_version:2,build_id:'mnd-jara-test',manifest:{collections}};}
test('Jarā native row coverage, exact pairs, and exclusion guard',()=>{
 const m=buildMndJaraMap(book);assert.equal(m.size,80);assert.equal(m.get('mnd6.1#s01').bjt_anchor,'kn-mn-6/0-4');assert.equal(m.get('mnd6.10#s06').bjt_anchor,'kn-mn-6/14-2');
 for(const r of m.values()){const [p,i]=r.bjt_anchor.split('/')[1].split('-').map(Number);assert.equal(r.pali,book.pages[p].pali.entries[i].text);assert.equal(r.sinhala,book.pages[p].sinh.entries[i].text);assert.ok(!r.source_entries);}
 for(const [p,i,l,v] of [[0,1,'pali','wrong heading'],[14,5,'pali','wrong close'],[14,7,'sinh','wrong next heading'],[3,4,'sinh','false reprise'],[3,9,'pali','bad marker'],[5,1,'sinh','unverified text'],[10,5,'pali','6. 9.']]){const b=JSON.parse(raw);b.pages[p][l].entries[i].text=v;assert.throws(()=>buildMndJaraMap(b),/alignment/);}
});
test('Jarā inline all 80 exact source pairs, validated pin and direct links',async()=>{
 const m=normalizeManifest(manifest()),rs=buildMndJaraMap(book),load=createInlineReceiptLoader({fetchSource:async()=>new Response(raw)});
 for(const r of rs.values()){const record={collection:'mnd-6'};const got=await load({manifest:m,sutta_ref:r.sutta_ref,bjt_anchor:r.bjt_anchor,record});assert.equal(got.pali,r.pali);assert.equal(got.sinhala,r.sinhala);}
 const r=rs.get('mnd6.10#s02'),record={collection:'mnd-6'};assert.deepEqual(receiptLinks(r.sutta_ref,r.bjt_anchor,m,record),{pali:'https://tipitaka.lk/kn-mn-6/13-0/pali',sinhala:'https://tipitaka.lk/kn-mn-6/13-0/sinh'});
 await assert.rejects(load({manifest:m,sutta_ref:r.sutta_ref,bjt_anchor:'kn-mn-6/13-1',record}),/does not match/);
 await assert.rejects(load({manifest:m,sutta_ref:'mnd7.1#s01',bjt_anchor:'kn-mn-6/14-8',record}),/Invalid citation/);
});
