import React,{useEffect,useId,useMemo,useState} from 'react';
import {collectionLabel,relationLabel,t} from './i18n.mjs';
import {isContextual,label} from './logic.mjs';
import {canonicalName} from './canonical-books.mjs';
import {EditorialNote,ReceiptBody,ReadingTimeline} from './reading.jsx';
import ConnectedConcepts from './connections.jsx';
import {dossierText} from './dossier-copy.mjs';
import FlyPath from './fly-path.jsx';
import ConceptExplorer from './concept-explorer.jsx';
import CrossTextComparison from './cross-text.jsx';
import {conceptNames,receiptWindow} from './inspector-model.mjs';
import './inspector.css';

function ConceptHeader({node,edge,data,books,language}){
 if(!node&&!edge)return null;
 const names=conceptNames(node,language);
 const memberships=node?[...new Set([...data.memberships.get(node.id)??[],...data.entityAttestations?.get(node.id)?.keys()??[]])]:[];
 return <section className="inspector-identity">
   {node?<><div className="inspector-identity-line">
     <h3 lang={names.primary.lang??undefined}>{names.primary.value}</h3>
     {memberships.length>1&&<span className="inspector-bridge" title={memberships.map(book=>collectionLabel(book,language,books)).join(' · ')}>{t(language,'crossTextBridge')}</span>}
   </div>
   {names.secondary.length>0&&<details className="inspector-names-details"><summary>{t(language,'otherNames')}</summary><ul className="inspector-secondary-names">{names.secondary.map(n=><li lang={n.lang} key={n.lang}>{n.value}</li>)}</ul></details>}
   {isContextual(node)&&<p className="subtle">{t(language,'contextualNote')}</p>}
   </>:<h3 className="inspector-edge-name">{label(data.nodes.get(edge.source_id),language)} <span aria-hidden="true">→</span> {relationLabel(edge.relation_type,language)} <span aria-hidden="true">→</span> {label(data.nodes.get(edge.target_id),language)}</h3>}
 </section>;
}

function ReadingSize({language,fontSize,onFontSize}){
 if(!onFontSize)return null;
 return <div className="reading-size inspector-reading-size" aria-label={t(language,'readingSize')} role="group">
   {[['small','A−','sizeSmall'],['normal','A','sizeNormal'],['large','A+','sizeLarge']].map(([id,visual,tag])=>
     <button type="button" key={id} aria-label={t(language,tag)} title={t(language,tag)} aria-pressed={fontSize===id} onClick={()=>onFontSize(id)}>{visual}</button>)}
 </div>;
}
function VerseLens({lens,language}){
 const desc=useId();
 if(!lens?.available)return null;
 return <div className="inspector-verse-lens">
   <button type="button" aria-describedby={desc} aria-pressed={Boolean(lens.enabled)} onClick={()=>lens.onToggle?.(!lens.enabled)}>
     {t(language,lens.enabled?'hideVerseLens':'verseLens')}
   </button>
   <p id={desc} className="subtle">{t(language,'verseLensDescription')}</p>
   {lens.enabled&&lens.books?.length>0&&<label className="inspector-verse-collection">
     <span>{t(language,'verseLensCollection')}</span>
     <select value={lens.book??''} onChange={e=>lens.onBook?.(e.target.value)}>
       {!lens.books.some(b=>b.id===lens.book)&&<option value="">{t(language,'collection')}</option>}
       {lens.books.map(book=><option key={book.id} value={book.id}>{book.label}</option>)}
     </select>
   </label>}
   {lens.loading&&<p className="subtle" role="status">{t(language,'verseLensLoading')}</p>}
 </div>;
}

