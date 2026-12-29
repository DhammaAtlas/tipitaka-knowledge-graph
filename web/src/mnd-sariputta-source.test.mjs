import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {buildMndSariputtaMap} from './mnd-sariputta-source.mjs';import {createInlineReceiptLoader} from './inline-source.mjs';import {normalizeManifest} from './manifest.mjs';import {receiptLinks} from './reading-model.mjs';
const raw=readFileSync(new URL('../../data/raw/kn-mn-14.json',import.meta.url)),book=JSON.parse(raw);
function manifest(){const collections={};for(const id of ['mnd','mnd-16']){const v=JSON.parse(readFileSync(new URL('../../packs/'+id+'.json',import.meta.url)));collections[id]={...v,source:{...v.source,url:'https://raw.githubusercontent.com/pathnirvana/tipitaka.lk/0e53332d94648a5a9a57c2cf54fa3dfd22556486/public/static/text/'+v.filename+'.json',reader:v.source_reader,page_count:v.page_count}};}return {schema_version:2,build_id:'mnd-sariputta-test',manifest:{collections}};}
test('Sariputta native row coverage, exact pairs, and exclusion guard',async()=>{
 const m=await buildMndSariputtaMap(book);assert.equal(m.size,211);assert.equal(m.get('mnd16.1#s01').bjt_anchor,'kn-mn-14/80-8');assert.equal(m.get('mnd16.21#s14').bjt_anchor,'kn-mn-14/132-0');
 for(const r of m.values()){const [p,i]=r.bjt_anchor.split('/')[1].split('-').map(Number);assert.equal(r.pali,book.pages[p].pali.entries[i].text);assert.equal(r.sinhala,book.pages[p].sinh.entries[i].text);assert.ok(!r.source_entries);}
 for(const [p,i,l,v] of [[80,5,'pali','wrong heading'],[132,3,'pali','wrong close'],[132,4,'sinh','wrong book colophon'],[82,2,'sinh','false reprise'],[82,1,'pali','bad speaker'],[132,0,'sinh',''],[128,4,'pali','16. 9.'],[99,5,'sinh','wrong cited prose']]){const b=JSON.parse(raw);b.pages[p][l].entries[i].text=v;await assert.rejects(buildMndSariputtaMap(b),/alignment/);}

});
test('Sariputta inline all 211 exact source pairs, validated pin and direct links',async()=>{
 const m=normalizeManifest(manifest()),rs=await buildMndSariputtaMap(book),load=createInlineReceiptLoader({fetchSource:async()=>new Response(raw)});
 for(const r of rs.values()){const record={collection:'mnd-16'};const got=await load({manifest:m,sutta_ref:r.sutta_ref,bjt_anchor:r.bjt_anchor,record});assert.equal(got.pali,r.pali);assert.equal(got.sinhala,r.sinhala);}
 const r=rs.get('mnd16.21#s14'),record={collection:'mnd-16'};assert.deepEqual(receiptLinks(r.sutta_ref,r.bjt_anchor,m,record),{pali:'https://tipitaka.lk/kn-mn-14/132-0/pali',sinhala:'https://tipitaka.lk/kn-mn-14/132-0/sinh'});
 await assert.rejects(load({manifest:m,sutta_ref:r.sutta_ref,bjt_anchor:'kn-mn-14/132-1',record}),/does not match/);
 await assert.rejects(load({manifest:m,sutta_ref:'mnd14.1#s01',bjt_anchor:'kn-mn-14/80-8',record}),/Invalid citation/);
});
