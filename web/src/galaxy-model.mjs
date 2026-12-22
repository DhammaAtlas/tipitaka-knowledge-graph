import {bookOf,isContextual,isSemantic} from './logic.mjs';
import {canonicalGroups,canonicalId,scopePacks} from './canonical-books.mjs';

const TAU=2*Math.PI,GOLDEN=Math.PI*(3-Math.sqrt(5));
const HERITAGE_COLORS=['#D4AF37','#5E9C87','#C85A38','#A8B978','#D9A46D','#8B9AA4','#B08056','#C2A1B0','#8AB3AC','#A18FBD','#D3C394','#B96857'];
export const DEFAULT_HUB_LABEL_LIMIT=10;
export const isFlagshipHub=id=>id==='nibbana'||id==='tanha';
export const GALAXY_CLEARANCE_RADIUS=116;
// These stars are a renderer-only visual encoding of verified receipt and
// sutta totals, never navigable records, graph edges or source evidence.
const cap=(value,min,max)=>Math.min(max,Math.max(min,value));
const numeric=value=>Number.isFinite(value)&&value>=0?value:0;
export function galaxyDecoration(group,counts,allowed){
 const rows=group.packs.filter(p=>allowed.has(p)).map(p=>counts?.[p]??{});
 const receipts=rows.reduce((n,c)=>n+numeric(c.receipts),0);
 const suttas=rows.reduce((n,c)=>n+numeric(c.suttas),0);
 const scale=Math.log2(1+receipts+suttas);
 return {receipts,suttas,count:scale?Math.round(cap(30+scale*11,30,165)):0,radius:scale?cap(45+scale*5.8,45,104):0};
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
 const ry=count<2?0:Math.max(210,(GALAXY_CLEARANCE_RADIUS*2+20)/(2*Math.sin(Math.PI/count)));
 return {rx:Math.max(count<2?0:335,ry*1.32),ry};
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
 labels.sort((a,b)=>Number(b.bookCount>=2&&isFlagshipHub(b.id))-Number(a.bookCount>=2&&isFlagshipHub(a.id))||Number(b.all)-Number(a.all)||b.degree-a.degree||b.bookCount-a.bookCount||a.id.localeCompare(b.id,'en'));
 return new Set(labels.slice(0,rootCount?DEFAULT_HUB_LABEL_LIMIT:0).map(n=>n.id));
}
export const showGalaxyNodeLabel=({heading,focused,hovered,ranked,canonical,topic,zoom})=>
 Boolean(heading||focused||hovered||ranked||(canonical&&(topic!=='all'||zoom>=1.18)));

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
   books.set(b,(books.get(b)??0)+(graph.entityAttestations?.get(h.id)?.get(pack)??1));
  }
  supports.set(h.id,books);
 }
 const center=hubs.filter(n=>supports.get(n.id).size>=2).sort((a,b)=>a.id.localeCompare(b.id));
 const point=(x,y,z)=>({x,y,z});
 const body=(n,p,g)=>{nodes.set(n.id,{...n,galaxy:g?.id,galaxyColor:g?.color});positions.set(n.id,p);};
 center.forEach((n,i)=>{
   const r=16+Math.sqrt(i)*14,j=i*GOLDEN;
   body(n,point(r*Math.cos(j),r*Math.sin(j),16*Math.sin(j)));
   nodes.get(n.id).galaxyHub=true;
 });
 const frame=galaxyFrame(shownGroups.length);
 shownGroups.forEach((original,i)=>{
   const g={...original,color:HERITAGE_COLORS[groups.findIndex(x=>x.id===original.id)%HERITAGE_COLORS.length]};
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
   const bands=members.length;
   const extent=Math.min(105,54+Math.sqrt(bands)*2.2);
   members.forEach((n,j)=>{
      const f=(j+.8)/(bands||1), t=GOLDEN*j, r=extent*Math.sqrt(f);
      const dx=1.1*r*Math.cos(t),dy=.48*r*Math.sin(t);
      body(n,point(x+dx*Math.cos(a)-dy*Math.sin(a),y+dx*Math.sin(a)+dy*Math.cos(a),z+19*Math.sin(t)*Math.sqrt(f)),g);
   });
   const seen=center.filter(n=>supports.get(n.id).has(g.id)).sort((a,b)=>supports.get(b.id).get(g.id)-supports.get(a.id).get(g.id)||a.id.localeCompare(b.id)).slice(0,12);
   for(const n of seen)filaments.push({id:'attestation:'+g.id+':'+n.id,source_id:n.id,target_id:id,color:g.color,count:supports.get(n.id).get(g.id)});
 });
 const edges=graph.edges.filter(e=>isSemantic(e,graph)&&nodes.has(e.source_id)&&nodes.has(e.target_id));
 return {...graph,nodes,edges,positions,filaments,decorations,galaxyFrame:frame};
}
