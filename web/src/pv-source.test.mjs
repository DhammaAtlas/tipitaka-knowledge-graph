import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {webcrypto} from 'node:crypto';
import {normalizeManifest} from './manifest.mjs';
import {createInlineReceiptLoader} from './inline-source.mjs';
import {buildPvUragaMap,buildPvUbbariMap,buildPvCulaMap,buildPvMahaMap} from './pv-source.mjs';
const raw=await readFile(new URL('../../data/raw/kn-pv.json',import.meta.url),'utf8').catch(()=>null);
test('Petavatthu reader replays the exact opening, typography variant and final anchors',{skip:!raw},()=>{
 const m=buildPvUragaMap(JSON.parse(raw));
 assert.equal(m.size,94);
 assert.equal(m.get('pv1.1#s01').bjt_anchor,'kn-pv/0-5');
 assert.equal(m.get('pv1.12#s10').bjt_anchor,'kn-pv/9-9');
 assert.match([...m.values()][53].sinhala,/^54 /);
 assert.equal(m.has('pv2.1#s01'),false);
});
test('Petavatthu reader rejects wrong book and misleading note or verse',{skip:!raw},()=>{
 for(const change of [b=>b.filename='kn-vv',b=>b.pages[5].pali.entries[0].text='Mistaken pair',b=>b.pages[5].sinh.entries[11].text='55 X']){
  const b=JSON.parse(raw);change(b);assert.throws(()=>buildPvUragaMap(b),/Uragavagga/);
 }
});
test('Ubbarīvagga keeps the pinned chapter and its twelve shared Sinhala ranges',{skip:!raw},()=>{
 const m=buildPvUbbariMap(JSON.parse(raw));
 assert.equal(m.size,282);
 assert.equal(m.get('pv2.1#s01').bjt_anchor,'kn-pv/10-3');
 assert.equal(m.get('pv2.13#s19').bjt_anchor,'kn-pv/36-9');
 const ranges=[...m.values()].filter(r=>r.source_entries);
 assert.equal(ranges.length,12);
 const four=m.get('pv2.12#s05');
 assert.equal(four.bjt_anchor_end,'kn-pv/34-3');
 assert.equal(four.source_entries.pali.length,4);
 assert.equal(four.source_entries.sinhala.length,1);
 assert.equal(four.pali.match(/^\d+\./gm).length,4);
 assert.match(four.sinhala,/^355-356-357-358\. /);
});
test('Ubbarīvagga rejects damaged range continuations and chapter boundaries',{skip:!raw},()=>{
 for(const change of [b=>b.pages[34].sinh.entries[2].text='unexpected second Sinhala translation',
  b=>b.pages[37].pali.entries[0].text='4. Unexpected heading',
  b=>b.pages[17].pali.entries[2].type='gatha']){
  const b=JSON.parse(raw);change(b);assert.throws(()=>buildPvUbbariMap(b),/Ubbarīvagga/);
 }
});
test('Cūḷavagga replays 130 exact pairs, including four unsplit Sinhala translations',{skip:!raw},()=>{
 const b=JSON.parse(raw),m=buildPvCulaMap(b);
 assert.equal(m.size,130);
 assert.equal(m.get('pv3.1#s01').bjt_anchor,'kn-pv/37-3');
 assert.equal(m.get('pv3.10#s10').bjt_anchor,'kn-pv/48-13');
 assert.equal(m.has('pv3.10#s11'),false);
 assert.equal(m.has('pv4.1#s01'),false);
 const expected=[['pv3.2#s12',39,9],['pv3.2#s15',40,1],['pv3.5#s05',43,5],['pv3.6#s07',44,10]];
 assert.deepEqual([...m.values()].filter(r=>r.source_entries).map(r=>r.sutta_ref),expected.map(([ref])=>ref));
 for(const [ref,p,i] of expected){
  const pair=m.get(ref);
  assert.equal(pair.bjt_anchor,'kn-pv/'+p+'-'+i);
  assert.equal(pair.bjt_anchor_end,'kn-pv/'+p+'-'+(i+1));
  assert.deepEqual(pair.source_entries,{pali:[{page_idx:p,entry_idx:i},{page_idx:p,entry_idx:i+1}],sinhala:[{page_idx:p,entry_idx:i}]});
  assert.equal(pair.pali,b.pages[p].pali.entries.slice(i,i+2).map(x=>x.text).join('\n'));
  assert.equal(pair.sinhala,b.pages[p].sinh.entries[i].text);
 }
});
test('Cūḷavagga rejects misnumbered continuations, duplicate Sinhala and wrong chapter ending',{skip:!raw},()=>{
 for(const change of [b=>b.pages[39].pali.entries[10].text='426. wrong',
  b=>b.pages[43].sinh.entries[6].text='extra translation',
  b=>b.pages[49].pali.entries[0].text='5. wrong']){
  const b=JSON.parse(raw);change(b);assert.throws(()=>buildPvCulaMap(b),/Cūḷavagga/);
 }
});
test('Cūḷavagga inline loader authenticates source and rejects same-range coordinate tampering',{skip:!raw},async()=>{
 const url='https://raw.githubusercontent.com/pathnirvana/tipitaka.lk/0e53332d94648a5a9a57c2cf54fa3dfd22556486/public/static/text/kn-pv.json';
 const meta={titles:{en:'Petavatthu',pi:'පෙතවත්ථු',si:'ප්‍රේතවස්තු'},color:'#ffaa00',canonical_book:'pv'};
 const pin={url,sha256:'c346585b40bc6f638fa63b070398932c6bbfe7ebdcd1912eca2ef2d52dd87454',page_count:80};
 const manifest=normalizeManifest({schema_version:2,build_id:'pv3-test',manifest:{collections:{
  pv:{...meta,source:{...pin,reader:'pv'},ref_prefix:'pv1.'},
  'pv-3':{...meta,source:{...pin,reader:'pv-3'},ref_prefix:'pv3.'},
 }}});
 const load=createInlineReceiptLoader({digest:bytes=>webcrypto.subtle.digest('SHA-256',bytes),fetchSource:async u=>{
  assert.equal(u,url);
  return new Response(raw);
 }});
 const pair=buildPvCulaMap(JSON.parse(raw)).get('pv3.2#s12');
 const {source_entries,...visible}=pair;
 const record={collection:'pv-3',bjt_anchor_end:pair.bjt_anchor_end,source_entries};
 const loc={manifest,record,sutta_ref:pair.sutta_ref,bjt_anchor:pair.bjt_anchor};
 assert.deepEqual(await load(loc),visible);
 await assert.rejects(load({...loc,record:{...record,source_entries:{...source_entries,sinhala:[{page_idx:39,entry_idx:10}]}}}),/pinned passage/);
});

