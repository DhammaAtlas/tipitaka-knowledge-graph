import {localizedJourney} from './i18n.mjs';
import {scopePacks,canonicalGroups,bookScope,canonicalName} from './canonical-books.mjs';
import {bookForReference} from './graph-loader.mjs';
import {key,label} from './logic.mjs';
import {searchJourney,searchKeys,searchTerms} from './search-aliases.mjs';
import {isFocusEntity,isVerse} from './view-lenses.mjs';
export const COMMAND_GROUPS=Object.freeze(['concept','book','sutta','verse','guide']);
const kindOf=node=>isFocusEntity(node)?'concept':isVerse(node)?'verse':node?.type==='Sutta'?'sutta':null;
const uniqueKeys=values=>[...new Set(values.filter(Boolean))];
// Cache the platform default collation used by String.localeCompare; do not
// construct an ICU collator or route a plain concept through every pack on input.
const titleCollator=new Intl.Collator();
const packScopes=new WeakMap();
// The exact search universe is an immutable index snapshot. Retain only one
// ranked candidate set per live snapshot; no old snapshots are pinned.
const queryCache=new WeakMap();
const MAX_CACHED_MATCHES=4096;
function allowedPacks(scope,books){
 if(!books||typeof books!=='object')return new Set();
 let scopes=packScopes.get(books);if(!scopes){scopes=new Map();packScopes.set(books,scopes);}
 if(!scopes.has(scope))scopes.set(scope,new Set(scopePacks(scope,books)));
 return scopes.get(scope);
}
const looksLikeReference=ref=>ref==='khp-book'||/^[a-z][a-z0-9._#-]*\d[a-z0-9._#-]*$/.test(ref);
const text={
 en:{books:'Books',allTitles:'Search all titles',scopedTitles:'Search this book’s titles',loaded:'Searching loaded concepts, books and passages. Other title indexes are not yet searched.',partial:'Title coverage: {loaded}/{total} collections searched.',complete:'All titles in this search scope are indexed.',loading:'Loading title indexes…',failed:'Title loading failed. Try again.',none:'No matches in loaded data; other titles may exist.'},
 sinhala:{books:'ග්‍රන්ථ',allTitles:'සියලු ග්‍රන්ථවල මාතෘකා සොයන්න',scopedTitles:'මෙම ග්‍රන්ථයේ මාතෘකා සොයන්න',loaded:'පූරණය කළ ධර්ම කරුණු, ග්‍රන්ථ හා පාඨ සොයයි. අනෙක් මාතෘකා තවම සොයා නැත.',partial:'මාතෘකා සෙවුම: ග්‍රන්ථ කොටස් {loaded}/{total}.',complete:'මෙම සෙවුම් සීමාවෙහි සියලු මාතෘකා සුචිගත කර ඇත.',loading:'මාතෘකා සුචි පූරණය වෙයි…',failed:'මාතෘකා පූරණය අසාර්ථක විය. නැවත උත්සාහ කරන්න.',none:'පූරණය කළ දත්තවල ප්‍රතිඵල නැත; අනෙක් මාතෘකා තිබිය හැක.'},
 pali:{books:'ගන්ථා',allTitles:'සබ්බගන්ථානං නාමානි විචිනථ',scopedTitles:'ඉමස්ස ගන්ථස්ස නාමානි විචිනථ',loaded:'පවෙසිතා ධම්මා ගන්ථා පාඨා ච විචීයන්තෙ. අඤ්ඤානි නාමානි න තාව විචිතානි.',partial:'නාමවිචයො: ගන්ථභාගා {loaded}/{total}.',complete:'ඉමස්මිං විචයපරිච්ඡෙදෙ සබ්බානි නාමානි පවෙසිතානි.',loading:'නාමසුචියො පවෙසීයන්ති…',failed:'නාමසුචියො න පවිට්ඨා. පුන වායමථ.',none:'පවෙසිතෙසු ඵලං නත්ථි; අඤ්ඤානි නාමානි සියුං.'}
};
export function commandCopy(language,name,values={}){
 const locale=({si:'sinhala',pi:'pali'})[language]??language;
 return (text[locale]?.[name]??text.en[name]??'').replace(/\{(\w+)\}/g,(_,k)=>String(values[k]??''));
}
// Keep normalized aliases by object identity; hydrated graph snapshots preserve
// unchanged node objects. Index updates scan only current residents and reuse
// all unchanged alias arrays. Search never normalizes a node on keystrokes.
export function createCommandIndex({normalize=searchKeys}={}){
 const cache=new WeakMap(),bookCache=new WeakMap();
 return {
   update(nodes,books){
     const entries=[],seen=new Set();
     for(const node of nodes){
       const kind=kindOf(node);if(!kind||seen.has(node.id))continue;seen.add(node.id);
       let entry=cache.get(node);
       if(!entry){entry={id:node.id,kind,node,keys:uniqueKeys(normalize(node))};cache.set(node,entry);}
       entries.push(entry);
     }
     if(books&&typeof books==='object'){
       let items=bookCache.get(books);
       if(!items){items=canonicalGroups(books).map(group=>({id:bookScope(group.id),kind:'book',scope:bookScope(group.id),group,
         keys:uniqueKeys([bookScope(group.id),group.id,...Object.values(group.names)].flatMap(searchTerms))}));bookCache.set(books,items);}
       entries.push(...items);
     }
     // Exact normalized-ID hits are independent of token matches (for example
     // a custom normalizer or a spaced native reference). Preserve them even
     // when narrowing the rest of the candidates.
     // Default aliases include both forms of the ID, so a narrowing query
     // already includes exact IDs. A custom normalizer may omit these; use
     // a separate lookup only for that case.
     let byId=null;
     if(normalize!==searchKeys){
       byId=new Map();
       for(const entry of entries){const list=byId.get(entry.id);if(list)list.push(entry);else byId.set(entry.id,[entry]);}
     }
     queryCache.set(entries,{byId,last:null});
     return entries;
   }
 };
}
function rankKeys(entry,normalized,phrases){
 if(entry.id===normalized)return 0;
 let rank=Infinity;
 for(const q of phrases)for(const token of entry.keys){
   if(token===q)return 0;
   if(rank>1&&token.startsWith(q))rank=1;
   else if(rank>2&&token.includes(q))rank=2;
 }
 return rank;
}
// A token containing a new phrase must also contain any substring of it.
// Narrow only if *every* new variant implies a previous variant; otherwise
// scan the full snapshot. This handles compact aliases, edits, backspaces,
// diacritics and Sinhala normalization without a heuristic language rule.
function* rankedCandidates(index,normalized,phrases){
 const state=queryCache.get(index),last=state?.last;
 if(last&&last.normalized===normalized&&last.phrases.length===phrases.length&&last.phrases.every((q,i)=>q===phrases[i])){yield* last.matches;return;}
 const narrowing=last&&phrases.every(q=>last.phrases.some(previous=>q.includes(previous)));
 let source=index;
 if(narrowing){
   source=last.matches.map(match=>match.entry);
   for(const exact of state.byId?.get(normalized)??[])if(!source.includes(exact))source.push(exact);
 }
 let matches=state?[]:null;
 for(const entry of source){
   const rank=rankKeys(entry,normalized,phrases);if(!Number.isFinite(rank))continue;
   const match={entry,rank};
   if(matches){if(matches.length<MAX_CACHED_MATCHES)matches.push(match);else matches=null;}
   yield match;
 }
 // Broad one-character matches are streamed without retaining a large cache.
 if(state)state.last=matches?{normalized,phrases,matches}:null;
}
export function commandOptions({query,nodes=[],index=null,books,counts,scope='all',language='en',journeys=[]}){
 const phrases=uniqueKeys(searchTerms(query)),groups=new Map(COMMAND_GROUPS.map(kind=>[kind,[]]));
 if(!phrases.length)return groups;
 const normalized=key(query).replace(/^([a-z][a-z0-9_-]*)\s+(?=\d)/,'$1');
 const recognized=looksLikeReference(normalized)?bookForReference(normalized,books):null,allowed=scope!=='all'||recognized?allowedPacks(scope,books):null;
 const compare=(a,b)=>Number(b.id===normalized)-Number(a.id===normalized)||a.rank-b.rank||(a.node?.node_tier==='contextual_phrase')-(b.node?.node_tier==='contextual_phrase')||titleCollator.compare(a.title,b.title);
 const add=item=>{
   const items=groups.get(item.kind);
   const spot=items.findIndex(other=>compare(item,other)<0);
   if(spot<0){if(items.length<8)items.push(item);}
   else {items.splice(spot,0,item);if(items.length>8)items.pop();}
 };
 for(const {entry,rank} of rankedCandidates(index??createCommandIndex().update(nodes,books),normalized,phrases)){
   const {id,kind,node,group}=entry;
   if(kind==='book'&&scope!=='all'&&!group.packs.some(pack=>allowed.has(pack)))continue;
   add({id,kind,rank,node,scope:entry.scope,title:kind==='book'?canonicalName(group,language):label(node,language)});
 }
 const known=COMMAND_GROUPS.some(kind=>groups.get(kind).some(x=>x.id===normalized));
 const verseMatch=/^dhp([1-9]\d*)$/.exec(normalized);
 if(!known&&recognized&&!normalized.includes('-vagga-')&&allowed.has(recognized)&&
    (!verseMatch||!counts?.dhp?.receipts||Number(verseMatch[1])<=counts.dhp.receipts)){
   const kind=normalized.includes('#s')||verseMatch?'verse':'sutta';
   add({id:normalized,kind,rank:0,book:recognized,title:normalized});
 }
 const guide=searchJourney(query,journeys);
 if(guide)add({id:guide.id,kind:'guide',rank:0,guide,title:localizedJourney(guide,language).title});
 return groups;
}
// Debounce only optional title hydration, never local search. A scope/query
// change cancels a not-yet-started timer and invalidates prior results.
export function createTitleSearchScheduler(run,{delay=120,setTimer=setTimeout,clearTimer=clearTimeout}={}){
 let generation=0,timer=null;
 const cancel=()=>{generation++;if(timer!==null){clearTimer(timer);timer=null;}};
 return {cancel,schedule(scope,{explicit=false}={}){
   cancel();const g=generation;
   if(scope==='all'&&!explicit)return false;
   timer=setTimer(()=>{timer=null;run(scope,()=>g===generation);},delay);
   return true;
 }};
}
