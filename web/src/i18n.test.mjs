import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {collectionLabel,chromeLanguage,localizedJourney,relationLabel,t,uiKeys} from './i18n.mjs';
import {JOURNEYS} from './journeys.mjs';

test('Pāli chrome never silently falls back to Sinhala',()=>{
  assert.equal(chromeLanguage('pali'),'pi');
  assert.equal(chromeLanguage('pi'),'pi');
  assert.equal(chromeLanguage('en'),'en');
  assert.equal(t(undefined,'receiptTitle'),'මූලාශ්‍ර සටහන');
  assert.equal(t('en','receiptTitle'),'Citation receipt');
  assert.equal(t('pi','mcpCopied',{client:'Codex CLI'}),'Codex CLI ආණා පටිලිඛිතා.');
  assert.equal(t('si','verifiedLinks',{count:35}),'තහවුරු කළ සබඳතා 35');
  assert.equal(t('en','verifiedLinks'),'Verified links');
});
test('literal UI lookups in the app and panels are all defined in both languages',()=>{
  const files=['main.jsx','mcp-dialog.jsx','cross-text.jsx','reading.jsx','sacred-scene.jsx','inspector.jsx'];
  for(const file of files){
    let js;
    try {js=readFileSync(new URL(file,import.meta.url),'utf8');}
    catch(err){if(err.code==='ENOENT')continue;throw err;}
    for(const m of js.matchAll(/(?:\b(?:tx|l|tr)\(\s*|\bt\(\s*language\s*,\s*)['"]([A-Za-z][A-Za-z0-9]*)['"]/g)){
      const key=m[1];
      assert.notEqual(t('si',key),key,file+' missing Sinhala '+key);
      assert.notEqual(t('en',key),key,file+' missing English '+key);
      assert.notEqual(t('pi',key),key,file+' missing Pāli '+key);
    }
  }
});
test('relation and collection labels match requested Sinhala and never affect source refs',()=>{
  const expected={causes:'හේතු වේ',leads_to:'මඟ පාදයි',conditions:'ප්‍රත්‍ය වේ',quells:'දුරු කරයි',contrasts_with:'ප්‍රතිවිරුද්ධයි',described_as:'විස්තර කෙරේ',guards:'රකී'};
  for(const [id,si] of Object.entries(expected))assert.equal(relationLabel(id,'si'),si);
  assert.deepEqual(['dhp','ud','iti'].map(x=>collectionLabel(x,'si')),['ධම්මපදය','උදානය','ඉතිවුත්තකය']);
  assert.deepEqual(['dhp','ud','iti'].map(x=>collectionLabel(x,'en')),['Dhammapada','Udāna','Itivuttaka']);
  const path=process.env.TIPITAKA_TEST_GRAPH;
  if(!path)return;
  const graph=JSON.parse(readFileSync(path,'utf8'));
  for(const edge of graph.edges)assert.notEqual(relationLabel(edge.relation_type,'si'),edge.relation_type);
});
test('all 25 journey titles in Sinhala and exact graph fields preserved',()=>{
  let count=0;
  for(const j of JOURNEYS){
    const verified={...j,steps:j.steps.map(step=>({...step,edge:{same:true},receipt:{pali:'මුල් පාඨය',sinhala:'මුල් සිංහල'}}))};
    const si=localizedJourney(verified,'si');
    assert.notEqual(si.title,j.title);
    assert.notEqual(si.description,j.description);
    const pi=localizedJourney(verified,'pi');assert.notEqual(si.title,pi.title);assert.notEqual(si.description,pi.description);
    pi.steps.forEach((s,i)=>{assert.match(s.title,/\p{Script=Sinhala}/u);for(const k of ['source_id','target_id','sutta_ref','relation_type','edge','receipt'])assert.equal(s[k],verified.steps[i][k],k);});
    assert.equal(localizedJourney(verified,'en'),verified);
    si.steps.forEach((s,i)=>{
      assert.match(s.title,/\p{Script=Sinhala}/u);
      assert.notEqual(s.title,j.steps[i].title);
      for(const key of ['source_id','target_id','sutta_ref','relation_type','edge','receipt'])assert.equal(s[key],verified.steps[i][key],key);
      count++;
    });
  }
  assert.equal(count,25);
});

test('heritage filter and HUD copy have distinct English, Sinhala and Pāli renderings',()=>{
 for(const key of ['filterDrawer','closeFilters','displayedLinks','displayedBreakdown','causalArcs','bookReceiptSummary','indexedAttestations']){
  const forms=['en','si','pi'].map(lang=>t(lang,key,{count:144,edges:0,filaments:144,receipts:423,suttas:26}));
  assert.equal(new Set(forms).size,3,key);
  for(const form of forms){assert.notEqual(form,key);assert.doesNotMatch(form,/\{\w+\}/);}
 }
 assert.match(t('en','displayedBreakdown',{edges:0,filaments:144}),/144 text-attestation summaries/);
});

test('Every declared UI key has an explicit Pāli gloss retaining interpolation fields',()=>{for(const k of uiKeys){assert.notEqual(t('pi',k),k,k);const count=x=>[...x.matchAll(/\{(\w+)\}/g)].map(m=>m[1]).sort();assert.deepEqual(count(t('pi',k)),count(t('en',k)),k);}});

test('receipt availability has independent three-language copy with exact counts and retry placeholders',()=>{
 for(const key of ['receiptCoverage','receiptAwaitingLoad','receiptLoadFailed','receiptIndexedUnavailable','receiptLoadInProgress','receiptRetryBook','receiptMoreCollections','noReceipt']){
  const forms=['en','si','pi'].map(lang=>t(lang,key,{indexed:2,loaded:0,book:lang==='en'?'Dhammapada':'ධම්මපදය',count:5}));
  assert.equal(new Set(forms).size,3,key);
  assert.ok(!forms.some(x=>x===key||/\{\w+\}/.test(x)),key);
  assert.doesNotMatch(forms[0],/\p{Script=Sinhala}/u);
  for(const form of forms.slice(1))assert.doesNotMatch(form,/[A-Za-z]/);
 }
 assert.match(t('en','receiptCoverage',{indexed:2,loaded:0}),/2 indexed verified passages · 0 available now/);
});
