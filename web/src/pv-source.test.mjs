import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {buildPvUragaMap,buildPvUbbariMap} from './pv-source.mjs';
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
test('Ubbarīvagga keeps the pinned chapter and its twelve shared Sinhala ranges',{skip:!raw},()=>{
 const m=buildPvUbbariMap(JSON.parse(raw));
 assert.equal(m.size,282);
 assert.equal(m.get('pv2.1#s01').bjt_anchor,'kn-pv/10-3');
 assert.equal(m.get('pv2.13#s19').bjt_anchor,'kn-pv/36-9');
 const ranges=[...m.values()].filter(r=>r.source_entries);
 assert.equal(ranges.length,12);
 const four=m.get('pv2.12#s05');
 assert.equal(four.bjt_anchor_end,'kn-pv/34-3');
 assert.equal(four.source_entries.pali.length,4);
 assert.equal(four.source_entries.sinhala.length,1);
 assert.equal(four.pali.match(/^\d+\./gm).length,4);
 assert.match(four.sinhala,/^355-356-357-358\. /);
});
test('Ubbarīvagga rejects damaged range continuations and chapter boundaries',{skip:!raw},()=>{
 for(const change of [b=>b.pages[34].sinh.entries[2].text='unexpected second Sinhala translation',
  b=>b.pages[37].pali.entries[0].text='4. Unexpected heading',
  b=>b.pages[17].pali.entries[2].type='gatha']){
  const b=JSON.parse(raw);change(b);assert.throws(()=>buildPvUbbariMap(b),/Ubbarīvagga/);
 }
});
