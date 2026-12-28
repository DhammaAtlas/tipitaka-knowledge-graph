import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {buildMndCulaviyuhaMap} from './mnd-culaviyuha-source.mjs';import {createInlineReceiptLoader} from './inline-source.mjs';import {normalizeManifest} from './manifest.mjs';import {receiptLinks} from './reading-model.mjs';
const raw=readFileSync(new URL('../../data/raw/kn-mn-6.json',import.meta.url)),book=JSON.parse(raw);
function manifest(){const collections={};for(const id of ['mnd','mnd-12']){const v=JSON.parse(readFileSync(new URL('../../packs/'+id+'.json',import.meta.url)));collections[id]={...v,source:{...v.source,url:'https://raw.githubusercontent.com/pathnirvana/tipitaka.lk/0e53332d94648a5a9a57c2cf54fa3dfd22556486/public/static/text/'+v.filename+'.json',reader:v.source_reader,page_count:v.page_count}};}return {schema_version:2,build_id:'mnd-culaviyuha-test',manifest:{collections}};}
test('Culaviyuha native row coverage, exact pairs, and exclusion guard',async()=>{
 const m=await buildMndCulaviyuhaMap(book);assert.equal(m.size,82);assert.equal(m.get('mnd12.1#s01').bjt_anchor,'kn-mn-6/113-9');assert.equal(m.get('mnd12.17#s05').bjt_anchor,'kn-mn-6/127-2');
 for(const r of m.values()){const [p,i]=r.bjt_anchor.split('/')[1].split('-').map(Number);assert.equal(r.pali,book.pages[p].pali.entries[i].text);assert.equal(r.sinhala,book.pages[p].sinh.entries[i].text);assert.ok(!r.source_entries);}
 for(const [p,i,l,v] of [[113,6,'pali','wrong heading'],[127,5,'pali','wrong close'],[127,7,'sinh','wrong next heading'],[114,5,'sinh','false reprise'],[122,4,'pali','bad speaker'],[127,2,'sinh',''],[126,5,'pali','12. 9.']]){const b=JSON.parse(raw);b.pages[p][l].entries[i].text=v;await assert.rejects(buildMndCulaviyuhaMap(b),/alignment/);}

});
test('Culaviyuha inline all 82 exact source pairs, validated pin and direct links',async()=>{
 const m=normalizeManifest(manifest()),rs=await buildMndCulaviyuhaMap(book),load=createInlineReceiptLoader({fetchSource:async()=>new Response(raw)});
 for(const r of rs.values()){const record={collection:'mnd-12'};const got=await load({manifest:m,sutta_ref:r.sutta_ref,bjt_anchor:r.bjt_anchor,record});assert.equal(got.pali,r.pali);assert.equal(got.sinhala,r.sinhala);}
 const r=rs.get('mnd12.17#s05'),record={collection:'mnd-12'};assert.deepEqual(receiptLinks(r.sutta_ref,r.bjt_anchor,m,record),{pali:'https://tipitaka.lk/kn-mn-6/127-2/pali',sinhala:'https://tipitaka.lk/kn-mn-6/127-2/sinh'});
 await assert.rejects(load({manifest:m,sutta_ref:r.sutta_ref,bjt_anchor:'kn-mn-6/127-3',record}),/does not match/);
 await assert.rejects(load({manifest:m,sutta_ref:'mnd6.1#s01',bjt_anchor:'kn-mn-6/0-4',record}),/Invalid citation/);
});
