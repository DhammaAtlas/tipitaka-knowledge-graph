import {receiptLinks} from './reading-model.mjs';

const signature=e=>JSON.stringify([e.source_id,e.relation_type,e.target_id,e.sutta_ref]);
const structural=new Set(['mentions','part_of']);
// A selected/available step is not itself evidence. Resolve it against a
// verified graph edge and its exact native locator. Keep original edge identity
// and traversal direction, and never bridge across a missing route step.
export function verifiedFlyStops(data,steps=[],kind='route'){
 const edgeIndex=new Map((data?.edges??[]).filter(e=>e.status==='verified').map(e=>[signature(e),e]));
 const candidate=steps.map((s,index)=>{
  if(!s?.edge||s.available===false||s.edge.status!=='verified')return null;
  const e=edgeIndex.get(signature(s.edge));
  if(!e||e.id!==s.edge.id||structural.has(e.relation_type)||s.reverse)return null;
  if(!data.nodes?.has(e.source_id)||!data.nodes?.has(e.target_id))return null;
  const anchor=data.anchors?.get(e.sutta_ref);
  if(!anchor||s.anchor&&s.anchor!==anchor)return null;
  const record=data.records?.get(e.sutta_ref);
  const links=receiptLinks(e.sutta_ref,anchor,data.manifest,record);
  if(!links)return null;
  return {edge:e,anchor,record,links,index,title:s.title};
 });
 const missing=candidate.filter(x=>!x).length;
 const contiguous=candidate.every((s,i)=>i===0||s&&candidate[i-1]&&candidate[i-1].edge.target_id===s.edge.source_id);
 const stops=kind==='route'&&(missing||!contiguous)?[]:candidate.filter(Boolean);
 return {stops,missing,signature:JSON.stringify([kind,...candidate.map(s=>s?signature(s.edge):null)])};
}
