import {key,searchIndex} from './search.mjs';
const isEntity=n=>['Concept','Person'].includes(n?.type);
const origin='https://tipitaka.lk/';
const refPattern=/^[a-z][a-z0-9_-]*[1-9][0-9]*(?:\.[1-9][0-9]*)*(?:#s[0-9]+)?$/;
const anchorPattern=/^([a-z][a-z0-9-]*)\/[0-9]+-[0-9]+$/;
const legacyCollections={dhp:'kn-dhp',ud:'kn-ud',iti:'kn-iti'};
export function lookupCollection(raw,ref,metadata={}){
  const candidates=Object.keys(raw.collections??legacyCollections)
    .filter(id=>/^[a-z][a-z0-9_-]*$/.test(id)&&ref.startsWith(id)&&/[1-9]/.test(ref[id.length]??''))
    .sort((a,b)=>b.length-a.length);
  const routed=Object.entries(raw.collections??{}).find(([,pack])=>typeof pack?.ref_prefix==='string'&&
    /^[a-z]{2,12}[1-9][0-9]*\.$/.test(pack.ref_prefix)&&ref.startsWith(pack.ref_prefix)&&
    /^[1-9][0-9]*(?:#s[0-9]+)?$/.test(ref.slice(pack.ref_prefix.length)));
  const collection=routed?.[0]??candidates[0];
  if (!collection || (metadata.collection&&metadata.collection!==collection)) return null;
  const filename=raw.collections?.[collection]?.filename??legacyCollections[collection];
  if(!filename||!/^[a-z][a-z0-9-]*$/.test(filename))return null;
  const allowed=new Set([filename,...(collection==='iti'?['kn-it']:[])]);
  return {collection,allowed};
}
export function receiptRange(metadata,allowed){
  const end=metadata.bjt_anchor_end;
  const endBook=typeof end==='string'&&end.match(anchorPattern)?.[1];
  const fields={};
  if(endBook&&allowed?.has(endBook))fields.bjt_anchor_end=end;
  const entries=metadata.source_entries;
  if(entries&&['pali','sinhala'].every(lang=>Array.isArray(entries[lang])&&entries[lang].length&&entries[lang].length<=512&&
    entries[lang].every(item=>Number.isSafeInteger(item?.page_idx)&&item.page_idx>=0&&Number.isSafeInteger(item?.entry_idx)&&item.entry_idx>=0))){
    fields.source_entries=Object.fromEntries(['pali','sinhala'].map(lang=>[lang,entries[lang].map(({page_idx,entry_idx})=>({page_idx,entry_idx}))]));
  }
  return fields;
}
const cite = ({ref,sutta_id,source_pali,source_sinhala,source_entries,bjt_anchor_end})=>({ref,sutta_id,source_pali,source_sinhala,...(source_entries?{source_entries,bjt_anchor_end}:{})});
// Compare samples are illustrative, never complete enumeration. Keep every
// collection and its exact counts, and reduce only the sample ceiling fairly
// when the all-collection response approaches the existing transport guard.
// A fixed 4 KiB reserve covers local-only concept metadata and envelope overhead.
export function boundComparisonSamples(result){
  const {id,type,name_en,name_pali,name_sinhala,node_tier,aliases}=result.concept;
  const concept={id,type,name_en,name_pali,name_sinhala,node_tier,aliases};
  const bytes=value=>new TextEncoder().encode(JSON.stringify({...value,concept})).byteLength;
  if(bytes(result)<=60*1024)return result;
  const entries=Object.entries(result.texts);
  const largest=Math.max(0,...entries.map(([,x])=>x.examples.length));
  for(let cap=largest-1;cap>=1;cap--){
    const limited={...result,texts:Object.fromEntries(entries.map(([k,x])=>[k,{...x,examples:x.examples.slice(0,cap)}])),
      examples_truncated_for_size:true,example_limit_per_collection:cap,
      note:result.note+' Example samples reduced to fit the response; query an individual collection for more.'};
    if(bytes(limited)<=60*1024)return limited;
  }
  // If one exact receipt per matched collection cannot fit, fail closed at
  // the unchanged tool transport guard rather than hide coverage or counts.
  return result;
}
export function indexGraph(raw,{sourceFree=false}={}){
  if(!Array.isArray(raw.nodes)||!Array.isArray(raw.edges)) throw Error('Invalid verified graph.');
  const publicNode=({id,type,name_en,name_pali,name_sinhala,node_tier,aliases})=>({id,type,name_en,name_pali,name_sinhala,node_tier,aliases});
  const nodes=new Map(raw.nodes.map(n=>[n.id,sourceFree?publicNode(n):n])), receipts=new Map(), linked=new Map(), groups=new Map();
  if(nodes.size!==raw.nodes.length) throw Error('Duplicate graph IDs.');
  for(const e of raw.edges){
    if(e.status!=='verified') continue;
    const ref=e.sutta_ref, metadata=raw.record_metadata?.[ref]??{};
    const anchor=raw.anchors?.[ref]??metadata.bjt_anchor;
    const pack=typeof ref==='string'&&refPattern.test(ref)&&lookupCollection(raw,ref,metadata);
    const book=typeof anchor==='string'&&anchor.match(anchorPattern)?.[1];
    if(!pack||!pack.allowed.has(book)||!nodes.has(e.source_id)||!nodes.has(e.target_id)||(!sourceFree&&(!e.evidence_quote_pali?.trim()||!e.evidence_quote_sinhala?.trim()))) throw Error('A verified edge has invalid receipt data or anchor.');
    const range=receiptRange(metadata,pack.allowed);
    const laneAnchor=lang=>{
      const first=range.source_entries?.[lang]?.[0];
      return first?book+'/'+first.page_idx+'-'+first.entry_idx:anchor;
    };
    const receipt={ref,collection:pack.collection,sutta_id:metadata.sutta_id??ref.split('#')[0],kind:metadata.kind??(ref.includes('#s')?'segment':'verse'),...(!sourceFree?{pali:e.evidence_quote_pali,sinhala:e.evidence_quote_sinhala}:{}),source_pali:origin+laneAnchor('pali')+'/pali',source_sinhala:origin+laneAnchor('sinhala')+'/sinh',...range};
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
  const collectionIds=[...new Set([...Object.keys(raw.collections??{}), ...Array.from(receipts.values(),r=>r.collection)])].sort();
  const common={dhammapada:'dhp',udana:'ud',itivuttaka:'iti'};
  const scope=value=>{
    if(!value||['all','*'].includes(key(value)))return null;
    const q=key(value);
    return collectionIds.find(id=>id===q||key(raw.collections?.[id]?.label)===q||common[q]===id)??q;
  };
  function coverage(selected){
    return {indexed_collections:collectionIds,...(selected?{collection:selected}:{}),
      coverage_note:'Only verified links and receipt IDs in the indexed collections are searchable. No match does not establish absence from the Tipiṭaka.'};
  }
  const settings=({limit=10,collection}={})=>({limit,selected:scope(collection)});
  const inScope=(e,selected)=>!selected||receipts.get(e.sutta_ref).collection===selected;
  const summary=raw.compare_summary;
  const entitySearch=searchIndex([...nodes.values()].filter(n=>isEntity(n)&&(linked.has(n.id)||Object.hasOwn(summary??{},n.id))));
  const hasScope=(id,selected)=>Object.hasOwn(summary??{},id)?
    Object.entries(summary[id]).some(([book,value])=>(!selected||selected===book)&&value.verified_edges>0):
    (linked.get(id)??[]).some(e=>inScope(e,selected));
  const citeList=(refs)=>[...refs].sort(order);
  function search(query,options){
    const {limit,selected}=settings(options);
    const results=entitySearch(query).filter(n=>hasScope(n.id,selected)).slice(0,limit);
    return results.length?results:{results,reason:'no_match',...coverage(selected)};
  }
  function receipt(ref,options){
    const {limit,selected}=settings(options);
    const q=key(ref);
    const exact=receipts.get(q);
    if(exact&&(!selected||exact.collection===selected))return exact;
    const list=groups.get(q);
    const scoped=list?.filter(r=>!selected||r.collection===selected);
    if(scoped?.length)return {sutta_id:q,total_segments:scoped.length,truncated:scoped.length>limit,segments:citeList(scoped).slice(0,limit).map(cite),note:sourceFree?'Call get_verse_receipt with a segment ref for its exact citation and source links.':'Call get_verse_receipt with a segment ref for the exact bilingual pair.'};
    return {ref:q,found:false,reason:exact||list?'outside_collection':'not_indexed',...coverage(selected)};
  }
  const idAliases=new Map();
  for(const id of nodes.keys()){
    const normalized=key(id);
    idAliases.set(normalized,idAliases.has(normalized)?null:id);
  }
  const resolveId=input=>nodes.has(input)?input:idAliases.get(key(input));
  const entity=id=>{const n=nodes.get(id);return isEntity(n)?n:null;};
  const isSemantic=e=>Boolean(entity(e.source_id)&&entity(e.target_id)&&!['part_of','mentions'].includes(e.relation_type));
  function path(from,to,options={}){
    const {limit,selected}=settings(options);
    const directed=Boolean(options.directed);
    from=resolveId(from);to=resolveId(to);
    const noPath=reason=>({found:false,hops:[],reason,directed,...coverage(selected)});
    if(!entity(from)||!entity(to))return noPath('unknown_concept');
    if(!hasScope(from,selected)||!hasScope(to,selected))return noPath('outside_collection');
    const previous=new Map([[from,null]]), queue=[from];
    for(let i=0;i<queue.length;i++){
      const id=queue[i];
      if(id===to){
        const reversed=[];
        let distance=0;
        for(let cur=id;previous.get(cur);){
          const [before,e]=previous.get(cur);
          reversed.push({from:before,to:cur,source_id:e.source_id,target_id:e.target_id,relation_type:e.relation_type,
            direction:e.source_id===before?'forward':'reverse',receipt:receipts.get(e.sutta_ref),
            ...(e.editorial_scope?{editorial_scope:e.editorial_scope}:{}),
            ...(Array.isArray(e.editorial_conditions)&&e.editorial_conditions.length?{editorial_conditions:e.editorial_conditions}:{}),
          });
          if(reversed.length>limit)reversed.shift();
          cur=before;distance++;
        }
        return {found:true,distance,hops:reversed.reverse(),directed,truncated:distance>limit,
         note:directed?'Follows asserted directions of semantic edges only. A path is not a logical proof.':'Shortest by link count. A reverse traversal does not reverse the asserted relation.'};
      }
      for(const e of linked.get(id)??[]){
        if(!inScope(e,selected)||(directed&&(e.source_id!==id||!isSemantic(e))))continue;
        const next=e.source_id===id?e.target_id:e.source_id;
        if(!previous.has(next)){previous.set(next,[id,e]);queue.push(next);}
      }
    }
    return noPath('no_path');
  }
  function compare(id,options){
    const {limit,selected}=settings(options);
    const q=key(id);
    id=resolveId(id);
    const concept=entity(id);
    if(!concept)return {concept_id:q,texts:{},reason:'unknown_concept',...coverage(selected)};
    if(summary){
      const texts=Object.fromEntries(collectionIds.filter(k=>!selected||k===selected).map(book=>{
        const label=raw.collections?.[book]?.label??book;
        const item=Object.hasOwn(summary,id)&&Object.hasOwn(summary[id],book)?summary[id][book]:null;
        return [book,item?{label,...item,examples:item.examples.slice(0,limit).map(([ref,anchor,unit,extra])=>{
          const pack=lookupCollection(raw,ref,{collection:book}), range=receiptRange(extra??{},pack?.allowed);
          const lane=lang=>{const first=range.source_entries?.[lang]?.[0];return first?anchor.split('/')[0]+'/'+first.page_idx+'-'+first.entry_idx:anchor;};
          return {ref,sutta_id:unit??ref.split('#')[0],source_pali:origin+lane('pali')+'/pali',source_sinhala:origin+lane('sinhala')+'/sinh',...range};
        })}:{label,verified_edges:0,distinct_receipts:0,relation_counts:Object.create(null),examples:[]}];
      }));
      const empty=!Object.values(texts).some(b=>b.verified_edges>0);
      return boundComparisonSamples({concept,texts,...(empty?{reason:'no_match',...coverage(selected)}:{}),note:'No verified match in a text does not establish that the concept is absent.'});
    }
    const buckets=new Map(collectionIds.filter(k=>!selected||k===selected).map(k=>[k,[]]));
    for(const e of linked.get(id)??[]){
      const r=receipts.get(e.sutta_ref);
      if(buckets.has(r.collection)) buckets.get(r.collection).push(e);
    }
    const empty=![...buckets.values()].some(edges=>edges.length);
    return boundComparisonSamples({concept,texts:Object.fromEntries([...buckets].map(([collection,edges])=>{
      const refs=citeList([...new Set(edges.map(e=>receipts.get(e.sutta_ref)))]);
      const relation_counts=Object.create(null);
      for(const e of edges)relation_counts[e.relation_type]=(relation_counts[e.relation_type]??0)+1;
      return [collection,{label:raw.collections?.[collection]?.label??collection,verified_edges:edges.length,distinct_receipts:refs.length,relation_counts,examples:refs.slice(0,limit).map(cite)}];
    })),...(empty?{reason:'no_match',...coverage(selected)}:{}),note:'No verified match in a text does not establish that the concept is absent.'});
  }
  return {search,receipt,path,compare,scope,coverage,resolveId,hasScope,entity,linked,receipts};
}
