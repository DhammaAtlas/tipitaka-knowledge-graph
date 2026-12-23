import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildJatakaMap} from './jat-source.mjs';
import {createInlineReceiptLoader} from './inline-source.mjs';
import {normalizeManifest} from './manifest.mjs';
const raw=readFileSync(new URL('../../data/raw/kn-jat.json',import.meta.url));
const pack=JSON.parse(readFileSync(new URL('../../packs/jat.json',import.meta.url)));
const manifest=normalizeManifest({schema_version:2,build_id:'jat-test',manifest:{collections:{jat:{...pack,source:{...pack.source,url:'https://raw.githubusercontent.com/pathnirvana/tipitaka.lk/0e53332d94648a5a9a57c2cf54fa3dfd22556486/public/static/text/kn-jat.json',reader:'jat',page_count:102}}}}});
test('Ekakanipāta validates all 150 exact paired rows and trailing story headings',()=>{
 const map=buildJatakaMap(JSON.parse(raw));
 assert.equal(map.size,150);assert.equal(map.get('jat1.1#s01').bjt_anchor,'kn-jat/0-7');assert.equal(map.get('jat1.150#s150').bjt_anchor,'kn-jat/29-6');
 assert(!map.has('jat1.151#s151'));
 for(const i of [7,8]){const bad=JSON.parse(raw);bad.pages[0].sinh.entries[i].text='2. Wrong';assert.throws(()=>buildJatakaMap(bad),/alignment/);}
});
test('Jātaka live reader binds the exact trailing-head receipt and rejects an adjacent story',async()=>{
 const load=createInlineReceiptLoader({fetchSource:async()=>new Response(raw)});
 const locator={manifest,sutta_ref:'jat1.1#s01',bjt_anchor:'kn-jat/0-7',record:{collection:'jat'}};
 const receipt=await load(locator);assert.equal(receipt.pali,JSON.parse(raw).pages[0].pali.entries[7].text);
 assert.equal(receipt.sinhala,JSON.parse(raw).pages[0].sinh.entries[7].text);
 await assert.rejects(load({...locator,bjt_anchor:'kn-jat/0-9'}),/does not match/);
});

// Test the pack-derived title sharding rather than assuming titles are in core.
import {createGraphLoader} from './graph-loader.mjs';
import {commandOptions} from './command-search.mjs';
test('deferred title search keeps the initial core small and loads exact title and passage independently',async()=>{
 const base=new URL('../public/',import.meta.url),requested=[];
 const loader=createGraphLoader({base:base.href,fetcher:async url=>{
   const path=new URL(url).pathname.slice(base.pathname.length);
   requested.push(path);
   return new Response(readFileSync(new URL(path,base)));
 }});
 const core=await loader.loadCore();
 assert.deepEqual(requested,['data/core_graph.json']);
 assert(!core.nodes.has('jat1.1'));
 const titles=await loader.loadTitleIndex('jat');
 assert.equal(titles.length,150);assert.deepEqual(requested,['data/core_graph.json','data/titles/jat.json']);
 const groups=commandOptions({query:'Apaṇṇaka',nodes:titles,books:core.books,scope:'jat'});
 assert.equal(groups.get('sutta')[0].id,'jat1.1');
 assert.equal(loader.snapshot().nodes.has('jat1.1'),true);
 assert.equal(loader.snapshot().nodes.has('jat1.1#s01'),false);
 assert.equal(loader.snapshot().loadedBooks.size,0);
 const merged=await loader.loadShard('jat');
 assert.equal(merged.nodes.get('jat1.1').name_pali,titles[0].name_pali);
 assert(merged.nodes.has('jat1.1#s01'));
 assert.deepEqual(requested,['data/core_graph.json','data/titles/jat.json','data/collections/jat.json']);
});

import {buildJatakaDukaMap} from './jat-source.mjs';
test('Dukanipāta native 207 stanzas resolve to 206 exact paired receipts, including 249–250',()=>{
 const book=JSON.parse(raw),map=buildJatakaDukaMap(book);
 assert.equal(map.size,206);
 assert.equal(map.get('jat2.1#s151').bjt_anchor,'kn-jat/30-2');
 assert.equal(map.get('jat2.100#s357').bjt_anchor,'kn-jat/60-6');
 const row=map.get('jat2.49#s249');
 assert.equal(row.bjt_anchor_end,'kn-jat/45-3');
 assert.equal(row.sinhala,book.pages[45].sinh.entries[2].text);
 assert.equal(row.pali,book.pages[45].pali.entries[2].text+'\n'+book.pages[45].pali.entries[3].text);
 assert(!map.has('jat2.49#s250'));
 for(const [p,i,text] of [[45,2,'249. wrong'],[45,3,'250. wrong'],[48,11,'9. wrong']]){
  const bad=JSON.parse(raw);bad.pages[p].sinh.entries[i].text=text;assert.throws(()=>buildJatakaDukaMap(bad),/alignment/);
 }
});
test('Dukanipāta inline range requires exact coordinates and native continuation identity',async()=>{
 const duka=JSON.parse(readFileSync(new URL('../../packs/jat-2.json',import.meta.url)));
 const source={...duka.source,url:'https://raw.githubusercontent.com/pathnirvana/tipitaka.lk/0e53332d94648a5a9a57c2cf54fa3dfd22556486/public/static/text/kn-jat.json',reader:'jat-2',page_count:102};
 const m=normalizeManifest({schema_version:2,build_id:'jat-duka-test',manifest:{collections:{jat:{...pack,source:{...source,reader:'jat'}},'jat-2':{...duka,source}}}});
 const row=buildJatakaDukaMap(JSON.parse(raw)).get('jat2.49#s249');
 const load=createInlineReceiptLoader({fetchSource:async()=>new Response(raw)});
 const locator={manifest:m,sutta_ref:row.sutta_ref,bjt_anchor:row.bjt_anchor,record:{collection:'jat-2',bjt_anchor_end:row.bjt_anchor_end,source_entries:row.source_entries}};
 const receipt=await load(locator);assert.equal(receipt.pali,row.pali);assert.equal(receipt.sinhala,row.sinhala);
 await assert.rejects(load({...locator,record:{...locator.record,bjt_anchor_end:'kn-jat/45-4'}}),/does not match/);
});

import {buildJatakaTikaMap} from './jat-source.mjs';
test('Tikanipāta validates 150 numbered pairs, trailing heading, and excludes all recitations',()=>{
 const map=buildJatakaTikaMap(JSON.parse(raw)),book=JSON.parse(raw);
 assert.equal(map.size,150);assert.equal(map.get('jat3.1#s358').bjt_anchor,'kn-jat/61-2');assert.equal(map.get('jat3.50#s507').bjt_anchor,'kn-jat/79-4');
 for(const pair of map.values()){const [p,i]=pair.bjt_anchor.split('/')[1].split('-').map(Number);assert.equal(pair.pali,book.pages[p].pali.entries[i].text);assert.equal(pair.sinhala,book.pages[p].sinh.entries[i].text);assert(!pair.source_entries);}
 for(const i of [2,5]){const bad=JSON.parse(raw);bad.pages[61].sinh.entries[i].text='9. wrong';assert.throws(()=>buildJatakaTikaMap(bad),/alignment/);}
});
test('Tikanipāta inline receipt respects scoped native locator',async()=>{
 const tika=JSON.parse(readFileSync(new URL('../../packs/jat-3.json',import.meta.url)));
 const source={...tika.source,url:'https://raw.githubusercontent.com/pathnirvana/tipitaka.lk/0e53332d94648a5a9a57c2cf54fa3dfd22556486/public/static/text/kn-jat.json',reader:'jat-3',page_count:102};
 const m=normalizeManifest({schema_version:2,build_id:'jat-tika-test',manifest:{collections:{jat:{...pack,source:{...source,reader:'jat'}},'jat-3':{...tika,source}}}});
 const row=buildJatakaTikaMap(JSON.parse(raw)).get('jat3.1#s358');
 const load=createInlineReceiptLoader({fetchSource:async()=>new Response(raw)});
 const locator={manifest:m,sutta_ref:row.sutta_ref,bjt_anchor:row.bjt_anchor,record:{collection:'jat-3'}};
 const receipt=await load(locator);assert.equal(receipt.pali,row.pali);assert.equal(receipt.sinhala,row.sinhala);
 await assert.rejects(load({...locator,bjt_anchor:'kn-jat/61-3'}),/does not match/);
});

