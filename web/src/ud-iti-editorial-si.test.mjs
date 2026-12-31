import {twentiethScopesSi} from './ontology-twentieth-editorial-si.mjs';
import {sixteenthScopesSi} from './ontology-sixteenth-editorial-si.mjs';
import {fifteenthScopesSi} from './ontology-fifteenth-editorial-si.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {udItiScopesSi} from './ud-iti-editorial-si.mjs';
import {editorialDisplay,readingOrder} from './reading-model.mjs';

const verifiedAdditions={
  "ud": [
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
      "source_id": "panna",
      "target_id": "craving_for_becoming",
      "relation_type": "quells",
      "sutta_ref": "ud3.10#s10",
      "editorial_scope": "For one seeing this as it actually is with right wisdom, the discourse says craving for becoming is abandoned. The scope is direct seeing with right wisdom, not intellectual knowledge alone.",
      "editorial_conditions": [
        "For one seeing this as it actually is with right wisdom, the discourse says craving for becoming is abandoned. The scope is direct seeing with right wisdom, not intellectual knowledge alone."
      ],
      "status": "verified"
    }
  ],
  "iti": [
    {
      "source_id": "wise_attention",
      "target_id": "akusala",
      "relation_type": "quells",
      "sutta_ref": "iti16#s02",
      "editorial_scope": "A trainee attending wisely is described as abandoning unwholesome qualities. The statement concerns this practice, not an automatic result of ordinary attention.",
      "editorial_conditions": [
        "A trainee attending wisely is described as abandoning unwholesome qualities. The statement concerns this practice, not an automatic result of ordinary attention."
      ],
      "status": "verified"
    },
    {
      "source_id": "wise_attention",
      "target_id": "kusala",
      "relation_type": "leads_to",
      "sutta_ref": "iti16#s02",
      "editorial_scope": "A trainee attending wisely is described as cultivating wholesome qualities. The discourse identifies wise attention as helpful in training rather than a sole guarantee.",
      "editorial_conditions": [
        "A trainee attending wisely is described as cultivating wholesome qualities. The discourse identifies wise attention as helpful in training rather than a sole guarantee."
      ],
      "status": "verified"
    },
    {
      "source_id": "insight",
      "target_id": "denigration",
      "relation_type": "quells",
      "sutta_ref": "iti5#s04",
      "editorial_scope": "The verse describes insight practitioners who fully understand and abandon denigration; the claim is limited to that practice.",
      "editorial_conditions": [
        "The verse describes insight practitioners who fully understand and abandon denigration; the claim is limited to that practice."
      ],
      "status": "verified"
    }
  ]
};

test('Udāna and Itivuttaka: all 81 verified contextual notes and qualifiers have exact-key Sinhala renderings',async()=>{
 const expectations={ud:35,iti:38}; // immutable prior-release counts
 const key=e=>JSON.stringify([e.source_id,e.relation_type,e.target_id,e.sutta_ref,e.editorial_scope,e.editorial_conditions??[]]);
 const verifiedKeys=new Set();
 let graph;
 try{graph=JSON.parse(await readFile(new URL('../../graph/verified_graph.json',import.meta.url),'utf8'));}catch(e){if(e.code!=='ENOENT')throw e;}
 for(const [id,count] of Object.entries(expectations)){
  const mirror=JSON.parse(await readFile(new URL('../../release-assets/data/collections/'+id+'.json',import.meta.url),'utf8'));
  const priorOrCurrent=mirror.edges.filter(e=>e.status==='verified'&&(e.editorial_scope||e.editorial_conditions?.length)&&!Object.hasOwn(fifteenthScopesSi,e.editorial_scope)&&!Object.hasOwn(sixteenthScopesSi,e.editorial_scope)&&!Object.hasOwn(twentiethScopesSi,e.editorial_scope));
  const added=verifiedAdditions[id];
  const known=new Set(added.map(key));
  const prior=priorOrCurrent.filter(e=>!known.has(key(e)));
  assert.equal(prior.length,count);
  const included=priorOrCurrent.filter(e=>known.has(key(e)));
  // Each separately released cohort must be present wholly or not yet mirrored.
  const ninth=added.filter(e=>['liberation_mind','rebirth'].includes(e.target_id));
  const eighteenth=added.filter(e=>e.sutta_ref==='iti5#s04'&&e.source_id==='insight'&&e.target_id==='denigration'&&e.relation_type==='quells');
  const eighth=added.filter(e=>!ninth.includes(e)&&!eighteenth.includes(e));
  for(const cohort of [eighth,ninth,eighteenth]){const keys=new Set(cohort.map(key));const present=included.filter(e=>keys.has(key(e)));assert.ok(present.length===0||present.length===cohort.length,'no partial release cohort');if(present.length)assert.deepEqual(present.map(key).sort(),cohort.map(key).sort());}
  const claims=[...prior,...added];
  if(graph){
   const current=graph.edges.filter(e=>e.status==='verified'&&e.sutta_ref?.startsWith(id)&&e.editorial_scope&&!Object.hasOwn(fifteenthScopesSi,e.editorial_scope)&&!Object.hasOwn(sixteenthScopesSi,e.editorial_scope)&&!Object.hasOwn(twentiethScopesSi,e.editorial_scope));
   assert.deepEqual(current.map(key).sort(),claims.map(key).sort());
  }
  for(const edge of claims){
   const before=JSON.stringify(edge),si=editorialDisplay(edge,'si'),en=editorialDisplay(edge,'en'),pi=editorialDisplay(edge,'pi');
   verifiedKeys.add(edge.editorial_scope);
   assert.match(si.visibleScope,/[\u0d80-\u0dff]/,edge.sutta_ref);
   assert.doesNotMatch(si.visibleScope,/[A-Za-z]/,edge.sutta_ref);
   assert.equal(si.originalScope,'',edge.sutta_ref);
   assert.deepEqual(si.originalConditions,[],edge.sutta_ref);
   assert.equal(si.visibleConditions.length,(edge.editorial_conditions??[]).length);
   for(const condition of si.visibleConditions){assert.match(condition,/[\u0d80-\u0dff]/);assert.doesNotMatch(condition,/[A-Za-z]/);}
   assert.equal(en.visibleScope,edge.editorial_scope);
   assert.deepEqual(en.visibleConditions,edge.editorial_conditions??[]);
   assert.equal(pi.visibleScope,'');assert.equal(pi.originalScope,edge.editorial_scope);assert.deepEqual(pi.originalConditions,edge.editorial_conditions??[]);
   assert.equal(JSON.stringify(edge),before);
  }
 }
 assert.equal(Object.keys(udItiScopesSi).length,55);
 for(const key of Object.keys(udItiScopesSi))assert.ok(verifiedKeys.has(key),key);
 assert.deepEqual(readingOrder('si'),['sinhala','pali']);assert.deepEqual(readingOrder('pi'),['pali','sinhala']);
});
test('unknown or amended exact scope remains available in optional original lane',()=>{
 const scope=Object.keys(udItiScopesSi)[0]+' Additional qualification.';
 const edge={editorial_scope:scope,editorial_conditions:['Unreviewed scope qualifier.']};
 const before=JSON.stringify(edge),si=editorialDisplay(edge,'si');
 assert.equal(si.visibleScope,'');assert.equal(si.originalScope,scope);
 assert.deepEqual(si.visibleConditions,[]);assert.deepEqual(si.originalConditions,edge.editorial_conditions);
 assert.equal(JSON.stringify(edge),before);
});
