import {readFile} from 'node:fs/promises';
import test from 'node:test';
import assert from 'node:assert/strict';
import {editorialDisplay,readingOrder,receiptLinks} from './reading-model.mjs';

test('Sinhala reader orders the exact Sinhala passage above Pāli',()=>{
 for(const language of ['si','sinhala',undefined]) assert.deepEqual(readingOrder(language),['sinhala','pali']);
 for(const language of ['pi','pali','en']) assert.deepEqual(readingOrder(language),['pali','sinhala']);
});
test('reading links require a matching native BJT book anchor',()=>{
 assert.deepEqual(receiptLinks('ud1.1#s02','kn-ud/0-9'),{
   pali:'https://tipitaka.lk/kn-ud/0-9/pali',sinhala:'https://tipitaka.lk/kn-ud/0-9/sinh'});
 for(const anchor of ['kn-iti/0-9','kn-ud/0-9/other','https://example.test/kn-ud/0-9','kn-ud/0-9?lang=x',undefined])
  assert.equal(receiptLinks('ud1.1#s02',anchor),null);
 assert.equal(receiptLinks('mn10','kn-ud/0-9'),null);
});
test('untranslated editorial prose is separate and there is no fallback inside verified quotes',()=>{
 const edge={editorial_scope:'An English interpretive note.',
   editorial_conditions:['The underlying tendency to craving remains uncut.','Untranslated condition.'],
   evidence_quote_sinhala:'සිංහල පාඨය',evidence_quote_pali:'පාළි පාඨය'};
 const local=editorialDisplay(edge,'si');
 assert.equal(local.visibleScope,'');
 assert.match(local.visibleConditions[0],/තණ්හාව/);
 assert.deepEqual(local.originalConditions,['Untranslated condition.']);
 assert.equal(local.originalScope,edge.editorial_scope);
 assert.equal(editorialDisplay(edge,'en').visibleScope,edge.editorial_scope);
 assert.equal(edge.evidence_quote_sinhala,'සිංහල පාඨය');
});
test('all reviewed conditions in the ontology have a Sinhala rendering',async t=>{
 let rules;
 try{rules=JSON.parse(await readFile(new URL('../../packs/editorial_conditions.json',import.meta.url),'utf8'));}
 catch(e){if(e.code==='ENOENT')return t.skip('Run from the repository web folder.');throw e;}
 for(const x of rules){
  const view=editorialDisplay({editorial_conditions:x.conditions},'si');
  assert.equal(view.visibleConditions.length,x.conditions.length,x.ref);
  assert.equal(view.originalConditions.length,0,x.ref);
 }
});
test('Asītinipāta reviewed scopes appear in Sinhala without mixed-language fallback',async()=>{
 const text=await readFile(new URL('../../graph/suttanipata_semantic_rules.tsv',import.meta.url),'utf8');
 const scopes=text.split('\n').filter(line=>line.startsWith('jat21.')).map(line=>line.split('\t')[4]);
 assert.equal(scopes.length,9);
 for(const scope of scopes){const localized=editorialDisplay({editorial_scope:scope},'si');assert.match(localized.visibleScope,/[\u0d80-\u0dff]/);assert.equal(localized.originalScope,'');assert.equal(editorialDisplay({editorial_scope:scope},'en').visibleScope,scope);}
});
test('Asītinipāta closing editorial scopes all localized in Sinhala',async()=>{
 const text=await readFile(new URL('../../graph/suttanipata_semantic_rules.tsv',import.meta.url),'utf8');
 const scopes=text.split('\n').filter(line=>line.startsWith('jat210.')).map(line=>line.split('\t')[4]);
 assert.equal(scopes.length,11);
 for(const scope of scopes){const localized=editorialDisplay({editorial_scope:scope},'si');assert.match(localized.visibleScope,/[\u0d80-\u0dff]/);assert.equal(localized.originalScope,'');assert.equal(editorialDisplay({editorial_scope:scope},'en').visibleScope,scope);}
});

test('Mahānipāta Mūgapakkha editorial scopes retain full Sinhala parity without modifying receipts',async()=>{
 const text=await readFile(new URL('../../graph/suttanipata_semantic_rules.tsv',import.meta.url),'utf8');
 const scopes=text.split('\n').filter(line=>line.startsWith('jat22.')).map(line=>line.split('\t')[4]);
 assert.equal(scopes.length,8);
 for(const scope of scopes){const localized=editorialDisplay({editorial_scope:scope},'si');assert.match(localized.visibleScope,/[\u0d80-\u0dff]/);assert.equal(localized.originalScope,'');assert.equal(editorialDisplay({editorial_scope:scope},'en').visibleScope,scope);}
});