import {buildJatakaCatukkaMap} from './jat-source.mjs';
test('Catukkanipāta validates 200 numbered pairs, trailing heading, and excludes all recitations',()=>{
 const map=buildJatakaCatukkaMap(JSON.parse(raw)),book=JSON.parse(raw);
 assert.equal(map.size,200);assert.equal(map.get('jat4.1#s508').bjt_anchor,'kn-jat/80-2');assert.equal(map.get('jat4.50#s707').bjt_anchor,'kn-jat/101-5');
 for(const pair of map.values()){const [p,i]=pair.bjt_anchor.split('/')[1].split('-').map(Number);assert.equal(pair.pali,book.pages[p].pali.entries[i].text);assert.equal(pair.sinhala,book.pages[p].sinh.entries[i].text);assert(!pair.source_entries);}
 for(const i of [2,6]){const bad=JSON.parse(raw);bad.pages[80].sinh.entries[i].text='9. wrong';assert.throws(()=>buildJatakaCatukkaMap(bad),/alignment/);}
});
test('Catukkanipāta inline receipt respects scoped native locator',async()=>{
 const tika=JSON.parse(readFileSync(new URL('../../packs/jat-4.json',import.meta.url)));
 const source={...tika.source,url:'https://raw.githubusercontent.com/pathnirvana/tipitaka.lk/0e53332d94648a5a9a57c2cf54fa3dfd22556486/public/static/text/kn-jat.json',reader:'jat-4',page_count:102};
 const m=normalizeManifest({schema_version:2,build_id:'jat-tika-test',manifest:{collections:{jat:{...pack,source:{...source,reader:'jat'}},'jat-4':{...tika,source}}}});
 const row=buildJatakaCatukkaMap(JSON.parse(raw)).get('jat4.1#s508');
 const load=createInlineReceiptLoader({fetchSource:async()=>new Response(raw)});
 const locator={manifest:m,sutta_ref:row.sutta_ref,bjt_anchor:row.bjt_anchor,record:{collection:'jat-4'}};
 const receipt=await load(locator);assert.equal(receipt.pali,row.pali);assert.equal(receipt.sinhala,row.sinhala);
 await assert.rejects(load({...locator,bjt_anchor:'kn-jat/80-3'}),/does not match/);
});

import {buildJatakaPancaMap} from './jat-source.mjs';
const pancaRaw=readFileSync(new URL('../../data/raw/kn-jat-5.json',import.meta.url));
test('Pañcakanipāta validates 140 native pairs, variable story lengths and shortened final vagga',()=>{
 const map=buildJatakaPancaMap(JSON.parse(pancaRaw)),book=JSON.parse(pancaRaw);
 assert.equal(map.size,140);assert.equal(map.get('jat5.1#s708').bjt_anchor,'kn-jat-5/0-2');assert.equal(map.get('jat5.25#s847').bjt_anchor,'kn-jat-5/13-8');
 for(const pair of map.values()){const [p,i]=pair.bjt_anchor.split('/')[1].split('-').map(Number);assert.equal(pair.pali,book.pages[p].pali.entries[i].text);assert.equal(pair.sinhala,book.pages[p].sinh.entries[i].text);assert(!pair.source_entries);}
 for(const [lang,p,i] of [['sinh',0,2],['sinh',0,7],['pali',14,0],['pali',13,15]]){const bad=JSON.parse(pancaRaw);bad.pages[p][lang].entries[i].text='848. wrong';assert.throws(()=>buildJatakaPancaMap(bad),/alignment/);}
});
test('Pañcakanipāta inline locator resolves only the new pinned source file',async()=>{
 const panca=JSON.parse(readFileSync(new URL('../../packs/jat-5.json',import.meta.url)));
 const source={...panca.source,url:'https://raw.githubusercontent.com/pathnirvana/tipitaka.lk/0e53332d94648a5a9a57c2cf54fa3dfd22556486/public/static/text/kn-jat-5.json',reader:'jat-5',page_count:91};
 const m=normalizeManifest({schema_version:2,build_id:'jat-panca-test',manifest:{collections:{jat:{...pack,source:{...pack.source,url:source.url.replace('kn-jat-5.json','kn-jat.json'),reader:'jat',page_count:102}},'jat-5':{...panca,source}}}});
 const row=buildJatakaPancaMap(JSON.parse(pancaRaw)).get('jat5.1#s708');
 const load=createInlineReceiptLoader({fetchSource:async()=>new Response(pancaRaw)});
 const locator={manifest:m,sutta_ref:row.sutta_ref,bjt_anchor:row.bjt_anchor,record:{collection:'jat-5'}};
 const receipt=await load(locator);assert.equal(receipt.pali,row.pali);assert.equal(receipt.sinhala,row.sinhala);
 await assert.rejects(load({...locator,bjt_anchor:'kn-jat-5/0-3'}),/does not match/);
});

import {buildJatakaChakkaMap} from './jat-source.mjs';
test('Chakkanipāta validates 140 native pairs, variable story lengths and two vaggas',()=>{
 const map=buildJatakaChakkaMap(JSON.parse(pancaRaw)),book=JSON.parse(pancaRaw);
 assert.equal(map.size,140);assert.equal(map.get('jat6.1#s848').bjt_anchor,'kn-jat-5/14-2');assert.equal(map.get('jat6.20#s987').bjt_anchor,'kn-jat-5/28-5');
 for(const pair of map.values()){const [p,i]=pair.bjt_anchor.split('/')[1].split('-').map(Number);assert.equal(pair.pali,book.pages[p].pali.entries[i].text);assert.equal(pair.sinhala,book.pages[p].sinh.entries[i].text);assert(!pair.source_entries);}
 for(const [lang,p,i] of [['sinh',14,2],['sinh',14,9],['pali',29,0],['pali',28,12]]){const bad=JSON.parse(pancaRaw);bad.pages[p][lang].entries[i].text='988. wrong';assert.throws(()=>buildJatakaChakkaMap(bad),/alignment/);}
});
test('Chakkanipāta inline locator resolves only the new pinned source file',async()=>{
 const panca=JSON.parse(readFileSync(new URL('../../packs/jat-6.json',import.meta.url)));
 const source={...panca.source,url:'https://raw.githubusercontent.com/pathnirvana/tipitaka.lk/0e53332d94648a5a9a57c2cf54fa3dfd22556486/public/static/text/kn-jat-5.json',reader:'jat-6',page_count:91};
 const m=normalizeManifest({schema_version:2,build_id:'jat-chakka-test',manifest:{collections:{jat:{...pack,source:{...pack.source,url:source.url.replace('kn-jat-5.json','kn-jat.json'),reader:'jat',page_count:102}},'jat-6':{...panca,source}}}});
 const row=buildJatakaChakkaMap(JSON.parse(pancaRaw)).get('jat6.1#s848');
 const load=createInlineReceiptLoader({fetchSource:async()=>new Response(pancaRaw)});
 const locator={manifest:m,sutta_ref:row.sutta_ref,bjt_anchor:row.bjt_anchor,record:{collection:'jat-6'}};
 const receipt=await load(locator);assert.equal(receipt.pali,row.pali);assert.equal(receipt.sinhala,row.sinhala);
 await assert.rejects(load({...locator,bjt_anchor:'kn-jat-5/14-3'}),/does not match/);
});

