import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildJatakaMahaBhuridattaMap} from './jat-source.mjs';
import {createInlineReceiptLoader} from './inline-source.mjs';
import {normalizeManifest} from './manifest.mjs';
import {receiptLinks} from './reading-model.mjs';
const raw=readFileSync(new URL('../../data/raw/kn-jat-22-6.json',import.meta.url)),book=JSON.parse(raw);
test('Bhūridatta exact 199 paired stanzas and exclusions',()=>{
 const m=buildJatakaMahaBhuridattaMap(book);
 assert.deepEqual([...m.keys()],Array.from({length:199},(_,i)=>'jat224.6#s'+(5084+i)));
 assert.equal(m.get('jat224.6#s5084').bjt_anchor,'kn-jat-22-6/0-1');
 assert.equal(m.get('jat224.6#s5282').bjt_anchor,'kn-jat-22-6/20-5');
 for(const r of m.values()){const [p,i]=r.bjt_anchor.split('/')[1].split('-').map(Number);assert.equal(r.pali,book.pages[p].pali.entries[i].text);assert.equal(r.sinhala,book.pages[p].sinh.entries[i].text);assert.equal(r.source_entries,undefined);}
});
test('Bhūridatta fails closed on altered numbered row, cue, marker or boundary',()=>{
 for(const [p,i,lane] of [[0,0,'pali'],[0,1,'sinh'],[1,2,'pali'],[11,4,'pali'],[13,1,'sinh'],[20,6,'pali'],[20,7,'sinh']]){
  const b=JSON.parse(raw);b.pages[p][lane].entries[i].text='wrong';assert.throws(()=>buildJatakaMahaBhuridattaMap(b),/alignment/);
 }
});
function fixture(){
 const collections=Object.fromEntries(['jat','jat-22-6'].map(id=>{const v=JSON.parse(readFileSync(new URL('../../packs/'+id+'.json',import.meta.url)));return [id,{...v,source:{...v.source,url:'https://raw.githubusercontent.com/pathnirvana/tipitaka.lk/0e53332d94648a5a9a57c2cf54fa3dfd22556486/public/static/text/'+v.filename+'.json',reader:v.source_reader,page_count:v.page_count}}];}));
 return {schema_version:2,build_id:'jat-maha-bhuridatta-test',manifest:{collections}};
}
test('Bhūridatta loader verifies exact source bytes, links and prefix',async()=>{
 const manifest=normalizeManifest(fixture()),row=buildJatakaMahaBhuridattaMap(book).get('jat224.6#s5084');
 const load=createInlineReceiptLoader({fetchSource:async()=>new Response(raw)}),l={manifest,sutta_ref:row.sutta_ref,bjt_anchor:row.bjt_anchor,record:{collection:'jat-22-6'}};
 const got=await load(l);assert.equal(got.pali,row.pali);assert.equal(got.sinhala,row.sinhala);
 assert.deepEqual(receiptLinks(row.sutta_ref,row.bjt_anchor,manifest,l.record),{pali:'https://tipitaka.lk/kn-jat-22-6/0-1/pali',sinhala:'https://tipitaka.lk/kn-jat-22-6/0-1/sinh'});
 await assert.rejects(load({...l,sutta_ref:'jat224.6#s5282'}),/does not match/);
 await assert.rejects(load({...l,record:{collection:'jat'}}),/Invalid citation/);
});
test('Bhūridatta manifest fails closed for altered prefix, parent or filename',()=>{
 for(const changes of [{ref_prefix:'jat223.'},{canonical_book:'jat-22-5'},{filename:'kn-jat-22'}]){
  const f=fixture();Object.assign(f.manifest.collections['jat-22-6'],changes);assert.throws(()=>normalizeManifest(f),/Invalid pinned/);
 }
});
