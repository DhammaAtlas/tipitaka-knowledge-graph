import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildJatakaMahaVessantaraMap} from './jat-source.mjs';
const raw=readFileSync(new URL('../../data/raw/kn-jat-22-10.json',import.meta.url));
const book=JSON.parse(raw);
const ranges=[[12,5,6261],[12,7,6263],[12,9,6265],[12,11,6267],[15,4,6299],[18,9,6338],[21,5,6369],[22,1,6376],[55,1,6770],[58,7,6813],[58,9,6815],[60,7,6835]];
test('Vessantara exact bilingual scope, twelve shared translations preserve both Pāli rows',()=>{
 const map=buildJatakaMahaVessantaraMap(book);
 assert.equal(map.size,781);
 assert.equal(map.get('jat228.10#s6112').bjt_anchor,'kn-jat-22-10/0-1');
 assert.equal(map.get('jat228.10#s6905').bjt_anchor,'kn-jat-22-10/66-5');
 const dropped=new Set(ranges.map(([, ,v])=>v+1));
 assert.deepEqual([...map.keys()],Array.from({length:794},(_,i)=>6112+i).filter(v=>v!==6792&&!dropped.has(v)).map(v=>'jat228.10#s'+v));
 for(const r of map.values()){
  const [p,i]=r.bjt_anchor.split('/')[1].split('-').map(Number);
  const range=ranges.find(([a,b])=>a===p&&b===i);
  const coord=j=>({page_idx:p,entry_idx:j});
  assert.equal(r.sinhala,book.pages[p].sinh.entries[i].text);
  assert.equal(r.pali,book.pages[p].pali.entries[i].text+(range?'\n'+book.pages[p].pali.entries[i+1].text:''));
  assert.deepEqual(r.source_entries,range?{pali:[coord(i),coord(i+1)],sinhala:[coord(i)]}:undefined);
  assert.equal(r.bjt_anchor_end,range?'kn-jat-22-10/'+p+'-'+(i+1):undefined);
 }
});
test('Vessantara fails closed on changed ranges, markers, prior and closing boundaries and missing rows',()=>{
 const reject=change=>{const b=JSON.parse(raw);change(b);assert.throws(()=>buildJatakaMahaVessantaraMap(b),/alignment/);};
 for(const [p,i,l,v] of [[0,0,'sinh','wrong title'],[12,6,'sinh','6262. wrong'],[60,7,'sinh','6835. wrong'],[1,3,'sinh','wrong structural marker'],[66,7,'pali','wrong close'],[66,9,'sinh','wrong book colophon'],[8,1,'sinh','6211. wrong'],[57,0,'pali','6792. wrong']]){
  reject(b=>{b.pages[p][l].entries[i].text=v;});
 }
 reject(b=>{b.pages[40].sinh.entries.pop();});
});
import {createInlineReceiptLoader} from './inline-source.mjs';
import {normalizeManifest} from './manifest.mjs';
import {receiptLinks} from './reading-model.mjs';
function vessantaraFixtureManifest(){
 const collections=Object.fromEntries(['jat','jat-22-6','jat-22-10'].map(id=>{
  const v=JSON.parse(readFileSync(new URL('../../packs/'+id+'.json',import.meta.url)));return [id,{...v,source:{...v.source,url:'https://raw.githubusercontent.com/pathnirvana/tipitaka.lk/0e53332d94648a5a9a57c2cf54fa3dfd22556486/public/static/text/'+v.filename+'.json',reader:v.source_reader,page_count:v.page_count}}];
 }));return {schema_version:2,build_id:'jat-maha-vessantara-test',manifest:{collections}};
}
test('Vessantara inline range and ordinary receipts remain exact and reject forged coordinates',async()=>{
 const manifest=normalizeManifest(vessantaraFixtureManifest()),map=buildJatakaMahaVessantaraMap(book),load=createInlineReceiptLoader({fetchSource:async()=>new Response(raw)});
 const range=map.get('jat228.10#s6261'),l={manifest,sutta_ref:range.sutta_ref,bjt_anchor:range.bjt_anchor,record:{collection:'jat-22-10',source_entries:range.source_entries,bjt_anchor_end:range.bjt_anchor_end}};
 const got=await load(l);assert.equal(got.pali,range.pali);assert.equal(got.sinhala,range.sinhala);
 assert.deepEqual(receiptLinks(range.sutta_ref,range.bjt_anchor,manifest,l.record),{pali:'https://tipitaka.lk/kn-jat-22-10/12-5/pali',sinhala:'https://tipitaka.lk/kn-jat-22-10/12-5/sinh'});
 await assert.rejects(load({...l,record:{collection:'jat-22-10'}}),/does not match/);
 await assert.rejects(load({...l,sutta_ref:'jat228.10#s6262'}),/does not match/);
 await assert.rejects(load({...l,record:{...l.record,collection:'jat-22-6'}}),/Invalid citation/);
 const first=map.get('jat228.10#s6112');assert.equal((await load({manifest,sutta_ref:first.sutta_ref,bjt_anchor:first.bjt_anchor,record:{collection:'jat-22-10'}})).sinhala,first.sinhala);
});
test('Vessantara manifest rejects incorrect parent, prefix or reader',()=>{
 for(const changes of [{ref_prefix:'jat221.'},{canonical_book:'jat-22-6'},{filename:'kn-jat-18'},{source_reader:'jat-22-6'}]){
  const f=vessantaraFixtureManifest(),v=f.manifest.collections['jat-22-10'];Object.assign(v,changes);if(changes.source_reader)v.source.reader=changes.source_reader;
  assert.throws(()=>normalizeManifest(f),/Invalid pinned/);
 }
});
