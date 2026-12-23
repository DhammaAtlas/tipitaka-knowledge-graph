const natural=new Intl.Collator('en',{numeric:true});
const localeOrder=['sinhala','pali','en'];
const langs={sinhala:'si',pali:'pi-Sinh',en:'en'};
const clean=x=>typeof x==='string'&&!/^(?:[-–—]|\s)*$/.test(x)?x.trim():'';
export const RECEIPTS_PER_PAGE=8;

export function conceptNames(node,language){
 const active=({si:'sinhala',pi:'pali'})[language]??language;
 const name=k=>clean(node?.['name_'+k]);
 const first=name(active)?active:null;
 const primary=first?{value:name(first),lang:langs[first]}:{value:node?.id??'',lang:null};
 return {primary,secondary:localeOrder.filter(k=>k!==first&&name(k)).map(k=>({value:name(k),lang:langs[k]}))};
}

/** Preserve the exact edge used by a citation, including focused cross-text examples. */
export function receiptWindow(citations=[],shown,size=RECEIPTS_PER_PAGE){
 const eligible=(e)=>e?.status==='verified'&&typeof e.sutta_ref==='string'&&e.sutta_ref.length>0;
 const byRef=new Map();
 for(const edge of citations)if(eligible(edge)&&!byRef.has(edge.sutta_ref))byRef.set(edge.sutta_ref,edge);
 if(eligible(shown))byRef.set(shown.sutta_ref,shown);
 const ordered=[...byRef.values()].sort((a,b)=>natural.compare(a.sutta_ref,b.sutta_ref));
 const n=Number.isInteger(size)&&size>0&&size<=50?size:RECEIPTS_PER_PAGE;
 const index=eligible(shown)?ordered.findIndex(e=>e.sutta_ref===shown.sutta_ref):-1;
 const start=Math.floor(Math.max(0,index)/n)*n;
 return {visible:ordered.slice(start,start+n),index,total:ordered.length,
   previous:index>0?ordered[index-1]:null,next:index<ordered.length-1?ordered[index+1]:null};
}


/** Book-local request transitions; late completions cannot clear a newer load or error. */
export function receiptRequestTransition(previous,books,token,state,mismatch=false){
 const next=new Map(previous);
 for(const book of books){
  if(state==='loading'){next.set(book,{token,state});continue;}
  if(next.get(book)?.token!==token)continue;
  if(state==='ready')next.delete(book);
  else next.set(book,{token,state:'error',mismatch:Boolean(mismatch)});
 }
 return next;
}

/** Core counts are attested unique passage refs, not hydrated semantic edges.
 * Distinguish absent, not yet loaded, loading and load failure without
 * promoting an attestation summary into a real selectable receipt.
 */
export function receiptEvidence({selected,node,shown,citations=[],scopeBooks=[],attestations,loadedBooks=new Set(),requests=new Map(),referenceBook=null,pendingSelection=false}={}){
 const scope=new Set(scopeBooks);
 const index=attestations?.get(node?.id);
 const known=[...(index??[])].filter(([book,count])=>scope.has(book)&&Number.isSafeInteger(count)&&count>0);
 const perBook=new Map(known.map(([book,count])=>[book,{book,count}]));
 if(referenceBook&&scope.has(referenceBook)&&!loadedBooks.has(referenceBook)&&!perBook.has(referenceBook))
  perBook.set(referenceBook,{book:referenceBook,count:null});
 const books=[...perBook.values()].filter(({book})=>!loadedBooks.has(book)).map(item=>({...item,...(requests.get(item.book)??{state:'unloaded'})}))
  .sort((a,b)=>(b.count??0)-(a.count??0)||natural.compare(a.book,b.book));
 const refs=new Set(citations.filter(e=>e?.status==='verified'&&scope.has(e.book)&&typeof e.sutta_ref==='string'&&e.sutta_ref).map(e=>e.sutta_ref));
 if(shown?.status==='verified'&&scope.has(shown.book)&&shown.sutta_ref)refs.add(shown.sutta_ref);
 const indexed=known.reduce((n,[,count])=>n+count,0),loaded=refs.size;
 const state=shown?.status==='verified'?'ready':
  books.some(x=>x.state==='loading')?'loading':books.some(x=>x.state==='error')?'error':
  books.length?'unloaded':pendingSelection?'loading':indexed>0?'unavailable':selected?'empty':'none';
 return {state,indexed,loaded,hasIndex:Boolean(index?.size),books};
}
