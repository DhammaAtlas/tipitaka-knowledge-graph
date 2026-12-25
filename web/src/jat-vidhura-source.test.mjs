import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildJatakaMahaVidhuraMap} from './jat-source.mjs';
const raw=readFileSync(new URL('../../data/raw/kn-jat-22-6.json',import.meta.url));
const book=JSON.parse(raw);
const ranges=[[43,5,5516],[46,8,5543]];
test('Vidhura exact bilingual scope, two shared translations preserve both Pāli rows',()=>{
 const map=buildJatakaMahaVidhuraMap(book);
 assert.equal(map.size,321);
 assert.equal(map.get('jat226.8#s5476').bjt_anchor,'kn-jat-22-6/39-1');
 assert.equal(map.get('jat226.8#s5798').bjt_anchor,'kn-jat-22-6/72-7');
 const dropped=new Set(ranges.map(([, ,v])=>v+1));
 assert.deepEqual([...map.keys()],Array.from({length:323},(_,i)=>5476+i).filter(v=>!dropped.has(v)).map(v=>'jat226.8#s'+v));
 for(const r of map.values()){
  const [p,i]=r.bjt_anchor.split('/')[1].split('-').map(Number);
  const range=ranges.find(([a,b])=>a===p&&b===i);
  const coord=j=>({page_idx:p,entry_idx:j});
  assert.equal(r.sinhala,book.pages[p].sinh.entries[i].text);
  assert.equal(r.pali,book.pages[p].pali.entries[i].text+(range?'\n'+book.pages[p].pali.entries[i+1].text:''));
  assert.deepEqual(r.source_entries,range?{pali:[coord(i),coord(i+1)],sinhala:[coord(i)]}:undefined);
  assert.equal(r.bjt_anchor_end,range?'kn-jat-22-6/'+p+'-'+(i+1):undefined);
 }
});
test('Vidhura fails closed on changed ranges, markers, prior/next boundaries and missing rows',()=>{
 const reject=change=>{const b=JSON.parse(raw);change(b);assert.throws(()=>buildJatakaMahaVidhuraMap(b),/alignment/);};
 for(const [p,i,l,v] of [[38,8,'pali','wrong previous close'],[39,0,'sinh','wrong title'],[43,6,'sinh','5517. wrong'],[46,8,'sinh','5543. wrong'],[46,1,'sinh','wrong internal heading'],[72,8,'pali','wrong close'],[73,0,'sinh','wrong next']]){
  reject(b=>{b.pages[p][l].entries[i].text=v;});
 }
 reject(b=>{b.pages[52].sinh.entries.pop();});
});
import {createInlineReceiptLoader} from './inline-source.mjs';
import {normalizeManifest} from './manifest.mjs';
import {receiptLinks} from './reading-model.mjs';
function vidhuraFixtureManifest(){
 const collections=Object.fromEntries(['jat','jat-22-6','jat-22-8'].map(id=>{
  const v=JSON.parse(readFileSync(new URL('../../packs/'+id+'.json',import.meta.url)));return [id,{...v,source:{...v.source,url:'https://raw.githubusercontent.com/pathnirvana/tipitaka.lk/0e53332d94648a5a9a57c2cf54fa3dfd22556486/public/static/text/'+v.filename+'.json',reader:v.source_reader,page_count:v.page_count}}];
 }));return {schema_version:2,build_id:'jat-maha-vidhura-test',manifest:{collections}};
}
test('Vidhura inline range and ordinary receipts remain exact and reject forged coordinates',async()=>{
 const manifest=normalizeManifest(vidhuraFixtureManifest()),map=buildJatakaMahaVidhuraMap(book),load=createInlineReceiptLoader({fetchSource:async()=>new Response(raw)});
 const range=map.get('jat226.8#s5516'),l={manifest,sutta_ref:range.sutta_ref,bjt_anchor:range.bjt_anchor,record:{collection:'jat-22-8',source_entries:range.source_entries,bjt_anchor_end:range.bjt_anchor_end}};
 const got=await load(l);assert.equal(got.pali,range.pali);assert.equal(got.sinhala,range.sinhala);
 assert.deepEqual(receiptLinks(range.sutta_ref,range.bjt_anchor,manifest,l.record),{pali:'https://tipitaka.lk/kn-jat-22-6/43-5/pali',sinhala:'https://tipitaka.lk/kn-jat-22-6/43-5/sinh'});
 await assert.rejects(load({...l,record:{collection:'jat-22-8'}}),/does not match/);
 await assert.rejects(load({...l,sutta_ref:'jat226.8#s5517'}),/does not match/);
 await assert.rejects(load({...l,record:{...l.record,collection:'jat-22-6'}}),/Invalid citation/);
 const first=map.get('jat226.8#s5476');assert.equal((await load({manifest,sutta_ref:first.sutta_ref,bjt_anchor:first.bjt_anchor,record:{collection:'jat-22-8'}})).sinhala,first.sinhala);
});
test('Vidhura manifest rejects incorrect parent, prefix or reader',()=>{
 for(const changes of [{ref_prefix:'jat221.'},{canonical_book:'jat-22-6'},{filename:'kn-jat-18'},{source_reader:'jat-22-6'}]){
  const f=vidhuraFixtureManifest(),v=f.manifest.collections['jat-22-8'];Object.assign(v,changes);if(changes.source_reader)v.source.reader=changes.source_reader;
  assert.throws(()=>normalizeManifest(f),/Invalid pinned/);
 }
});