import {buildJatakaSattaMap} from './jat-source.mjs';
test('Sattanipāta validates 159 native pairs, variable story lengths and two vaggas',()=>{
 const map=buildJatakaSattaMap(JSON.parse(pancaRaw)),book=JSON.parse(pancaRaw);
 assert.equal(map.size,159);assert.equal(map.get('jat7.1#s988').bjt_anchor,'kn-jat-5/29-2');assert.equal(map.get('jat7.21#s1146').bjt_anchor,'kn-jat-5/47-1');
 for(const pair of map.values()){const [p,i]=pair.bjt_anchor.split('/')[1].split('-').map(Number);assert.equal(pair.pali,book.pages[p].pali.entries[i].text);assert.equal(pair.sinhala,book.pages[p].sinh.entries[i].text);assert(!pair.source_entries);}
 for(const [lang,p,i] of [['sinh',29,2],['sinh',29,9],['pali',48,0],['pali',47,8]]){const bad=JSON.parse(pancaRaw);bad.pages[p][lang].entries[i].text='1147. wrong';assert.throws(()=>buildJatakaSattaMap(bad),/alignment/);}
});
test('Sattanipāta inline locator resolves only the new pinned source file',async()=>{
 const panca=JSON.parse(readFileSync(new URL('../../packs/jat-7.json',import.meta.url)));
 const source={...panca.source,url:'https://raw.githubusercontent.com/pathnirvana/tipitaka.lk/0e53332d94648a5a9a57c2cf54fa3dfd22556486/public/static/text/kn-jat-5.json',reader:'jat-7',page_count:91};
 const m=normalizeManifest({schema_version:2,build_id:'jat-satta-test',manifest:{collections:{jat:{...pack,source:{...pack.source,url:source.url.replace('kn-jat-5.json','kn-jat.json'),reader:'jat',page_count:102}},'jat-7':{...panca,source}}}});
 const row=buildJatakaSattaMap(JSON.parse(pancaRaw)).get('jat7.1#s988');
 const load=createInlineReceiptLoader({fetchSource:async()=>new Response(pancaRaw)});
 const locator={manifest:m,sutta_ref:row.sutta_ref,bjt_anchor:row.bjt_anchor,record:{collection:'jat-7'}};
 const receipt=await load(locator);assert.equal(receipt.pali,row.pali);assert.equal(receipt.sinhala,row.sinhala);
 await assert.rejects(load({...locator,bjt_anchor:'kn-jat-5/29-3'}),/does not match/);
});

import {buildJatakaAtthaMap} from './jat-source.mjs';
test('Aṭṭhakanipāta validates 95 native pairs, variable story lengths and trailing vagga',()=>{
 const map=buildJatakaAtthaMap(JSON.parse(pancaRaw)),book=JSON.parse(pancaRaw);
 assert.equal(map.size,95);assert.equal(map.get('jat8.1#s1147').bjt_anchor,'kn-jat-5/48-1');assert.equal(map.get('jat8.10#s1241').bjt_anchor,'kn-jat-5/58-3');
 for(const pair of map.values()){const [p,i]=pair.bjt_anchor.split('/')[1].split('-').map(Number);assert.equal(pair.pali,book.pages[p].pali.entries[i].text);assert.equal(pair.sinhala,book.pages[p].sinh.entries[i].text);assert(!pair.source_entries);}
 for(const [lang,p,i] of [['sinh',48,1],['sinh',49,2],['pali',59,0],['pali',58,7]]){const bad=JSON.parse(pancaRaw);bad.pages[p][lang].entries[i].text='1242. wrong';assert.throws(()=>buildJatakaAtthaMap(bad),/alignment/);}
});
test('Aṭṭhakanipāta inline locator resolves only the new pinned source file',async()=>{
 const panca=JSON.parse(readFileSync(new URL('../../packs/jat-8.json',import.meta.url)));
 const source={...panca.source,url:'https://raw.githubusercontent.com/pathnirvana/tipitaka.lk/0e53332d94648a5a9a57c2cf54fa3dfd22556486/public/static/text/kn-jat-5.json',reader:'jat-8',page_count:91};
 const m=normalizeManifest({schema_version:2,build_id:'jat-attha-test',manifest:{collections:{jat:{...pack,source:{...pack.source,url:source.url.replace('kn-jat-5.json','kn-jat.json'),reader:'jat',page_count:102}},'jat-8':{...panca,source}}}});
 const row=buildJatakaAtthaMap(JSON.parse(pancaRaw)).get('jat8.1#s1147');
 const load=createInlineReceiptLoader({fetchSource:async()=>new Response(pancaRaw)});
 const locator={manifest:m,sutta_ref:row.sutta_ref,bjt_anchor:row.bjt_anchor,record:{collection:'jat-8'}};
 const receipt=await load(locator);assert.equal(receipt.pali,row.pali);assert.equal(receipt.sinhala,row.sinhala);
 await assert.rejects(load({...locator,bjt_anchor:'kn-jat-5/48-2'}),/does not match/);
});

import {buildJatakaNavaMap} from './jat-source.mjs';
test('Navakanipāta validates 113 native pairs, variable story lengths and trailing vagga',()=>{
 const map=buildJatakaNavaMap(JSON.parse(pancaRaw)),book=JSON.parse(pancaRaw);
 assert.equal(map.size,113);assert.equal(map.get('jat9.1#s1242').bjt_anchor,'kn-jat-5/59-1');assert.equal(map.get('jat9.12#s1354').bjt_anchor,'kn-jat-5/70-6');
 for(const pair of map.values()){const [p,i]=pair.bjt_anchor.split('/')[1].split('-').map(Number);assert.equal(pair.pali,book.pages[p].pali.entries[i].text);assert.equal(pair.sinhala,book.pages[p].sinh.entries[i].text);assert(!pair.source_entries);}
 for(const [lang,p,i] of [['sinh',59,1],['sinh',59,10],['pali',71,0],['pali',70,10]]){const bad=JSON.parse(pancaRaw);bad.pages[p][lang].entries[i].text='1355. wrong';assert.throws(()=>buildJatakaNavaMap(bad),/alignment/);}
});
test('Navakanipāta inline locator resolves only the new pinned source file',async()=>{
 const panca=JSON.parse(readFileSync(new URL('../../packs/jat-9.json',import.meta.url)));
 const source={...panca.source,url:'https://raw.githubusercontent.com/pathnirvana/tipitaka.lk/0e53332d94648a5a9a57c2cf54fa3dfd22556486/public/static/text/kn-jat-5.json',reader:'jat-9',page_count:91};
 const m=normalizeManifest({schema_version:2,build_id:'jat-nava-test',manifest:{collections:{jat:{...pack,source:{...pack.source,url:source.url.replace('kn-jat-5.json','kn-jat.json'),reader:'jat',page_count:102}},'jat-9':{...panca,source}}}});
 const row=buildJatakaNavaMap(JSON.parse(pancaRaw)).get('jat9.1#s1242');
 const load=createInlineReceiptLoader({fetchSource:async()=>new Response(pancaRaw)});
 const locator={manifest:m,sutta_ref:row.sutta_ref,bjt_anchor:row.bjt_anchor,record:{collection:'jat-9'}};
 const receipt=await load(locator);assert.equal(receipt.pali,row.pali);assert.equal(receipt.sinhala,row.sinhala);
 await assert.rejects(load({...locator,bjt_anchor:'kn-jat-5/59-2'}),/does not match/);
});

