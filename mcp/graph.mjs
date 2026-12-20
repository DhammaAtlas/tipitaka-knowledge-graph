const key=x=>String(x??'').normalize('NFD').replace(/(\p{Script=Latin})\p{M}+/gu,'$1').replace(/[\u200c\u200d]/g,'').normalize('NFC').toLowerCase().trim();
const isEntity=n=>['Concept','Person'].includes(n?.type);
const origin='https://tipitaka.lk/';
const refPattern=/^(?:dhp[1-9]\d*|(?:ud[1-9]\d*\.[1-9]\d*|iti[1-9]\d*(?:\.[1-9]\d*)?)(?:#s[0-9]+)?)$/i;
export function indexGraph(raw,{sourceFree=false}={}){
  if(!Array.isArray(raw.nodes)||!Array.isArray(raw.edges)) throw Error('Invalid verified graph.');
  const publicNode=({id,type,name_en,name_pali,name_sinhala})=>({id,type,name_en,name_pali,name_sinhala});
  const nodes=new Map(raw.nodes.map(n=>[n.id,sourceFree?publicNode(n):n])), receipts=new Map(), linked=new Map(), groups=new Map();
  if(nodes.size!==raw.nodes.length) throw Error('Duplicate graph IDs.');
  for(const e of raw.edges){
    if(e.status!=='verified') continue;
    const ref=e.sutta_ref, metadata=raw.record_metadata?.[ref]??{};
    const anchor=raw.anchors?.[ref]??metadata.bjt_anchor;
    const inferred=ref?.startsWith('dhp')?'dhp':ref?.startsWith('iti')?'iti':'ud';
    const anchorBook=inferred==='iti'?'(?:iti|it)':inferred;
    if(!refPattern.test(ref)||!nodes.has(e.source_id)||!nodes.has(e.target_id)||(!sourceFree&&(!e.evidence_quote_pali?.trim()||!e.evidence_quote_sinhala?.trim()))||typeof anchor!=='string'||!(new RegExp('^kn-'+anchorBook+'/[0-9]+-[0-9]+$')).test(anchor)|| (metadata.collection&&metadata.collection!==inferred)) throw Error('A verified edge has invalid receipt data or anchor.');
    const receipt={ref,collection:inferred,sutta_id:metadata.sutta_id??ref.split('#')[0],kind:metadata.kind??(inferred==='dhp'?'verse':'segment'),...(!sourceFree?{pali:e.evidence_quote_pali,sinhala:e.evidence_quote_sinhala}:{}),source_pali:origin+anchor+'/pali',source_sinhala:origin+anchor+'/sinh'};
    if(receipts.has(ref)&&JSON.stringify(receipts.get(ref))!==JSON.stringify(receipt)) throw Error('Conflicting exact receipts for '+ref);
    receipts.set(ref,receipt);
    for(const id of new Set([e.source_id,e.target_id])){
      if(!linked.has(id))linked.set(id,[]);
      linked.get(id).push(e);
    }
  }
  for(const receipt of receipts.values()){
    if(!groups.has(receipt.sutta_id))groups.set(receipt.sutta_id,[]);
    groups.get(receipt.sutta_id).push(receipt);
  }
  const order=(a,b)=>a.ref.localeCompare(b.ref,'en',{numeric:true});
  const responseCap=20;
  const citeList=(refs)=>[...refs].sort(order);
  function search(query){
    const q=key(query);
    if(!q) throw Error('Enter a non-empty query.');
    return [...nodes.values()].filter(isEntity).map(n=>{
      const candidates=[n.id,n.name_en,n.name_pali,n.name_sinhala,...(Array.isArray(n.aliases)?n.aliases:[])].map(key);
      return {node:n,rank:candidates.includes(q)?0:candidates.some(x=>x.startsWith(q))?1:candidates.some(x=>x.includes(q))?2:3};
    }).filter(n=>n.rank<3).sort((a,b)=>a.rank-b.rank||a.node.id.localeCompare(b.node.id)).slice(0,responseCap).map(({node})=>node);
  }
  function receipt(ref){
    const q=ref.trim().toLowerCase();
    if(receipts.has(q))return receipts.get(q);
    const list=groups.get(q);
    if(list) return {sutta_id:q,total_segments:list.length,segments:citeList(list).map(({ref,source_pali,source_sinhala})=>({ref,source_pali,source_sinhala})),note:sourceFree?'Call get_verse_receipt with a segment ref for its exact citation and source links.':'Call get_verse_receipt with a segment ref for the exact bilingual pair.'};
    throw Error('No verified receipt for '+q);
  }
  function entity(id){const n=nodes.get(id);if(!isEntity(n))throw Error('Unknown concept/person ID. Use search_concepts first.');return n;}
  function path(from,to){
    entity(from);entity(to);
    const previous=new Map([[from,null]]), queue=[from];
    for(let i=0;i<queue.length;i++){
      const id=queue[i];
      if(id===to){
        const hops=[];
        for(let cur=id;previous.get(cur);){
          const [before,e]=previous.get(cur);
          hops.push({from:before,to:cur,source_id:e.source_id,target_id:e.target_id,relation_type:e.relation_type,receipt:receipts.get(e.sutta_ref)});
          cur=before;
        }
        return {found:true,distance:hops.length,hops:hops.reverse(),note:'Shortest by link count. Traversing backwards does not reverse the asserted relation.'};
      }
      for(const e of linked.get(id)??[]){
        const next=e.source_id===id?e.target_id:e.source_id;
        if(!previous.has(next)){previous.set(next,[id,e]);queue.push(next);}
      }
    }
    return {found:false,hops:[]};
  }
  function compare(id){
    const concept=entity(id);
    const buckets=new Map(Object.keys(raw.collections??{dhp:{},ud:{}}).map(k=>[k,[]]));
    for(const e of linked.get(id)??[]){
      const r=receipts.get(e.sutta_ref);
      if(!buckets.has(r.collection)) buckets.set(r.collection,[]);
      buckets.get(r.collection).push(e);
    }
    return {concept,texts:Object.fromEntries([...buckets].map(([collection,edges])=>{
      const refs=citeList([...new Set(edges.map(e=>receipts.get(e.sutta_ref)))]);
      const relation_counts=Object.create(null);
      for(const e of edges) relation_counts[e.relation_type]=(relation_counts[e.relation_type]??0)+1;
      return [collection,{label:raw.collections?.[collection]?.label??collection,verified_edges:edges.length,distinct_receipts:refs.length,relation_counts,examples:refs.slice(0,5).map(({ref,sutta_id,source_pali,source_sinhala})=>({ref,sutta_id,source_pali,source_sinhala}))}];
    })),note:'No verified match in a text does not establish that the concept is absent.'};
  }
  return {search,receipt,path,compare};
}
