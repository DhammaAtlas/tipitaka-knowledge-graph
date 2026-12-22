import {canonicalGroups} from './canonical-books.mjs';
export const RELATION_FAMILIES=Object.freeze([
 ['all','relationAll'],['causal','relationCausal'],['release','relationRelease'],['contrast','relationContrast'],['lexical','relationLexical']
]);
const kinds={
 causal:new Set(['causes','conditions','leads_to','precedes','allows','defiles','hinders']),
 release:new Set(['quells','quelled_by','guards','restrains','releases_from','transcends','counters','straightens','realizes']),
 contrast:new Set(['contrasts_with','described_as','likened_to','teaches','enjoins','offered_to','performed_with','approaches']),
 lexical:new Set(['mentions','part_of']),
};
export function filterRelationView(view,family,keep=[]){
 if(!view||family==='all'||!Object.hasOwn(kinds,family))return view;
 const ids=new Set(keep),edges=view.edges.filter(e=>ids.has(e.id)||kinds[family].has(e.relation_type));
 // Summary filaments are lexical attestations, never semantic edges.
 return {...view,edges,filaments:family==='lexical'?(view.filaments??[]):[]};
}
export function nikayaOf(id,books={}){
 const book=books[id]??{};const declared=String(book.nikaya??'').toLowerCase();
 if(['dn','mn','sn','an','kn'].includes(declared))return declared;
 const file=String(book.filename??id).toLowerCase();
 return file.match(/^(dn|mn|sn|an|kn)(?:-|$)/)?.[1]??'kn';
}
export const nikayaLabelKey=id=>({dn:'nikayaDn',mn:'nikayaMn',sn:'nikayaSn',an:'nikayaAn',kn:'nikayaKn'})[id]??'nikayaKn';
export function nikayaInventory(books,counts){
 const grouped=new Map();
 for(const group of canonicalGroups(books)){
   const nikaya=nikayaOf(group.packs[0],books);
   if(!grouped.has(nikaya))grouped.set(nikaya,[]);
   const totals={};
   for(const key of ['receipts','suttas','edges'])totals[key]=group.packs.every(p=>Number.isInteger(counts?.[p]?.[key]))?group.packs.reduce((n,p)=>n+counts[p][key],0):null;
   grouped.get(nikaya).push({...group,totals});
 }
 return ['dn','mn','sn','an','kn'].filter(n=>grouped.has(n)).map(id=>({id,groups:grouped.get(id)}));
}