import {buildJatakaDasaMap} from './jat-source.mjs';
test('Dasakanipāta validates 177 native pairs, variable story lengths and native nipāta heading',()=>{
 const map=buildJatakaDasaMap(JSON.parse(pancaRaw)),book=JSON.parse(pancaRaw);
 assert.equal(map.size,177);assert.equal(map.get('jat10.1#s1355').bjt_anchor,'kn-jat-5/71-1');assert.equal(map.get('jat10.16#s1531').bjt_anchor,'kn-jat-5/90-9');
 for(const pair of map.values()){const [p,i]=pair.bjt_anchor.split('/')[1].split('-').map(Number);assert.equal(pair.pali,book.pages[p].pali.entries[i].text);assert.equal(pair.sinhala,book.pages[p].sinh.entries[i].text);assert(!pair.source_entries);}
 for(const [lang,p,i] of [['sinh',71,1],['sinh',71,10],['pali',71,0],['pali',90,13]]){const bad=JSON.parse(pancaRaw);bad.pages[p][lang].entries[i].text='1532. wrong';assert.throws(()=>buildJatakaDasaMap(bad),/alignment/);}
});
test('Dasakanipāta inline locator resolves only the new pinned source file',async()=>{
 const panca=JSON.parse(readFileSync(new URL('../../packs/jat-10.json',import.meta.url)));
 const source={...panca.source,url:'https://raw.githubusercontent.com/pathnirvana/tipitaka.lk/0e53332d94648a5a9a57c2cf54fa3dfd22556486/public/static/text/kn-jat-5.json',reader:'jat-10',page_count:91};
 const m=normalizeManifest({schema_version:2,build_id:'jat-dasa-test',manifest:{collections:{jat:{...pack,source:{...pack.source,url:source.url.replace('kn-jat-5.json','kn-jat.json'),reader:'jat',page_count:102}},'jat-10':{...panca,source}}}});
 const row=buildJatakaDasaMap(JSON.parse(pancaRaw)).get('jat10.1#s1355');
 const load=createInlineReceiptLoader({fetchSource:async()=>new Response(pancaRaw)});
 const locator={manifest:m,sutta_ref:row.sutta_ref,bjt_anchor:row.bjt_anchor,record:{collection:'jat-10'}};
 const receipt=await load(locator);assert.equal(receipt.pali,row.pali);assert.equal(receipt.sinhala,row.sinhala);
 await assert.rejects(load({...locator,bjt_anchor:'kn-jat-5/71-2'}),/does not match/);
});

import {buildJatakaEkadasaMap} from './jat-source.mjs';
const ekaRaw=readFileSync(new URL('../../data/raw/kn-jat-11.json',import.meta.url));
test('Ekadasakanipāta validates 118 native pairs, variable story lengths and native nipāta heading',()=>{
 const map=buildJatakaEkadasaMap(JSON.parse(ekaRaw)),book=JSON.parse(ekaRaw);
 assert.equal(map.size,118);assert.equal(map.get('jat11.1#s1532').bjt_anchor,'kn-jat-11/0-1');assert.equal(map.get('jat11.9#s1649').bjt_anchor,'kn-jat-11/11-4');
 for(const pair of map.values()){const [p,i]=pair.bjt_anchor.split('/')[1].split('-').map(Number);assert.equal(pair.pali,book.pages[p].pali.entries[i].text);assert.equal(pair.sinhala,book.pages[p].sinh.entries[i].text);assert(!pair.source_entries);}
 for(const [lang,p,i] of [['sinh',0,1],['sinh',0,13],['sinh',8,3],['sinh',10,5],['pali',12,0],['pali',11,8]]){const bad=JSON.parse(ekaRaw);bad.pages[p][lang].entries[i].text='1650. wrong';assert.throws(()=>buildJatakaEkadasaMap(bad),/alignment/);}
});
test('Ekadasakanipāta inline locator resolves only the new pinned source file',async()=>{
 const panca=JSON.parse(readFileSync(new URL('../../packs/jat-11.json',import.meta.url)));
 const source={...panca.source,url:'https://raw.githubusercontent.com/pathnirvana/tipitaka.lk/0e53332d94648a5a9a57c2cf54fa3dfd22556486/public/static/text/kn-jat-11.json',reader:'jat-11',page_count:74};
 const m=normalizeManifest({schema_version:2,build_id:'jat-ekadasa-test',manifest:{collections:{jat:{...pack,source:{...pack.source,url:source.url.replace('kn-jat-11.json','kn-jat.json'),reader:'jat',page_count:102}},'jat-11':{...panca,source}}}});
 const row=buildJatakaEkadasaMap(JSON.parse(ekaRaw)).get('jat11.1#s1532');
 const load=createInlineReceiptLoader({fetchSource:async()=>new Response(ekaRaw)});
 const locator={manifest:m,sutta_ref:row.sutta_ref,bjt_anchor:row.bjt_anchor,record:{collection:'jat-11'}};
 const receipt=await load(locator);assert.equal(receipt.pali,row.pali);assert.equal(receipt.sinhala,row.sinhala);
 await assert.rejects(load({...locator,bjt_anchor:'kn-jat-11/0-2'}),/does not match/);
});

import {buildJatakaDvadasaMap} from './jat-source.mjs';
test('Dvadasakanipāta validates 132 native pairs, variable story lengths and native nipāta heading',()=>{
 const map=buildJatakaDvadasaMap(JSON.parse(ekaRaw)),book=JSON.parse(ekaRaw);
 assert.equal(map.size,132);assert.equal(map.get('jat12.1#s1650').bjt_anchor,'kn-jat-11/12-1');assert.equal(map.get('jat12.10#s1781').bjt_anchor,'kn-jat-11/26-1');
 for(const pair of map.values()){const [p,i]=pair.bjt_anchor.split('/')[1].split('-').map(Number);assert.equal(pair.pali,book.pages[p].pali.entries[i].text);assert.equal(pair.sinhala,book.pages[p].sinh.entries[i].text);assert(!pair.source_entries);}
 for(const [lang,p,i] of [['sinh',12,1],['sinh',13,4],['sinh',17,12],['pali',27,0],['pali',26,5]]){const bad=JSON.parse(ekaRaw);bad.pages[p][lang].entries[i].text='1782. wrong';assert.throws(()=>buildJatakaDvadasaMap(bad),/alignment/);}
});
test('Dvadasakanipāta inline locator resolves only the new pinned source file',async()=>{
 const panca=JSON.parse(readFileSync(new URL('../../packs/jat-12.json',import.meta.url)));
 const source={...panca.source,url:'https://raw.githubusercontent.com/pathnirvana/tipitaka.lk/0e53332d94648a5a9a57c2cf54fa3dfd22556486/public/static/text/kn-jat-11.json',reader:'jat-12',page_count:74};
 const m=normalizeManifest({schema_version:2,build_id:'jat-dvadasa-test',manifest:{collections:{jat:{...pack,source:{...pack.source,url:source.url.replace('kn-jat-11.json','kn-jat.json'),reader:'jat',page_count:102}},'jat-12':{...panca,source}}}});
 const row=buildJatakaDvadasaMap(JSON.parse(ekaRaw)).get('jat12.1#s1650');
 const load=createInlineReceiptLoader({fetchSource:async()=>new Response(ekaRaw)});
 const locator={manifest:m,sutta_ref:row.sutta_ref,bjt_anchor:row.bjt_anchor,record:{collection:'jat-12'}};
 const receipt=await load(locator);assert.equal(receipt.pali,row.pali);assert.equal(receipt.sinhala,row.sinhala);
 await assert.rejects(load({...locator,bjt_anchor:'kn-jat-11/12-2'}),/does not match/);
});

