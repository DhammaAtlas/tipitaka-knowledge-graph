// Build visual selection solely from edges in the rendered, verified graph.
export function sceneFocus(edges,{selected,path,journeyEdgeIds=[],flyEdgeId=null}={}){
 const pathIds=new Set(path?.edges??[]), routeIds=new Set(journeyEdgeIds);
 const flight=Boolean(flyEdgeId&&(pathIds.has(flyEdgeId)||routeIds.has(flyEdgeId))&&edges.some(e=>e.id===flyEdgeId&&e.status==='verified'));
 const selectedNodes=new Set(),neighbors=new Set(),endpoints=new Set(),routeNodes=new Set();
 const focusEdges=new Set(), pillEdges=new Set();
 const pillsByRelation=new Map();
 const addPill=e=>{
   const key=JSON.stringify([e.source_id,e.target_id,e.relation_type]);
   if(!pillsByRelation.has(key))pillsByRelation.set(key,e.id);
 };
 for(const e of edges){
   if(e.status!=='verified')continue;
   const activeEdge=flight?flyEdgeId===e.id:selected?.kind==='edge'&&selected.id===e.id;
   const route=pathIds.has(e.id)||routeIds.has(e.id);
   const neighbor=!flight&&selected?.kind==='node'&&(e.source_id===selected.id||e.target_id===selected.id);
   if(!activeEdge&&!route&&!neighbor)continue;
   focusEdges.add(e.id);
   if(activeEdge){
     endpoints.add(e.source_id);endpoints.add(e.target_id);
     pillEdges.add(e.id);
   }
   if(route){
     routeNodes.add(e.source_id);routeNodes.add(e.target_id);pillEdges.add(e.id);
   }
   if(neighbor){
     selectedNodes.add(selected.id);
     if(e.source_id!==selected.id)neighbors.add(e.source_id);
     if(e.target_id!==selected.id)neighbors.add(e.target_id);
     addPill(e);
   }
 }
 // A path or journey lends emphasis to its verified one-hop context, but
 // neighbors never become route steps or additional inferred intersections.
 const seeds=new Set([...endpoints,...routeNodes]);
 if(!flight&&seeds.size)for(const e of edges){
   if(e.status!=='verified'||focusEdges.has(e.id))continue;
   const from=seeds.has(e.source_id),to=seeds.has(e.target_id);
   if(!from&&!to)continue;
   focusEdges.add(e.id);
   if(from&&!to)neighbors.add(e.target_id);
   if(to&&!from)neighbors.add(e.source_id);
   addPill(e);
 }
 if(!flight&&selected?.kind==='node')selectedNodes.add(selected.id);
 for(const id of pillsByRelation.values())pillEdges.add(id);
 const nodeIds=new Set([...selectedNodes,...neighbors,...endpoints,...routeNodes]);
 return {selectedNodes,neighbors,endpoints,routeNodes,nodeIds,focusEdges,pillEdges,active:nodeIds.size>0,flight};
}
