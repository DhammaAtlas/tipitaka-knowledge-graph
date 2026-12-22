import {localizedJourney} from './i18n.mjs';
import {scopePacks} from './canonical-books.mjs';
import {bookForReference} from './graph-loader.mjs';
import {key,label} from './logic.mjs';
import {searchJourney,searchKeys,searchTerms} from './search-aliases.mjs';
import {isFocusEntity,isVerse} from './view-lenses.mjs';
export const COMMAND_GROUPS=Object.freeze(['concept','sutta','verse','guide']);
const kindOf=node=>isFocusEntity(node)?'concept':isVerse(node)?'verse':node?.type==='Sutta'?'sutta':null;
export function commandOptions({query,nodes,books,counts,scope='all',language='en',journeys=[]}){
 const phrases=searchTerms(query),groups=new Map(COMMAND_GROUPS.map(kind=>[kind,[]]));
 if(!phrases.length)return groups;
 const normalized=key(query).replace(/^([a-z][a-z0-9_-]*)\s+(?=\d)/,'$1');
 const recognized=bookForReference(normalized,books);
 for(const node of nodes){
   const kind=kindOf(node);if(!kind)continue;
   const keys=searchKeys(node);
   let rank=Infinity;
   if(node.id===normalized||phrases.some(q=>keys.includes(q)))rank=0;
   else if(phrases.some(q=>keys.some(x=>x.startsWith(q))))rank=1;
   else if(phrases.some(q=>keys.some(x=>x.includes(q))))rank=2;
   if(Number.isFinite(rank))groups.get(kind).push({id:node.id,kind,rank,node,title:label(node,language)});
 }
 const known=COMMAND_GROUPS.some(kind=>groups.get(kind).some(x=>x.id===normalized));
 const verseMatch=/^dhp([1-9]\d*)$/.exec(normalized);
 if(!known&&recognized&&!normalized.includes('-vagga-')&&scopePacks(scope,books).includes(recognized)&&
    (!verseMatch||!counts?.dhp?.receipts||Number(verseMatch[1])<=counts.dhp.receipts)){
   const kind=normalized.includes('#s')||verseMatch?'verse':'sutta';
   groups.get(kind).push({id:normalized,kind,rank:0,book:recognized,title:normalized});
 }
 const guide=searchJourney(query,journeys);
 if(guide)groups.get('guide').push({id:guide.id,kind:'guide',rank:0,guide,title:localizedJourney(guide,language).title});
 for(const kind of COMMAND_GROUPS){
   groups.set(kind,groups.get(kind).sort((a,b)=>Number(b.id===normalized)-Number(a.id===normalized)||a.rank-b.rank||(a.node?.node_tier==='contextual_phrase')-(b.node?.node_tier==='contextual_phrase')||a.title.localeCompare(b.title)).slice(0,8));
 }
 return groups;
}
