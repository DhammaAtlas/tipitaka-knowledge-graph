const importance=n=>({Concept:5,Person:5,Place:5,Event:5,Vagga:4,Sutta:3,Verse:1,Segment:1})[n.type]??0;
export function renderBudget(graph,{nodeLimit=3500,edgeLimit=7000,keep=[],keepEdges=[]}={}){
 if(graph.nodes.size<=nodeLimit&&graph.edges.length<=edgeLimit)return graph;
 const chosen=new Set(keep.filter(id=>graph.nodes.has(id))),edgeIds=new Set(keepEdges);
 for(const e of graph.edges)if(edgeIds.has(e.id)){chosen.add(e.source_id);chosen.add(e.target_id);}
 for(const n of [...graph.nodes.values()].sort((a,b)=>importance(b)-importance(a)||a.id.localeCompare(b.id,'en',{numeric:true}))){
   if(chosen.size>=nodeLimit)break;chosen.add(n.id);
 }
 const nodes=new Map([...graph.nodes].filter(([id])=>chosen.has(id)));
 const edges=[];
 for(const e of graph.edges)if(edgeIds.has(e.id)&&nodes.has(e.source_id)&&nodes.has(e.target_id))edges.push(e);
 for(const type of ['semantic','structure'])for(const e of graph.edges){
   if(edges.length>=edgeLimit)break;
   if(edgeIds.has(e.id)||!nodes.has(e.source_id)||!nodes.has(e.target_id))continue;
   if(['mentions','part_of'].includes(e.relation_type)===(type==='structure'))edges.push(e);
 }
 return {...graph,nodes,edges,renderLimited:true};
}
