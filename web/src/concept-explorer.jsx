import React,{useMemo,useState} from 'react';
import {conceptExplorer,conceptCoverage} from './concept-explorer-model.mjs';
import {collectionLabel,t,relationLabel} from './i18n.mjs';
import {label} from './logic.mjs';
import {ReceiptBody,EditorialNote} from './reading.jsx';
import CrossTextComparison from './cross-text.jsx';
import './concept-explorer.css';
const groups=[['conditions','conceptCauses','conceptCausesDescription'],['outcomes','conceptOutcomes','conceptOutcomesDescription'],['restraints','conceptRestraints','conceptRestraintsDescription']];
function Claim({item,data,language,loader}){
 const [open,setOpen]=useState(false),{edge,anchor,record,sourceLinks}=item;
 const tx=k=>t(language,k);
 return <article className="concept-claim" data-concept-edge={item.key}>
   <div className="concept-claim-meta"><span>{collectionLabel(edge.book,language,data.books)} · <bdi>{edge.sutta_ref}</bdi></span><span>{tx('verified')}</span></div>
   <p className="concept-predicate"><b>{label(data.nodes.get(edge.source_id),language)}</b> <span>→ {relationLabel(edge.relation_type,language)} →</span> <b>{label(data.nodes.get(edge.target_id),language)}</b></p>
   <EditorialNote edge={edge} language={language} showOriginal/>
   <div className="concept-claim-actions"><button type="button" aria-expanded={open} onClick={()=>setOpen(!open)}>{tx(open?'conceptCloseReceipt':'conceptOpenReceipt')}</button>
    <a href={sourceLinks.pali} target="_blank" rel="noopener noreferrer">{tx('openPaliSource')}</a><a href={sourceLinks.sinhala} target="_blank" rel="noopener noreferrer">{tx('openSinhalaSource')}</a></div>
   {open&&<div className="concept-inline-receipt"><ReceiptBody {...{edge,anchor,record,language,loader}} manifest={data.manifest}/></div>}
 </article>;
}
export default function ConceptExplorer({focus,data,scoped,language,loader,fetchOverview,fetchPart,onSelectReceipt}){
 const scope=useMemo(()=>conceptExplorer(scoped,focus.id),[scoped,focus.id]);
 const global=useMemo(()=>conceptCoverage(data,focus.id),[data,focus.id]);
 const [pages,setPages]=useState({}),[loading,setLoading]=useState(false);
 const tx=(k,v)=>t(language,k,v);
 const load=async(ids)=>{if(!ids.length||loading)return;setLoading(true);try{await fetchOverview?.(ids);}finally{setLoading(false);}};
 return <section data-concept-explorer={focus.id} className="concept-explorer">
  <header><p className="concept-kicker">{tx('conceptExplorerKicker')}</p><h3>{tx('conceptExplorerTitle')}</h3><p>{tx('conceptExplorerDescription')}</p></header>
  <p className="concept-coverage" role="status">{tx('conceptScopeCoverage',scope.coverage)}</p>
  {scope.coverage.missing.length>0&&<><p className="subtle">{tx('conceptPartialCoverage')}</p><button type="button" disabled={loading} onClick={()=>load(scope.coverage.missing)}>{tx(loading?'conceptLoading':'conceptLoadSummaries')}</button></>}
  {groups.map(([key,title,desc])=>{const list=scope.buckets[key],show=pages[key]??4;return <section key={key} data-concept-group={key} className="concept-group">
   <h4>{tx(title)} <span className="concept-number">{list.length}</span></h4><p className="subtle">{tx(desc)}</p>
   {!list.length?<p>{tx(scope.coverage.missing.length?'conceptAwaitingEvidence':'conceptNoEvidence')}</p>:list.slice(0,show).map(item=><Claim key={item.key} {...{item,data,language,loader}}/>)}
   {list.length>show&&<button type="button" onClick={()=>setPages({...pages,[key]:show+4})}>{tx('conceptShowMore',{count:list.length-show})}</button>}
  </section>;})}
  <section data-concept-group="comparison" className="concept-group">
   <h4>{tx('conceptComparison')}</h4><p>{tx('conceptGlobalCoverage',global)}</p>
   {global.missing.length>0&&<button type="button" disabled={loading} onClick={()=>load(global.missing)}>{tx(loading?'conceptLoading':'conceptLoadSummaries')}</button>}
   <CrossTextComparison {...{focus,data,language,onSelectReceipt}} onRequestBook={fetchPart}/>
  </section>
 </section>;
}
