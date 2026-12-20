import {scopePacks} from './canonical-books.mjs';
import {isContextual,isSemantic} from './logic.mjs';
// Editorial browse presets, not new claims or edges.
export const TOPICS=Object.freeze([
 ['all','topicAll'],
 ['dependent','topicDependent'],
 ['mind','topicMind'],
 ['ethics','topicEthics'],
 ['liberation','topicLiberation'],
]);
const topicIds={
 dependent:new Set('ignorance sankhara consciousness name_form sense_bases contact feeling tanha clinging becoming jati jara marana dukkha samsara anicca'.split(' ')),
 mind:new Set('citta sati samadhi jhana panna appamada pamada heedless training akusala kusala mind_tamed lobha dosa moha metta feeling sukha'.split(' ')),
 ethics:new Set('sila kamma kusala akusala punna dana vera avera kodha metta sacca pandita bala lobha dosa moha lust appamada training sangha bhikkhu'.split(' ')),
 liberation:new Set('nibbana tanha tanha_ending dukkha anicca anatta panna magga jhana samadhi sila sati arahant samsara saddha seva marana sukha'.split(' ')),
};
const verseTypes=new Set(['Verse','Segment']);
const entities=new Set(['Concept','Person','Place','Event']);
export const isVerse=n=>verseTypes.has(n?.type);
export const isFocusEntity=n=>entities.has(n?.type);
export function applyTopic(graph,key){
 if(!graph||key==='all'||!Object.hasOwn(topicIds,key))return graph;
 const included=topicIds[key];
 const nodes=new Map([...graph.nodes].filter(([id])=>included.has(id)));
 return {...graph,nodes,edges:graph.edges.filter(e=>nodes.has(e.source_id)&&nodes.has(e.target_id))};
}
export function verseBooks(graph,focus,scope){
 if(!isFocusEntity(graph?.nodes.get(focus)))return [];
 return [...(graph.memberships.get(focus)??[])].filter(book=>scopePacks(scope,graph.books??{}).includes(book))
  .sort((a,b)=>Object.keys(graph.books??{}).indexOf(a)-Object.keys(graph.books??{}).indexOf(b));
}
export function includeVerifiedFocus(view,scoped,ids,edgeIds=[],{allowContext=true,allowVerses=true,neighborhood=''}={}){
 if(!view||!scoped||(!ids.length&&!edgeIds.length))return view;
 const nodes=new Map(view.nodes),edges=new Map(view.edges.map(e=>[e.id,e]));
 const allowed=n=>n&&(allowContext||!isContextual(n))&&(allowVerses||!isVerse(n));
 for(const id of ids){const n=scoped.nodes.get(id);if(allowed(n))nodes.set(id,n);}
 const wanted=new Set(edgeIds);
 if(neighborhood)for(const e of scoped.links.get(neighborhood)??[])if(isSemantic(e,scoped))wanted.add(e.id);
 for(const e of scoped.edges)if(e.status==='verified'&&wanted.has(e.id)){
   const source=scoped.nodes.get(e.source_id),target=scoped.nodes.get(e.target_id);
   if(allowed(source)&&allowed(target)){nodes.set(source.id,source);nodes.set(target.id,target);edges.set(e.id,e);}
 }
 return {...view,nodes,edges:[...edges.values()]};
}
export function withLocalVerses(view,scoped,{focus,book,limit=40}={}){
 if(!view||!scoped||!focus||!book||!verseBooks(scoped,focus,scoped.collection).includes(book))return view;
 const nodes=new Map(view.nodes),edges=new Map(view.edges.map(e=>[e.id,e]));
 const choices=(scoped.links.get(focus)??[]).filter(e=>{
  const other=e.source_id===focus?e.target_id:e.source_id;
  return e.status==='verified'&&e.book===book&&e.relation_type==='mentions'&&isVerse(scoped.nodes.get(other));
 }).sort((a,b)=>a.sutta_ref.localeCompare(b.sutta_ref,'en',{numeric:true}));
 const shown=new Set();
 for(const e of choices){
   const other=e.source_id===focus?e.target_id:e.source_id;
   if(shown.size>=limit&&!shown.has(other))continue;
   shown.add(other);nodes.set(other,scoped.nodes.get(other));edges.set(e.id,e);
 }
 if(shown.size)nodes.set(focus,scoped.nodes.get(focus));
 return {...view,nodes,edges:[...edges.values()],localVerseCount:shown.size,localVerseAvailable:new Set(choices.map(e=>e.source_id===focus?e.target_id:e.source_id)).size};
}