function ReceiptPager({citations,shown,language,onSelectReceipt}){
 const page=useMemo(()=>receiptWindow(citations,shown),[citations,shown]);
 const tx=(key,vars)=>t(language,key,vars);
 if(page.total<=1)return null;
 const choose=edge=>edge&&onSelectReceipt?.(edge.sutta_ref,edge);
 return <nav className="inspector-receipt-picker" aria-label={tx('receiptList')}>
   <ul className="inspector-reference-list">
    {page.visible.map(edge=><li key={edge.sutta_ref}><button type="button" className="inspector-reference-chip"
      aria-current={edge.sutta_ref===shown?.sutta_ref?'true':undefined}
      onClick={()=>choose(edge)}><bdi>{edge.sutta_ref}</bdi></button></li>)}
   </ul>
   <div className="inspector-receipt-page">
     <button type="button" disabled={!page.previous} onClick={()=>choose(page.previous)} aria-label={tx('previousReceipt')} title={tx('previousReceipt')}>←</button>
     <span role="status">{tx('receiptPage',{current:Math.max(1,page.index+1),total:page.total})}</span>
     <button type="button" disabled={!page.next} onClick={()=>choose(page.next)} aria-label={tx('nextReceipt')} title={tx('nextReceipt')}>→</button>
   </div>
 </nav>;
}
function ReceiptAvailability({status,language,books,fetchPart}){
 const tx=(key,vars)=>t(language,key,vars);
 if(!status)return null;
 const item=row=><li key={row.book} data-passage-book={row.book} data-passage-state={row.state}>
   <button type="button" disabled={row.state==='loading'} aria-busy={row.state==='loading'} onClick={()=>row.mismatch?location.reload():fetchPart?.(row.book)}>
     {tx(row.mismatch?'reloadData':row.state==='loading'?'receiptLoadInProgress':row.state==='error'?'receiptRetryBook':'loadPassages',{book:collectionLabel(row.book,language,books)})}
   </button>
   {row.state==='error'&&<small role="alert">{tx(row.mismatch?'dataMismatch':'collectionLoadError')}</small>}
 </li>;
 return <div className="inspector-availability" data-receipt-availability={status.state} data-indexed-receipts={status.indexed} data-available-receipts={status.loaded}>
   {status.hasIndex&&<p className="inspector-coverage" role="status">{tx('receiptCoverage',{indexed:status.indexed,loaded:status.loaded})}</p>}
   {status.state==='unloaded'&&<p>{tx('receiptAwaitingLoad')}</p>}
   {status.state==='error'&&<p>{tx('receiptLoadFailed')}</p>}
   {status.state==='unavailable'&&<><p role="alert">{tx('receiptIndexedUnavailable')}</p><button type="button" onClick={()=>location.reload()}>{tx('reloadData')}</button></>}
   {status.books.length>0&&<div className="inspector-load-passages">
     <ul>{status.books.slice(0,4).map(item)}</ul>
     {status.books.length>4&&<details><summary>{tx('receiptMoreCollections',{count:status.books.length-4})}</summary><ul>{status.books.slice(4).map(item)}</ul></details>}
   </div>}
 </div>;
}
function PathPanel({controls,language,focusRef,data,loader,flyFocus,inspecting}){
 const [expanded,setExpanded]=useState(false);
 const tx=(key,vars)=>t(language,key,vars);
 const computedRoute=controls?.computed;
 useEffect(()=>{if(computedRoute)setExpanded(true);},[computedRoute]);
 if(!controls)return null;
 const {from,to,options,setFrom,setTo,onFind,onClear,path,computed,routeSteps,activeIndex,onStep}=controls;
 return <details className="inspector-path" ref={focusRef} open={expanded}
    onToggle={event=>setExpanded(event.currentTarget.open)}>
   <summary><h3>{tx('suttaPathHeading')}</h3></summary>
   <p className="subtle">{tx('suttaPathDescription')}</p>
   <div className="pair">
     {[[from,setFrom,'pathFrom'],[to,setTo,'pathTo']].map(([value,set,key])=><label key={key}>{tx(key)}
       <select value={value??''} onChange={e=>set?.(e.target.value)}><option value="">{tx('chooseConcept')}</option>
         {(options??[]).map(n=><option value={n.id} key={n.id}>{label(n,language)}</option>)}
       </select>
     </label>)}
   </div>
   <div className="inspector-path-actions">
     <button type="button" className="primary" disabled={!from||!to} onClick={onFind}>{tx('findPath')}</button>
     {computed&&<button type="button" onClick={onClear}>{tx('clearPath')}</button>}
   </div>
   <div aria-live="polite">{computed&&(path?
     <><FlyPath steps={routeSteps} kind="route" {...{data,loader,language,flyFocus,onStep}} activeIndex={activeIndex} enabled={expanded&&inspecting}/>
     <ReadingTimeline title={tx(path.semanticOnly?'semanticRoute':'structuralRoute')} description={tx('pathHops',{count:path.edges.length})}
       steps={routeSteps} activeIndex={activeIndex} onStep={onStep} language={language}/></>:<p>{tx(computed?.needsCollection?'pathChooseCollection':'noPath')}</p>)}
   </div>
 </details>;
}

