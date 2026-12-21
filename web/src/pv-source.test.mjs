import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {buildPvUragaMap} from './pv-source.mjs';
const raw=await readFile(new URL('../../data/raw/kn-pv.json',import.meta.url),'utf8').catch(()=>null);
test('Petavatthu reader replays the exact opening, typography variant and final anchors',{skip:!raw},()=>{
 const m=buildPvUragaMap(JSON.parse(raw));
 assert.equal(m.size,94);
 assert.equal(m.get('pv1.1#s01').bjt_anchor,'kn-pv/0-5');
 assert.equal(m.get('pv1.12#s10').bjt_anchor,'kn-pv/9-9');
 assert.match([...m.values()][53].sinhala,/^54 /);
 assert.equal(m.has('pv2.1#s01'),false);
});
test('Petavatthu reader rejects wrong book and misleading note or verse',{skip:!raw},()=>{
 for(const change of [b=>b.filename='kn-vv',b=>b.pages[5].pali.entries[0].text='Mistaken pair',b=>b.pages[5].sinh.entries[11].text='55 X']){
  const b=JSON.parse(raw);change(b);assert.throws(()=>buildPvUragaMap(b),/Uragavagga/);
 }
});
