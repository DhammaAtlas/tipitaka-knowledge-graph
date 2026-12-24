import test from 'node:test';import assert from 'node:assert/strict';
import {createHash,webcrypto} from 'node:crypto';
import {normalizeManifest,nativeAnchor,ManifestMismatch} from './manifest.mjs';
import {createInlineReceiptLoader} from './inline-source.mjs';
import {createGraphLoader,bookForReference} from './graph-loader.mjs';
import {receiptLinks} from './reading-model.mjs';
import {parseUrlState,serializeUrlState} from './url-state.mjs';
import {resolveJourney} from './journeys.mjs';
import {searchJourney,searchKeys,searchTerms} from './search-aliases.mjs';
import {galaxyColor} from './logic.mjs';
const pin='0'.repeat(40),build_id='a'.repeat(64);
const URLROOT='https://raw.githubusercontent.com/pathnirvana/tipitaka.lk/'+pin+'/public/static/text/';
const source={filename:'kn-xy',pages:[
 {pali:{entries:[{text:'Red herring'},{text:'  Original Pāli 1'}]},sinh:{entries:[{text:'සිංහල පළමු'}, {text:'Do not duplicate'}]}},
 {pali:{entries:[{text:'Original Pāli 2\u200d '}]},sinh:{entries:[{text:'දෙවන පේළිය '}]}},
]};
const bytes=new TextEncoder().encode(JSON.stringify(source)).buffer;
const sha=createHash('sha256').update(new Uint8Array(bytes)).digest('hex');
const journeys=[{id:'dependent-origination',aliases:['paṭiccasamuppāda'],title:'Dependent origination',description:'Sequence',steps:[{title:'Step',source_id:'x',target_id:'y',relation_type:'conditions',sutta_ref:'xy1#s01'}]}];
const catalog={collections:{xy:{title:{si:'පරීක්ෂණය',pi:'Parikkhā',en:'Test Pack'},color:'#3388aa',source:{url:URLROOT+'kn-xy.json',reader:'range',sha256:sha,page_count:2}}},journeys};
const core={schema_version:2,build_id,manifest:catalog,web_shards:{xy:'data/collections/xy.json'},nodes:['x','y'].map(id=>({id,type:'Concept'})),edges:[
 {source_id:'x',target_id:'y',relation_type:'conditions',sutta_ref:'xy1#s01',status:'verified'},
],anchors:{'xy1#s01':'kn-xy/0-0'}};
const manifest=normalizeManifest(core);
const record={collection:'xy',bjt_anchor:'kn-xy/0-0',bjt_anchor_end:'kn-xy/1-0',source_entries:{pali:[{page_idx:0,entry_idx:1},{page_idx:1,entry_idx:0}],sinhala:[{page_idx:0,entry_idx:0},{page_idx:1,entry_idx:0}]}};
const fixture={sutta_ref:'xy1#s01',bjt_anchor:'kn-xy/0-0',manifest,record};
const result={sutta_ref:'xy1#s01',bjt_anchor:'kn-xy/0-0',bjt_anchor_end:'kn-xy/1-0',pali:'  Original Pāli 1\nOriginal Pāli 2\u200d ',sinhala:'සිංහල පළමු\nදෙවන පේළිය '};
const digest=data=>webcrypto.subtle.digest('SHA-256',data);
const response={ok:true,headers:{get:()=>null},arrayBuffer:async()=>bytes.slice(0)};
const memory=()=>{
 const m=new Map();
 return {m,get:async key=>m.get(key),put:async(key,value)=>m.set(key,value),delete:async key=>m.delete(key)};
};
test('manifest-only fourth-pack reader verifies unequal-language source ranges without adding or duplicating rows',async()=>{
 const load=createInlineReceiptLoader({digest,fetchSource:async()=>response});
 assert.deepEqual(await load(fixture),result);
 const repeated={...record,source_entries:{...record.source_entries,sinhala:[record.source_entries.sinhala[0],record.source_entries.sinhala[0]]}};
 await assert.rejects(load({...fixture,record:repeated}),/repeated/);
 await assert.rejects(load({...fixture,record:{...record,bjt_anchor_end:'kn-xy/0-1'}}),/endpoint/);
 assert.deepEqual(receiptLinks(fixture.sutta_ref,fixture.bjt_anchor,manifest,record),{pali:'https://tipitaka.lk/kn-xy/0-1/pali',sinhala:'https://tipitaka.lk/kn-xy/0-0/sinh'});
});
test('verified byte cache survives reader restart and offline access; forged same-key bytes never display',async()=>{
 const storage=memory();let downloads=0,rehashes=0;
 const h=bytes=>{rehashes++;return digest(bytes);};
 await createInlineReceiptLoader({storage,digest:h,fetchSource:async()=>{downloads++;return response;}})(fixture);
 assert.equal(storage.m.size,1);
 const offline=async()=>{downloads++;throw Error('offline');};
 assert.deepEqual(await createInlineReceiptLoader({storage,digest:h,fetchSource:offline})(fixture),result);
 assert.equal(downloads,1);assert.equal(rehashes,2);
 storage.m.set(sha,new TextEncoder().encode('{}').buffer);
 await assert.rejects(createInlineReceiptLoader({storage,digest:h,fetchSource:offline})(fixture),/unavailable/);
 assert.equal(storage.m.has(sha),false);
 assert.equal(rehashes,3);
});
test('build/schema mismatch retries the cache once and never merges a stale collection',async()=>{
 const calls=[],shard={schema_version:2,build_id:'stale',collection:'xy',nodes:[],edges:[],anchors:{}};
 const loader=createGraphLoader({base:'https://example.test/',fetcher:async(url,opts)=>{
    calls.push([new URL(url).pathname,opts.cache]);return {ok:true,json:async()=>new URL(url).pathname.endsWith('core_graph.json')?core:shard};
 }});
 const graph=await loader.loadCore();
 assert.equal(graph.books.xy.color,'#3388aa');
 assert.equal(graph.edges[0].book,'xy');
 assert.equal(galaxyColor(graph.nodes.get('x'),graph),'#3388aa');
 assert.ok(resolveJourney(graph,'dependent-origination').complete);
 assert.equal(bookForReference('XY 1#s01',graph.books),'xy');
 assert.equal(nativeAnchor('kn-xy/9-0',graph.books,'xy'),null);
 await assert.rejects(loader.loadShard('xy'),ManifestMismatch);
 assert.deepEqual(calls,[['/data/core_graph.json','default'],['/data/collections/xy.json','default'],['/data/collections/xy.json','reload']]);
 assert.equal(loader.snapshot().loadedBooks.size,0);
});
test('manifest pack deep links round-trip; Romanized phrase opens configured journey, not a fabricated node',()=>{
 const initial='?collection=xy&journey=dependent-origination';
 assert.equal(parseUrlState(initial,{defer:true}).collection,'xy');
 const final=parseUrlState(initial,{manifest});
 assert.equal(serializeUrlState(final,{manifest}),'collection=xy&journey=dependent-origination');
 assert.equal(searchJourney('PATICCASAMUPPADA',journeys)?.id,'dependent-origination');
 assert(searchTerms('paññā').some(x=>searchKeys({id:'panna',name_pali:'පඤ්ඤා'}).includes(x)));
 assert.equal(searchJourney('nibbana',journeys),null);
});

