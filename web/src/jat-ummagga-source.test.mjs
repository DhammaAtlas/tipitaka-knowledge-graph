import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildJatakaMahaUmmaggaMap} from './jat-source.mjs';
const raw=readFileSync(new URL('../../data/raw/kn-jat-22-6.json',import.meta.url));
const book=JSON.parse(raw);
const ranges=[[76,4,5826],[100,2,6082],[101,0,6091]];
test('Ummagga exact bilingual scope, three shared translations preserve both Pāli rows',()=>{
 const map=buildJatakaMahaUmmaggaMap(book);
 assert.equal(map.size,310);
 assert.equal(map.get('jat227.9#s5799').bjt_anchor,'kn-jat-22-6/73-1');
 assert.equal(map.get('jat227.9#s6111').bjt_anchor,'kn-jat-22-6/102-10');
 const dropped=new Set(ranges.map(([, ,v])=>v+1));
 assert.deepEqual([...map.keys()],Array.from({length:313},(_,i)=>5799+i).filter(v=>!dropped.has(v)).map(v=>'jat227.9#s'+v));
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
test('Ummagga fails closed on changed ranges, markers, prior and closing boundaries and missing rows',()=>{
 const reject=change=>{const b=JSON.parse(raw);change(b);assert.throws(()=>buildJatakaMahaUmmaggaMap(b),/alignment/);};
 for(const [p,i,l,v] of [[72,8,'pali','wrong previous close'],[73,0,'sinh','wrong title'],[76,5,'sinh','5827. wrong'],[100,2,'sinh','6082. wrong'],[73,5,'sinh','wrong structural marker'],[102,11,'pali','wrong close'],[79,6,'sinh','5848. wrong']]){
  reject(b=>{b.pages[p][l].entries[i].text=v;});
 }
 reject(b=>{b.pages[80].sinh.entries.pop();});
});
import {createInlineReceiptLoader} from './inline-source.mjs';
import {normalizeManifest} from './manifest.mjs';
import {receiptLinks} from './reading-model.mjs';
function ummaggaFixtureManifest(){
 const collections=Object.fromEntries(['jat','jat-22-6','jat-22-9'].map(id=>{
  const v=JSON.parse(readFileSync(new URL('../../packs/'+id+'.json',import.meta.url)));return [id,{...v,source:{...v.source,url:'https://raw.githubusercontent.com/pathnirvana/tipitaka.lk/0e53332d94648a5a9a57c2cf54fa3dfd22556486/public/static/text/'+v.filename+'.json',reader:v.source_reader,page_count:v.page_count}}];
 }));return {schema_version:2,build_id:'jat-maha-ummagga-test',manifest:{collections}};
}
test('Ummagga inline range and ordinary receipts remain exact and reject forged coordinates',async()=>{
 const manifest=normalizeManifest(ummaggaFixtureManifest()),map=buildJatakaMahaUmmaggaMap(book),load=createInlineReceiptLoader({fetchSource:async()=>new Response(raw)});
 const range=map.get('jat227.9#s5826'),l={manifest,sutta_ref:range.sutta_ref,bjt_anchor:range.bjt_anchor,record:{collection:'jat-22-9',source_entries:range.source_entries,bjt_anchor_end:range.bjt_anchor_end}};
 const got=await load(l);assert.equal(got.pali,range.pali);assert.equal(got.sinhala,range.sinhala);
 assert.deepEqual(receiptLinks(range.sutta_ref,range.bjt_anchor,manifest,l.record),{pali:'https://tipitaka.lk/kn-jat-22-6/76-4/pali',sinhala:'https://tipitaka.lk/kn-jat-22-6/76-4/sinh'});
 await assert.rejects(load({...l,record:{collection:'jat-22-9'}}),/does not match/);
 await assert.rejects(load({...l,sutta_ref:'jat227.9#s5827'}),/does not match/);
 await assert.rejects(load({...l,record:{...l.record,collection:'jat-22-6'}}),/Invalid citation/);
 const first=map.get('jat227.9#s5799');assert.equal((await load({manifest,sutta_ref:first.sutta_ref,bjt_anchor:first.bjt_anchor,record:{collection:'jat-22-9'}})).sinhala,first.sinhala);
});
test('Ummagga manifest rejects incorrect parent, prefix or reader',()=>{
 for(const changes of [{ref_prefix:'jat221.'},{canonical_book:'jat-22-6'},{filename:'kn-jat-18'},{source_reader:'jat-22-6'}]){
  const f=ummaggaFixtureManifest(),v=f.manifest.collections['jat-22-9'];Object.assign(v,changes);if(changes.source_reader)v.source.reader=changes.source_reader;
  assert.throws(()=>normalizeManifest(f),/Invalid pinned/);
 }
});