import {buildJatakaTerasaMap} from './jat-source.mjs';
test('Terasakanipāta validates 151 native pairs, variable story lengths and native nipāta heading',()=>{
 const map=buildJatakaTerasaMap(JSON.parse(ekaRaw)),book=JSON.parse(ekaRaw);
 assert.equal(map.size,151);assert.equal(map.get('jat13.1#s1782').bjt_anchor,'kn-jat-11/27-1');assert.equal(map.get('jat13.10#s1932').bjt_anchor,'kn-jat-11/43-5');
 for(const pair of map.values()){const [p,i]=pair.bjt_anchor.split('/')[1].split('-').map(Number);assert.equal(pair.pali,book.pages[p].pali.entries[i].text);assert.equal(pair.sinhala,book.pages[p].sinh.entries[i].text);assert(!pair.source_entries);}
 for(const [lang,p,i] of [['sinh',27,1],['sinh',28,6],['pali',44,0],['pali',43,9]]){const bad=JSON.parse(ekaRaw);bad.pages[p][lang].entries[i].text='1933. wrong';assert.throws(()=>buildJatakaTerasaMap(bad),/alignment/);}
});
test('Terasakanipāta inline locator resolves only the new pinned source file',async()=>{
 const panca=JSON.parse(readFileSync(new URL('../../packs/jat-13.json',import.meta.url)));
 const source={...panca.source,url:'https://raw.githubusercontent.com/pathnirvana/tipitaka.lk/0e53332d94648a5a9a57c2cf54fa3dfd22556486/public/static/text/kn-jat-11.json',reader:'jat-13',page_count:74};
 const m=normalizeManifest({schema_version:2,build_id:'jat-terasa-test',manifest:{collections:{jat:{...pack,source:{...pack.source,url:source.url.replace('kn-jat-11.json','kn-jat.json'),reader:'jat',page_count:102}},'jat-13':{...panca,source}}}});
 const row=buildJatakaTerasaMap(JSON.parse(ekaRaw)).get('jat13.1#s1782');
 const load=createInlineReceiptLoader({fetchSource:async()=>new Response(ekaRaw)});
 const locator={manifest:m,sutta_ref:row.sutta_ref,bjt_anchor:row.bjt_anchor,record:{collection:'jat-13'}};
 const receipt=await load(locator);assert.equal(receipt.pali,row.pali);assert.equal(receipt.sinhala,row.sinhala);
 await assert.rejects(load({...locator,bjt_anchor:'kn-jat-11/27-2'}),/does not match/);
});

import {buildJatakaPakinnakaMap} from './jat-source.mjs';
test('Pakiṇṇakanipāta preserves 285 bilingual receipts, one shared translation and native punctuation',()=>{
 const map=buildJatakaPakinnakaMap(JSON.parse(ekaRaw)),book=JSON.parse(ekaRaw);
 assert.equal(map.size,285);assert.equal(map.get('jat14.1#s1933').bjt_anchor,'kn-jat-11/44-1');assert.equal(map.get('jat14.13#s2218').bjt_anchor,'kn-jat-11/73-8');
 assert(!map.has('jat14.12#s2156'));
 for(const pair of map.values()){const [p,i]=pair.bjt_anchor.split('/')[1].split('-').map(Number);
  if(pair.source_entries){assert.equal(pair.bjt_anchor_end,'kn-jat-11/68-1');assert.deepEqual(pair.source_entries,{pali:[{page_idx:68,entry_idx:0},{page_idx:68,entry_idx:1}],sinhala:[{page_idx:68,entry_idx:0}]});assert.equal(pair.pali,book.pages[68].pali.entries.slice(0,2).map(z=>z.text).join('\n'));}
  else assert.equal(pair.pali,book.pages[p].pali.entries[i].text);
  assert.equal(pair.sinhala,book.pages[p].sinh.entries[i].text);
 }
 assert(map.get('jat14.8#s2082').sinhala.startsWith('2082 '));
 for(const [lang,p,i] of [['sinh',68,0],['sinh',68,1],['sinh',61,0],['sinh',45,6],['pali',73,10],['pali',44,0]]){const bad=JSON.parse(ekaRaw);bad.pages[p][lang].entries[i].text='9999. wrong';assert.throws(()=>buildJatakaPakinnakaMap(bad),/alignment/);}
});
test('Pakiṇṇakanipāta inline locator requires the intact 2-to-1 receipt',async()=>{
 const paki=JSON.parse(readFileSync(new URL('../../packs/jat-14.json',import.meta.url)));
 const source={...paki.source,url:'https://raw.githubusercontent.com/pathnirvana/tipitaka.lk/0e53332d94648a5a9a57c2cf54fa3dfd22556486/public/static/text/kn-jat-11.json',reader:'jat-14',page_count:74};
 const m=normalizeManifest({schema_version:2,build_id:'jat-paki-test',manifest:{collections:{jat:{...pack,source:{...pack.source,url:source.url.replace('kn-jat-11.json','kn-jat.json'),reader:'jat',page_count:102}},'jat-14':{...paki,source}}}});
 const row=buildJatakaPakinnakaMap(JSON.parse(ekaRaw)).get('jat14.12#s2155');
 const load=createInlineReceiptLoader({fetchSource:async()=>new Response(ekaRaw)});
 const locator={manifest:m,sutta_ref:row.sutta_ref,bjt_anchor:row.bjt_anchor,record:{collection:'jat-14',bjt_anchor_end:row.bjt_anchor_end,source_entries:row.source_entries}};
 const receipt=await load(locator);assert.equal(receipt.pali,row.pali);assert.equal(receipt.sinhala,row.sinhala);
 await assert.rejects(load({...locator,record:{collection:'jat-14'}}),/does not match/);
});

import {buildJatakaVisatiMap} from './jat-source.mjs';
const visatiRaw=readFileSync(new URL('../../data/raw/kn-jat-15.json',import.meta.url));
test('Vīsatinipāta opening headings, numbering and unsplit range',()=>{
 const book=JSON.parse(visatiRaw),map=buildJatakaVisatiMap(book);
 assert.equal(map.size,384);assert.equal(map.get('jat15.1#s2328').bjt_anchor,'kn-jat-15/0-6');assert.equal(map.get('jat15.14#s2712').bjt_anchor,'kn-jat-15/42-7');
 assert(!map.has('jat15.10#s2579'));
 for(const pair of map.values()){const [p,i]=pair.bjt_anchor.split('/')[1].split('-').map(Number);
  if(pair.source_entries){assert.equal(pair.bjt_anchor_end,'kn-jat-15/27-9');assert.deepEqual(pair.source_entries,{pali:[{page_idx:27,entry_idx:8},{page_idx:27,entry_idx:9}],sinhala:[{page_idx:27,entry_idx:8}]});assert.equal(pair.pali,book.pages[27].pali.entries.slice(8,10).map(z=>z.text).join('\n'));}
  else assert.equal(pair.pali,book.pages[p].pali.entries[i].text);
  assert.equal(pair.sinhala,book.pages[p].sinh.entries[i].text);
 }
 for(const [lang,p,i] of [['sinh',27,8],['sinh',27,9],['sinh',0,5],['pali',0,4],['pali',43,0],['pali',42,9]]){const bad=JSON.parse(visatiRaw);bad.pages[p][lang].entries[i].text='9999. wrong';assert.throws(()=>buildJatakaVisatiMap(bad),/alignment/);}
});
test('Vīsatinipāta inline locator verifies the exact new source and range',async()=>{
 const v=JSON.parse(readFileSync(new URL('../../packs/jat-15.json',import.meta.url)));
 const source={...v.source,url:'https://raw.githubusercontent.com/pathnirvana/tipitaka.lk/0e53332d94648a5a9a57c2cf54fa3dfd22556486/public/static/text/kn-jat-15.json',reader:'jat-15',page_count:108};
 const m=normalizeManifest({schema_version:2,build_id:'jat-visati-test',manifest:{collections:{jat:{...pack,source:{...pack.source,url:source.url.replace('kn-jat-15.json','kn-jat.json'),reader:'jat',page_count:102}},'jat-15':{...v,source}}}});
 const row=buildJatakaVisatiMap(JSON.parse(visatiRaw)).get('jat15.10#s2578');
 const load=createInlineReceiptLoader({fetchSource:async()=>new Response(visatiRaw)});
 const locator={manifest:m,sutta_ref:row.sutta_ref,bjt_anchor:row.bjt_anchor,record:{collection:'jat-15',bjt_anchor_end:row.bjt_anchor_end,source_entries:row.source_entries}};
 const receipt=await load(locator);assert.equal(receipt.pali,row.pali);assert.equal(receipt.sinhala,row.sinhala);
 await assert.rejects(load({...locator,record:{collection:'jat-15'}}),/does not match/);
});

