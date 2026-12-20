import {bookOf,isContextual,isSemantic} from './logic.mjs';
import {canonicalGroups,canonicalId,scopePacks} from './canonical-books.mjs';

const TAU=2*Math.PI,GOLDEN=Math.PI*(3-Math.sqrt(5));
export function galaxyOverview(graph,showContext=false){
 const groups=canonicalGroups(graph.books), allowed=new Set(scopePacks(graph.collection,graph.books));
 const shownGroups=groups.filter(g=>g.packs.some(p=>allowed.has(p)));
 const nodes=new Map(),positions=new Map(),filaments=[];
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
 shownGroups.forEach((g,i)=>{
   const a=TAU*i/shownGroups.length-Math.PI/2;
   const x=shownGroups.length===1?0:335*Math.cos(a), y=shownGroups.length===1?0:210*Math.sin(a), z=32*Math.sin(2*a);
   const id='galaxy:'+g.id;
   body({id,type:'Collection',name_en:g.names.en,name_sinhala:g.names.sinhala,name_pali:g.names.pali},point(x,y,z),g);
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
 return {...graph,nodes,edges,positions,filaments};
}
