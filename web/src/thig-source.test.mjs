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
