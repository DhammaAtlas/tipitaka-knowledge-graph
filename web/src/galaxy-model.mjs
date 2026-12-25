import {bookOf,isContextual,isSemantic} from './logic.mjs';
import {canonicalGroups,canonicalId,scopePacks} from './canonical-books.mjs';
import {portalCoordinates} from './armillary-geometry.mjs';

const TAU=2*Math.PI,GOLDEN=Math.PI*(3-Math.sqrt(5));
const HERITAGE_COLORS=['#E9B75C','#55C6B3','#D87963','#A5C672','#71C5ED','#C8A0DB','#E29B71','#EEA7B6','#80D2CE','#B8A1F1','#E7D395','#E39978'];
// Keep the established museum palette stable as new books are inserted.
const HERITAGE_BOOKS=['dhp','ud','iti','snp','vv','khp','thag','thig','bv','cp','jat','pv'];
export function bookGalaxyColor(id,groups){
 const known=HERITAGE_BOOKS.indexOf(id);
 if(known>=0)return HERITAGE_COLORS[known];
 const extra=groups.filter(g=>!HERITAGE_BOOKS.includes(g.id)).findIndex(g=>g.id===id);
 return `hsl(${((extra+1)*137.507764)%360}, 52%, 66%)`;
}
export const DEFAULT_HUB_LABEL_LIMIT=12;
export const CORE_HUB_ORDER=Object.freeze(['nibbana','tanha','dukkha','citta','panna','sati','sila','metta','kamma','appamada']);
export const isFlagshipHub=id=>id==='nibbana'||id==='tanha';
const coreRank=id=>CORE_HUB_ORDER.includes(id)?CORE_HUB_ORDER.indexOf(id):999;
export const GALAXY_CLEARANCE_RADIUS=153;
export const OVERVIEW_ARCS_PER_BOOK=13;
// These stars are a renderer-only visual encoding of verified receipt and
// sutta totals, never navigable records, graph edges or source evidence.
const cap=(value,min,max)=>Math.min(max,Math.max(min,value));
const numeric=value=>Number.isFinite(value)&&value>=0?value:0;
export function galaxyDecoration(group,counts,allowed){
 const rows=group.packs.filter(p=>allowed.has(p)).map(p=>counts?.[p]??{});
 const receipts=rows.reduce((n,c)=>n+numeric(c.receipts),0);
 const suttas=rows.reduce((n,c)=>n+numeric(c.suttas),0);
 const scale=Math.log2(1+receipts+suttas);
 return {receipts,suttas,count:scale?Math.round(cap(30+scale*11,30,165)):0,radius:scale?cap(70+scale*5.4,70,133):0};
}
export function spiralStars(id,decoration,angle=0){
 if(!decoration?.count)return [];
 let seed=2166136261;
 for(const ch of id)seed=Math.imul(seed^ch.charCodeAt(0),16777619)>>>0;
 const rng=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const {count,radius}=decoration,stars=[];
 for(let i=0;i<count;i++){
  const distance=Math.sqrt((i+.6)/count)*radius;
  const phase=(i%3)*TAU/3+distance/radius*5.2+(rng()-.5)*(.35+.52*distance/radius);
  const sx=distance*Math.cos(phase),sy=distance*Math.sin(phase)*.72;
  stars.push({x:sx*Math.cos(angle)-sy*Math.sin(angle),y:sx*Math.sin(angle)+sy*Math.cos(angle),z:(rng()-.5)*21*(1-distance/radius*.55),intensity:.45+rng()*.55});
 }
 return stars;
}
// Count semantic edges and attestation summary filaments separately; summary
// filaments aggregate verified receipts and do not impersonate individual edges.
export function displayedGalaxyLinks(view){
 const nodes=view?.nodes??new Map();
 const filaments=(view?.filaments??[]).filter(f=>nodes.has(f.source_id)&&nodes.has(f.target_id)).length;
 const edges=(view?.edges??[]).length;
 return {total:edges+filaments,edges,filaments};
}

export function galaxyFrame(count){
 // A book's spiral lies within 1.1 × 105 world units of its center.
 // The minor axis is a lower bound on the distance in the stretched ring.
 const ry=count<2?0:Math.max(255,(GALAXY_CLEARANCE_RADIUS*2+20)/(2*Math.sin(Math.PI/count)));
 return {rx:Math.max(count<2?0:335,ry*1.56),ry};
}
export function defaultGalaxyLabels(graph){
 const count=canonicalGroups(graph.books).length;
 const rootCount=new Set([...graph.nodes.values()].filter(n=>n.type==='Collection').map(n=>n.id)).size;
 // Preserve an uncluttered center even if every node qualifies as a bridge.
 const labels=[...graph.nodes.values()].filter(n=>n.galaxyHub&&!isContextual(n)).map(n=>{
   const books=new Set(), packs=graph.memberships.get(n.id)??[];
   let degree=graph.links.get(n.id)?.length??0;
   for(const pack of packs){books.add(canonicalId(graph.books,pack));degree+=graph.entityAttestations?.get(n.id)?.get(pack)??0;}
   return {id:n.id,all:books.size===count,degree,bookCount:books.size};
 });
 labels.sort((a,b)=>(a.bookCount>=2?coreRank(a.id):999)-(b.bookCount>=2?coreRank(b.id):999)||Number(b.all)-Number(a.all)||b.degree-a.degree||b.bookCount-a.bookCount||a.id.localeCompare(b.id,'en'));
 return new Set(labels.slice(0,rootCount?DEFAULT_HUB_LABEL_LIMIT:0).map(n=>n.id));
}
export const showGalaxyNodeLabel=({heading,focused,hovered,ranked,canonical,topic,zoom})=>
 Boolean(heading||focused||hovered||ranked||(canonical&&(topic!=='all'||zoom>=1.30)));

