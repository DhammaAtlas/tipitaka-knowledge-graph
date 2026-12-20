export const key = x => String(x ?? '').normalize('NFD').replace(/(\p{Script=Latin})\p{M}+/gu,'$1').replace(/[\u200c\u200d]/g,'').normalize('NFC').toLowerCase().trim();
export const label = (n,lang) => n?.['name_'+lang] || n?.name_en || n?.id || '';
export function verifiedGraph(raw) {
  if (!Array.isArray(raw?.nodes) || !Array.isArray(raw?.edges)) throw Error('The generated graph has the wrong format.');
  const nodes = new Map();
  for(const n of raw.nodes) {
    if(typeof n?.id!=='string' || nodes.has(n.id)) throw Error('Invalid or duplicate node ID.');
    nodes.set(n.id,n);
  }
  const edges = [];
  const links = new Map();
  for(const [i,e] of raw.edges.entries()) {
    if(e.status!=='verified') continue;
    if(!nodes.has(e.source_id) || !nodes.has(e.target_id) || !/^dhp[1-9]\d*$/.test(e.sutta_ref) || !e.evidence_quote_pali?.trim() || !e.evidence_quote_sinhala?.trim())
      throw Error('A verified edge has no valid bilingual receipt or endpoint.');
    const edge={...e,id:i};
    edges.push(edge);
    for(const id of new Set([e.source_id,e.target_id])) {
      if(!links.has(id)) links.set(id,[]);
      links.get(id).push(edge);
    }
  }
  return {nodes,edges,links};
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
