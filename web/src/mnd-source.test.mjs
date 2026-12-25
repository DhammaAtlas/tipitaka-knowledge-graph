import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {buildMndKamaMap} from './mnd-source.mjs';import {createInlineReceiptLoader} from './inline-source.mjs';import {normalizeManifest} from './manifest.mjs';import {receiptLinks} from './reading-model.mjs';
const raw=readFileSync(new URL('../../data/raw/kn-mn.json',import.meta.url)),book=JSON.parse(raw);
function manifest(){const v=JSON.parse(readFileSync(new URL('../../packs/mnd.json',import.meta.url)));return {schema_version:2,build_id:'mnd-test',manifest:{collections:{mnd:{...v,source:{...v.source,url:'https://raw.githubusercontent.com/pathnirvana/tipitaka.lk/0e53332d94648a5a9a57c2cf54fa3dfd22556486/public/static/text/kn-mn.json',reader:v.source_reader,page_count:v.page_count}}}}};}
test('Mahāniddesa 69 exact passages and 3 shared translations',()=>{
 const m=buildMndKamaMap(book);assert.equal(m.size,69);
 assert.equal(m.get('mnd1.1#s01').bjt_anchor,'kn-mn/0-6');assert.equal(m.get('mnd1.6#s10').bjt_anchor,'kn-mn/14-3');
 for(const r of m.values()){const [p,i]=r.bjt_anchor.split('/')[1].split('-').map(Number),range=!!r.source_entries;assert.equal(r.sinhala,book.pages[p].sinh.entries[i].text);assert.equal(r.pali,book.pages[p].pali.entries[i].text+(range?'\n'+book.pages[p].pali.entries[i+1].text:''));}
 for(const [ref,anchor] of [['mnd1.5#s10','10-2'],['mnd1.5#s11','10-4'],['mnd1.5#s12','10-6']]){const r=m.get(ref);assert.equal(r.bjt_anchor,'kn-mn/'+anchor);assert.equal(r.source_entries.pali.length,2);assert.equal(r.source_entries.sinhala.length,1);}
});
test('Mahāniddesa map refuses malformed boundary, repeat and synthetic translation',()=>{
 for(const [p,i,l,v] of [[0,4,'pali','bad heading'],[14,6,'sinh','bad closing'],[15,1,'sinh','bad next'],[10,3,'sinh','fake translation'],[10,2,'sinh','1. forged'],[2,1,'sinh','false repeat'],[11,6,'pali','wrong section']]){const b=JSON.parse(raw);b.pages[p][l].entries[i].text=v;assert.throws(()=>buildMndKamaMap(b),/alignment/);}
});
test('Mahāniddesa exact inline receipts and verified range metadata',async()=>{
 const m=normalizeManifest(manifest()),rs=buildMndKamaMap(book),load=createInlineReceiptLoader({fetchSource:async()=>new Response(raw)});for(const r of rs.values()){
 const record={collection:'mnd',...(r.source_entries?{source_entries:r.source_entries,bjt_anchor_end:r.bjt_anchor_end}:{})};
 const got=await load({manifest:m,sutta_ref:r.sutta_ref,bjt_anchor:r.bjt_anchor,record});assert.equal(got.pali,r.pali);assert.equal(got.sinhala,r.sinhala);
 }
 const r=rs.get('mnd1.5#s10');const locator={manifest:m,sutta_ref:r.sutta_ref,bjt_anchor:r.bjt_anchor,record:{collection:'mnd',source_entries:r.source_entries,bjt_anchor_end:r.bjt_anchor_end}};
 assert.deepEqual(receiptLinks(r.sutta_ref,r.bjt_anchor,m,locator.record),{pali:'https://tipitaka.lk/kn-mn/10-2/pali',sinhala:'https://tipitaka.lk/kn-mn/10-2/sinh'});
 await assert.rejects(load({...locator,record:{collection:'mnd'}}),/does not match/);
 await assert.rejects(load({...locator,sutta_ref:'mnd2.1#s01'}),/Invalid citation/);
});
