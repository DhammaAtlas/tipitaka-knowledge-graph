import CrossTextComparison from './cross-text.jsx';
import {parseUrlState,serializeUrlState} from './url-state.mjs';
import {JOURNEYS,resolveJourney} from './journeys.mjs';
import McpDialog from './mcp-dialog.jsx';
import React,{useState,useEffect,useMemo,useRef,useCallback} from 'react';
import {createRoot} from 'react-dom/client';
import {key,label,preferredPath,viewGraph,scopeGraph,BOOKS,isContextual,constellation} from './logic.mjs';
import '@fontsource/noto-sans-sinhala/sinhala-400.css';
import './style.css';
import Cosmos,{sacredColor} from './sacred-scene.jsx';
import {t,relationLabel,collectionLabel,localizedJourney} from './i18n.mjs';
import {ReceiptBody,EditorialNote,ReadingTimeline} from './reading.jsx';
import ConnectedConcepts from './connections.jsx';
import {expandCanonicalFocus} from './connection-model.mjs';

import {bookForReference,booksInScope,createGraphLoader} from './graph-loader.mjs';
import {renderBudget} from './render-budget.mjs';
import {searchJourney,searchKeys,searchTerms} from './search-aliases.mjs';

const reduceMotion=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const LANG={si:'sinhala',pi:'pali',en:'en'}, LANG_CODE={sinhala:'si',pali:'pi',en:'en'};
function App() {
 const [initial]=useState(()=>parseUrlState(location.search,{defer:true}));
 const [mode,setMode]=useState(initial.mode),[collection,setCollection]=useState(initial.collection);
 const [data,setData]=useState(null),[error,setError]=useState(''),[attempt,retry]=useState(0),[language,lang]=useState(LANG[initial.language]??'sinhala'),[query,search]=useState(''),[selected,select]=useState(initial.node?{kind:'node',id:initial.node}:null),[receipt,receiptId]=useState(''),[receiptOverride,setReceiptOverride]=useState(null),[a,setA]=useState(initial.from),[b,setB]=useState(initial.to),[computed,setComputed]=useState(null);
 const [journeyId,chooseJourney]=useState(initial.journey??''),[shareStatus,setShareStatus]=useState('');
 const loader=useMemo(()=>createGraphLoader(),[attempt]);
 const books=data?.books??BOOKS;
 const journeys=data?.manifest?.journeys??JOURNEYS;
 const [loadingParts,setLoadingParts]=useState(0),[partError,setPartError]=useState(null);
 const requestEpoch=useRef(0);
 const fetchPart=useCallback(async(selection,byCollection=true)=>{
   setLoadingParts(n=>n+1);
   setPartError(null);
   try{
     const graph=await(byCollection?loader.loadShard(selection):loader.loadScope(selection));
     // Include all shards that finished concurrently, not a stale request snapshot.
     const latest=loader.snapshot()??graph;
     setData(latest);return latest;
   }catch(error){
     setPartError({selection,byCollection,mismatch:error.name==='ManifestMismatch'});return null;
   }finally{setLoadingParts(n=>Math.max(0,n-1));}
 },[loader]);
 const [journeyStep,setJourneyStep]=useState(-1);
 const [showAllLabels,setShowAllLabels]=useState(false);
 const [inspecting,setInspecting]=useState(Boolean(initial.node||initial.journey||initial.from&&initial.to));
 const [fontSize,setFontSize]=useState(()=>{try{const state=localStorage.getItem('tipitaka-reading-size');return ['small','normal','large'].includes(state)?state:'normal';}catch{return 'normal';}});
 const inspectorButton=useRef(null),inspectorScroll=useRef(null),closeButton=useRef(null),pathFocus=useRef(null);
 const l=(name,values)=>t(language,name,values);
 useEffect(()=>{try{localStorage.setItem('tipitaka-reading-size',fontSize);}catch{}},[fontSize]);
 useEffect(()=>{document.documentElement.lang=language==='en'?'en':'si';document.title=l('siteTitle');},[language]);
 const openInspector=(focus=false)=>{
   setInspecting(true);
   if(focus)requestAnimationFrame(()=>closeButton.current?.focus({preventScroll:true}));
 };
 const closeInspector=(restore=true)=>{
   setInspecting(false);
   if(restore)requestAnimationFrame(()=>inspectorButton.current?.focus({preventScroll:true}));
 };
 const showReceipt=()=>requestAnimationFrame(()=>drawer.current?.scrollIntoView({behavior:reduceMotion()?'instant':'smooth',block:'nearest'}));
 const searchInput=useRef(null), drawer=useRef(null), initialApplied=useRef(false), shareInput=useRef(null);
 const clearSelection=()=>{select(null);receiptId('');setReceiptOverride(null);setJourneyStep(-1);};
 const pick=(kind,id)=>{
   requestEpoch.current++;
   chooseJourney('');setJourneyStep(-1);
   if(kind==='node'){
     const structuralBook=bookForReference(id,books);
     if(collection==='all'&&structuralBook&&!visible?.nodes.has(id))setCollection(structuralBook);
     setComputed(null);setA('');setB('');
     if(data&&!visible?.nodes.has(id))setMode(isContextual(data.nodes.get(id))&&viewGraph(scoped,'concept',true).nodes.has(id)?'contextual':'full');
   }
   select({kind,id});receiptId('');setReceiptOverride(null);
   openInspector();showReceipt();
 };
 useEffect(()=>{
   const listener=e=>{
     if(e.defaultPrevented||document.querySelector('dialog[open]'))return;
     const typing=e.target instanceof HTMLElement&&(e.target.matches('input,textarea,select')||e.target.isContentEditable);
     if(e.key==='/'&&!typing&&!e.ctrlKey&&!e.metaKey&&!e.altKey){e.preventDefault();setInspecting(true);requestAnimationFrame(()=>searchInput.current?.focus());}
     if(e.key==='Escape'){
       if(e.target===searchInput.current&&searchInput.current.value){search('');return;}
       requestEpoch.current++;closeInspector();clearSelection();chooseJourney('');setComputed(null);setA('');setB('');
     }
   };
   window.addEventListener('keydown',listener);
   return()=>window.removeEventListener('keydown',listener);
 },[]);
 useEffect(()=>{
   if(!data)return;
   const params=serializeUrlState({node:selected?.kind==='node'?selected.id:'',from:a,to:b,mode,collection,language:LANG_CODE[language],journey:journeyId},{manifest:data.manifest});
   const next=location.pathname+(params?'?'+params:'')+location.hash;
   if(next!==location.pathname+location.search+location.hash){history.replaceState(history.state,'',next);setShareStatus('');}
 },[selected,a,b,mode,collection,language,journeyId,data?.manifest,Boolean(data)]);
 const copyLink=async()=>{
   setShareStatus('');
   try { if(!navigator.clipboard?.writeText)throw Error(); await navigator.clipboard.writeText(location.href);setShareStatus('Link copied');}
   catch{setShareStatus('Copy this link');requestAnimationFrame(()=>{shareInput.current?.focus();shareInput.current?.select();});}
 };
 useEffect(()=>{
   let active=true;
   setError('');
   loader.loadCore().then(graph=>{if(active)setData(graph);}).catch(error=>{if(active)setError(error.name==='ManifestMismatch'?'mismatch':'unavailable');});
   return()=>{active=false;};
 },[loader]);
 useEffect(()=>{
   if(!data||mode!=='full'||booksInScope(collection,books).every(book=>data.loadedBooks.has(book)))return;
   fetchPart(collection,false);
 },[Boolean(data),mode,collection,fetchPart]);
 const scoped=useMemo(()=>data?scopeGraph(data,collection):null,[data,collection]);
 const baseVisible=useMemo(()=>scoped?constellation(scoped,mode):null,[scoped,mode]);
 const nodes=useMemo(()=>scoped?[...scoped.nodes.values()]:[],[scoped]);
 const options=useMemo(()=>nodes.filter(n=>n.type==='Concept').sort((a,b)=>label(a,language).localeCompare(label(b,language))),[nodes,language]);
 const matches=useMemo(()=>{
   const terms=searchTerms(query);if(!terms.length)return [];
   return nodes.map(n=>{
     const labels=searchKeys(n);
     return {n,rank:terms.some(q=>labels.includes(q))?0:terms.some(q=>labels.some(x=>x.startsWith(q)))?1:terms.some(q=>labels.some(x=>x.includes(q)))?2:3};
   }).filter(x=>x.rank<3).sort((a,b)=>a.rank-b.rank||Number(isContextual(a.n))-Number(isContextual(b.n))||a.n.id.localeCompare(b.n.id)).map(x=>x.n);
 },[query,nodes]);
 const queryRef=key(query).replace(/^([a-z][a-z0-9_-]*)\s+(?=\d)/,'$1');
 const requestedBook=bookForReference(queryRef,books);
 const matchedJourney=searchJourney(query,journeys);
 const openReference=requestedBook&&(collection==='all'||collection===requestedBook)&&!scoped?.nodes.has(queryRef)?async()=>{
   const generation=++requestEpoch.current;
   const graph=await fetchPart(requestedBook);
   if(generation!==requestEpoch.current||!graph?.nodes.has(queryRef))return;
   setCollection(requestedBook);setMode('full');select({kind:'node',id:queryRef});receiptId('');setReceiptOverride(null);showReceipt();
 }:null;
 const node=selected?.kind==='node'&&scoped?.nodes.get(selected.id);
 const edge=selected?.kind==='edge'&&scoped?.edges.find(e=>e.id===selected.id);
 const citations=node?[...new Map((scoped.links.get(node.id)||[]).map(e=>[e.sutta_ref,e])).values()].sort((a,b)=>a.sutta_ref.localeCompare(b.sutta_ref,'en',{numeric:true})):edge?[edge]:[];
 const shown=receiptOverride??citations.find(e=>e.sutta_ref===receipt)??citations[0]??(computed?.path?.edges?.length?scoped?.edges.find(e=>e.id===computed.path.edges[0]):null);
 const journey=useMemo(()=>data&&journeyId?resolveJourney(data,journeyId):null,[data,journeyId]);
 const journeyEdgeIds=useMemo(()=>journey?.steps.filter(s=>s.available&&s.edge).map(s=>s.edge.id)??[],[journey]);
 const followConnection=(neighborId,relationship)=>{
   if(relationship?.status!=='verified'||!scoped?.nodes.has(neighborId))return;
   pick('node',neighborId);
   receiptId(relationship.sutta_ref);setReceiptOverride(relationship);
 };
 const path=computed?.path;
 const visible=useMemo(()=>{
   if(!baseVisible||!scoped)return baseVisible;
   if(mode==='full')return renderBudget(baseVisible,{keep:[...(path?.nodes??[]),...(selected?.kind==='node'?[selected.id]:[])],keepEdges:[...(path?.edges??[]),...(selected?.kind==='edge'?[selected.id]:[])]});
   if(mode!=='canonical')return baseVisible;
   const focusIds=path?.nodes?[...path.nodes]:[];
   if(selected?.kind==='node')focusIds.push(selected.id);
   if(selected?.kind==='edge'&&edge)focusIds.push(edge.source_id,edge.target_id);
   if(journeyId)for(const step of journey?.steps??[]){
     if(step.available&&step.edge)focusIds.push(step.edge.source_id,step.edge.target_id);
   }
   return expandCanonicalFocus(baseVisible,scoped,{showAll:showAllLabels,focusIds});
 },[mode,baseVisible,scoped,selected,edge,path,journeyId,journey,showAllLabels]);
 const selectMode=next=>{
   requestEpoch.current++;
   if(path&&(next!=='full'&&!path.semanticOnly || next==='canonical'&&path.nodes.some(id=>isContextual(scoped.nodes.get(id))))){setComputed(null);setA('');setB('');}
   setMode(next);
 };
 const activateRoute=result=>{
   if(result){
     if(!result.semanticOnly)setMode('full');
     else if(mode!=='full'&&result.nodes.some(id=>isContextual(scoped.nodes.get(id))))setMode('contextual');
   }
   setComputed({path:result});
 };
 const routeFor=async(from,to,scope,graph)=>{
   const request=++requestEpoch.current;
   const current=scopeGraph(graph,scope);
   const semantic=preferredPath(current,from,to);
   if(semantic?.semanticOnly||booksInScope(scope,graph.books).every(book=>graph.loadedBooks.has(book))){
     activateRoute(semantic);return;
   }
   setMode('full');
   const filled=await fetchPart(scope,false);
   if(filled&&request===requestEpoch.current)activateRoute(preferredPath(scopeGraph(filled,scope),from,to));
 };
 const showPath=()=>{
   chooseJourney('');setJourneyStep(-1);openInspector();
   routeFor(a,b,collection,data);
   requestAnimationFrame(()=>pathFocus.current?.scrollIntoView({behavior:reduceMotion()?'instant':'smooth',block:'nearest'}));
 };
 useEffect(()=>{
   if(!scoped||initialApplied.current)return;
   initialApplied.current=true;
   if(initial.collection!=='all'&&!Object.hasOwn(books,initial.collection))setCollection('all');
   if(initial.journey&&!journeys.some(j=>j.id===initial.journey))chooseJourney('');
   if(initial.node){
     const refBook=bookForReference(initial.node,books);
     const alignReference=Boolean(refBook&&(initial.collection==='all'||initial.collection===refBook));
     const findInitial=graph=>{
       if(!graph?.nodes.has(initial.node)){select(null);return;}
       const chosen=graph.nodes.get(initial.node);
       if(alignReference){
         setCollection(refBook);setMode('full');
       }else if(!visible.nodes.has(initial.node)&&isContextual(chosen))setMode('contextual');
     };
     if(alignReference&&!scoped.nodes.has(initial.node)){
       setCollection(refBook);setMode('full');
     }else findInitial(scoped);
   }
   if(initial.from&&initial.to&&scoped.nodes.get(initial.from)?.type==='Concept'&&scoped.nodes.get(initial.to)?.type==='Concept')
     routeFor(initial.from,initial.to,Object.hasOwn(books,initial.collection)?initial.collection:'all',data);
   else {if(!scoped.nodes.has(initial.from))setA('');if(!scoped.nodes.has(initial.to))setB('');}
 },[scoped]);
 const openJourneyStep=(step,index,scroll=true)=>{
   if(!step.available||!step.edge)return;
   requestEpoch.current++;
   const e=step.edge;
   if(collection!=='all'&&collection!==e.book)setCollection('all');
   if(mode==='canonical'&&[e.source_id,e.target_id].some(id=>isContextual(data.nodes.get(id))))setMode('contextual');
   setComputed(null);setA('');setB('');setJourneyStep(index);
   if(scroll){select({kind:'edge',id:e.id});receiptId('');setReceiptOverride(null);openInspector();}
   else {select({kind:'edge',id:e.id});receiptId('');setReceiptOverride(null);}
 };
 const launchJourney=id=>{
   chooseJourney(id);clearSelection();setComputed(null);setA('');setB('');
   const chosen=resolveJourney(data,id);
   const first=chosen?.steps.findIndex(step=>step.available)??-1;
   if(first>=0)openJourneyStep(chosen.steps[first],first);
 };
 useEffect(()=>{
   if(!journey||journeyStep>=0||!initial.journey||journeyId!==initial.journey||initial.node||(initial.from&&initial.to))return;
   const first=journey.steps.findIndex(step=>step.available);
   if(first>=0)openJourneyStep(journey.steps[first],first,false);
 },[data]);
 const summary=Object.keys(books).filter(book=>collection==='all'||book===collection).map(book=>{
   const counts=data?.collectionCounts?.[book];
   return {book,count:book==='dhp'?counts?.receipts??null:counts?.suttas??null,rows:counts?.receipts??null};
 });
 const setScope=value=>{requestEpoch.current++;setCollection(value);clearSelection();setComputed(null);setA('');setB('');};
 const totalEdges=collection==='all'?data?.corpusCounts?.edges:data?.collectionCounts?.[collection]?.edges;
 const unloadedFocusBooks=node?[...data.entityAttestations.get(node.id)?.keys()??[]].filter(book=>!data.loadedBooks.has(book)&&(collection==='all'||collection===book)):[];
 const entities=nodes.filter(n=>(n.type==='Concept'||n.type==='Person')&&!isContextual(n)).length;
 const phraseCount=nodes.filter(isContextual).length;
 const displayJourney=journey?localizedJourney(journey,language):null;
 const routeSteps=path?.edges.map((id,index)=>{
   const link=scoped.edges.find(x=>x.id===id);
   const reverse=link.source_id!==path.nodes[index];
   return {id,edge:link,reverse,available:true,anchor:data.anchors.get(link.sutta_ref),manifest:data.manifest,record:data.records.get(link.sutta_ref),title:label(data.nodes.get(path.nodes[index]),language)+(reverse?' ← ':' → ')+label(data.nodes.get(path.nodes[index+1]),language)};
 })??[];
 const journeySteps=journey?.steps.map((step,index)=>({...step,id:index,title:displayJourney?.steps?.[index]?.title??step.title,anchor:step.receipt?.anchor,edge:step.edge,manifest:data.manifest,record:data.records.get(step.sutta_ref),reverse:false}))??[];
 const readingSizeControls=()=>[['small','A−','sizeSmall'],['normal','A','sizeNormal'],['large','A+','sizeLarge']].map(([id,value,title])=><button type="button" key={id} onClick={()=>setFontSize(id)} aria-pressed={fontSize===id} aria-label={l(title)} title={l(title)}>{value}</button>);
 const legend=[['#E5B567',Object.keys(books).length===3?'threeTexts':'crossTextBridge'],['#5EEAD4','canonical'],['#F59E0B','nodeVagga'],...((mode!=='canonical'&&phraseCount)||[...(visible?.nodes.values()??[])].some(isContextual)?[['#AD9BBF','contextual']]:[])];
 return <div className="sacred" data-label-language={language} data-view-mode={mode} data-inspecting={inspecting}>
  <main className="cosmos-floor" aria-label={l('graphRegion')}>
   {error?<div className="scene-state glass" role="alert"><h2>{l(error==='mismatch'?'dataMismatch':'loadError')}</h2><button type="button" onClick={()=>error==='mismatch'?location.reload():retry(n=>n+1)}>{l(error==='mismatch'?'reloadData':'retry')}</button></div>:
    !data?<div className="scene-state glass" role="status">{l('loading')}</div>:
    visible.nodes.size?<Cosmos data={visible} pick={pick} path={path} selected={selected} language={language} mode={mode} inspecting={inspecting} showAllLabels={showAllLabels} onShowAllLabels={setShowAllLabels} journeyEdgeIds={journeyEdgeIds} onInspect={()=>openInspector(true)}/>:<div className="scene-state glass" role="status">{l('noVisibleNodes')}</div>}
  </main>
  <header className="masthead glass">
   <div className="site-id"><span className="eyebrow">{l('siteKicker')}</span><h1>{l('siteTitle')}</h1></div>
   <div className="view-controls" aria-label={l('graphView')}>
    <div className="view-tabs" role="group" aria-label={l('graphView')}>
     {[['canonical','modeCanonical'],['contextual','modeContextual'],['full','modeFull']].map(([id,title])=><button type="button" key={id} aria-pressed={mode===id} onClick={()=>selectMode(id)}>{l(title)}</button>)}
    </div>
    <label className="collection-filter"><span className="sr-only">{l('collection')}</span><select value={collection} onChange={e=>setScope(e.target.value)}><option value="all">{l('allCollections')}</option>{Object.keys(books).map(book=><option key={book} value={book}>{collectionLabel(book,language,books)}</option>)}</select></label>
   </div>
   <div className="header-controls">
    <label><span className="sr-only">{l('labels')}</span><select value={language} onChange={e=>lang(e.target.value)}><option value="sinhala">{l('languageSinhala')}</option><option value="pali">{l('languagePali')}</option><option value="en">{l('languageEnglish')}</option></select></label>
    <McpDialog language={language}/>
    <button className="icon-button" type="button" onClick={copyLink} aria-label={l('share')} title={l('share')}>↗</button>
    <button className="icon-button inspector-toggle" type="button" ref={inspectorButton} aria-label={l(inspecting?'closeInspector':'openInspector')} aria-expanded={inspecting} aria-controls="graph-inspector" onClick={()=>inspecting?closeInspector(false):openInspector(true)} title={l('inspector')}>☰</button>
    <span className="share-status" role="status">{shareStatus==='Link copied'?l('copied'):''}</span>{shareStatus==='Copy this link'&&<input ref={shareInput} readOnly value={location.href} aria-label={l('copyFailed')}/>}
   </div>
  </header>
  {data&&<>
   {(loadingParts>0||partError)&&<div className="scene-state glass" role={partError?'alert':'status'} style={{zIndex:4}}>{partError?<><p>{l(partError.mismatch?'dataMismatch':'collectionLoadError')}</p><button type="button" onClick={()=>partError.mismatch?location.reload():fetchPart(partError.selection,partError.byCollection)}>{l(partError.mismatch?'reloadData':'retry')}</button></>:l('loadingCollection')}</div>}
   <section className="legend glass" aria-label={l('worldStats')}>
    <div className="legend-keys">{legend.map(([clr,name])=><span key={name}><i style={{background:clr}}/>{l(name)}</span>)}</div>
    <details className="inventory"><summary>{l('visibleCounts',{nodes:visible.nodes.size,links:visible.edges.length})}</summary>
     <div className="stats" aria-label={l('worldStats')}>{summary.map(({book,count,rows})=><span key={book}>{collectionLabel(book,language,books)} · {l(book==='dhp'?'verse':'sutta')} <strong>{count??'—'}</strong>{book!=='dhp'&&<> · {l('segments')} <strong>{rows??'—'}</strong></>}</span>)}<span>{l('verifiedLinks',{count:totalEdges??scoped.edges.length})}</span><span>{l('canonical')} <strong>{entities}</strong></span><span>{l('contextual')} <strong>{phraseCount}</strong></span></div>
    </details>
    {visible.renderLimited&&<p className="subtle">{l('renderLimit')}</p>}
   </section>
   <nav className="journey-bar glass" aria-label={l('journeys')}>
    <span>{l('journeys')}</span>
    <div>{journeys.map(j=><button type="button" key={j.id} aria-pressed={journeyId===j.id} onClick={()=>launchJourney(j.id)}>{localizedJourney(j,language).title}</button>)}</div>
   </nav>
  </>}
  {data&&<div className="reading-dock glass reading-size" aria-label={l('readingSize')} role="group">{readingSizeControls()}</div>}
  {data&&<aside id="graph-inspector" className="inspector glass" data-reading-size={fontSize} aria-label={l('inspector')} aria-hidden={!inspecting} inert={!inspecting}>
   <header className="inspector-head"><h2>{l('inspector')}</h2><button className="icon-button" ref={closeButton} type="button" onClick={()=>closeInspector()} aria-label={l('closeInspector')} title={l('closeInspector')}>×</button></header>
   <div className="inspector-scroll" ref={inspectorScroll}>
    <section className="inspector-search">
     <h3>{l('searchHeading')} <kbd>/</kbd></h3>
     <label className="sr-only" htmlFor="node-search">{l('searchLabel')}</label><input id="node-search" ref={searchInput} type="search" value={query} onChange={e=>search(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&(matches.length||openReference||matchedJourney)){e.preventDefault();if(openReference)openReference();else if(matchedJourney)launchJourney(matchedJourney.id);else pick('node',matches[0].id);}}} placeholder={l('searchPlaceholder')}/>
     {query.trim()&&<>{matchedJourney&&<button type="button" onClick={()=>launchJourney(matchedJourney.id)}>{l('openJourneySearch',{title:localizedJourney(matchedJourney,language).title})}</button>}{openReference&&<button type="button" onClick={openReference}>{l('openPassageRef',{ref:queryRef})}</button>}<p role="status" className="subtle">{l('searchResults')} · {matches.length}{matches.length>30?' · '+l('moreSearchResults',{count:30}):''}</p><ul className="results">{matches.slice(0,30).map(n=><li key={n.id}><button type="button" onClick={()=>pick('node',n.id)}><i style={{background:sacredColor(n,data)}}/>{label(n,language)} <span className="subtle">{l(isContextual(n)?'contextualBadge':'node'+n.type)}</span></button></li>)}</ul></>}
     {language==='pali'&&<p className="subtle">{l('paliLabelsNote')}</p>}
    </section>
    <section ref={drawer} aria-live="polite" className="receipt receipt-drawer" tabIndex={0} aria-label={l('citationReceipt')}>
     <h3>{l('citationReceipt')}</h3>
     {node&&<><h4>{label(node,language)}</h4>{isContextual(node)&&<p className="subtle">{l('contextualNote')}</p>}{node.description&&language==='en'&&<p className="subtle">{node.description}</p>}</>}
     {edge&&<h4>{label(data.nodes.get(edge.source_id),language)} → {relationLabel(edge.relation_type,language)} → {label(data.nodes.get(edge.target_id),language)}</h4>}
     {!shown?<p className="subtle">{l(selected?'noReceipt':'selectReceipt')}</p>:<>
      {citations.length>1&&<label>{l('verifiedSource')}<select value={shown.sutta_ref} onChange={e=>{setReceiptOverride(null);receiptId(e.target.value);}}>{receiptOverride&&!citations.some(e=>e.sutta_ref===shown.sutta_ref)&&<option value={shown.sutta_ref}>{shown.sutta_ref} · {l('sourceCrossText')}</option>}{citations.map(x=><option value={x.sutta_ref} key={x.sutta_ref}>{x.sutta_ref}</option>)}</select></label>}
      <span className="tag">{collectionLabel(shown.book,language,books)} · {shown.sutta_ref} · {l('verified')}</span>
      <EditorialNote edge={shown} language={language}/><ReceiptBody edge={shown} anchor={data.anchors.get(shown.sutta_ref)} language={language} loader={loader} manifest={data.manifest} record={data.records.get(shown.sutta_ref)}/>
     </>}
     {unloadedFocusBooks.length>0&&<div className="reader-originals">{unloadedFocusBooks.map(book=><button type="button" key={book} onClick={()=>fetchPart(book)}>{l('loadPassages',{book:collectionLabel(book,language,books)})}</button>)}</div>}
    </section>
    {displayJourney&&<section className="journey-panel">
     <ReadingTimeline title={displayJourney.title} description={displayJourney.description} steps={journeySteps} activeIndex={journeyStep} onStep={index=>openJourneyStep(journey.steps[index],index,false)} language={language}/>
     <div className="journey-actions">{journey.steps.some((step,i)=>i>journeyStep&&step.available)&&<button type="button" onClick={()=>{const next=journey.steps.findIndex((step,i)=>i>journeyStep&&step.available);openJourneyStep(journey.steps[next],next,false);}}>{l('nextStep')}</button>}<button type="button" onClick={()=>{chooseJourney('');clearSelection();}}>{l('closeJourney')}</button></div>
    </section>}
    {node&&<ConnectedConcepts graph={scoped} focus={node.id} language={language} openConnection={followConnection}/>}
    {node&&(data.memberships.get(node.id)?.size??0)>=2&&<section className="comparison-panel"><CrossTextComparison key={node.id} focus={node} data={data} language={language} onRequestBook={fetchPart} onSelectReceipt={(ref,e)=>{receiptId(ref);setReceiptOverride(e&&e.sutta_ref===ref?e:null);showReceipt();}}/></section>}

    <section ref={pathFocus}>
     <h3>{l('suttaPathHeading')}</h3><p className="subtle">{l('suttaPathDescription')}</p>
     <div className="pair">{[[a,setA,'pathFrom'],[b,setB,'pathTo']].map(([value,set,name])=><label key={name}>{l(name)}<select value={value} onChange={e=>{set(e.target.value);setComputed(null);}}><option value="">{l('chooseConcept')}</option>{options.map(n=><option value={n.id} key={n.id}>{label(n,language)}</option>)}</select></label>)}</div>
     <button type="button" className="primary" disabled={!a||!b} onClick={()=>{chooseJourney('');clearSelection();showPath();}}>{l('findPath')}</button>{computed&&<button type="button" onClick={()=>{setComputed(null);setA('');setB('');}}>{l('clearPath')}</button>}
     <div aria-live="polite">{computed&&(path?<ReadingTimeline title={l(path.semanticOnly?'semanticRoute':'structuralRoute')} description={l('pathHops',{count:path.edges.length})} steps={routeSteps} activeIndex={Math.max(0,routeSteps.findIndex(step=>step.id===selected?.id))} onStep={index=>{const step=routeSteps[index];if(step?.edge){select({kind:'edge',id:step.id});receiptId('');setReceiptOverride(null);}}} language={language}/>:<p>{l('noPath')}</p>)}</div>
    </section>
   </div>
  </aside>}
 </div>;
}

createRoot(document.getElementById('root')).render(<App/>);
