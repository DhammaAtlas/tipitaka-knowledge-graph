import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {buildThigOpeningMap} from './thig-source.mjs';
import {canonicalGroups} from './canonical-books.mjs';
import {inferPack} from './manifest.mjs';
const raw=await readFile(new URL('../../data/raw/kn-thig.json',import.meta.url)).catch(e=>{if(e.code==='ENOENT')return null;throw e;});
test('all 66 opening Therīgāthā receipts match the Python index',{skip:!raw},async()=>{
 const b=JSON.parse(raw),map=buildThigOpeningMap(b);
 const index=JSON.parse(await readFile(new URL('../../data/processed/verses.json',import.meta.url))).therigatha_opening;
 assert.equal(map.size,66);
 for(const {id,bjt_anchor,pali,sinhala} of index.segments)assert.deepEqual(map.get(id),{sutta_ref:id,bjt_anchor,pali,sinhala});
 b.pages[6].sinh.entries[11].text=b.pages[6].sinh.entries[12].text;
 assert.throws(()=>buildThigOpeningMap(b),/Unexpected Therīgāthā paired passage/);
});
test('Therīgāthā has its own multilingual canonical galaxy and bounded route',()=>{
 const books={thag:{label:'Theragāthā'},thig:{label:'Therīgāthā',canonical_book:'thig',ref_prefix:'thig101.'}};
 assert.deepEqual(canonicalGroups(books).find(b=>b.id==='thig').names,{en:'Therīgāthā',sinhala:'ථේරීගාථා',pali:'ථෙරීගාථා'});
 assert.equal(inferPack('thig101.28#s03',books),'thig');
});
test('all 37 Therīgāthā chapters 3–4 receipts match the Python index',{skip:!raw},async()=>{
 const {buildThigThreeFourMap}=await import('./thig-source.mjs');
 const b=JSON.parse(raw),m=buildThigThreeFourMap(b);
 const section=JSON.parse(await readFile(new URL('../../data/processed/verses.json',import.meta.url))).therigatha_three_four;
 assert.equal(m.size,37);
 for(const {id,bjt_anchor,pali,sinhala} of section.segments)assert.deepEqual(m.get(id),{sutta_ref:id,bjt_anchor,pali,sinhala});
 assert.equal(m.get('thig102.9#s05').bjt_anchor,'kn-thig/10-6');
 b.pages[11].sinh.entries[0].text='6. unexpected';
 assert.throws(()=>buildThigThreeFourMap(b),/Unexpected Therīgāthā end boundary/);
 const books={thig:{label:'Therīgāthā',canonical_book:'thig',ref_prefix:'thig101.'},
 'thig-3-4':{label:'Therīgāthā · Tikanipāta and Catukkanipāta',canonical_book:'thig',ref_prefix:'thig102.'}};
 assert.equal(canonicalGroups(books).length,1);
 assert.equal(inferPack('thig102.9#s05',books),'thig-3-4');
});
test('all 72 chapter 5 bilingual pairs match exact Python passages',{skip:!raw},async()=>{
 const {buildThigFiveMap}=await import('./thig-source.mjs'), b=JSON.parse(raw), m=buildThigFiveMap(b);
 const section=JSON.parse(await readFile(new URL('../../data/processed/verses.json',import.meta.url))).therigatha_five;
 assert.equal(m.size,72);
 for(const {id,bjt_anchor,pali,sinhala} of section.segments)assert.deepEqual(m.get(id),{sutta_ref:id,bjt_anchor,pali,sinhala});
 b.pages[16].sinh.entries[13].text='125. wrong row';
 assert.throws(()=>buildThigFiveMap(b),/Unexpected Therīgāthā paired passage/);
});
test('chapter 6 retains the two Pāli stanzas and the single Sinhala translation',{skip:!raw},async()=>{
 const {buildThigSixMap}=await import('./thig-source.mjs'), b=JSON.parse(raw), m=buildThigSixMap(b);
 const section=JSON.parse(await readFile(new URL('../../data/processed/verses.json',import.meta.url))).therigatha_six;
 assert.equal(m.size,55);
 for(const {id,bjt_anchor,bjt_anchor_end,source_entries,pali,sinhala} of section.segments){
  assert.deepEqual(m.get(id),{sutta_ref:id,bjt_anchor,pali,sinhala,...(source_entries?{source_entries,bjt_anchor_end}:{})});
 }
 assert.deepEqual(m.get('thig104.8#s02').source_entries.sinhala,[{page_idx:20,entry_idx:11}]);
 b.pages[20].sinh.entries[12].text='171. unexpected';
 assert.throws(()=>buildThigSixMap(b),/170–171 alignment/);
});
test('all 24 chapter 7 bilingual pairs match the Python index',{skip:!raw},async()=>{
 const {buildThigSevenMap}=await import('./thig-source.mjs'), b=JSON.parse(raw), m=buildThigSevenMap(b);
 const section=JSON.parse(await readFile(new URL('../../data/processed/verses.json',import.meta.url))).therigatha_seven;
 assert.equal(m.size,24);
 for(const {id,bjt_anchor,pali,sinhala} of section.segments)assert.deepEqual(m.get(id),{sutta_ref:id,bjt_anchor,pali,sinhala});
 b.pages[22].sinh.entries[0].text='185. wrong alignment';
 assert.throws(()=>buildThigSevenMap(b),/Unexpected Therīgāthā paired passage/);
});
test('all 337 exact receipts preserve the native 8, 9, 11, 12, 16, 20, 30, 40, Mahānipāta sequence',{skip:!raw},async()=>{
 const {buildThigEightElevenMap}=await import('./thig-source.mjs'), b=JSON.parse(raw), m=buildThigEightElevenMap(b);
 const section=JSON.parse(await readFile(new URL('../../data/processed/verses.json',import.meta.url))).therigatha_eight_eleven;
 assert.equal(m.size,337);
 for(const {id,bjt_anchor,bjt_anchor_end,pali,sinhala,source_entries} of section.segments)
  assert.deepEqual(m.get(id),{sutta_ref:id,bjt_anchor,pali,sinhala,...(source_entries?{source_entries,bjt_anchor_end}:{})});
 assert.equal(m.get('thig106.3#s12').bjt_anchor,'kn-thig/25-13');
 assert.deepEqual(m.get('thig106.5#s12').source_entries.sinhala,[{page_idx:28,entry_idx:1},{page_idx:28,entry_idx:2}]);
 b.pages[25].sinh.entries[0].text='10. unexpected chapter';
 assert.throws(()=>buildThigEightElevenMap(b),/Unexpected Therīgāthā end boundary/);
});

