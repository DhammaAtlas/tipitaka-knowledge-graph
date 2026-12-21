import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {buildVvOpeningMap} from './vv-source.mjs';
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
 assert.equal(canonicalGroups(core.books).length,8);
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
