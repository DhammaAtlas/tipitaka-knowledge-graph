import {scopePacks,canonicalId} from './canonical-books.mjs';
import {bookOf} from './logic.mjs';
import {receiptLinks} from './reading-model.mjs';
const compareRef=new Intl.Collator('en',{numeric:true}).compare;

export function conceptCoverage(graph,id='tanha') {
 const scoped=new Set(scopePacks(graph.collection??'all',graph.books));
 const counts=[...(graph.entityAttestations?.get(id)??[])].filter(([k,n])=>scoped.has(k)&&n>0);
 const loaded=graph.loadedOverviews??graph.loadedBooks??new Set();
 return {loaded:counts.filter(([k])=>loaded.has(k)).length,total:counts.length,
  missing:counts.filter(([k])=>!loaded.has(k)).map(([k])=>k),
  canonicalBooks:new Set(counts.map(([k])=>canonicalId(graph.books,k))).size,
  attestedReceipts:counts.reduce((n,[,count])=>n+count,0)};
}
export function conceptExplorer(graph,id='tanha'){
 const buckets={conditions:[],outcomes:[],restraints:[]};
 const coverage=conceptCoverage(graph,id),seen=new Set();
 if(graph.nodes.get(id)?.node_tier!=='canonical')return {buckets,coverage,total:0};
 const scope=new Set(scopePacks(graph.collection??'all',graph.books));
 for(const e of graph.links.get(id)??[]){
  if(e.status!=='verified'||!scope.has(e.book)||!graph.nodes.has(e.source_id)||!graph.nodes.has(e.target_id))continue;
  const incoming=e.target_id===id,outgoing=e.source_id===id;
  const bucket=incoming&&['causes','conditions','leads_to'].includes(e.relation_type)?'conditions':
   outgoing&&['causes','conditions','leads_to'].includes(e.relation_type)?'outcomes':
   incoming&&['quells','restrains'].includes(e.relation_type)?'restraints':null;
  if(!bucket||incoming&&outgoing)continue;
  const anchor=graph.anchors.get(e.sutta_ref),record=graph.records?.get(e.sutta_ref);
  if(bookOf(e.sutta_ref,graph.manifest?.collections)!==e.book)continue;
  const links=receiptLinks(e.sutta_ref,anchor,graph.manifest,record);
  if(!links)continue;
  const key=JSON.stringify([e.source_id,e.relation_type,e.target_id,e.sutta_ref]);
  if(seen.has(key))continue;seen.add(key);
  buckets[bucket].push({edge:e,anchor,record,sourceLinks:links,key});
 }
 for(const list of Object.values(buckets))list.sort((a,b)=>compareRef(a.edge.sutta_ref,b.edge.sutta_ref)||a.key.localeCompare(b.key));
 return {buckets,coverage,total:seen.size};
}