import {buildJatakaTimsatiMap} from './jat-source.mjs';
test('Tiṃsatinipāta: all 368 native bilingual rows and exact book boundaries',()=>{
 const book=JSON.parse(visatiRaw),map=buildJatakaTimsatiMap(book);
 assert.equal(map.size,368);assert.equal(map.get('jat16.1#s2713').bjt_anchor,'kn-jat-15/43-2');assert.equal(map.get('jat16.10#s3080').bjt_anchor,'kn-jat-15/81-6');
 for(const pair of map.values()){const [p,i]=pair.bjt_anchor.split('/')[1].split('-').map(Number);assert.equal(pair.pali,book.pages[p].pali.entries[i].text);assert.equal(pair.sinhala,book.pages[p].sinh.entries[i].text);assert(!pair.source_entries);}
 for(const [lang,p,i] of [['sinh',43,2],['sinh',43,1],['pali',43,0],['pali',82,0],['pali',81,8]]){const bad=JSON.parse(visatiRaw);bad.pages[p][lang].entries[i].text='9999. wrong';assert.throws(()=>buildJatakaTimsatiMap(bad),/alignment/);}
});
test('Tiṃsatinipāta source loader checks exact shared-volume locator',async()=>{
 const v=JSON.parse(readFileSync(new URL('../../packs/jat-16.json',import.meta.url)));
 const source={...v.source,url:'https://raw.githubusercontent.com/pathnirvana/tipitaka.lk/0e53332d94648a5a9a57c2cf54fa3dfd22556486/public/static/text/kn-jat-15.json',reader:'jat-16',page_count:108};
 const m=normalizeManifest({schema_version:2,build_id:'jat-timsati-test',manifest:{collections:{jat:{...pack,source:{...pack.source,url:source.url.replace('kn-jat-15.json','kn-jat.json'),reader:'jat',page_count:102}},'jat-16':{...v,source}}}});
 const row=buildJatakaTimsatiMap(JSON.parse(visatiRaw)).get('jat16.10#s3043');
 const load=createInlineReceiptLoader({fetchSource:async()=>new Response(visatiRaw)});
 const locator={manifest:m,sutta_ref:row.sutta_ref,bjt_anchor:row.bjt_anchor,record:{collection:'jat-16'}};
 const receipt=await load(locator);assert.equal(receipt.pali,row.pali);assert.equal(receipt.sinhala,row.sinhala);
 await assert.rejects(load({...locator,bjt_anchor:'kn-jat-15/0-6'}),/does not match/);
});

import {buildJatakaCattalisaMap} from './jat-source.mjs';
test('Cattāḷīsanipāta: all 245 native bilingual rows and exact book boundaries',()=>{
 const book=JSON.parse(visatiRaw),map=buildJatakaCattalisaMap(book);
 assert.equal(map.size,245);assert.equal(map.get('jat17.1#s3081').bjt_anchor,'kn-jat-15/82-2');assert.equal(map.get('jat17.5#s3325').bjt_anchor,'kn-jat-15/107-7');
 for(const pair of map.values()){const [p,i]=pair.bjt_anchor.split('/')[1].split('-').map(Number);assert.equal(pair.pali,book.pages[p].pali.entries[i].text);assert.equal(pair.sinhala,book.pages[p].sinh.entries[i].text);assert(!pair.source_entries);}
 for(const [lang,p,i] of [['sinh',82,2],['sinh',82,1],['pali',82,0],['pali',107,9],['pali',86,4]]){const bad=JSON.parse(visatiRaw);bad.pages[p][lang].entries[i].text='9999. wrong';assert.throws(()=>buildJatakaCattalisaMap(bad),/alignment/);}
});
test('Cattāḷīsanipāta source loader checks exact shared-volume locator',async()=>{
 const v=JSON.parse(readFileSync(new URL('../../packs/jat-17.json',import.meta.url)));
 const source={...v.source,url:'https://raw.githubusercontent.com/pathnirvana/tipitaka.lk/0e53332d94648a5a9a57c2cf54fa3dfd22556486/public/static/text/kn-jat-15.json',reader:'jat-17',page_count:108};
 const m=normalizeManifest({schema_version:2,build_id:'jat-cattalisa-test',manifest:{collections:{jat:{...pack,source:{...pack.source,url:source.url.replace('kn-jat-15.json','kn-jat.json'),reader:'jat',page_count:102}},'jat-17':{...v,source}}}});
 const row=buildJatakaCattalisaMap(JSON.parse(visatiRaw)).get('jat17.5#s3305');
 const load=createInlineReceiptLoader({fetchSource:async()=>new Response(visatiRaw)});
 const locator={manifest:m,sutta_ref:row.sutta_ref,bjt_anchor:row.bjt_anchor,record:{collection:'jat-17'}};
 const receipt=await load(locator);assert.equal(receipt.pali,row.pali);assert.equal(receipt.sinhala,row.sinhala);
 await assert.rejects(load({...locator,bjt_anchor:'kn-jat-15/0-6'}),/does not match/);
});

import {buildJatakaPannasaMap} from './jat-source.mjs';
const pannasaRaw=readFileSync(new URL('../../data/raw/kn-jat-18.json',import.meta.url));
test('Paññāsanipāta: all 182 native bilingual rows and adjacent book boundary',()=>{
 const book=JSON.parse(pannasaRaw),map=buildJatakaPannasaMap(book);
 assert.equal(map.size,182);assert.equal(map.get('jat18.1#s3326').bjt_anchor,'kn-jat-18/0-2');assert.equal(map.get('jat18.3#s3507').bjt_anchor,'kn-jat-18/20-5');
 for(const pair of map.values()){const [p,i]=pair.bjt_anchor.split('/')[1].split('-').map(Number);assert.equal(pair.pali,book.pages[p].pali.entries[i].text);assert.equal(pair.sinhala,book.pages[p].sinh.entries[i].text);assert(!pair.source_entries);}
 for(const [lang,p,i] of [['sinh',0,2],['sinh',6,6],['pali',0,0],['pali',20,7],['pali',14,3],['sinh',21,0]]){const bad=JSON.parse(pannasaRaw);bad.pages[p][lang].entries[i].text='9999. wrong';assert.throws(()=>buildJatakaPannasaMap(bad),/alignment/);}
});
test('Paññāsanipāta source loader checks exact new-volume locator and scope',async()=>{
 const v=JSON.parse(readFileSync(new URL('../../packs/jat-18.json',import.meta.url)));
 const source={...v.source,url:'https://raw.githubusercontent.com/pathnirvana/tipitaka.lk/0e53332d94648a5a9a57c2cf54fa3dfd22556486/public/static/text/kn-jat-18.json',reader:'jat-18',page_count:112};
 const m=normalizeManifest({schema_version:2,build_id:'jat-pannasa-test',manifest:{collections:{jat:{...pack,source:{...pack.source,url:source.url.replace('kn-jat-18.json','kn-jat.json'),reader:'jat',page_count:102}},'jat-18':{...v,source}}}});
 const row=buildJatakaPannasaMap(JSON.parse(pannasaRaw)).get('jat18.2#s3437');
 const load=createInlineReceiptLoader({fetchSource:async()=>new Response(pannasaRaw)});
 const locator={manifest:m,sutta_ref:row.sutta_ref,bjt_anchor:row.bjt_anchor,record:{collection:'jat-18'}};
 const receipt=await load(locator);assert.equal(receipt.pali,row.pali);assert.equal(receipt.sinhala,row.sinhala);
 await assert.rejects(load({...locator,bjt_anchor:'kn-jat-18/21-2'}),/does not match/);
});