test('Mahāvagga replays exact 526–823 across the sixteen native poems',{skip:!raw},()=>{
 const book=JSON.parse(raw), map=buildPvMahaMap(book), pairs=[...map.values()];
 assert.equal(pairs.length,298);
 assert.equal(pairs[0].bjt_anchor,'kn-pv/49-2');
 assert.equal(pairs.at(-1).sutta_ref,'pv4.16#s09');
 assert.equal(pairs.at(-1).bjt_anchor,'kn-pv/79-12');
 assert.equal(pairs.filter(p=>p.sutta_ref.endsWith('#s01')).length,16);
 for(const [i,pair] of pairs.entries()){
  const [p,j]=pair.bjt_anchor.split('/')[1].split('-').map(Number);
  assert.equal(pair.pali,book.pages[p].pali.entries[j].text);
  assert.equal(pair.sinhala,book.pages[p].sinh.entries[j].text);
  assert.ok(pair.pali.startsWith((526+i)+'. '));
  assert.ok(pair.sinhala.startsWith((526+i)+'. '));
  assert.equal(pair.source_entries,undefined);
 }
 const b=JSON.parse(raw);
 b.pages[65].sinh.entries[9].text='misplaced passage';
 assert.throws(()=>buildPvMahaMap(b),/Mahāvagga source layout: 65-9/);
});

test('Mahāvagga inline reader validates the pinned source and refuses wrong anchors',{skip:!raw},async()=>{
 const url='https://raw.githubusercontent.com/pathnirvana/tipitaka.lk/0e53332d94648a5a9a57c2cf54fa3dfd22556486/public/static/text/kn-pv.json';
 const meta={titles:{en:'Petavatthu',pi:'පෙතවත්ථු',si:'ප්‍රේතවස්තු'},color:'#ffaa00',canonical_book:'pv'};
 const pin={url,sha256:'c346585b40bc6f638fa63b070398932c6bbfe7ebdcd1912eca2ef2d52dd87454',page_count:80};
 const manifest=normalizeManifest({schema_version:2,build_id:'pv4-test',manifest:{collections:{
  pv:{...meta,source:{...pin,reader:'pv'},ref_prefix:'pv1.'},
  'pv-4':{...meta,source:{...pin,reader:'pv-4'},ref_prefix:'pv4.'},
 }}});
 const load=createInlineReceiptLoader({digest:bytes=>webcrypto.subtle.digest('SHA-256',bytes),fetchSource:async u=>{
  assert.equal(u,url);
  return new Response(raw);
 }});
 const pair=buildPvMahaMap(JSON.parse(raw)).get('pv4.3#s01');
 const loc={manifest,record:{collection:'pv-4'},sutta_ref:pair.sutta_ref,bjt_anchor:pair.bjt_anchor};
 assert.deepEqual(await load(loc),pair);
 await assert.rejects(load({...loc,bjt_anchor:'kn-pv/66-2'}),/pinned passage/);
});
