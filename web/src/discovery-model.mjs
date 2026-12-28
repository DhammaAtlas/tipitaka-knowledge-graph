// Discovery is read-only over the same verified publication graph.
// No inferred translation, uncertain candidates or source text enters this index.
import {bookForReference} from './graph-loader.mjs';
import {canonicalGroups} from './canonical-books.mjs';
import {key,label} from './logic.mjs';
import {searchKeys,searchTerms} from './search-aliases.mjs';
import {receiptLinks} from './receipt-links.mjs';
const scalar=(value)=>typeof value==='string'&&value.length<=160&&/^[\p{L}\p{N}][\p{L}\p{M}\p{N}_.#:-]*$/u.test(value);
export const code=language=>({sinhala:'si',pali:'pi',si:'si',pi:'pi'})[language]??'en';
export function entryView(location,storage){
 const p=new URLSearchParams(location.search);
 if(location.pathname==='/daily'||location.pathname==='/daily/')return 'daily';
 if(p.get('view')==='search')return 'search';
 if(p.get('view')==='cosmos'||[...p.keys()].some(k=>['node','from','to','journey','mode','collection','verses','lang','language','topic','relation'].includes(k)))return 'cosmos';
 try{if(storage?.getItem('tipitaka-discovery-seen')==='1')return 'cosmos';}catch{}
 return 'search';
}
export function cosmosHref(language,node){
 const p=new URLSearchParams({view:'cosmos',lang:code(language)});
 if(scalar(node))p.set('node',node);
 return '/?'+p;
}
export function discoveryMatches(graph,query){
 const terms=searchTerms(query);
 if(!terms.length)return [];
 const results=[];
 for(const n of graph.nodes.values()){
  if(n.node_tier!=='canonical'||!['Concept','Person'].includes(n.type))continue;
  const keys=searchKeys(n).filter(Boolean);let rank=Infinity;
  for(const q of terms)for(const alias of keys)rank=Math.min(rank,alias===q?0:alias.startsWith(q)?1:alias.includes(q)?2:Infinity);
  if(Number.isFinite(rank))results.push({id:n.id,node:n,rank});
 }
 results.sort((a,b)=>a.rank-b.rank||a.id.localeCompare(b.id,'en'));
 const exact=results.some(x=>x.rank===0);
 return results.filter(x=>!exact||x.rank===0).slice(0,8);
}
export function discoveryPacks(graph,matches,query){
 const raw=key(query).replace(/^([a-z][a-z0-9_-]*)\s+(?=\d)/,'$1');
 const direct=bookForReference(raw,graph.books);
 if(direct)return {reference:raw,packs:[direct]};
 const terms=searchTerms(query);
 const exactTitles=values=>values.flatMap(searchTerms).some(alias=>terms.includes(alias));
 const exactBooks=[...new Set([...canonicalGroups(graph.books).filter(g=>exactTitles([g.id,...Object.values(g.names)])).flatMap(g=>g.packs),...Object.entries(graph.books).filter(([id,b])=>exactTitles([id,b.label,...Object.values(b.titles??b.title??{})])).map(([id])=>id)])];
 if(exactBooks.length)return {reference:null,packs:exactBooks,browseBook:true};
 const counts=new Map();
 for(const {id} of matches)for(const [book,count] of graph.entityAttestations.get(id)??[])if(count>0)counts.set(book,(counts.get(book)??0)+count);
 const packs=[...counts].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0],'en')).map(([id])=>id);
 return packs.length?{reference:null,packs}:{reference:null,packs:Object.keys(graph.books),titleQuery:query};
}
const refSort=(a,b)=>a.localeCompare(b,'en',{numeric:true});
export function linkedConcepts(graph,ref){
 const ids=new Set();
 for(const e of graph.edges)if(e.status==='verified'&&e.sutta_ref===ref)for(const id of [e.source_id,e.target_id]){
  const n=graph.nodes.get(id);if(n?.node_tier==='canonical')ids.add(id);
 }
 return [...ids].sort(refSort).map(id=>graph.nodes.get(id));
}
export function discoveryReceipts(graph,book,matches,reference,{browseBook=false,titleQuery=null}={}){
 const ids=new Set(matches.map(x=>x.id)),refs=new Map();
 const terms=titleQuery?searchTerms(titleQuery):[];
 const titleCache=new Map();
 const titleMatches=node=>{if(!node)return false;if(!titleCache.has(node.id))titleCache.set(node.id,terms.some(term=>searchKeys(node).some(alias=>alias&&alias.includes(term))));return titleCache.get(node.id);};
 for(const e of graph.edges){
  if(e.status!=='verified'||e.book!==book||!graph.anchors.has(e.sutta_ref)||!graph.records.has(e.sutta_ref))continue;
  const record=graph.records.get(e.sutta_ref);
  const matchesReceipt=reference?e.sutta_ref===reference||record?.sutta_id===reference:browseBook?true:titleQuery?titleMatches(graph.nodes.get(e.sutta_ref))||titleMatches(graph.nodes.get(record?.sutta_id)):ids.has(e.source_id)||ids.has(e.target_id);
  if(!matchesReceipt)continue;
  const prior=refs.get(e.sutta_ref);
  if(!prior||prior.relation_type==='part_of'&&e.relation_type!=='part_of')refs.set(e.sutta_ref,e);
 }
 return [...refs].sort(([a],[b])=>refSort(a,b)).map(([ref,edge])=>({ref,edge,node:graph.nodes.get(ref),anchor:graph.anchors.get(ref),record:graph.records.get(ref)}));
}
// Dhammapada is the indexed collection with explicitly typed verse receipts.
// Do not label arbitrary Sutta paragraphs as verses. Stable cycle in UTC.
export function dailyVerse(graph,date=new Date()){
 const day=Math.floor(date.getTime()/86400000);
 if(!Number.isFinite(day))throw Error('Invalid UTC date');
 const attested=new Set(graph.edges.filter(e=>e.book==='dhp'&&e.status==='verified'&&[e.source_id,e.target_id].some(id=>graph.nodes.get(id)?.node_tier==='canonical')).map(e=>e.sutta_ref));
 const refs=[...graph.records].filter(([ref,r])=>r.collection==='dhp'&&r.kind==='verse'&&graph.anchors.has(ref)&&attested.has(ref)).map(([ref])=>ref).sort(refSort);
 if(!refs.length)return null;
 const ref=refs[((day%refs.length)+refs.length)%refs.length];
 return discoveryReceipts(graph,'dhp',[],ref).find(r=>r.ref===ref)??null;
}
export function citationText(ref,anchor,manifest,record){
 const links=receiptLinks(ref,anchor,manifest,record);
 if(!scalar(ref)||!links)return '';
 return ref+'\nPāli: '+links.pali+'\nSinhala: '+links.sinhala+'\n[Tripitaka Atuwa](https://tipitaka.lk)';
}
export function mistakeHref(ref,nodeId=ref){
 if(!scalar(ref)||!scalar(nodeId))return null;
 const p=new URLSearchParams({title:'Receipt correction: '+ref,body:'sutta_ref: '+ref+'\nnode_id: '+nodeId+'\n\nDescribe the issue and include the exact source locator or evidence.\n'});
 return 'https://github.com/DhammaAtlas/tipitaka-knowledge-graph/issues/new?'+p;
}
export function parseClaimGenres(text){
 const result=new Map(),seen=new Set();
 if(!text?.trim())return result;
 const lines=text.replace(/^\uFEFF/,'').trim().split(/\r?\n/);
 if(lines.shift()!=='sutta_ref\tsource_id\ttarget_id\trelation_type\tcontext\tspeaker\tbilingual_sha256\tscope_sha256\treview_note')throw Error('Invalid reviewed claim context header');
 for(const line of lines){
  const fields=line.split('\t'),[ref,source,target,relation,context,speaker,bilingual,scope,note]=fields;
  if(fields.length!==9||![source,relation,target,ref].every(scalar)||!speaker||!note||![bilingual,scope].every(x=>/^[a-f0-9]{64}$/.test(x)))throw Error('Invalid reviewed claim context row');
  const id=JSON.stringify([source,relation,target,ref]);if(seen.has(id))throw Error('Duplicate claim context row');seen.add(id);
  // Only the Phase 1 reviewed narrative classification is now known. An
  // unrecognized context (including hypothetical allegory) earns no badge.
  if(context==='narrative_character_speech')result.set(id,context);
 }
 return result;
}