import {buildJatakaSatthiMap} from './jat-source.mjs';
const satthiRaw=readFileSync(new URL('../../data/raw/kn-jat-18.json',import.meta.url));
test('Saṭṭhinipāta: all 133 native bilingual rows and adjacent book boundary',()=>{
 const book=JSON.parse(satthiRaw),map=buildJatakaSatthiMap(book);
 assert.equal(map.size,133);assert.equal(map.get('jat19.1#s3508').bjt_anchor,'kn-jat-18/21-2');assert.equal(map.get('jat19.2#s3640').bjt_anchor,'kn-jat-18/33-6');
 for(const pair of map.values()){const [p,i]=pair.bjt_anchor.split('/')[1].split('-').map(Number);assert.equal(pair.pali,book.pages[p].pali.entries[i].text);assert.equal(pair.sinhala,book.pages[p].sinh.entries[i].text);assert(!pair.source_entries);}
 for(const [lang,p,i] of [['sinh',21,2],['sinh',27,3],['pali',21,0],['pali',33,8],['pali',33,7],['sinh',34,0]]){const bad=JSON.parse(satthiRaw);bad.pages[p][lang].entries[i].text='9999. wrong';assert.throws(()=>buildJatakaSatthiMap(bad),/alignment/);}
});
test('Saṭṭhinipāta source loader checks exact new-volume locator and scope',async()=>{
 const v=JSON.parse(readFileSync(new URL('../../packs/jat-19.json',import.meta.url)));
 const source={...v.source,url:'https://raw.githubusercontent.com/pathnirvana/tipitaka.lk/0e53332d94648a5a9a57c2cf54fa3dfd22556486/public/static/text/kn-jat-18.json',reader:'jat-19',page_count:112};
 const m=normalizeManifest({schema_version:2,build_id:'jat-satthi-test',manifest:{collections:{jat:{...pack,source:{...pack.source,url:source.url.replace('kn-jat-18.json','kn-jat.json'),reader:'jat',page_count:102}},'jat-19':{...v,source}}}});
 const row=buildJatakaSatthiMap(JSON.parse(satthiRaw)).get('jat19.2#s3618');
 const load=createInlineReceiptLoader({fetchSource:async()=>new Response(satthiRaw)});
 const locator={manifest:m,sutta_ref:row.sutta_ref,bjt_anchor:row.bjt_anchor,record:{collection:'jat-19'}};
 const receipt=await load(locator);assert.equal(receipt.pali,row.pali);assert.equal(receipt.sinhala,row.sinhala);
 await assert.rejects(load({...locator,bjt_anchor:'kn-jat-18/34-2'}),/does not match/);
});

import {buildJatakaSattatiMap} from './jat-source.mjs';
const sattatiRaw=readFileSync(new URL('../../data/raw/kn-jat-18.json',import.meta.url));
test('Sattatinipāta: all 184 native bilingual rows and adjacent book boundary',()=>{
 const book=JSON.parse(sattatiRaw),map=buildJatakaSattatiMap(book);
 assert.equal(map.size,184);assert.equal(map.get('jat20.1#s3641').bjt_anchor,'kn-jat-18/34-2');assert.equal(map.get('jat20.2#s3824').bjt_anchor,'kn-jat-18/51-6');
 for(const pair of map.values()){const [p,i]=pair.bjt_anchor.split('/')[1].split('-').map(Number);assert.equal(pair.pali,book.pages[p].pali.entries[i].text);assert.equal(pair.sinhala,book.pages[p].sinh.entries[i].text);assert(!pair.source_entries);}
 for(const [lang,p,i] of [['sinh',34,2],['sinh',42,9],['pali',34,0],['pali',51,8],['pali',51,7],['sinh',52,0],['sinh',43,0]]){const bad=JSON.parse(sattatiRaw);bad.pages[p][lang].entries[i].text='9999. wrong';assert.throws(()=>buildJatakaSattatiMap(bad),/alignment/);}
});
test('Sattatinipāta source loader checks exact new-volume locator and scope',async()=>{
 const v=JSON.parse(readFileSync(new URL('../../packs/jat-20.json',import.meta.url)));
 const source={...v.source,url:'https://raw.githubusercontent.com/pathnirvana/tipitaka.lk/0e53332d94648a5a9a57c2cf54fa3dfd22556486/public/static/text/kn-jat-18.json',reader:'jat-20',page_count:112};
 const m=normalizeManifest({schema_version:2,build_id:'jat-sattati-test',manifest:{collections:{jat:{...pack,source:{...pack.source,url:source.url.replace('kn-jat-18.json','kn-jat.json'),reader:'jat',page_count:102}},'jat-20':{...v,source}}}});
 const row=buildJatakaSattatiMap(JSON.parse(sattatiRaw)).get('jat20.2#s3786');
 const load=createInlineReceiptLoader({fetchSource:async()=>new Response(sattatiRaw)});
 const locator={manifest:m,sutta_ref:row.sutta_ref,bjt_anchor:row.bjt_anchor,record:{collection:'jat-20'}};
 const receipt=await load(locator);assert.equal(receipt.pali,row.pali);assert.equal(receipt.sinhala,row.sinhala);
 await assert.rejects(load({...locator,bjt_anchor:'kn-jat-18/21-2'}),/does not match/);
});


import {buildJatakaAsitiOpeningMap} from './jat-source.mjs';
test('Asītinipāta opening: exact 289 bilingual stanzas and native delimiter exception',()=>{
 const book=JSON.parse(sattatiRaw),map=buildJatakaAsitiOpeningMap(book);
 assert.equal(map.size,289);assert.equal(map.get('jat21.1#s3825').bjt_anchor,'kn-jat-18/52-2');assert.equal(map.get('jat21.3#s4113').bjt_anchor,'kn-jat-18/80-4');
 assert(map.get('jat21.2#s3941').sinhala.startsWith('3941 '));
 for(const pair of map.values()){const [p,i]=pair.bjt_anchor.split('/')[1].split('-').map(Number);assert.equal(pair.pali,book.pages[p].pali.entries[i].text);assert.equal(pair.sinhala,book.pages[p].sinh.entries[i].text);assert(!pair.source_entries);}
 for(const [lang,p,i] of [['sinh',61,8],['pali',52,0],['sinh',68,9],['sinh',80,6]]){const bad=JSON.parse(sattatiRaw);bad.pages[p][lang].entries[i].text='9999. wrong';assert.throws(()=>buildJatakaAsitiOpeningMap(bad),/alignment/);}
});
test('Asītinipāta source loader exact missing-period receipt and refusal outside subleaf',async()=>{
 const v=JSON.parse(readFileSync(new URL('../../packs/jat-21.json',import.meta.url)));
 const source={...v.source,url:'https://raw.githubusercontent.com/pathnirvana/tipitaka.lk/0e53332d94648a5a9a57c2cf54fa3dfd22556486/public/static/text/kn-jat-18.json',reader:'jat-21',page_count:112};
 const m=normalizeManifest({schema_version:2,build_id:'jat-asiti-opening-test',manifest:{collections:{jat:{...pack,source:{...pack.source,url:source.url.replace('kn-jat-18.json','kn-jat.json'),reader:'jat',page_count:102}},'jat-21':{...v,source}}}});
 const row=buildJatakaAsitiOpeningMap(JSON.parse(sattatiRaw)).get('jat21.2#s3941');
 const load=createInlineReceiptLoader({fetchSource:async()=>new Response(sattatiRaw)});
 const locator={manifest:m,sutta_ref:row.sutta_ref,bjt_anchor:row.bjt_anchor,record:{collection:'jat-21'}};
 const receipt=await load(locator);assert.equal(receipt.pali,row.pali);assert.equal(receipt.sinhala,row.sinhala);
 await assert.rejects(load({...locator,bjt_anchor:'kn-jat-18/80-7'}),/does not match/);
});

