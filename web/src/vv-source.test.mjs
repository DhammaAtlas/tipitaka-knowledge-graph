import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {buildVvOpeningMap,buildVvCittalataMap,buildVvParicchattakaMap,buildVvManjettakaMap,buildVvMaharathaMap,buildVvPayasiMap,buildVvSunikkhittaMap} from './vv-source.mjs';
const raw=await readFile(new URL('../../data/raw/kn-vv.json',import.meta.url),'utf8').catch(()=>null);
test('Pīṭhavagga native numbering and asymmetric bilingual ranges',{skip:!raw},()=>{
 const data=JSON.parse(raw),map=buildVvOpeningMap(data);
 assert.equal(map.size,154);
 assert.equal(map.get('vv1.5#s01').pali,data.pages[3].pali.entries[4].text);
 assert.deepEqual(map.get('vv1.15#s06').source_entries,{pali:[{page_idx:13,entry_idx:1},{page_idx:13,entry_idx:2}],sinhala:[{page_idx:13,entry_idx:1}]});
 assert.equal(map.get('vv1.17#s07').bjt_anchor,'kn-vv/16-0');
 data.pages[13].sinh.entries[2].text='Not empty';
 assert.throws(()=>buildVvOpeningMap(data),/129–130/);
});

test('browser opens the new galaxy and fetches only its selected shard and exact pinned source',{skip:!raw},async()=>{
 const {createGraphLoader}=await import('./graph-loader.mjs');
 const {createInlineReceiptLoader}=await import('./inline-source.mjs');
 const {canonicalGroups}=await import('./canonical-books.mjs');
 const {webcrypto}=await import('node:crypto');
 const seen=[];
 const loader=createGraphLoader({base:'https://cosmos.test/',fetcher:async u=>{
  seen.push(u.pathname);
  return new Response(await readFile(new URL('../public'+u.pathname,import.meta.url)));
 }});
 const core=await loader.loadCore();
 assert.equal(canonicalGroups(core.books).length,14);assert.ok(canonicalGroups(core.books).some(x=>x.id==='nc'));
 assert.ok(canonicalGroups(core.books).some(x=>x.id==='vv'));
 assert.deepEqual(seen,['/data/core_graph.json']);
 const receipt=await loader.loadReceipt('vv1.15#s06','kn-vv/13-1');
 assert.deepEqual(seen,['/data/core_graph.json','/data/collections/vv.json']);
 const sourceRequests=[];
 const load=createInlineReceiptLoader({digest:b=>webcrypto.subtle.digest('SHA-256',b),fetchSource:async u=>{
  sourceRequests.push(String(u));
  return new Response(raw);
 }});
 const loc={manifest:receipt.manifest,sutta_ref:'vv1.15#s06',bjt_anchor:receipt.anchor,record:receipt.record};
 const pair=await load(loc);
 const original=JSON.parse(raw).pages[13];
 assert.equal(pair.pali,original.pali.entries[1].text+'\n'+original.pali.entries[2].text);
 assert.equal(pair.sinhala,original.sinh.entries[1].text);
 assert.equal(sourceRequests.length,1);
 await assert.rejects(load({...loc,record:{...loc.record,bjt_anchor_end:'kn-vv/13-3'}}),/does not match/);
});

test('Cittalatāvagga replays all BJT rows and the triple-to-single Sinhala receipt',{skip:!raw},()=>{
 const book=JSON.parse(raw),map=buildVvCittalataMap(book),r=map.get('vv2.1#s08');
 assert.equal(map.size,115);
 assert.equal(r.pali,book.pages[17].pali.entries.slice(9,12).map(x=>x.text).join('\n'));
 assert.equal(r.sinhala,book.pages[17].sinh.entries[9].text);
 assert.equal(r.bjt_anchor_end,'kn-vv/17-11');
 assert.equal(map.get('vv2.11#s07').bjt_anchor,'kn-vv/28-3');
 book.pages[17].sinh.entries[11].text='not empty';
 assert.throws(()=>buildVvCittalataMap(book),/continuation/);
});

