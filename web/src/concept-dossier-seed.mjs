// A shard may have many lexical mentions but no directional claims for a concept.
// Keep the cold click to one shard, preferring a pack with a genuine dossier claim.
const causal=new Set(['causes','conditions','leads_to']);
const restraining=new Set(['quells','restrains']);
export const dossierSeedEncoding='directed-claim-packs-v1';
export function dossierClaimBucket(edge,id){
 if(edge?.status!=='verified'||edge.source_id===edge.target_id)return null;
 if(edge.target_id===id&&causal.has(edge.relation_type))return 'conditions';
 if(edge.source_id===id&&causal.has(edge.relation_type))return 'outcomes';
 if(edge.target_id===id&&restraining.has(edge.relation_type))return 'restraints';
 return null;
}
export function initialConceptPack(graph,id,scopeIds){
 const allowed=new Set(scopeIds),preferred=graph?.entityDossierPacks?.get(id)??new Set();
 const candidates=[...(graph?.entityAttestations?.get(id)??[])].filter(([p,count])=>count>0&&allowed.has(p));
 return candidates.sort((a,b)=>Number(preferred.has(b[0]))-Number(preferred.has(a[0]))||b[1]-a[1])[0]?.[0]??null;
}