test('Therīgāthā 247–248 browser mapping rejects a shifted second translation',{skip:!raw},async()=>{
 const {buildThigEightElevenMap}=await import('./thig-source.mjs'), b=JSON.parse(raw);
 b.pages[28].sinh.entries[2].text='249. unexpected';
 assert.throws(()=>buildThigEightElevenMap(b),/247–248 alignment/);
});

test('Therīgāthā 309–310 keeps two Pāli rows and the one original Sinhala paragraph',{skip:!raw},async()=>{
 const {buildThigEightElevenMap}=await import('./thig-source.mjs'),b=JSON.parse(raw),m=buildThigEightElevenMap(b);
 assert.equal(m.get('thig106.8#s19').bjt_anchor_end,'kn-thig/34-1');
 assert.deepEqual(m.get('thig106.8#s19').source_entries.sinhala,[{page_idx:34,entry_idx:0}]);
 assert.equal(m.get('thig106.10#s29').bjt_anchor,'kn-thig/38-6');
 b.pages[34].sinh.entries[1].text='310. unexpected';
 assert.throws(()=>buildThigEightElevenMap(b),/309–310 alignment/);
});

test('Therīgāthā chapter 30 verifies opening and closing in the stable physical route',{skip:!raw},async()=>{
 const {buildThigEightElevenMap}=await import('./thig-source.mjs'),b=JSON.parse(raw),m=buildThigEightElevenMap(b);
 assert.equal(m.get('thig106.11#s01').bjt_anchor,'kn-thig/39-2');
 assert.equal(m.get('thig106.11#s35').bjt_anchor,'kn-thig/41-11');
 b.pages[42].sinh.entries[0].text='41. not the native boundary';
 assert.throws(()=>buildThigEightElevenMap(b),/Unexpected Therīgāthā end boundary/);
});

test('Therīgāthā chapter 40 ends before the unnumbered Mahānipāta',{skip:!raw},async()=>{
 const {buildThigEightElevenMap}=await import('./thig-source.mjs'),b=JSON.parse(raw),m=buildThigEightElevenMap(b);
 assert.equal(m.get('thig106.12#s01').bjt_anchor,'kn-thig/42-2');
 assert.equal(m.get('thig106.12#s49').bjt_anchor,'kn-thig/46-9');
 assert.equal(m.has('thig106.14#s01'),false);
 b.pages[47].sinh.entries[0].text='Numeral or title changed';
 assert.throws(()=>buildThigEightElevenMap(b),/Unexpected Therīgāthā end boundary/);
});

test('Mahānipāta keeps Sumedhā attribution but not the whole-book tally',{skip:!raw},async()=>{
 const {buildThigEightElevenMap}=await import('./thig-source.mjs'),b=JSON.parse(raw),m=buildThigEightElevenMap(b);
 assert.equal(m.get('thig106.13#s01').bjt_anchor,'kn-thig/47-2');
 assert.equal(m.get('thig106.13#s76').bjt_anchor,'kn-thig/54-1');
 assert.equal(m.has('thig106.13#s77'),false);
 b.pages[54].sinh.entries[5].text='wrong terminal marker';
 assert.throws(()=>buildThigEightElevenMap(b),/Unexpected Therīgāthā book end/);
});