test('Cittalatāvagga is a lazy child of the existing Vimānavatthu galaxy',{skip:!raw},async()=>{
 const {createGraphLoader}=await import('./graph-loader.mjs');
 const {createInlineReceiptLoader}=await import('./inline-source.mjs');
 const {canonicalGroups}=await import('./canonical-books.mjs');
 const {webcrypto}=await import('node:crypto');
 const seen=[], ref='vv2.1#s08', anchor='kn-vv/17-9';
 const loader=createGraphLoader({base:'https://cosmos.test/',fetcher:async u=>{
  seen.push(u.pathname);return new Response(await readFile(new URL('../public'+u.pathname,import.meta.url)));
 }});
 const core=await loader.loadCore(),groups=canonicalGroups(core.books);
 assert.equal(groups.length,14);assert.ok(groups.some(x=>x.id==='nc'));
 assert.deepEqual(groups.find(x=>x.id==='vv').packs,['vv','vv-2','vv-3','vv-4','vv-5','vv-6','vv-7']);
 const r=await loader.loadReceipt(ref,anchor);
 assert.deepEqual(seen,['/data/core_graph.json','/data/collections/vv-2.json']);
 const load=createInlineReceiptLoader({digest:b=>webcrypto.subtle.digest('SHA-256',b),fetchSource:async()=>new Response(raw)});
 const loc={manifest:r.manifest,sutta_ref:ref,bjt_anchor:anchor,record:r.record};
 const pair=await load(loc), b=JSON.parse(raw).pages[17];
 assert.equal(pair.pali,b.pali.entries.slice(9,12).map(x=>x.text).join('\n'));
 assert.equal(pair.sinhala,b.sinh.entries[9].text);
 await assert.rejects(load({...loc,record:{...loc.record,bjt_anchor_end:'kn-vv/17-10'}}),/does not match/);
});

test('Pāricchattakavagga retains the abbreviated native row and asymmetric start',{skip:!raw},()=>{
 const book=JSON.parse(raw), map=buildVvParicchattakaMap(book);
 assert.equal(map.size,144);
 assert.equal(map.get('vv3.1#s01').bjt_anchor_end,'kn-vv/29-3');
 assert.deepEqual(map.get('vv3.1#s01').source_entries,{pali:[{page_idx:29,entry_idx:2},{page_idx:29,entry_idx:3}],sinhala:[{page_idx:29,entry_idx:2}]});
 assert.equal(map.get('vv3.5#s22').pali,book.pages[36].pali.entries[1].text);
 assert.equal(map.get('vv3.5#s22').bjt_anchor,'kn-vv/36-1');
 assert.equal(map.get('vv3.5#s22').source_entries,undefined);
 assert.ok(![...map.values()].some(row=>row.bjt_anchor==='kn-vv/35-0'));
 assert.equal(map.get('vv3.10#s09').bjt_anchor,'kn-vv/43-13');
 book.pages[29].sinh.entries[3].text='unexpected translation';
 assert.throws(()=>buildVvParicchattakaMap(book),/continuation/);
});

test('Mañjeṭṭhakavagga reads all exact paired verses and excludes the recitation marker',{skip:!raw},()=>{
 const book=JSON.parse(raw),map=buildVvManjettakaMap(book),rows=[...map.values()];
 assert.equal(map.size,168);
 assert.equal(rows[0].bjt_anchor,'kn-vv/44-2');
 assert.equal(rows.at(-1).bjt_anchor,'kn-vv/59-9');
 assert.ok(!rows.some(row=>row.bjt_anchor==='kn-vv/50-7'));
 for(const [i,row] of rows.entries()){
  const [p,e]=row.bjt_anchor.split('/')[1].split('-').map(Number);
  assert.equal(row.pali,book.pages[p].pali.entries[e].text);
  assert.equal(row.sinhala,book.pages[p].sinh.entries[e].text);
  assert.match(row.pali,new RegExp('^'+(690+i)+'\\.'));
  assert.equal(row.source_entries,undefined);
 }
 book.pages[50].sinh.entries[7].level=2;
 assert.throws(()=>buildVvManjettakaMap(book),/recitation marker/);
});