test('Mahājanaka editorial scope retains Sinhala parity on all nine reviewed claims',async()=>{
 const text=await readFile(new URL('../../graph/suttanipata_semantic_rules.tsv',import.meta.url),'utf8');
 const scopes=text.split('\n').filter(line=>line.startsWith('jat220.')).map(line=>line.split('\t')[4]);
 assert.equal(scopes.length,9);
 for(const scope of scopes){const localized=editorialDisplay({editorial_scope:scope},'si');assert.match(localized.visibleScope,/[\u0d80-\u0dff]/);assert.equal(localized.originalScope,'');assert.equal(editorialDisplay({editorial_scope:scope},'en').visibleScope,scope);}
});

test('Khaṇḍahāla exact scoped Sinhala editorial text and source-first Pāli',async()=>{
 const text=await readFile(new URL('../../graph/suttanipata_semantic_rules.tsv',import.meta.url),'utf8');
 const scopes=text.split('\n').filter(line=>line.startsWith('jat223.5#')).map(line=>line.split('\t')[4]);
 assert.equal(scopes.length,10);
 for(const scope of scopes){
  const edge={editorial_scope:scope,editorial_conditions:[scope]};
  const si=editorialDisplay(edge,'si');assert.match(si.visibleScope,/[\u0d80-\u0dff]/);assert.doesNotMatch(si.visibleScope,/[A-Za-z]/);assert.equal(si.originalScope,'');assert.deepEqual(si.visibleConditions,[si.visibleScope]);assert.deepEqual(si.originalConditions,[]);
  const pi=editorialDisplay(edge,'pi');assert.equal(pi.visibleScope,'');assert.equal(pi.originalScope,scope);assert.deepEqual(pi.originalConditions,[scope]);
  assert.equal(editorialDisplay(edge,'en').visibleScope,scope);
 }
});

test('Bhūridatta editorial scopes retain reviewed Sinhala, English and Pali source-first modes',async()=>{
 const text=await readFile(new URL('../../graph/suttanipata_semantic_rules.tsv',import.meta.url),'utf8');
 const scopes=text.split('\n').filter(line=>line.startsWith('jat224.6#')).map(line=>line.split('\t')[4]);
 assert.equal(scopes.length,9);
 for(const scope of scopes){
  const edge={editorial_scope:scope,editorial_conditions:[scope]};
  const si=editorialDisplay(edge,'si');assert.match(si.visibleScope,/[\u0d80-\u0dff]/);assert.doesNotMatch(si.visibleScope,/[A-Za-z]/);assert.equal(si.originalScope,'');assert.deepEqual(si.visibleConditions,[si.visibleScope]);assert.deepEqual(si.originalConditions,[]);
  const pi=editorialDisplay(edge,'pi');assert.equal(pi.visibleScope,'');assert.equal(pi.originalScope,scope);assert.deepEqual(pi.originalConditions,[scope]);
  assert.equal(editorialDisplay(edge,'en').visibleScope,scope);
 }
});

test('Theragāthā localized scopes are exact verified keys and preserve receipt evidence and qualifications',async()=>{
 const {thagScopesSi}=await import('./thag-editorial-si.mjs');
 const rules=await readFile(new URL('../../graph/suttanipata_semantic_rules.tsv',import.meta.url),'utf8');
 const source=rules.split('\n').filter(row=>row.startsWith('thag')).map(row=>row.split('\t'));
 assert.equal(Object.keys(thagScopesSi).length,30);
 for(const [original,translated] of Object.entries(thagScopesSi)){
  assert.ok(source.some(row=>row[4]===original),'Scope must be an exact fingerprinted source-rule key');
  const edge={editorial_scope:original,evidence_quote_pali:'පාළි',evidence_quote_sinhala:'සිංහල'};
  const before=JSON.stringify(edge);
  assert.match(translated,/[\u0d80-\u0dff]/u);
  assert.doesNotMatch(translated,/[A-Za-z]/u);
  assert.equal(editorialDisplay(edge,'si').visibleScope,translated);
  assert.equal(editorialDisplay(edge,'si').originalScope,'');
  assert.equal(editorialDisplay(edge,'en').visibleScope,original);
  assert.equal(editorialDisplay(edge,'pi').visibleScope,'');
  assert.equal(editorialDisplay(edge,'pi').originalScope,original);
  assert.equal(JSON.stringify(edge),before);
  assert.equal(editorialDisplay({...edge,editorial_scope:original+' changed'},'si').visibleScope,'');
 }
});
