import {canonicalGroups} from './canonical-books.mjs';
import {receiptLinks} from './reading-model.mjs';
// Compare verified attestations without promoting co-occurrence into a claim.
const selectedBooks = [
  {id:'dhp',label:'Dhammapada',short:'Dhp',anchor:'kn-dhp'},
  {id:'ud',label:'Udāna',short:'Ud',anchor:'kn-ud'},
  {id:'iti',label:'Itivuttaka',short:'Iti',anchor:'kn-iti'},
];
const entities = new Set(['Concept','Person','Place','Event']);
const structural = new Set(['part_of','mentions']);
// Reuse the numeric collator: constructing it inside sort comparisons is costly.
const compareRef=new Intl.Collator('en',{numeric:true}).compare;
export const comparisonChapterPageSize=4;
export function partitionPendingChapters(chapters){
  const pending=chapters.filter(ch=>ch.needsLoad);
  return {first:pending.slice(0,comparisonChapterPageSize),rest:pending.slice(comparisonChapterPageSize)};
}
const get=(source,id)=>source instanceof Map?source.get(id):source?.[id];
export const isSemanticComparison = edge => !structural.has(edge.relation_type);
export const relationLabel = relation => relation.replaceAll('_',' ');

export function compareAcrossTexts(graph, focus, {includeSingle=false}={}) {
  if(!graph || !focus) return null;
  const id=typeof focus==='string'?focus:focus.id;
  const node=graph.nodes instanceof Map?graph.nodes.get(id):graph.nodes?.find(n=>n.id===id);
  if(!node||!entities.has(node.type))return null;
  const links=graph.links instanceof Map?(graph.links.get(id)??[]):graph.edges?.filter(e=>e.source_id===id||e.target_id===id)??[];
  const configured=graph.manifest?.collections;
 const sections=(configured?Object.values(configured).map(book=>({id:book.id,label:book.label,anchor:book.filename})):selectedBooks).map(book=>({...book,items:[],known:new Set()}));
  const sectionsById=new Map(sections.map(book=>[book.id,book]));
  for(const edge of links){
    if(edge.status!=='verified')continue;
    const ref=edge.sutta_ref;
    const metadata=get(graph.records??graph.record_metadata,ref);
    const book=sectionsById.get(metadata?.collection??edge.book);
    const anchor=get(graph.anchors,ref);
    const source=receiptLinks(ref,anchor,graph.manifest,metadata);
    if(!book||!source)continue;
    const identity=[ref,edge.source_id,edge.relation_type,edge.target_id].join('|');
    if(book.known.has(identity))continue;
    book.known.add(identity);
    book.items.push({
      edge,ref,kind:metadata?.kind??'verse',
      sourcePali:source.pali,
      sourceSinhala:source.sinhala,
    });
  }
  for(const book of sections){
    book.items.sort((a,b)=>Number(isSemanticComparison(b.edge))-Number(isSemanticComparison(a.edge))||
      Number(Boolean(b.edge.editorial_conditions?.length))-Number(Boolean(a.edge.editorial_conditions?.length))||
      compareRef(a.ref,b.ref)||a.edge.relation_type.localeCompare(b.edge.relation_type));
    const loadedCount=new Set(book.items.map(item=>item.ref)).size;
    book.loadedReceiptCount=loadedCount;
    book.receiptCount=Math.max(loadedCount,graph.entityAttestations?.get(id)?.get(book.id)??0);
    book.needsLoad=book.receiptCount>loadedCount&&Boolean(graph.loadedBooks&&!graph.loadedBooks.has(book.id));
    book.semanticCount=book.items.filter(item=>isSemanticComparison(item.edge)).length;
    delete book.known;
  }
  const sectionOrder=new Map(sections.map((book,i)=>[book.id,i]));
  const groups=canonicalGroups(configured??Object.fromEntries(selectedBooks.map(b=>[b.id,b]))).map(group=>{
    // Preserve original manifest order, not the numeric pack order of canonicalGroups.
    const chapters=group.packs.map(id=>sectionsById.get(id)).filter(Boolean).sort((a,b)=>sectionOrder.get(a.id)-sectionOrder.get(b.id));
    if(chapters.length===1)return {...chapters[0],names:group.names,chapters};
    const items=chapters.flatMap(b=>b.items).sort((a,b)=>Number(isSemanticComparison(b.edge))-Number(isSemanticComparison(a.edge))||compareRef(a.ref,b.ref));
    return {...group,chapters,items,receiptCount:chapters.reduce((n,b)=>n+b.receiptCount,0),loadedReceiptCount:chapters.reduce((n,b)=>n+b.loadedReceiptCount,0),semanticCount:chapters.reduce((n,b)=>n+b.semanticCount,0),needsLoad:chapters.some(b=>b.needsLoad)};
  });
  const bookCount=groups.filter(g=>g.receiptCount>0).length;
  return (includeSingle?bookCount>=1:bookCount>=2)?{id,node,bookCount,sections:groups}:null;
}
