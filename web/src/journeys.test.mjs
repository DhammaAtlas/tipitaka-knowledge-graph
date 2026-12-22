import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import {JOURNEYS,resolveJourney} from './journeys.mjs';
import {localizedJourney} from './i18n.mjs';
import {createGraphLoader} from './graph-loader.mjs';
import {DEFAULT_URL_STATE,parseUrlState,serializeUrlState} from './url-state.mjs';

test('Galaxy landing and lossless URL round-trip in browser-style query',()=>{
  assert.deepEqual(parseUrlState(),{node:'',from:'',to:'',mode:'galaxy',collection:'all',language:'si',journey:''});
  const expected={node:'ud1.1#s02',from:'jāti',to:'marana',mode:'contextual',collection:'ud',language:'pi',journey:'dependent-origination'};
  const canonical=serializeUrlState(expected);
  assert.match(canonical,/node=ud1.1%23s02/);
  assert.match(canonical,/from=j%C4%81ti/);
  assert.deepEqual(parseUrlState('?'+canonical),expected);
  assert.deepEqual(parseUrlState(new URLSearchParams(canonical)),expected);
  assert.equal(serializeUrlState(DEFAULT_URL_STATE),'');
  assert.equal(serializeUrlState({mode:'full'}),'mode=full');
  assert.equal(parseUrlState('?lang=en').language,'en');
});
test('unknown values and malformed ids are ignored without preserving attacker-controlled data',()=>{
  assert.deepEqual(parseUrlState('?node=%3Csvg%3E&from=a%20b&to=%00&mode=other&collection=dn&language=xx&journey=ghost&noise=7'),DEFAULT_URL_STATE);
  assert.deepEqual(parseUrlState('?node='+'a'.repeat(5000)),DEFAULT_URL_STATE);
  assert.equal(serializeUrlState({node:{},collection:'dn',language:'bogus',arbitrary:'setting'}),'');
});

test('journey receipt matching is exact and direction-sensitive; no reversed or unverified fallback',()=>{
  const def=JOURNEYS[0], c=def.steps[0];
  const valid={...c,status:'verified',id:17,evidence_quote_pali:'pāli',evidence_quote_sinhala:'සිංහල'};
  const anchors=new Map([[c.sutta_ref,'kn-ud/0-9']]);
  const r=resolveJourney({edges:[valid],anchors},def.id);
  assert.ok(!r.complete);
  assert.equal(r.steps[0].edge.id,17);
  assert.equal(r.steps[0].receipt.pali,'pāli');
  assert.equal(r.steps[0].receipt.source_sinhala,'https://tipitaka.lk/kn-ud/0-9/sinh');
  assert.equal(r.steps[1].receipt,null);
  for(const bad of [{...valid,source_id:c.target_id,target_id:c.source_id},{...valid,status:'needs_review'},{...valid,sutta_ref:'ud1.2#s02'}]){
    assert.equal(resolveJourney({edges:[bad],anchors},def.id).steps[0].receipt,null);
  }
  assert.equal(resolveJourney({edges:[valid,valid],anchors},def.id).steps[0].receipt,null);
  assert.equal(resolveJourney({edges:[valid],anchors:{[c.sutta_ref]:'kn-dhp/0-1'}},def.id).steps[0].receipt,null);
  assert.equal(resolveJourney({},'not-a-journey'),null);
});
test('actual graph resolves every journey in bilingual and hosted source-only modes',t=>{
  const path=process.env.TIPITAKA_TEST_GRAPH??new URL('../../graph/verified_graph.json',import.meta.url);
  if(!fs.existsSync(path))return t.skip('Build the verified graph or set TIPITAKA_TEST_GRAPH.');
  const local=JSON.parse(fs.readFileSync(path,'utf8'));
  const hosted={...local,edges:local.edges.map(({evidence_quote_pali,evidence_quote_sinhala,...r})=>r),anchors:new Map(Object.entries(local.anchors))};
  assert.equal(JOURNEYS.length,5);
  for(const j of JOURNEYS){
    const full=resolveJourney(local,j.id), cloud=resolveJourney(hosted,j.id);
    assert.ok(full.complete&&cloud.complete,j.id);
    for(const [i,s] of full.steps.entries()){
      assert.ok(s.receipt.pali&&s.receipt.sinhala);
      assert.equal(cloud.steps[i].receipt.pali,null);
      assert.equal(cloud.steps[i].receipt.sinhala,null);
      assert.equal(cloud.steps[i].receipt.source_pali,s.receipt.source_pali);
    }
    assert.equal(j.kind,j.id==='dependent-origination'?'sequence':'exploration');
  }
  const dependent=JOURNEYS[0].steps;
  assert.deepEqual(dependent.slice(-2).map(s=>[s.source_id,s.target_id]),[['jati','jara'],['jati','marana']]);
  const descriptions=resolveJourney(local,'nibbana-across-texts').steps;
  assert.deepEqual(descriptions.map(s=>s.receipt.book),['dhp','ud','iti']);
});

test('hosted Nibbāna journey adapts to canonical books using only anchored verified readings',async()=>{
 const published=new URL('../../release-assets/',import.meta.url),generated=new URL('../public/',import.meta.url);
 const base=fs.existsSync(new URL('data/core_graph.json',generated))?generated:published;
 const loader=createGraphLoader({base:'https://example.test/',fetcher:async u=>new Response(fs.readFileSync(new URL(u.pathname.slice(1),base)))});
 const core=await loader.loadOverviewScope('all');
 assert.equal(core.loadedBooks.size,0);
 const result=resolveJourney(core,'nibbana-across-texts');
 assert.ok(result.steps.length>3);
 assert.equal(result.coverage.total,new Set(Object.entries(core.books).map(([id,p])=>p.canonical_book??id)).size);
 assert.equal(result.coverage.verified,result.steps.filter(s=>s.available).length);
 for(const s of result.steps){
  assert.equal(s.edge.status,'verified'); assert.ok(core.anchors.has(s.sutta_ref)); assert.match(s.receipt.source_sinhala,/^https:\/\/tipitaka\.lk\/kn-/);
 }
 const english=localizedJourney(result,'en');
 const sinhala=localizedJourney(result,'sinhala');
 assert.match(english.description,new RegExp('Verified readings in '+result.coverage.verified+' of '+result.coverage.total));
 // Check the current candidate manifest and the canonical journey title.
 const def=JSON.parse(fs.readFileSync(new URL('../../packs/guided_journeys.json',import.meta.url))).find(x=>x.id==='nibbana-across-texts');
 assert.equal(localizedJourney(def,'en').title,'Nibbāna Across All Books');
 assert.equal(localizedJourney(def,'sinhala').title,'සියලු ග්‍රන්ථවල නිවන');
 assert.match(sinhala.steps[3].title,/[\u0d80-\u0dff]/u);
});
