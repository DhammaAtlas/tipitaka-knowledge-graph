import entries from 'virtual:claim-genres';
// Phase 1's reviewed table is optional until available. No genre is inferred
// from a collection or title. Exact identity is required to display a tag.
const genres=new Map(entries);
export const claimGenre=edge=>edge?.status==='verified'?genres.get(JSON.stringify([edge.source_id,edge.relation_type,edge.target_id,edge.sutta_ref]))??null:null;
