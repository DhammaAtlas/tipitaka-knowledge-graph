import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildJatakaMahaSamaMap,buildJatakaMahaMahajanakaMap,buildJatakaMahaTemiyaMap} from './jat-source.mjs';
import {createInlineReceiptLoader} from './inline-source.mjs';
import {normalizeManifest} from './manifest.mjs';
import {receiptLinks} from './reading-model.mjs';
const raw=readFileSync(new URL('../../data/raw/kn-jat-22.json',import.meta.url));
const sourceBook=JSON.parse(raw),pack=id=>JSON.parse(readFileSync(new URL('../../packs/'+id+'.json',import.meta.url)));
function fixtureManifest(){
 const collections=Object.fromEntries(['jat','jat-22','jat-22-2','jat-22-3'].map(id=>{
  const v=pack(id);return [id,{...v,source:{...v.source,url:'https://raw.githubusercontent.com/pathnirvana/tipitaka.lk/0e53332d94648a5a9a57c2cf54fa3dfd22556486/public/static/text/'+v.filename+'.json',reader:v.source_reader,page_count:v.page_count}}];
 }));
 return {schema_version:2,build_id:'jat-maha-sama-test',manifest:{collections}};
}
test('Sāma source map: exact 125 one-to-one native rows, delimiter exception and strict boundaries',()=>{
 const map=buildJatakaMahaSamaMap(sourceBook);
 assert.equal(map.size,125);assert.deepEqual([...map.keys()],Array.from({length:125},(_,i)=>'jat221.3#s'+(4618+i)));
 assert.equal(map.get('jat221.3#s4618').bjt_anchor,'kn-jat-22/27-1');assert.equal(map.get('jat221.3#s4742').bjt_anchor,'kn-jat-22/38-5');
 for(const r of map.values()){
  const [p,i]=r.bjt_anchor.split('/')[1].split('-').map(Number);
  assert.equal(r.pali,sourceBook.pages[p].pali.entries[i].text);assert.equal(r.sinhala,sourceBook.pages[p].sinh.entries[i].text);assert.equal(r.source_entries,undefined);assert.equal(r.bjt_anchor_end,undefined);
 }
 assert.equal(map.get('jat221.3#s4632').sinhala,sourceBook.pages[28].sinh.entries[5].text);
 assert(!map.has('jat221.3#s4743'));assert(!map.has('jat220.2#s4616'));
 const reject=change=>{const b=JSON.parse(raw);change(b);assert.throws(()=>buildJatakaMahaSamaMap(b),/alignment/);};
 for(const [p,i,text] of [[26,8,'Wrong'],[27,0,'Wrong'],[27,1,'4618-4619. Wrong'],[28,5,'4633 Wrong'],[38,5,''],[38,6,'Wrong'],[38,7,'Wrong']]){
  reject(b=>{b.pages[p].sinh.entries[i].text=text;});
 }
 reject(b=>{b.pages[27].pali.entries[1].type='paragraph';});
 reject(b=>{b.pages[29].sinh.entries.pop();});
});
test('Sāma inline source receipt is exact, no false range/cross-shard receipt; Mahājanaka range still loads independently',async()=>{
 const manifest=normalizeManifest(fixtureManifest()),map=buildJatakaMahaSamaMap(sourceBook),load=createInlineReceiptLoader({fetchSource:async()=>new Response(raw)});
 const locator={manifest,sutta_ref:'jat221.3#s4632',bjt_anchor:'kn-jat-22/28-5',record:{collection:'jat-22-3'}};
 const r=map.get(locator.sutta_ref);assert.equal((await load(locator)).pali,r.pali);assert.equal((await load(locator)).sinhala,r.sinhala);
 assert.deepEqual(receiptLinks(r.sutta_ref,r.bjt_anchor,manifest,locator.record),{pali:'https://tipitaka.lk/kn-jat-22/28-5/pali',sinhala:'https://tipitaka.lk/kn-jat-22/28-5/sinh'});
 await assert.rejects(load({...locator,bjt_anchor:'kn-jat-22/28-6'}),/does not match/);
 await assert.rejects(load({...locator,bjt_anchor:'kn-jat-22/38-7'}),/does not match/);
 await assert.rejects(load({...locator,record:{collection:'jat-22-2'}}),/Invalid citation/);
 await assert.rejects(load({...locator,sutta_ref:'jat221.3#s4616',bjt_anchor:'kn-jat-22/26-6'}),/does not match/);
 await assert.rejects(load({...locator,sutta_ref:'jat221.3#s4743',bjt_anchor:'kn-jat-22/38-8'}),/does not match/);
 await assert.rejects(load({...locator,record:{...locator.record,bjt_anchor_end:'kn-jat-22/28-6',source_entries:{pali:[{page_idx:28,entry_idx:5},{page_idx:28,entry_idx:6}],sinhala:[{page_idx:28,entry_idx:5}]}}}),/does not match/);
 const previous=buildJatakaMahaMahajanakaMap(sourceBook).get('jat220.2#s4490');
 const l={manifest,sutta_ref:previous.sutta_ref,bjt_anchor:previous.bjt_anchor,record:{collection:'jat-22-2',source_entries:previous.source_entries,bjt_anchor_end:previous.bjt_anchor_end}};
 assert.equal((await load(l)).pali,previous.pali);assert.equal((await load(l)).sinhala,previous.sinhala);
 await assert.rejects(load({...l,record:{...l.record,collection:'jat-22-3'}}),/Invalid citation/);
 const first=buildJatakaMahaTemiyaMap(sourceBook).get('jat22.1#s4320');
 const t={manifest,sutta_ref:first.sutta_ref,bjt_anchor:first.bjt_anchor,record:{collection:'jat-22'}};
 assert.equal((await load(t)).pali,first.pali);assert.equal((await load(t)).sinhala,first.sinhala);
});
test('Sāma manifests refuse mismatched legacy prefix, parent and filename',()=>{
 for(const changes of [{ref_prefix:'jat220.'},{canonical_book:'jat-22-2'},{filename:'kn-jat-18'},{source_reader:'jat-22-2'}]){
  const fixture=fixtureManifest(),v=fixture.manifest.collections['jat-22-3'];Object.assign(v,changes);
  if(changes.source_reader)v.source.reader=changes.source_reader;
  assert.throws(()=>normalizeManifest(fixture),/Invalid pinned/);
 }
});
