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
 mind:new Set('citta sati samadhi jhana panna appamada pamada heedless training akusala kusala mind_tamed lobha dosa moha metta feeling sukha first_jhana second_jhana third_jhana fourth_jhana infinite_space infinite_consciousness nothingness_base neither_perception_nor_nonperception right_mindfulness'.split(' ')),
 ethics:new Set('sila kamma kusala akusala punna dana vera avera kodha metta sacca pandita bala lobha dosa moha lust appamada training sangha bhikkhu'.split(' ')),
 liberation:new Set('nibbana tanha tanha_ending dukkha anicca anatta panna magga jhana samadhi sila sati arahant samsara saddha seva marana sukha form_lust formless_lust five_clinging_aggregates right_mindfulness'.split(' ')),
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
// A global macro concept already has an honest corpus-wide attestation count
// and representative book summaries. Keep the remaining physical overviews
// as explicit dossier hydration instead of fan-out on every concept click.
export function autoConceptOverviewBooks(graph,id,scope,mode,hasOverview){
 if(!graph||mode==='full'||mode==='galaxy'&&scope==='all')return [];
 if(!['Concept','Person'].includes(graph.nodes.get(id)?.type))return [];
 const allowed=new Set(scopePacks(scope,graph.books));
 return [...(graph.entityAttestations.get(id)?.keys()??[])].filter(book=>allowed.has(book)&&!hasOverview(book));
}
export function includeVerifiedFocus(view,scoped,ids,edgeIds=[],{allowContext=true,allowVerses=true,neighborhood=''}={}){
 if(!view||!scoped||(!ids.length&&!edgeIds.length))return view;
 let nodes=view.nodes,changedEdges=null;
 const allowed=n=>n&&(allowContext||!isContextual(n))&&(allowVerses||!isVerse(n));
 const addNode=n=>{if(!allowed(n)||nodes.has(n.id))return; if(nodes===view.nodes)nodes=new Map(nodes);nodes.set(n.id,n);};
 for(const id of ids)addNode(scoped.nodes.get(id));
 const wanted=new Set(edgeIds);
 if(neighborhood)for(const e of scoped.links.get(neighborhood)??[])if(isSemantic(e,scoped))wanted.add(e.id);
 // Existing real nodes retain their galaxy placement/metadata. Do not
 // restart the renderer simply because an already-visible node was selected.
 for(const e of view.edges)wanted.delete(e.id);
 if(wanted.size)for(const e of scoped.edges)if(e.status==='verified'&&wanted.has(e.id)){
   const source=scoped.nodes.get(e.source_id),target=scoped.nodes.get(e.target_id);
   if(allowed(source)&&allowed(target)){addNode(source);addNode(target);if(!changedEdges)changedEdges=[...view.edges];changedEdges.push(e);}
 }
 return nodes===view.nodes&&!changedEdges?view:{...view,nodes,edges:changedEdges??view.edges};
}
export function withLocalVerses(view,scoped,{focus,book,limit=40}={}){
 if(!view||!scoped||!focus||!book||!verseBooks(scoped,focus,scoped.collection).includes(book))return view;
 const choices=(scoped.links.get(focus)??[]).filter(e=>{
  const other=e.source_id===focus?e.target_id:e.source_id;
  return e.status==='verified'&&e.book===book&&e.relation_type==='mentions'&&isVerse(scoped.nodes.get(other));
 }).sort((a,b)=>a.sutta_ref.localeCompare(b.sutta_ref,'en',{numeric:true}));
 // The optimistic lens is activated before its local shard arrives. A
 // zero-receipt-pending lens must not construct a new scene.
 if(!choices.length||limit<=0)return view;
 const nodes=new Map(view.nodes),edges=new Map(view.edges.map(e=>[e.id,e])),shown=new Set();
 const parent=view.positions?.get(focus),positions=parent?new Map(view.positions):null;
 for(const e of choices){
   const other=e.source_id===focus?e.target_id:e.source_id;
   if(shown.size>=limit&&!shown.has(other))continue;
   if(!shown.has(other)&&positions&&!positions.has(other)){
     // Only existing verified local receipt nodes receive display coordinates.
     // Keeping them fixed near the genuine concept enables the heading batch
     // and prevents the disabled galaxy force from clustering them at origin.
     const i=shown.size,angle=i*Math.PI*(3-Math.sqrt(5)),r=36+9*Math.sqrt(i+1);
     positions.set(other,{x:parent.x+r*Math.cos(angle),y:parent.y+r*Math.sin(angle),z:parent.z+8*Math.sin(i*.9)});
   }
   shown.add(other);if(!nodes.has(other))nodes.set(other,scoped.nodes.get(other));edges.set(e.id,e);
 }
 if(shown.size&&!nodes.has(focus))nodes.set(focus,scoped.nodes.get(focus));
 return {...view,nodes,edges:[...edges.values()],...(positions?{positions}:{}),localVerseCount:shown.size,localVerseAvailable:new Set(choices.map(e=>e.source_id===focus?e.target_id:e.source_id)).size};
}
