import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createGraphLoader} from './graph-loader.mjs';
import {entryView,discoveryMatches,discoveryPacks,discoveryReceipts,dailyVerse,cosmosHref,citationText,mistakeHref,linkedConcepts,parseClaimGenres} from './discovery-model.mjs';
import {discoveryCopy} from './discovery-copy.mjs';
const storage=value=>({getItem:()=>value});
test('fresh search, explicit graph legacy links and daily routing are distinct',()=>{
 assert.equal(entryView({pathname:'/',search:''},storage(null)),'search');
 assert.equal(entryView({pathname:'/',search:''},storage('1')),'cosmos');
 for(const search of ['?node=dhp1','?lang=si','?collection=ud','?view=cosmos','?from=tanha&to=dukkha'])assert.equal(entryView({pathname:'/',search},storage(null)),'cosmos');
 assert.equal(entryView({pathname:'/',search:'?view=search&lang=si'},storage('1')),'search');
 assert.equal(entryView({pathname:'/daily/',search:'?lang=pi'},storage('1')),'daily');
 assert.equal(new URL(cosmosHref('sinhala','ud1.1#s02'),'https://example.test').searchParams.get('node'),'ud1.1#s02');
});
test('mistake link contains exact identifier, does not send anything',()=>{
 const url=new URL(mistakeHref('ud1.1#s02','ud1.1#s02'));
 assert.equal(url.hostname,'github.com');
 assert.equal(url.pathname,'/DhammaAtlas/tipitaka-knowledge-graph/issues/new');
 assert.match(url.searchParams.get('body'),/^sutta_ref: ud1\.1#s02\nnode_id: ud1\.1#s02\n/);
 assert.equal(mistakeHref('ud1.1#s02\nbody: injected'),null);
});
test('genre labels require exact Phase 1 reviewed character-speech rows and reject conflicts',()=>{
 const header='sutta_ref\tsource_id\ttarget_id\trelation_type\tcontext\tspeaker\tbilingual_sha256\tscope_sha256\treview_note\n';
 const line=['ud1.1#s02','tanha','dukkha','causes','narrative_character_speech','fixture speaker','a'.repeat(64),'b'.repeat(64),'fixture review'].join('\t');
 assert.equal(parseClaimGenres(header+line).get(JSON.stringify(['tanha','causes','dukkha','ud1.1#s02'])),'narrative_character_speech');
 assert.equal(parseClaimGenres('').size,0);
 assert.throws(()=>parseClaimGenres(header+line+'\n'+line),/Duplicate/);
 assert.equal(parseClaimGenres(header+line.replace('narrative_character_speech','allegory')).size,0);
});
test('immutable public mirror: multilingual aliases choose bounded collection; verified passages and daily exact refs',async()=>{
 const requests=[];
 const loader=createGraphLoader({base:'https://example.test/',fetcher:async url=>{
  const path=new URL(url).pathname;requests.push(path);
  const bytes=await readFile(new URL('../../release-assets'+path,import.meta.url).href.replace('file://',''));
  return {ok:true,json:async()=>JSON.parse(bytes)};
 }});
 const core=await loader.loadCore();
 assert.deepEqual(requests,['/data/core_graph.json']);
 const en=discoveryMatches(core,'craving'),si=discoveryMatches(core,'තණ්හා'),pi=discoveryMatches(core,'taṇhā');
 assert.ok(en.some(n=>n.id==='tanha'));assert.ok(si.some(n=>n.id==='tanha'));assert.ok(pi.some(n=>n.id==='tanha'));
 assert.deepEqual(si.map(n=>n.id),pi.map(n=>n.id));
 const requested=discoveryPacks(core,pi,'taṇhā');assert.ok(requested.packs.length>1);
 const book=requested.packs[0];const graph=await loader.loadShard(book);
 assert.equal(requests.length,2);assert.equal(requests[1],'/data/collections/'+book+'.json');
 const passages=discoveryReceipts(graph,book,pi,null);assert.ok(passages.length>0);
 for(const row of passages){assert.equal(row.edge.status,'verified');assert.ok(graph.anchors.has(row.ref));assert.equal(row.record.collection,book);assert.ok(linkedConcepts(graph,row.ref).some(n=>n.id==='tanha'));}
 const dhp=await loader.loadShard('dhp');const first=dailyVerse(dhp,new Date('2026-12-27T00:00:00Z')),same=dailyVerse(dhp,new Date('2026-12-27T23:59:59Z')),next=dailyVerse(dhp,new Date('2026-12-28T00:00:00Z'));
 assert.equal(first.ref,same.ref);assert.notEqual(first.ref,next.ref);assert.equal(first.record.kind,'verse');
 const text=citationText(first.ref,first.anchor,dhp.manifest,first.record);assert.ok(text.includes('[Tripitaka Atuwa](https://tipitaka.lk)'));assert.match(text,/https:\/\/tipitaka.lk\/kn-dhp\/\d+-\d+\/pali/);assert.match(text,/\/sinh\n/);
 const bookSearch=discoveryPacks(core,[],'Udāna');assert.deepEqual(bookSearch,{reference:null,packs:['ud'],browseBook:true});
 const ud=await loader.loadShard('ud');assert.equal(discoveryReceipts(ud,'ud',[],null,bookSearch).length,core.collectionCounts.ud.receipts);
 const title=discoveryPacks(core,[],'ප්‍රථම බෝධි සූත්‍රය');assert.ok(title.titleQuery);assert.ok(discoveryReceipts(ud,'ud',[],null,title).some(r=>r.record.sutta_id==='ud1.1'));
 const unknown=discoveryPacks(core,[],'arbitrary title query');assert.equal(unknown.titleQuery,'arbitrary title query');assert.ok(unknown.packs.includes('dhp'));assert.equal(discoveryReceipts(dhp,'dhp',[],null,unknown).length,0);
 const direct=discoveryPacks(core,[],'dhp1');assert.deepEqual(direct,{reference:'dhp1',packs:['dhp']});assert.deepEqual(discoveryReceipts(dhp,'dhp',[],direct.reference).map(r=>r.ref),['dhp1']);
});
test('all discovery controls have pure UI script, excluding literal citation references in example placeholder',()=>{
 const keys=['searchTitle','intro','searchLabel','search','daily','dailyNote','cosmos','loading','loadingPassages','results','pack','coverage','noResults','error','retry','read','hide','linked','more','open','report','copy','copied','copyFallback','source','genreStory','genreAllegory','language','back','date','attribution','selectPack'];
 for(const name of keys){
  const en=discoveryCopy('en',name),si=discoveryCopy('si',name),pi=discoveryCopy('pi',name);
  assert.ok(en&&si&&pi,name);assert.doesNotMatch(en,/\p{Script=Sinhala}/u,name);assert.doesNotMatch(si+pi,/\p{Script=Latin}/u,name);
 }
});
