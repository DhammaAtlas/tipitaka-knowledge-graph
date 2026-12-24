import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildJatakaMahaKhandahalaMap} from './jat-source.mjs';
import {createInlineReceiptLoader} from './inline-source.mjs';
import {normalizeManifest} from './manifest.mjs';
import {receiptLinks} from './reading-model.mjs';
const raw=readFileSync(new URL('../../data/raw/kn-jat-22.json',import.meta.url));
const book=JSON.parse(raw);
test('Khaṇḍahāla exact 170 pairs and fixed start/end',()=>{
 const map=buildJatakaMahaKhandahalaMap(book);assert.equal(map.size,170);
 assert.deepEqual([...map.keys()],Array.from({length:170},(_,i)=>'jat223.5#s'+(4914+i)));
 assert.equal(map.get('jat223.5#s4914').bjt_anchor,'kn-jat-22/57-1');
 assert.equal(map.get('jat223.5#s5083').bjt_anchor,'kn-jat-22/72-9');
 for(const r of map.values()){const [p,i]=r.bjt_anchor.split('/')[1].split('-').map(Number);assert.equal(r.pali,book.pages[p].pali.entries[i].text);assert.equal(r.sinhala,book.pages[p].sinh.entries[i].text);assert.equal(r.source_entries,undefined);}
});
test('Khaṇḍahāla fails closed on altered scope, row or lane',()=>{
 for(const [p,i,lane,v] of [[56,7,'pali','wrong'],[57,0,'sinh','wrong'],[57,1,'sinh','4915. wrong'],[72,9,'pali','5084. wrong'],[72,10,'pali','wrong']]){let b=JSON.parse(raw);b.pages[p][lane].entries[i].text=v;assert.throws(()=>buildJatakaMahaKhandahalaMap(b),/alignment/);}
 let b=JSON.parse(raw);b.pages[60].sinh.entries.pop();assert.throws(()=>buildJatakaMahaKhandahalaMap(b),/alignment/);
});
function fixture(){const collections=Object.fromEntries(['jat','jat-22','jat-22-2','jat-22-3','jat-22-4','jat-22-5'].map(id=>{const v=JSON.parse(readFileSync(new URL('../../packs/'+id+'.json',import.meta.url)));return [id,{...v,source:{...v.source,url:'https://raw.githubusercontent.com/pathnirvana/tipitaka.lk/0e53332d94648a5a9a57c2cf54fa3dfd22556486/public/static/text/'+v.filename+'.json',reader:v.source_reader,page_count:v.page_count}}];}));return {schema_version:2,build_id:'jat-maha-khandahala-test',manifest:{collections}};}
test('Khaṇḍahāla loader verifies source and rejects wrong IDs/anchors',async()=>{
 const manifest=normalizeManifest(fixture()),map=buildJatakaMahaKhandahalaMap(book),load=createInlineReceiptLoader({fetchSource:async()=>new Response(raw)});
 const row=map.get('jat223.5#s4933'),l={manifest,sutta_ref:row.sutta_ref,bjt_anchor:row.bjt_anchor,record:{collection:'jat-22-5'}};
 const got=await load(l);assert.equal(got.pali,row.pali);assert.equal(got.sinhala,row.sinhala);
 assert.deepEqual(receiptLinks(row.sutta_ref,row.bjt_anchor,manifest,l.record),{pali:'https://tipitaka.lk/kn-jat-22/58-9/pali',sinhala:'https://tipitaka.lk/kn-jat-22/58-9/sinh'});
 await assert.rejects(load({...l,sutta_ref:'jat223.5#s4914'}),/does not match/);
 await assert.rejects(load({...l,record:{collection:'jat-22-4'}}),/Invalid citation/);
});
test('Khaṇḍahāla manifest rejects incorrect parent, prefix and reader',()=>{
 for(const changes of [{ref_prefix:'jat222.'},{canonical_book:'jat-22-4'},{filename:'kn-jat-18'},{source_reader:'jat-22-4'}]){let f=fixture(),v=f.manifest.collections['jat-22-5'];Object.assign(v,changes);if(changes.source_reader)v.source.reader=changes.source_reader;assert.throws(()=>normalizeManifest(f),/Invalid pinned/);}
});
