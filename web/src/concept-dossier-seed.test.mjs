import test from 'node:test';
import assert from 'node:assert/strict';
import {dossierClaimBucket,initialConceptPack} from './concept-dossier-seed.mjs';
test('cold focus chooses the highest attested directional dossier pack without fan-out',()=>{
 const graph={entityAttestations:new Map([['tanha',new Map([['mnd-15',22],['mnd-2',20],['dhp',18]])]]),entityDossierPacks:new Map([['tanha',new Set(['mnd-2','dhp'])]])};
 assert.equal(initialConceptPack(graph,'tanha',['mnd-15','mnd-2','dhp']),'mnd-2');
 assert.equal(initialConceptPack(graph,'tanha',['mnd-15','dhp']),'dhp');
 assert.equal(initialConceptPack(graph,'tanha',['mnd-15']),'mnd-15');
 assert.equal(initialConceptPack(graph,'missing',['mnd-15']),null);
 assert.equal(initialConceptPack({...graph,entityDossierPacks:undefined},'tanha',['mnd-15','mnd-2']),'mnd-15');
});
test('directional dossier seed matches only verified evidence the dossier actually renders',()=>{
 const e=(source_id,relation_type,target_id,status='verified')=>({source_id,target_id,relation_type,status});
 assert.equal(dossierClaimBucket(e('feeling','conditions','tanha'),'tanha'),'conditions');
 assert.equal(dossierClaimBucket(e('tanha','conditions','clinging'),'tanha'),'outcomes');
 assert.equal(dossierClaimBucket(e('panna','quells','tanha'),'tanha'),'restraints');
 for(const edge of [e('tanha','quells','panna'),e('tanha','contrasts_with','dukkha'),e('tanha','causes','dukkha','needs_review'),e('tanha','conditions','tanha')])assert.equal(dossierClaimBucket(edge,'tanha'),null);
});
