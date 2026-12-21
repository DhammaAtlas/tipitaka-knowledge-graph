import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {buildThagMiddleLocatorMap} from './thag-middle-source.mjs';
const raw=await readFile(new URL('../../data/raw/kn-thag-11.json',import.meta.url)).catch(e=>{if(e.code!=='ENOENT')throw e;return null});
test('all 717 reviewed middle Theragāthā receipts match Python, including the Sunīta range',{skip:!raw},async()=>{
 const index=JSON.parse(await readFile(new URL('../../data/processed/verses.json',import.meta.url)));
 const book=JSON.parse(raw);
 for(const [n,num] of [[11,12],[12,24],[13,14],[14,30],[16,34],[20,254],[30,110],[40,40],[50,56],[60,70],[70,73]]){
  const map=buildThagMiddleLocatorMap(book,n);assert.equal(map.size,num);
  for(const {id,bjt_anchor,bjt_anchor_end,source_entries,pali,sinhala} of index['theragatha_nipata_'+n].segments)
   assert.deepEqual(map.get(id), {sutta_ref:id,bjt_anchor,pali,sinhala,...(source_entries?{source_entries,bjt_anchor_end}:{})});
 }
});
test('Sunīta cross-row translations never silently fall back to same-number rows',{skip:!raw},()=>{
 const book=JSON.parse(raw);book.pages[2].sinh.entries[8].text=book.pages[2].sinh.entries[8].text.replace('__check translation here__','');
 assert.throws(()=>buildThagMiddleLocatorMap(book,12),/reviewed alignment/);
});
