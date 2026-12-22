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
 assert.equal(loader.snapshot().nodes.has('jat1.1'),false);
 const merged=await loader.loadShard('jat');
 assert.equal(merged.nodes.get('jat1.1').name_pali,titles[0].name_pali);
 assert(merged.nodes.has('jat1.1#s01'));
 assert.deepEqual(requested,['data/core_graph.json','data/titles/jat.json','data/collections/jat.json']);
});
