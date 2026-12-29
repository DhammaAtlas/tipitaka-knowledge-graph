import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {buildMndTuvatakaMap} from './mnd-tuvataka-source.mjs';import {createInlineReceiptLoader} from './inline-source.mjs';import {normalizeManifest} from './manifest.mjs';import {receiptLinks} from './reading-model.mjs';
const raw=readFileSync(new URL('../../data/raw/kn-mn-14.json',import.meta.url)),book=JSON.parse(raw);
function manifest(){const collections={};for(const id of ['mnd','mnd-14']){const v=JSON.parse(readFileSync(new URL('../../packs/'+id+'.json',import.meta.url)));collections[id]={...v,source:{...v.source,url:'https://raw.githubusercontent.com/pathnirvana/tipitaka.lk/0e53332d94648a5a9a57c2cf54fa3dfd22556486/public/static/text/'+v.filename+'.json',reader:v.source_reader,page_count:v.page_count}};}return {schema_version:2,build_id:'mnd-tuvataka-test',manifest:{collections}};}
test('Tuvataka native row coverage, exact pairs, and exclusion guard',async()=>{
 const m=await buildMndTuvatakaMap(book);assert.equal(m.size,187);assert.equal(m.get('mnd14.1#s01').bjt_anchor,'kn-mn-14/0-4');assert.equal(m.get('mnd14.20#s05').bjt_anchor,'kn-mn-14/45-3');
 for(const r of m.values()){const [p,i]=r.bjt_anchor.split('/')[1].split('-').map(Number);assert.equal(r.pali,book.pages[p].pali.entries[i].text);assert.equal(r.sinhala,book.pages[p].sinh.entries[i].text);assert.ok(!r.source_entries);}
 for(const [p,i,l,v] of [[0,1,'pali','wrong heading'],[45,6,'pali','wrong close'],[46,1,'sinh','wrong next heading'],[3,4,'sinh','false reprise'],[3,3,'pali','bad speaker'],[45,3,'sinh',''],[44,5,'pali','14. 9.'],[17,0,'sinh','wrong cited verse']]){const b=JSON.parse(raw);b.pages[p][l].entries[i].text=v;await assert.rejects(buildMndTuvatakaMap(b),/alignment/);}

});
test('Tuvataka inline all 187 exact source pairs, validated pin and direct links',async()=>{
 const m=normalizeManifest(manifest()),rs=await buildMndTuvatakaMap(book),load=createInlineReceiptLoader({fetchSource:async()=>new Response(raw)});
 for(const r of rs.values()){const record={collection:'mnd-14'};const got=await load({manifest:m,sutta_ref:r.sutta_ref,bjt_anchor:r.bjt_anchor,record});assert.equal(got.pali,r.pali);assert.equal(got.sinhala,r.sinhala);}
 const r=rs.get('mnd14.20#s05'),record={collection:'mnd-14'};assert.deepEqual(receiptLinks(r.sutta_ref,r.bjt_anchor,m,record),{pali:'https://tipitaka.lk/kn-mn-14/45-3/pali',sinhala:'https://tipitaka.lk/kn-mn-14/45-3/sinh'});
 await assert.rejects(load({manifest:m,sutta_ref:r.sutta_ref,bjt_anchor:'kn-mn-14/45-4',record}),/does not match/);
 await assert.rejects(load({manifest:m,sutta_ref:'mnd15.1#s01',bjt_anchor:'kn-mn-14/0-4',record}),/Invalid citation/);
});
