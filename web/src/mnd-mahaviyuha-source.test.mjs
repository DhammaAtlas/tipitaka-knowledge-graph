import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {buildMndMahaviyuhaMap} from './mnd-mahaviyuha-source.mjs';import {createInlineReceiptLoader} from './inline-source.mjs';import {normalizeManifest} from './manifest.mjs';import {receiptLinks} from './reading-model.mjs';
const raw=readFileSync(new URL('../../data/raw/kn-mn-6.json',import.meta.url)),book=JSON.parse(raw);
function manifest(){const collections={};for(const id of ['mnd','mnd-13']){const v=JSON.parse(readFileSync(new URL('../../packs/'+id+'.json',import.meta.url)));collections[id]={...v,source:{...v.source,url:'https://raw.githubusercontent.com/pathnirvana/tipitaka.lk/0e53332d94648a5a9a57c2cf54fa3dfd22556486/public/static/text/'+v.filename+'.json',reader:v.source_reader,page_count:v.page_count}};}return {schema_version:2,build_id:'mnd-mahaviyuha-test',manifest:{collections}};}
test('Mahaviyuha native row coverage, exact pairs, and exclusion guard',async()=>{
 const m=await buildMndMahaviyuhaMap(book);assert.equal(m.size,119);assert.equal(m.get('mnd13.1#s01').bjt_anchor,'kn-mn-6/127-10');assert.equal(m.get('mnd13.20#s22').bjt_anchor,'kn-mn-6/151-0');
 for(const r of m.values()){const [p,i]=r.bjt_anchor.split('/')[1].split('-').map(Number);assert.equal(r.pali,book.pages[p].pali.entries[i].text);assert.equal(r.sinhala,book.pages[p].sinh.entries[i].text);assert.ok(!r.source_entries);}
 for(const [p,i,l,v] of [[127,7,'pali','wrong heading'],[151,3,'pali','wrong close'],[127,5,'sinh','wrong previous close'],[128,5,'sinh','false reprise'],[128,4,'pali','bad speaker'],[151,0,'sinh',''],[147,3,'pali','13. 9.'],[148,2,'sinh','wrong cited verse']]){const b=JSON.parse(raw);b.pages[p][l].entries[i].text=v;await assert.rejects(buildMndMahaviyuhaMap(b),/alignment/);}

});
test('Mahaviyuha inline all 119 exact source pairs, validated pin and direct links',async()=>{
 const m=normalizeManifest(manifest()),rs=await buildMndMahaviyuhaMap(book),load=createInlineReceiptLoader({fetchSource:async()=>new Response(raw)});
 for(const r of rs.values()){const record={collection:'mnd-13'};const got=await load({manifest:m,sutta_ref:r.sutta_ref,bjt_anchor:r.bjt_anchor,record});assert.equal(got.pali,r.pali);assert.equal(got.sinhala,r.sinhala);}
 const r=rs.get('mnd13.20#s22'),record={collection:'mnd-13'};assert.deepEqual(receiptLinks(r.sutta_ref,r.bjt_anchor,m,record),{pali:'https://tipitaka.lk/kn-mn-6/151-0/pali',sinhala:'https://tipitaka.lk/kn-mn-6/151-0/sinh'});
 await assert.rejects(load({manifest:m,sutta_ref:r.sutta_ref,bjt_anchor:'kn-mn-6/151-1',record}),/does not match/);
 await assert.rejects(load({manifest:m,sutta_ref:'mnd6.1#s01',bjt_anchor:'kn-mn-6/0-4',record}),/Invalid citation/);
});
