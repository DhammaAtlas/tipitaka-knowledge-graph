import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {ninthScopesSi} from './ontology-ninth-editorial-si.mjs';
import {editorialDisplay} from './reading-model.mjs';
const expected=[
  {
    "source_id": "sila",
    "target_id": "liberation_mind",
    "relation_type": "conditions",
    "sutta_ref": "ud4.1#s08",
    "editorial_scope": "The Meghiya discourse names virtue, Pātimokkha restraint and undertaking precepts as the second condition for maturing an immature liberation of mind. Not virtue alone or immediate liberation.",
    "editorial_conditions": [
      "The Meghiya discourse names virtue, Pātimokkha restraint and undertaking precepts as the second condition for maturing an immature liberation of mind. Not virtue alone or immediate liberation."
    ],
    "status": "verified"
  },
  {
    "source_id": "energy",
    "target_id": "liberation_mind",
    "relation_type": "conditions",
    "sutta_ref": "ud4.1#s10",
    "editorial_scope": "Effort to abandon unwholesome qualities and cultivate wholesome qualities is the fourth condition for maturation of liberation of mind. Not effort in any activity.",
    "editorial_conditions": [
      "Effort to abandon unwholesome qualities and cultivate wholesome qualities is the fourth condition for maturation of liberation of mind. Not effort in any activity."
    ],
    "status": "verified"
  },
  {
    "source_id": "panna",
    "target_id": "liberation_mind",
    "relation_type": "conditions",
    "sutta_ref": "ud4.1#s11",
    "editorial_scope": "Noble penetrative wisdom seeing arising and passing away and going toward the ending of suffering is the fifth condition for maturation of liberation of mind.",
    "editorial_conditions": [
      "Noble penetrative wisdom seeing arising and passing away and going toward the ending of suffering is the fifth condition for maturation of liberation of mind."
    ],
    "status": "verified"
  },
  {
    "source_id": "nonclinging",
    "target_id": "rebirth",
    "relation_type": "quells",
    "sutta_ref": "ud3.10#s11",
    "editorial_scope": "For the monk cooled by the extinguishing of defilements, renewed becoming is absent because of non-clinging. This is the specific liberated state portrayed, not a claim that any temporary detachment ends rebirth.",
    "editorial_conditions": [
      "For the monk cooled by the extinguishing of defilements, renewed becoming is absent because of non-clinging. This is the specific liberated state portrayed, not a claim that any temporary detachment ends rebirth."
    ],
    "status": "verified"
  },
  {
    "source_id": "magga",
    "target_id": "purification",
    "relation_type": "leads_to",
    "sutta_ref": "dhp274",
    "editorial_scope": "This verse identifies the path as the way to purification of vision, not purification by any physical route. The Sinhala specifies path-and-fruit vision.",
    "editorial_conditions": [
      "This verse identifies the path as the way to purification of vision, not purification by any physical route. The Sinhala specifies path-and-fruit vision."
    ],
    "status": "verified"
  },
  {
    "source_id": "sati",
    "target_id": "restraint",
    "relation_type": "described_as",
    "sutta_ref": "snp5.2#s04",
    "editorial_scope": "In the answer to Ajita, mindfulness is called the restraint of the streams, while wisdom closes them. This is the explicit metaphor in that answer.",
    "editorial_conditions": [
      "In the answer to Ajita, mindfulness is called the restraint of the streams, while wisdom closes them. This is the explicit metaphor in that answer."
    ],
    "status": "verified"
  }
];
test('Six exact ninth expansion scope notes and qualifiers localize without modifying BJT evidence',async()=>{
 const graph=JSON.parse(await readFile(new URL('../../graph/verified_graph.json',import.meta.url),'utf8'));
 const key=e=>JSON.stringify([e.source_id,e.relation_type,e.target_id,e.sutta_ref,e.editorial_scope]);
 assert.equal(Object.keys(ninthScopesSi).length,6);
 for(const e of expected){const row=graph.edges.find(x=>key(x)===key(e));assert.ok(row,e.sutta_ref);assert.equal(row.status,'verified');const before=JSON.stringify(row);const si=editorialDisplay(row,'si'),en=editorialDisplay(row,'en'),pi=editorialDisplay(row,'pi');assert.equal(si.visibleScope,ninthScopesSi[e.editorial_scope]);assert.doesNotMatch(si.visibleScope,/[A-Za-z]/);assert.equal(si.originalScope,'');assert.equal(en.visibleScope,e.editorial_scope);assert.equal(pi.originalScope,e.editorial_scope);assert.equal(JSON.stringify(row),before);}
});
