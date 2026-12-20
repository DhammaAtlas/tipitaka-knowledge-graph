import {isSemantic,isContextual} from './logic.mjs';
// Group exact one-hop graph edges; browsing never reverses an asserted predicate.
const entityTypes=new Set(['Concept','Person','Place','Event']);
const locale=new Intl.Collator('en',{numeric:true});
export function connectedConceptGroups(graph,focus) {
  if(!graph?.nodes?.has(focus))return [];
  const groups=new Map();
  for(const edge of graph.links.get(focus)??[]){
    if(edge.status!=='verified'||!edge.sutta_ref||typeof edge.relation_type!=='string')continue;
    if(edge.source_id!==focus&&edge.target_id!==focus)continue;
    const outgoing=edge.source_id===focus;
    const next=outgoing?edge.target_id:edge.source_id;
    const node=graph.nodes.get(next);
    if(next===focus||!entityTypes.has(node?.type))continue;
    const id=(outgoing?'out:':'in:')+edge.relation_type;
    const group=groups.get(id)??{id,outgoing,relation:edge.relation_type,itemsByNode:new Map()};
    const item=group.itemsByNode.get(next)??{node,refs:new Map()};
    if(!item.refs.has(edge.sutta_ref))item.refs.set(edge.sutta_ref,edge);
    group.itemsByNode.set(next,item);groups.set(id,group);
  }
  return [...groups.values()].sort((a,b)=>Number(b.outgoing)-Number(a.outgoing)||locale.compare(a.relation,b.relation)).map(g=>({
    id:g.id,outgoing:g.outgoing,relation:g.relation,
    items:[...g.itemsByNode.values()].map(item=>({
      node:item.node,receipts:[...item.refs.values()].sort((a,b)=>locale.compare(a.sutta_ref,b.sutta_ref)),
    })).sort((a,b)=>locale.compare(a.node.id,b.node.id)),
  }));
}

/** Keep the clean default, then expand only exact in-scope semantic neighbors. */
export function expandCanonicalFocus(base, scoped, {showAll=false,focusIds=[]}={}) {
  if(!base||!scoped||(!showAll&&!focusIds.length))return base;
  const nodes=new Map(base.nodes);
  const edges=new Map(base.edges.map(e=>[e.id,e]));
  if(showAll)for(const [id,node] of scoped.nodes){
    if(entityTypes.has(node.type)&&!isContextual(node))nodes.set(id,node);
  }
  for(const id of new Set(focusIds))for(const e of scoped.links.get(id)??[]){
    if(e.status!=='verified'||!isSemantic(e,scoped))continue;
    for(const endpoint of [e.source_id,e.target_id])nodes.set(endpoint,scoped.nodes.get(endpoint));
    edges.set(e.id,e);
  }
  return nodes.size===base.nodes.size&&edges.size===base.edges.length?base:{...base,nodes,edges:[...edges.values()]};
}
