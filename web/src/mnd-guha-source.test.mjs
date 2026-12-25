import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {buildMndGuhaMap} from './mnd-guha-source.mjs';import {createInlineReceiptLoader} from './inline-source.mjs';import {normalizeManifest} from './manifest.mjs';import {receiptLinks} from './reading-model.mjs';
const raw=readFileSync(new URL('../../data/raw/kn-mn.json',import.meta.url)),book=JSON.parse(raw);
function manifest(){const collections={};for(const id of ['mnd','mnd-2']){const v=JSON.parse(readFileSync(new URL('../../packs/'+id+'.json',import.meta.url)));collections[id]={...v,source:{...v.source,url:'https://raw.githubusercontent.com/pathnirvana/tipitaka.lk/0e53332d94648a5a9a57c2cf54fa3dfd22556486/public/static/text/kn-mn.json',reader:v.source_reader,page_count:v.page_count}};}return {schema_version:2,build_id:'mnd-guha-test',manifest:{collections}};}
test('Guhaṭṭhaka scope and native shared translation',()=>{
 const m=buildMndGuhaMap(book);assert.equal(m.size,114);assert.equal(m.get('mnd2.1#s01').bjt_anchor,'kn-mn/15-4');assert.equal(m.get('mnd2.8#s16').bjt_anchor,'kn-mn/42-0');
 for(const r of m.values()){const [p,i]=r.bjt_anchor.split('/')[1].split('-').map(Number);assert.equal(r.sinhala,book.pages[p].sinh.entries[i].text);assert.equal(r.pali,book.pages[p].pali.entries[i].text+(r.source_entries?'\n'+book.pages[p].pali.entries[i+1].text:''));}
 const r=m.get('mnd2.8#s12');assert.equal(r.bjt_anchor,'kn-mn/40-6');assert.equal(r.source_entries.pali.length,2);assert.equal(r.source_entries.sinhala.length,1);
 for(const [p,i,l,v] of [[15,1,'pali','bad heading'],[42,3,'sinh','bad closing'],[42,5,'pali','wrong next'],[40,7,'sinh','fake translation'],[40,6,'sinh','forged'],[20,4,'sinh','false reprise'],[34,0,'pali','wrong section']]){const b=JSON.parse(raw);b.pages[p][l].entries[i].text=v;assert.throws(()=>buildMndGuhaMap(b),/alignment/);}
});
test('Guhaṭṭhaka inline receipts and cache isolation across shared source',async()=>{
 const m=normalizeManifest(manifest()),rs=buildMndGuhaMap(book),load=createInlineReceiptLoader({fetchSource:async()=>new Response(raw)});
 const old=await load({manifest:m,sutta_ref:'mnd1.1#s01',bjt_anchor:'kn-mn/0-6',record:{collection:'mnd'}});assert.ok(old.pali);
 for(const r of rs.values()){const record={collection:'mnd-2',...(r.source_entries?{source_entries:r.source_entries,bjt_anchor_end:r.bjt_anchor_end}:{})};const got=await load({manifest:m,sutta_ref:r.sutta_ref,bjt_anchor:r.bjt_anchor,record});assert.equal(got.pali,r.pali);assert.equal(got.sinhala,r.sinhala);}
 const r=rs.get('mnd2.8#s12'),locator={manifest:m,sutta_ref:r.sutta_ref,bjt_anchor:r.bjt_anchor,record:{collection:'mnd-2',source_entries:r.source_entries,bjt_anchor_end:r.bjt_anchor_end}};
 assert.deepEqual(receiptLinks(r.sutta_ref,r.bjt_anchor,m,locator.record),{pali:'https://tipitaka.lk/kn-mn/40-6/pali',sinhala:'https://tipitaka.lk/kn-mn/40-6/sinh'});
 await assert.rejects(load({...locator,record:{collection:'mnd-2'}}),/does not match/);
 await assert.rejects(load({...locator,sutta_ref:'mnd1.1#s01'}),/Invalid citation/);
});
