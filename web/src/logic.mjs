import {scopePacks} from './canonical-books.mjs';
import {inferPack,nativeAnchor} from './manifest.mjs';
export const key = x => String(x ?? '').normalize('NFD').replace(/(\p{Script=Latin})\p{M}+/gu,'$1').replace(/[\u200c\u200d]/g,'').normalize('NFC').toLowerCase().trim();
const usable = x => typeof x==='string' && !!x.trim() && !/^[-–—]+$/.test(x.trim());
export const label = (n,lang) => [n?.['name_'+(({si:'sinhala',pi:'pali',english:'en'})[lang]??lang)],n?.id].find(usable) || '';
export const BOOKS={dhp:{label:'Dhammapada',filename:'kn-dhp',color:'#f0b85d'},ud:{label:'Udāna',filename:'kn-ud',color:'#82b0ff'},iti:{label:'Itivuttaka',filename:'kn-iti',color:'#ef82c2'}};
export function bookOf(ref,books){
 if(books)return inferPack(ref,books);
 if (typeof ref!=='string') return null;
 if (/^dhp[1-9][0-9]{0,2}$/.test(ref)&&+ref.slice(3)<=423)return 'dhp';
 if (/^ud[1-8][.](?:[1-9]|10)#s(?:0[1-9]|[1-9][0-9]{1,2})$/.test(ref))return 'ud';
 if (/^iti(?:[1-9]|[1-9][0-9]|10[0-9]|11[0-2])#s(?:0[1-9]|[1-9][0-9]{1,2})$/.test(ref))return 'iti';
 return null;
}
export function verifiedGraph(raw,{linked=false,stableIds=false,manifest=null}={}) {
  const books=manifest?.collections??null;
  if (!Array.isArray(raw?.nodes) || !Array.isArray(raw?.edges)) throw Error('The generated graph has the wrong format.');
  const nodes = new Map();
  for(const n of raw.nodes) {
    if(typeof n?.id!=='string' || nodes.has(n.id)) throw Error('Invalid or duplicate node ID.');
    nodes.set(n.id,n);
  }
  const anchors=new Map(Object.entries(raw.anchors??{}));
  const records=new Map(Object.entries(raw.record_metadata??{}));
  for(const [ref,anchor] of anchors){
    const b=bookOf(ref,books);
    if(!b||!nativeAnchor(anchor,books??BOOKS,b))throw Error('Invalid BJT citation anchor.');
  }
  const edges = [];
  const links = new Map();
  for(const [i,e] of raw.edges.entries()) {
    if(e.status!=='verified') continue;
    if(!nodes.has(e.source_id) || !nodes.has(e.target_id) || !bookOf(e.sutta_ref,books) || (linked ? !anchors.has(e.sutta_ref) : !e.evidence_quote_pali?.trim() || !e.evidence_quote_sinhala?.trim()))
      throw Error('A verified edge has no valid bilingual receipt or endpoint.');
    const edge={...e,id:stableIds?JSON.stringify([e.source_id,e.relation_type,e.target_id,e.sutta_ref]):i,book:bookOf(e.sutta_ref,books)};
    edges.push(edge);
    for(const id of new Set([e.source_id,e.target_id])) {
      if(!links.has(id)) links.set(id,[]);
      links.get(id).push(edge);
    }
  }
  const memberships=new Map();
  for(const e of edges)for(const id of [e.source_id,e.target_id]){
    if(!memberships.has(id))memberships.set(id,new Set());
    memberships.get(id).add(e.book);
  }
  return {nodes,edges,links,anchors,records,memberships,books:books??BOOKS,manifest,collection:'all'};
}
export function scopeGraph(graph,collection){
 if(collection==='all')return graph;
 const scope=new Set(scopePacks(collection,graph.books)),edges=graph.edges.filter(e=>scope.has(e.book)),links=new Map();
 for(const e of edges)for(const id of new Set([e.source_id,e.target_id])){
   if(!links.has(id))links.set(id,[]);
   links.get(id).push(e);
 }
 return {...graph,edges,links,collection,nodes:new Map([...graph.nodes].filter(([id])=>links.has(id)||[...(graph.memberships.get(id)??[])].some(p=>scope.has(p))||scope.has(bookOf(id,graph.books))))};
}
export const isContextual = n => n?.node_tier==='contextual_phrase';
export function galaxyColor(n,g){
 if(isContextual(n))return '#ac9bbc';
 const b=g.memberships.get(n.id);
 return b?.size>=3?'#c9ff72':b?.size===2?'#72dfb7':(g.books??BOOKS)[b?.values().next().value]?.color??'#b7c7db';
}
export function galaxyForce(memberships,mode,books=BOOKS){
 let nodes=[];
 const scale=mode==='full'?1:.62;
 const layoutKeys=Object.keys(books);
 const points=layoutKeys.length===3&&layoutKeys.every(id=>Object.hasOwn(BOOKS,id))?{dhp:[-205,83],ud:[205,83],iti:[0,-210]}:Object.fromEntries(layoutKeys.map((id,index)=>{
   const angle=index*Math.PI*2/layoutKeys.length-Math.PI/2;
   return [id,[Math.cos(angle)*210,Math.sin(angle)*210]];
 }));
 function force(alpha){
   for(const n of nodes){const b=memberships.get(n.id);if(!b?.size)continue;
     let x=0,y=0;
     if(b.size<3||isContextual(n)) {
       for(const book of b){x+=points[book]?.[0]??0;y+=points[book]?.[1]??0;}
       x=x*scale/b.size;y=y*scale/b.size;
     }
     if(isContextual(n)){const angle=[...n.id].reduce((a,c)=>(a*31+c.codePointAt(0))>>>0,0)%360*Math.PI/180; x+=Math.cos(angle)*92;y+=Math.sin(angle)*92;}
     const strength=isContextual(n)?.045:b.size>=3?.13:b.size===2?.073:.048;
     n.vx+=(x-n.x)*alpha*strength;
     n.vy+=(y-n.y)*alpha*strength;
     n.vz-=n.z*alpha*.02;
   }
 }
 force.initialize=v=>{nodes=v;};
 return force;
}
export function shortest(graph,start,end) {
  if(!graph.nodes.has(start) || !graph.nodes.has(end)) return null;
  const queue=[start], from=new Map([[start,null]]);
  for(let i=0;i<queue.length;i++) {
    const id=queue[i];
    if(id===end) {
      const nodes=[id],edges=[];
      for(let cur=id;from.get(cur);) {
        const [prev,edge]=from.get(cur);nodes.push(prev);edges.push(edge);cur=prev;
      }
      return {nodes:nodes.reverse(),edges:edges.reverse()};
    }
    for(const e of graph.links.get(id) ?? []) {
      const next=e.source_id===id?e.target_id:e.source_id;
      if(!from.has(next)){from.set(next,[id,e.id]);queue.push(next);}
    }
  }
  return null;
}


const ENTITY = new Set(['Concept','Person']);
const STRUCTURAL = new Set(['mentions','part_of']);
export function isSemantic(e, graph) {
  return ENTITY.has(graph.nodes.get(e.source_id)?.type) &&
    ENTITY.has(graph.nodes.get(e.target_id)?.type) && typeof e.relation_type==='string' && e.relation_type.length>0 && !STRUCTURAL.has(e.relation_type);
}

export function viewGraph(graph,mode,includeContext=false) {
  const edges=mode==='concept'?graph.edges.filter(e=>isSemantic(e,graph)&&
    (includeContext||![e.source_id,e.target_id].some(id=>isContextual(graph.nodes.get(id))))):graph.edges;
  const endpoints=new Set(edges.flatMap(e=>[e.source_id,e.target_id]));
  const nodes=new Map([...graph.nodes].filter(([id])=>endpoints.has(id)));
  return {...graph,nodes,edges};
}

// Multiple source shards of the same canonical text are not multiple attestations.
export const canonicalAttestationCount=(graph,id)=>new Set([...(graph.memberships.get(id)??[])].map(book=>graph.books?.[book]?.canonical_book??book)).size;
// Keep attested bridges discoverable even without a canonical semantic edge.
export function constellation(graph,mode) {
  const visible=viewGraph(graph,mode==='full'?'full':'concept',mode==='contextual');
  if(mode!=='canonical'||graph.collection!=='all')return visible;
  for(const [id,node] of graph.nodes)if(node.type==='Concept'&&!isContextual(node)&&canonicalAttestationCount(graph,id)>=3)
    visible.nodes.set(id,node);
  return visible;
}

// Persist a few useful labels before hover. Selection can add one more,
// independently of this ranked list. Structural shards do not dominate rank.
export function hubLabels(graph) {
  const degrees=new Map();
  for(const e of graph.edges) for(const id of [e.source_id,e.target_id]) {
    degrees.set(id,(degrees.get(id)??0)+1);
  }
  const choose=(types,n)=>[...graph.nodes.values()].filter(node=>types.includes(node.type)&&!isContextual(node))
    .sort((a,b)=>(degrees.get(b.id)??0)-(degrees.get(a.id)??0)||a.id.localeCompare(b.id))
    .slice(0,n).map(node=>node.id);
  const shared=choose(['Concept','Person'],graph.nodes.size).filter(id=>canonicalAttestationCount(graph,id)>=3).slice(0,5);
  return new Set([...shared,...choose(['Concept','Person'],graph.nodes.size).filter(id=>!shared.includes(id)).slice(0,8-shared.length),...choose(['Vagga'],5)]);
}

function priorityQueue(){
 const items=[];let order=0;
 const before=(a,b)=>a[0]<b[0]||(a[0]===b[0]&&a[2]<b[2]);
 return {
   get size(){return items.length;},
   push(cost,id){
     const item=[cost,id,order++];let i=items.length;items.push(item);
     while(i>0){const p=(i-1)>>1;if(!before(item,items[p]))break;items[i]=items[p];i=p;}
     items[i]=item;
   },
   pop(){
     const head=items[0],tail=items.pop();if(!items.length)return head;
     let i=0;
     while(i*2+1<items.length){let c=i*2+1;if(c+1<items.length&&before(items[c+1],items[c]))c++;if(!before(items[c],tail))break;items[i]=items[c];i=c;}
     items[i]=tail;return head;
   },
 };
}
export function preferredPath(graph,start,end) {
  if(!graph.nodes.has(start)||!graph.nodes.has(end)) return null;
  // Lexicographic ordering: fewer non-semantic hops, then fewer total hops.
  // A direct semantic route always beats a route through verse/Vagga nodes.
  const best=new Map([[start,0]]),previous=new Map(),pending=priorityQueue();pending.push(0,start);
  while(pending.size){
    const [cost,id]=pending.pop();
    if(best.get(id)!==cost) continue;
    if(id===end){
      const nodes=[id],edges=[];
      for(let cur=id;previous.has(cur);){
        const [prior,edge]=previous.get(cur);nodes.push(prior);edges.push(edge);cur=prior;
      }
      return {nodes:nodes.reverse(),edges:edges.reverse(),semanticOnly:cost<graph.nodes.size+1};
    }
    for(const e of graph.links.get(id)??[]){
      const next=e.source_id===id?e.target_id:e.source_id;
      const score=cost+1+(isSemantic(e,graph)?0:graph.nodes.size+1);
      if(score<(best.get(next)??Infinity)){
        best.set(next,score);previous.set(next,[id,e.id]);pending.push(score,next);
      }
    }
  }
  return null;
}


// Compute from the active view's links, not the unfiltered receipt index.
export function mainCluster(graph) {
  const neighbors=new Map([...graph.nodes.keys()].map(id=>[id,[]]));
  for(const e of graph.edges){
    neighbors.get(e.source_id)?.push(e.target_id);
    neighbors.get(e.target_id)?.push(e.source_id);
  }
  const seen=new Set();let largest=[];
  for(const seed of neighbors.keys()){
    if(seen.has(seed))continue;
    const queue=[seed];seen.add(seed);
    for(let i=0;i<queue.length;i++)for(const next of neighbors.get(queue[i])??[]){
      if(!seen.has(next)){seen.add(next);queue.push(next);}
    }
    if(queue.length>largest.length)largest=queue;
  }
  return new Set(largest);
}
