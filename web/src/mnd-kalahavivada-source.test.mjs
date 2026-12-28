import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {buildMndKalahavivadaMap} from './mnd-kalahavivada-source.mjs';import {createInlineReceiptLoader} from './inline-source.mjs';import {normalizeManifest} from './manifest.mjs';import {receiptLinks} from './reading-model.mjs';
const raw=readFileSync(new URL('../../data/raw/kn-mn-6.json',import.meta.url)),book=JSON.parse(raw);
function manifest(){const collections={};for(const id of ['mnd','mnd-11']){const v=JSON.parse(readFileSync(new URL('../../packs/'+id+'.json',import.meta.url)));collections[id]={...v,source:{...v.source,url:'https://raw.githubusercontent.com/pathnirvana/tipitaka.lk/0e53332d94648a5a9a57c2cf54fa3dfd22556486/public/static/text/'+v.filename+'.json',reader:v.source_reader,page_count:v.page_count}};}return {schema_version:2,build_id:'mnd-kalahavivada-test',manifest:{collections}};}
test('Kalahavivada native row coverage, exact pairs, and exclusion guard',async()=>{
 const m=await buildMndKalahavivadaMap(book);assert.equal(m.size,91);assert.equal(m.get('mnd11.1#s01').bjt_anchor,'kn-mn-6/91-10');assert.equal(m.get('mnd11.16#s05').bjt_anchor,'kn-mn-6/113-1');
 for(const r of m.values()){const [p,i]=r.bjt_anchor.split('/')[1].split('-').map(Number);assert.equal(r.pali,book.pages[p].pali.entries[i].text);assert.equal(r.sinhala,book.pages[p].sinh.entries[i].text);assert.ok(!r.source_entries);}
 for(const [p,i,l,v] of [[91,7,'pali','wrong heading'],[113,4,'pali','wrong close'],[113,6,'sinh','wrong next heading'],[93,3,'sinh','false reprise'],[95,1,'pali','bad speaker'],[97,3,'pali','wrong quoted verse'],[113,1,'sinh',''],[112,3,'pali','11. 9.']]){const b=JSON.parse(raw);b.pages[p][l].entries[i].text=v;await assert.rejects(buildMndKalahavivadaMap(b),/alignment/);}

});
test('Kalahavivada inline all 91 exact source pairs, validated pin and direct links',async()=>{
 const m=normalizeManifest(manifest()),rs=await buildMndKalahavivadaMap(book),load=createInlineReceiptLoader({fetchSource:async()=>new Response(raw)});
 for(const r of rs.values()){const record={collection:'mnd-11'};const got=await load({manifest:m,sutta_ref:r.sutta_ref,bjt_anchor:r.bjt_anchor,record});assert.equal(got.pali,r.pali);assert.equal(got.sinhala,r.sinhala);}
 const r=rs.get('mnd11.16#s05'),record={collection:'mnd-11'};assert.deepEqual(receiptLinks(r.sutta_ref,r.bjt_anchor,m,record),{pali:'https://tipitaka.lk/kn-mn-6/113-1/pali',sinhala:'https://tipitaka.lk/kn-mn-6/113-1/sinh'});
 await assert.rejects(load({manifest:m,sutta_ref:r.sutta_ref,bjt_anchor:'kn-mn-6/113-2',record}),/does not match/);
 await assert.rejects(load({manifest:m,sutta_ref:'mnd6.1#s01',bjt_anchor:'kn-mn-6/0-4',record}),/Invalid citation/);
});
