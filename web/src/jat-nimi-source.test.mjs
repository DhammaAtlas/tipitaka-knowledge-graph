import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildJatakaMahaNimiMap} from './jat-source.mjs';
const raw=readFileSync(new URL('../../data/raw/kn-jat-22.json',import.meta.url));
const book=JSON.parse(raw);
const ranges=[[40,0,4757],[51,1,4850],[51,9,4858],[52,5,4867],[53,3,4876],[53,10,4883]];
test('Nimi exact bilingual scope, six shared translations preserve both Pāli rows',()=>{
 const map=buildJatakaMahaNimiMap(book);
 assert.equal(map.size,165);
 assert.equal(map.get('jat222.4#s4743').bjt_anchor,'kn-jat-22/38-8');
 assert.equal(map.get('jat222.4#s4913').bjt_anchor,'kn-jat-22/56-6');
 const dropped=new Set(ranges.map(([, ,v])=>v+1));
 assert.deepEqual([...map.keys()],Array.from({length:171},(_,i)=>4743+i).filter(v=>!dropped.has(v)).map(v=>'jat222.4#s'+v));
 for(const r of map.values()){
  const [p,i]=r.bjt_anchor.split('/')[1].split('-').map(Number);
  const range=ranges.find(([a,b])=>a===p&&b===i);
  const coord=j=>({page_idx:p,entry_idx:j});
  assert.equal(r.sinhala,book.pages[p].sinh.entries[i].text);
  assert.equal(r.pali,book.pages[p].pali.entries[i].text+(range?'\n'+book.pages[p].pali.entries[i+1].text:''));
  assert.deepEqual(r.source_entries,range?{pali:[coord(i),coord(i+1)],sinhala:[coord(i)]}:undefined);
  assert.equal(r.bjt_anchor_end,range?'kn-jat-22/'+p+'-'+(i+1):undefined);
 }
});
test('Nimi fails closed on changed ranges, markers, prior/next boundaries and missing rows',()=>{
 const reject=change=>{const b=JSON.parse(raw);change(b);assert.throws(()=>buildJatakaMahaNimiMap(b),/alignment/);};
 for(const [p,i,l,v] of [[38,6,'pali','wrong previous close'],[38,7,'sinh','wrong title'],[40,1,'sinh','4758. wrong'],[51,9,'sinh','4858. wrong'],[48,7,'pali','wrong marker'],[54,4,'sinh','wrong marker'],[56,7,'pali','wrong close'],[57,0,'sinh','wrong next']]){
  reject(b=>{b.pages[p][l].entries[i].text=v;});
 }
 reject(b=>{b.pages[41].sinh.entries.pop();});
});
import {createInlineReceiptLoader} from './inline-source.mjs';
import {normalizeManifest} from './manifest.mjs';
import {receiptLinks} from './reading-model.mjs';
function nimiFixtureManifest(){
 const collections=Object.fromEntries(['jat','jat-22','jat-22-2','jat-22-3','jat-22-4'].map(id=>{
  const v=JSON.parse(readFileSync(new URL('../../packs/'+id+'.json',import.meta.url)));return [id,{...v,source:{...v.source,url:'https://raw.githubusercontent.com/pathnirvana/tipitaka.lk/0e53332d94648a5a9a57c2cf54fa3dfd22556486/public/static/text/'+v.filename+'.json',reader:v.source_reader,page_count:v.page_count}}];
 }));return {schema_version:2,build_id:'jat-maha-nimi-test',manifest:{collections}};
}
test('Nimi inline range and ordinary receipts remain exact and reject forged coordinates',async()=>{
 const manifest=normalizeManifest(nimiFixtureManifest()),map=buildJatakaMahaNimiMap(book),load=createInlineReceiptLoader({fetchSource:async()=>new Response(raw)});
 const range=map.get('jat222.4#s4850'),l={manifest,sutta_ref:range.sutta_ref,bjt_anchor:range.bjt_anchor,record:{collection:'jat-22-4',source_entries:range.source_entries,bjt_anchor_end:range.bjt_anchor_end}};
 const got=await load(l);assert.equal(got.pali,range.pali);assert.equal(got.sinhala,range.sinhala);
 assert.deepEqual(receiptLinks(range.sutta_ref,range.bjt_anchor,manifest,l.record),{pali:'https://tipitaka.lk/kn-jat-22/51-1/pali',sinhala:'https://tipitaka.lk/kn-jat-22/51-1/sinh'});
 await assert.rejects(load({...l,record:{collection:'jat-22-4'}}),/does not match/);
 await assert.rejects(load({...l,sutta_ref:'jat222.4#s4851'}),/does not match/);
 await assert.rejects(load({...l,record:{...l.record,collection:'jat-22-3'}}),/Invalid citation/);
 const first=map.get('jat222.4#s4743');assert.equal((await load({manifest,sutta_ref:first.sutta_ref,bjt_anchor:first.bjt_anchor,record:{collection:'jat-22-4'}})).sinhala,first.sinhala);
});
test('Nimi manifest rejects incorrect parent, prefix or reader',()=>{
 for(const changes of [{ref_prefix:'jat221.'},{canonical_book:'jat-22-3'},{filename:'kn-jat-18'},{source_reader:'jat-22-3'}]){
  const f=nimiFixtureManifest(),v=f.manifest.collections['jat-22-4'];Object.assign(v,changes);if(changes.source_reader)v.source.reader=changes.source_reader;
  assert.throws(()=>normalizeManifest(f),/Invalid pinned/);
 }
});