test('manifest admits future 32-book ring but rejects nested canonical aliases and per-book fan-out',()=>{
 const packs=n=>Object.fromEntries(Array.from({length:n},(_,i)=>{
   const id='xy'+i;
   return [id,{...catalog.collections.xy,source:{...catalog.collections.xy.source,url:URLROOT+'kn-'+id+'.json'}}];
 }));
 const future=packs(32);
 assert.equal(Object.keys(normalizeManifest({...core,manifest:{collections:future}}).collections).length,32);
 assert.throws(()=>normalizeManifest({...core,manifest:{collections:packs(33)}}),/Too many canonical/);
 const eight=packs(8);
 assert.equal(Object.keys(normalizeManifest({...core,manifest:{collections:eight}}).collections).length,8);
 eight.xy1.canonical_book='xy0';eight.xy2.canonical_book='xy1';
 assert.throws(()=>normalizeManifest({...core,manifest:{collections:eight}}),/hierarchy/);
 const crowded=packs(37);
 for(const [id,p] of Object.entries(crowded))if(id!=='xy0')p.canonical_book='xy0';
 assert.throws(()=>normalizeManifest({...core,manifest:{collections:crowded}}),/Too many physical/);
});
test('cached validated manifest routing remains exact and isolated from mutable maps',()=>{
 const a=manifest.collections;
 for(let i=0;i<20;i++){
  assert.equal(bookForReference('xy1#s01',a),'xy');
  assert.equal(bookForReference('unknown900',a),null);
 }
 const mutable={xy:a.xy};assert.equal(bookForReference('xy1',mutable),'xy');
 delete mutable.xy;assert.equal(bookForReference('xy1',mutable),null);
 assert.equal(bookForReference('xy1',a),'xy');
});