export default function InspectorPanel({
 language='sinhala',inspecting,fontSize='normal',onFontSize,closeButton,closeInspector,inspectorScroll,drawer,pathFocus,
 data,books,loader,scoped,node,edge,shown,selected,citations=[],receiptStatus,fetchPart,fetchOverview,followConnection,onSelectReceipt,
 pendingSelection,verseLens,journey,pathControls,flyFocus,galaxyDossier,selectedAttestation,backToCosmos,selectHeading,
}){
 const tx=(key,vars)=>t(language,key,vars);
 const record=shown&&data.records.get(shown.sutta_ref);
 const sourceVersion=record?.source_commit??data.manifest?.source_commit;
 const isCanonical=node?.node_tier==='canonical'&&['Concept','Person'].includes(node.type);
 const [paper,setPaper]=useState(()=>{try{return localStorage.getItem('tipitaka-reading-theme')==='parchment';}catch{return false;}});
 useEffect(()=>{try{localStorage.setItem('tipitaka-reading-theme',paper?'parchment':'night');}catch{}},[paper]);
 const memberships=node?.id?data.entityAttestations?.get(node.id)?.size??data.memberships.get(node.id)?.size??0:0;
 return <aside id="graph-inspector" className="inspector glass inspector-panel" data-reading-size={fontSize} data-reading-theme={paper?'parchment':'night'}
   aria-label={tx('inspector')} aria-hidden={!inspecting} inert={!inspecting}>
   <header className="inspector-head"><h2>{tx('inspector')}</h2>
     <button className="icon-button" ref={closeButton} type="button" onClick={()=>closeInspector?.()}
       aria-label={tx('closeInspector')} title={tx('closeInspector')}>×</button></header>
   <div className="inspector-scroll" ref={inspectorScroll}>
     <ConceptHeader {...{node,edge,data,books,language}}/>
     {!node&&!edge&&pendingSelection&&<section className="inspector-identity" aria-busy="true"><h3>{label(pendingSelection.heading,language)||pendingSelection.id}</h3></section>}
     {(galaxyDossier||selectedAttestation)&&<button type="button" className="cosmos-breadcrumb" onClick={backToCosmos}>← {tx('backFullCosmos')}</button>}
     {galaxyDossier&&<section className="book-dossier" data-book-dossier={galaxyDossier.group.id}>
       <h3>{canonicalName(galaxyDossier.group,language)}</h3>
       <p>{tx('bookReceiptSummary',{receipts:galaxyDossier.summary.receipts,suttas:galaxyDossier.summary.suttas})} · {tx('verifiedLinks',{count:galaxyDossier.summary.edges})}</p>
       <h4>{tx('allBookChapters')}</h4>
       <ul className="book-heading-list">{galaxyDossier.headings.map(n=><li key={n.id}><button type="button" onClick={()=>selectHeading(n.id)}>{label(n,language)} <bdi>{n.id}</bdi></button></li>)}</ul>
     </section>}
     {selectedAttestation&&<section className="book-dossier" data-attestation-summary={selectedAttestation.book} data-attestation-concept={selectedAttestation.concept} data-attestation-count={selectedAttestation.count}>
       <h3>{tx('attestedLinks')}</h3><p>{tx('indexedAttestations',{count:selectedAttestation.count})}</p>
       <p>{tx('displayedBreakdown',{edges:0,filaments:1})}</p>
     </section>}

     <div className="inspector-reading-tools"><ReadingSize {...{language,fontSize,onFontSize}}/><button type="button" className="inspector-paper-toggle" aria-pressed={paper} onClick={()=>setPaper(!paper)}>{dossierText(language,'paper')}</button></div>
     {isCanonical&&<ConceptExplorer key={node.id} focus={node} {...{data,scoped,language,loader,fetchOverview,fetchPart,onSelectReceipt}}/>}
     {node&&<ConnectedConcepts graph={scoped} focus={node.id} language={language} openConnection={followConnection}/>}
     <section ref={drawer} className="receipt receipt-drawer inspector-passage" tabIndex={0} aria-label={tx('citationReceipt')}>
       <div className="inspector-passage-head"><h3>{tx('citationReceipt')}</h3></div>
       <VerseLens lens={verseLens} language={language}/>
       <ReceiptAvailability status={receiptStatus} {...{language,books,fetchPart}}/>
       {!shown?receiptStatus?.state==='loading'?<div className="pending-receipt" role="status" aria-busy="true"><p>{tx('loadingCollection')}</p><i/><i/><i/></div>:
         ['unloaded','error','unavailable'].includes(receiptStatus?.state)?null:<p className="subtle">{tx(selected?'noReceipt':'selectReceipt')}</p>:<>
         <ReceiptPager {...{citations,shown,language,onSelectReceipt}}/>
         <div className="inspector-source-heading" aria-live="polite">
           <span className="tag" data-receipt-ref={shown.sutta_ref}>{collectionLabel(shown.book,language,books)} · <bdi>{shown.sutta_ref}</bdi> · {tx('verified')}</span>
           {typeof sourceVersion==='string'&&/^[a-f\d]{40}$/.test(sourceVersion)&&<small className="subtle">{tx('sourceVersion')}: <code title={sourceVersion}>{sourceVersion.slice(0,12)}</code></small>}
         </div>
         <ReceiptBody edge={shown} anchor={data.anchors.get(shown.sutta_ref)} {...{language,loader,record}} manifest={data.manifest}/>
         <EditorialNote edge={shown} language={language}/>
       </>}

     </section>
     {journey&&<section className="journey-panel">
       <FlyPath steps={journey.steps} kind="journey" enabled={inspecting} activeIndex={journey.activeIndex} onStep={journey.onStep} {...{data,loader,language,flyFocus}}/>
       <ReadingTimeline title={journey.title} description={journey.description} steps={journey.steps} activeIndex={journey.activeIndex}
         onStep={journey.onStep} language={language}/>
       <div className="journey-actions"><button type="button" onClick={journey.onClose}>{tx('closeJourney')}</button></div>
     </section>}
     {node&&!isCanonical&&memberships>=2&&<section className="comparison-panel">
       <CrossTextComparison key={node.id} focus={node} data={data} language={language} onRequestBook={fetchPart} onSelectReceipt={onSelectReceipt}/>
     </section>}
     <PathPanel controls={pathControls} language={language} focusRef={pathFocus} {...{data,loader,flyFocus,inspecting}}/>
   </div>
 </aside>;
}
