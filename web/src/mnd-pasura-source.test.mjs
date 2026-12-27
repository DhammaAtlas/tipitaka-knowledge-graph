import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {buildMndPasuraMap} from './mnd-pasura-source.mjs';import {createInlineReceiptLoader} from './inline-source.mjs';import {normalizeManifest} from './manifest.mjs';import {receiptLinks} from './reading-model.mjs';
const raw=readFileSync(new URL('../../data/raw/kn-mn-6.json',import.meta.url)),book=JSON.parse(raw);
function manifest(){const collections={};for(const id of ['mnd','mnd-8']){const v=JSON.parse(readFileSync(new URL('../../packs/'+id+'.json',import.meta.url)));collections[id]={...v,source:{...v.source,url:'https://raw.githubusercontent.com/pathnirvana/tipitaka.lk/0e53332d94648a5a9a57c2cf54fa3dfd22556486/public/static/text/'+v.filename+'.json',reader:v.source_reader,page_count:v.page_count}};}return {schema_version:2,build_id:'mnd-pasura-test',manifest:{collections}};}
test('Pasura native row coverage, exact pairs, and exclusion guard',()=>{
 const m=buildMndPasuraMap(book);assert.equal(m.size,60);assert.equal(m.get('mnd8.1#s01').bjt_anchor,'kn-mn-6/29-8');assert.equal(m.get('mnd8.11#s10').bjt_anchor,'kn-mn-6/43-0');
 for(const r of m.values()){const [p,i]=r.bjt_anchor.split('/')[1].split('-').map(Number);assert.equal(r.pali,book.pages[p].pali.entries[i].text);assert.equal(r.sinhala,book.pages[p].sinh.entries[i].text);assert.ok(!r.source_entries);}
 for(const [p,i,l,v] of [[29,5,'pali','wrong heading'],[43,3,'pali','wrong close'],[43,5,'sinh','wrong next heading'],[30,5,'sinh','false reprise'],[31,6,'pali','bad marker'],[43,0,'sinh',''],[38,4,'pali','8. 9.'],[39,0,'pali','not abbreviated']]){const b=JSON.parse(raw);b.pages[p][l].entries[i].text=v;assert.throws(()=>buildMndPasuraMap(b),/alignment/);}
});
test('Pasura inline all 60 exact source pairs, validated pin and direct links',async()=>{
 const m=normalizeManifest(manifest()),rs=buildMndPasuraMap(book),load=createInlineReceiptLoader({fetchSource:async()=>new Response(raw)});
 for(const r of rs.values()){const record={collection:'mnd-8'};const got=await load({manifest:m,sutta_ref:r.sutta_ref,bjt_anchor:r.bjt_anchor,record});assert.equal(got.pali,r.pali);assert.equal(got.sinhala,r.sinhala);}
 const r=rs.get('mnd8.11#s10'),record={collection:'mnd-8'};assert.deepEqual(receiptLinks(r.sutta_ref,r.bjt_anchor,m,record),{pali:'https://tipitaka.lk/kn-mn-6/43-0/pali',sinhala:'https://tipitaka.lk/kn-mn-6/43-0/sinh'});
 await assert.rejects(load({manifest:m,sutta_ref:r.sutta_ref,bjt_anchor:'kn-mn-6/43-1',record}),/does not match/);
 await assert.rejects(load({manifest:m,sutta_ref:'mnd6.1#s01',bjt_anchor:'kn-mn-6/0-4',record}),/Invalid citation/);
});