import {buildJatakaAsitiClosingMap} from './jat-source.mjs';
test('Asītinipāta closing asserts all 206 stanzas, 21 prose fragments and excluded closing summary',()=>{
 const book=JSON.parse(sattatiRaw),map=buildJatakaAsitiClosingMap(book);
 assert.equal(map.size,227);assert.equal(map.get('jat210.4#s18007').bjt_anchor,'kn-jat-18/80-7');assert.equal(map.get('jat210.5#s4319').bjt_anchor,'kn-jat-18/111-1');
 for(const pair of map.values()){const [p,i]=pair.bjt_anchor.split('/')[1].split('-').map(Number);assert.equal(pair.pali,book.pages[p].pali.entries[i].text);assert.equal(pair.sinhala,book.pages[p].sinh.entries[i].text);}
 for(const [l,p,i] of [['sinh',84,2],['pali',80,6],['sinh',96,8],['sinh',111,3]]){const bad=JSON.parse(sattatiRaw);bad.pages[p][l].entries[i].text='9999. wrong';assert.throws(()=>buildJatakaAsitiClosingMap(bad),/alignment/);}
});
test('Asītinipāta closing load preserves unnumbered prose and validates exact anchor',async()=>{
 const v=JSON.parse(readFileSync(new URL('../../packs/jat-21-closing.json',import.meta.url)));
 const source={...v.source,url:'https://raw.githubusercontent.com/pathnirvana/tipitaka.lk/0e53332d94648a5a9a57c2cf54fa3dfd22556486/public/static/text/kn-jat-18.json',reader:'jat-21-closing',page_count:112};
 const m=normalizeManifest({schema_version:2,build_id:'jat-asiti-closing-test',manifest:{collections:{jat:{...pack,source:{...pack.source,url:source.url.replace('kn-jat-18.json','kn-jat.json'),reader:'jat',page_count:102}},'jat-21-closing':{...v,source}}}});
 const row=buildJatakaAsitiClosingMap(JSON.parse(sattatiRaw)).get('jat210.4#s18007');
 const load=createInlineReceiptLoader({fetchSource:async()=>new Response(sattatiRaw)});
 const locator={manifest:m,sutta_ref:row.sutta_ref,bjt_anchor:row.bjt_anchor,record:{collection:'jat-21-closing'}};
 const receipt=await load(locator);assert.equal(receipt.pali,row.pali);assert.equal(receipt.sinhala,row.sinhala);
 await assert.rejects(load({...locator,bjt_anchor:'kn-jat-18/80-4'}),/does not match/);
});

import {buildJatakaMahaTemiyaMap} from './jat-source.mjs';
test('Mahānipāta Mūgapakkha retains exactly 122 native paired passages; boundaries fail closed',async()=>{
 const raw=readFileSync(new URL('../../data/raw/kn-jat-22.json',import.meta.url));
 const sourceBook=JSON.parse(raw),map=buildJatakaMahaTemiyaMap(sourceBook);
 assert.equal(map.size,122);assert.equal(map.get('jat22.1#s4320').bjt_anchor,'kn-jat-22/0-7');assert.equal(map.get('jat22.1#s4441').bjt_anchor,'kn-jat-22/10-10');assert(!map.has('jat22.2#s4442'));
 for(const [page,entry] of [[0,5],[0,6],[0,7],[10,10],[10,11],[11,0]]){
  const bad=JSON.parse(raw);bad.pages[page].sinh.entries[entry].text='Wrong';assert.throws(()=>buildJatakaMahaTemiyaMap(bad),/alignment/);
 }
 const v=JSON.parse(readFileSync(new URL('../../packs/jat-22.json',import.meta.url)));
 const source={...v.source,url:'https://raw.githubusercontent.com/pathnirvana/tipitaka.lk/0e53332d94648a5a9a57c2cf54fa3dfd22556486/public/static/text/kn-jat-22.json',reader:'jat-22',page_count:73};
 const m=normalizeManifest({schema_version:2,build_id:'jat-maha-temiya-test',manifest:{collections:{jat:{...pack,source:{...pack.source,url:source.url.replace('kn-jat-22.json','kn-jat.json'),reader:'jat',page_count:102}},'jat-22':{...v,source}}}});
 const load=createInlineReceiptLoader({fetchSource:async()=>new Response(raw)});
 const locator={manifest:m,sutta_ref:'jat22.1#s4441',bjt_anchor:'kn-jat-22/10-10',record:{collection:'jat-22'}};
 const receipt=await load(locator);assert.equal(receipt.pali,sourceBook.pages[10].pali.entries[10].text);assert.equal(receipt.sinhala,sourceBook.pages[10].sinh.entries[10].text);
 await assert.rejects(load({...locator,bjt_anchor:'kn-jat-22/10-11'}),/does not match/);
});

import {buildJatakaMahaMahajanakaMap} from './jat-source.mjs';
import {receiptLinks} from './reading-model.mjs';
test('Mahājanaka native receipts preserve all 25 explicit 2:1 ranges, missing delimiter and boundaries',async()=>{
 const raw=readFileSync(new URL('../../data/raw/kn-jat-22.json',import.meta.url)),sourceBook=JSON.parse(raw),map=buildJatakaMahaMahajanakaMap(sourceBook);
 assert.equal(map.size,151);assert.equal([...map.values()].filter(r=>r.source_entries).length,25);
 assert.equal(map.get('jat220.2#s4442').bjt_anchor,'kn-jat-22/11-1');
 assert.equal(map.get('jat220.2#s4616').bjt_anchor_end,'kn-jat-22/26-7');assert(!map.has('jat220.2#s4617'));
 const r=map.get('jat220.2#s4490');assert.equal(r.pali,sourceBook.pages[15].pali.entries.slice(4,6).map(x=>x.text).join('\n'));assert.equal(r.sinhala,sourceBook.pages[15].sinh.entries[4].text);
 assert.deepEqual(r.source_entries,{pali:[{page_idx:15,entry_idx:4},{page_idx:15,entry_idx:5}],sinhala:[{page_idx:15,entry_idx:4}]});
 assert.equal(map.get('jat220.2#s4449').sinhala,sourceBook.pages[11].sinh.entries[8].text);
 for(const [p,i,text] of [[11,0,'Wrong'],[11,8,'4448. Wrong'],[15,4,'4490-4492. Wrong'],[15,5,'4491. Invented translation'],[26,8,'Wrong'],[27,0,'Wrong']]){
  const bad=JSON.parse(raw);bad.pages[p].sinh.entries[i].text=text;assert.throws(()=>buildJatakaMahaMahajanakaMap(bad),/alignment/);
 }
 const v=JSON.parse(readFileSync(new URL('../../packs/jat-22-2.json',import.meta.url)));
 const source={...v.source,url:'https://raw.githubusercontent.com/pathnirvana/tipitaka.lk/0e53332d94648a5a9a57c2cf54fa3dfd22556486/public/static/text/kn-jat-22.json',reader:'jat-22-2',page_count:73};
 const m=normalizeManifest({schema_version:2,build_id:'jat-maha-janaka-test',manifest:{collections:{jat:{...pack,source:{...pack.source,url:source.url.replace('kn-jat-22.json','kn-jat.json'),reader:'jat',page_count:102}},'jat-22-2':{...v,source}}}});
 const load=createInlineReceiptLoader({fetchSource:async()=>new Response(raw)});
 const locator={manifest:m,sutta_ref:r.sutta_ref,bjt_anchor:r.bjt_anchor,record:{collection:'jat-22-2',source_entries:r.source_entries,bjt_anchor_end:r.bjt_anchor_end}};
 assert.deepEqual(receiptLinks(r.sutta_ref,r.bjt_anchor,m,locator.record),{pali:'https://tipitaka.lk/kn-jat-22/15-4/pali',sinhala:'https://tipitaka.lk/kn-jat-22/15-4/sinh'});
 const result=await load(locator);assert.equal(result.pali,r.pali);assert.equal(result.sinhala,r.sinhala);
 await assert.rejects(load({...locator,record:{...locator.record,bjt_anchor_end:'kn-jat-22/15-6'}}),/range|does not match/);
});