export function galaxyOverview(graph,showContext=false){
 const groups=canonicalGroups(graph.books), allowed=new Set(scopePacks(graph.collection,graph.books));
 const shownGroups=groups.filter(g=>g.packs.some(p=>allowed.has(p)));
 const nodes=new Map(),positions=new Map(),filaments=[],decorations=new Map();
 const hubs=[...graph.nodes.values()].filter(n=>['Concept','Person'].includes(n.type)&&(!isContextual(n)||showContext));
 const supports=new Map();
 for(const h of hubs){
  const books=new Map();
  for(const pack of graph.memberships.get(h.id)??[]){
   if(!allowed.has(pack))continue;
   const b=canonicalId(graph.books,pack);
   books.set(b,(books.get(b)??0)+(graph.entityAttestations?.get(h.id)?.get(pack)??0));
  }
  supports.set(h.id,books);
 }
 const center=hubs.filter(n=>supports.get(n.id).size>=2).sort((a,b)=>a.id.localeCompare(b.id));
 const point=(x,y,z)=>({x,y,z});
 const body=(n,p,g)=>{nodes.set(n.id,{...n,galaxy:g?.id,galaxyColor:g?.color});positions.set(n.id,p);};
 const core=center.filter(n=>coreRank(n.id)<999).sort((a,b)=>coreRank(a.id)-coreRank(b.id));
 const peripheral=center.filter(n=>coreRank(n.id)===999);
 core.forEach((n,i)=>{
   const angle=(i-1)*TAU/Math.max(1,core.length-1)-Math.PI/2;
   const r=i===0?0:145+(i%2)*22;
   body(n,point(r*Math.cos(angle),r*Math.sin(angle),i===0?28:30*Math.sin(angle)));
   nodes.get(n.id).galaxyHub=true;
 });
 peripheral.forEach((n,i)=>{
   const r=35+Math.sqrt(i)*23,j=(i+.35)*GOLDEN;
   body(n,point(r*Math.cos(j),r*Math.sin(j),40*Math.sin(j)*Math.sqrt(r/260)));
   nodes.get(n.id).galaxyHub=true;
 });
 const frame=galaxyFrame(shownGroups.length);
 shownGroups.forEach((original,i)=>{
   const g={...original,color:bookGalaxyColor(original.id,groups)};
   const a=TAU*i/shownGroups.length-Math.PI/2;
   const x=shownGroups.length===1?0:frame.rx*Math.cos(a), y=shownGroups.length===1?0:frame.ry*Math.sin(a), z=32*Math.sin(2*a);
   const id='galaxy:'+g.id;
   body({id,type:'Collection',name_en:g.names.en,name_sinhala:g.names.sinhala,name_pali:g.names.pali},point(x,y,z),g);
   decorations.set(id,{...galaxyDecoration(g,graph.collectionCounts,allowed),angle:a});
   const members=[...graph.nodes.values()].filter(n=>{
    if(['Sutta','Vagga'].includes(n.type)){
      const pack=bookOf(n.id,graph.books);
      return allowed.has(pack)&&g.packs.includes(pack);
    }
    return supports.get(n.id)?.size===1&&supports.get(n.id).has(g.id);
   }).sort((a,b)=>a.id.localeCompare(b.id,'en',{numeric:true}));
   const portal=shownGroups.length===1?portalCoordinates(members):null;
   const bands=members.length;
   const extent=Math.min(127,72+Math.sqrt(bands)*2.4);
   members.forEach((n,j)=>{
      const p=portal?.get(n.id);if(p){body(n,point(x+p.x,y+p.y,z+p.z),g);return;}
      const f=(j+.8)/(bands||1), t=GOLDEN*j, r=extent*Math.sqrt(f);
      const singleEntity=shownGroups.length===1&&['Concept','Person'].includes(n.type);
      const radius=singleEntity?100+Math.sqrt(j+1)*22:r;
      const dx=1.1*radius*Math.cos(t),dy=(singleEntity?.82:.54)*radius*Math.sin(t);
      body(n,point(x+dx*Math.cos(a)-dy*Math.sin(a),y+dx*Math.sin(a)+dy*Math.cos(a),z+(singleEntity?36:23)*Math.sin(t)*Math.sqrt(f)),g);
   });
   const seen=center.filter(n=>(supports.get(n.id).get(g.id)??0)>0).sort((a,b)=>Number(b.id==='nibbana')-Number(a.id==='nibbana')||supports.get(b.id).get(g.id)-supports.get(a.id).get(g.id)||a.id.localeCompare(b.id)).slice(0,OVERVIEW_ARCS_PER_BOOK);
   // Only representative concept/book attestation aggregates are drawn in the idle overview.
   // The actual per-concept receipt count and complete verified graph remain unchanged.
   for(const [index,n] of seen.entries())filaments.push({id:'attestation:'+g.id+':'+n.id,source_id:n.id,target_id:id,color:index===0?'#DDB75E':g.color,count:supports.get(n.id).get(g.id),arcIndex:index,book:g.id});
 });
 const edges=graph.edges.filter(e=>isSemantic(e,graph)&&nodes.has(e.source_id)&&nodes.has(e.target_id));
 return {...graph,nodes,edges,positions,filaments,decorations,galaxyFrame:frame};
}