test('Mahārathavagga keeps both Pāli rows with one native Sinhala passage',{skip:!raw},()=>{
 const book=JSON.parse(raw),map=buildVvMaharathaMap(book),shared=map.get('vv5.14#s27');
 assert.equal(map.size,190);
 assert.equal(map.get('vv5.1#s01').bjt_anchor,'kn-vv/60-2');
 assert.equal(map.get('vv5.14#s32').bjt_anchor,'kn-vv/80-3');
 assert.equal(shared.bjt_anchor,'kn-vv/79-6');
 assert.equal(shared.bjt_anchor_end,'kn-vv/79-7');
 assert.deepEqual(shared.source_entries,{pali:[{page_idx:79,entry_idx:6},{page_idx:79,entry_idx:7}],sinhala:[{page_idx:79,entry_idx:6}]});
 for(const row of map.values()){
  const [p,e]=row.bjt_anchor.split('/')[1].split('-').map(Number);
  assert.equal(row.pali,book.pages[p].pali.entries.slice(e,e+(row===shared?2:1)).map(x=>x.text).join('\n'));
  assert.equal(row.sinhala,book.pages[p].sinh.entries[e].text);
 }
 book.pages[79].sinh.entries[7].text='unexpected translation';
 assert.throws(()=>buildVvMaharathaMap(book),/continuation/);
});

test('Pāyāsivagga checks 66 exact native paired verses and the next heading',{skip:!raw},()=>{
 const source=JSON.parse(raw), rows=[...buildVvPayasiMap(source).values()];
 assert.equal(rows.length,66);
 assert.equal(rows[0].bjt_anchor,'kn-vv/81-2');
 assert.equal(rows.at(-1).bjt_anchor,'kn-vv/88-6');
 for(const [i,row] of rows.entries()){
  const [p,e]=row.bjt_anchor.split('/')[1].split('-').map(Number);
  assert.equal(row.pali,source.pages[p].pali.entries[e].text);
  assert.equal(row.sinhala,source.pages[p].sinh.entries[e].text);
  assert.match(row.pali,new RegExp('^'+(1049+i)+'[.]'));
 }
 source.pages[89].pali.entries[0].level=1;
 assert.throws(()=>buildVvPayasiMap(source),/boundary/);
});

test('Sunikkhittavagga preserves four exact asymmetric alignments and fails on a different book ending',{skip:!raw},()=>{
 const data=JSON.parse(raw), rows=[...buildVvSunikkhittaMap(data).values()];
 assert.equal(rows.length,173);
 assert.equal(rows[0].bjt_anchor,'kn-vv/89-2');
 assert.equal(rows.at(-1).bjt_anchor,'kn-vv/108-3');
 assert.deepEqual(rows.filter(r=>r.source_entries).map(r=>[r.bjt_anchor,r.bjt_anchor_end]),[
  ['kn-vv/91-7','kn-vv/91-8'],['kn-vv/95-6','kn-vv/95-7'],['kn-vv/95-8','kn-vv/95-9'],['kn-vv/96-5','kn-vv/96-6']
 ]);
 for(const r of rows){
  const [p,e]=r.bjt_anchor.split('/')[1].split('-').map(Number);
  assert.equal(r.pali,data.pages[p].pali.entries.slice(e,e+(r.source_entries?2:1)).map(x=>x.text).join('\n'));
  assert.equal(r.sinhala,data.pages[p].sinh.entries[e].text);
 }
 data.pages[108].pali.entries[9].text='other';
 assert.throws(()=>buildVvSunikkhittaMap(data),/end of book/);
});
