import {discoveryCopy} from './discovery-copy.mjs';
import {nikayaInventory,nikayaLabelKey,RELATION_FAMILIES,filterRelationView} from './filter-model.mjs';
import {canonicalGroups,canonicalName,bookScope,canonicalId} from './canonical-books.mjs';
import {galaxyOverview,displayedGalaxyLinks} from './galaxy-model.mjs';
import {parseUrlState,serializeUrlState} from './url-state.mjs';
import {JOURNEYS,resolveJourney} from './journeys.mjs';
import McpDialog from './mcp-dialog.jsx';
import React,{useState,useEffect,useMemo,useRef,useCallback,useLayoutEffect} from 'react';
import {label,preferredPath,scopeGraph,BOOKS,isContextual,constellation} from './logic.mjs';
import '@fontsource/noto-sans-sinhala/sinhala-400.css';
import './style.css';
import './heritage.css';
import Cosmos from './sacred-scene.jsx';
import {t,collectionLabel,localizedJourney} from './i18n.mjs';
import {expandCanonicalFocus} from './connection-model.mjs';
import {renderBudget} from './render-budget.mjs';

import {createDwellPrefetch} from './interaction-cache.mjs';
import {bookForReference,booksInScope,createGraphLoader} from './graph-loader.mjs';
import {initialLanguage,persistLanguage} from './locale-preference.mjs';
import InspectorPanel from './inspector.jsx';
import {receiptRequestTransition,receiptEvidence} from './inspector-model.mjs';
import CommandPalette from './command-palette.jsx';
import {commandOptions,createCommandIndex,createTitleSearchScheduler,commandCopy} from './command-search.mjs';
import {TOPICS,applyTopic,includeVerifiedFocus,withLocalVerses,verseBooks,autoConceptOverviewBooks,isVerse} from './view-lenses.mjs';

const reduceMotion=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const LANG_CODE={sinhala:'si',pali:'pi',en:'en'};
const validTopic=topic=>TOPICS.some(x=>x[0]===topic)?topic:'all';
const number=n=>Number.isFinite(n)?n.toLocaleString('en-GB'):n;
export default function App() {
 const [initial]=useState(()=>parseUrlState(location.search,{defer:true}));
 const [mode,setMode]=useState(initial.mode),[collection,setCollection]=useState(initial.collection);
 const portalScope=mode==='galaxy'&&collection!=='all'&&Boolean(collection);const portalReturn=useRef(null);
 const [relationFamily,setRelationFamily]=useState(()=>{const value=new URLSearchParams(location.search).get('relation');return RELATION_FAMILIES.some(([id])=>id===value)?value:'all';});
 const [topic,setTopic]=useState(()=>validTopic(new URLSearchParams(location.search).get('topic')));
 const [initialVerses]=useState(()=>new URLSearchParams(location.search).get('verses'));
 const [lazyTitles,setLazyTitles]=useState(null),[titleBusy,setTitleBusy]=useState(false),[titleError,setTitleError]=useState('');
 const [commandOpen,setCommandOpen]=useState(false),[commandBusy,setCommandBusy]=useState(false),[commandError,setCommandError]=useState('');
 const [verseLocal,setVerseLocal]=useState({enabled:false,book:''});
 const [selectedGalaxy,setSelectedGalaxy]=useState(''),[selectedAttestation,setSelectedAttestation]=useState(null);
 const [data,setData]=useState(null),[error,setError]=useState(''),[attempt,retry]=useState(0),[language,lang]=useState(()=>initialLanguage(location.search)),[query,search]=useState(''),[selected,select]=useState(initial.node?{kind:'node',id:initial.node}:null),[receipt,receiptId]=useState(''),[receiptOverride,setReceiptOverride]=useState(null),[a,setA]=useState(initial.from),[b,setB]=useState(initial.to),[computed,setComputed]=useState(null);
 const [journeyId,chooseJourney]=useState(initial.journey??''),[shareStatus,setShareStatus]=useState('');
 const loader=useMemo(()=>createGraphLoader(),[attempt]);
 const titleCache=useMemo(()=>new Map(),[loader]),titlePending=useMemo(()=>new Map(),[loader]);
 const titleSearchLive=useRef(null),titleContext=useRef(null);
 const titleScheduler=useMemo(()=>createTitleSearchScheduler((scope)=>titleSearchLive.current?.(scope)),[loader]);
 const commandIndexer=useMemo(()=>createCommandIndex(),[loader]);
 titleContext.current={open:commandOpen,scope:collection,loader};
 useEffect(()=>()=>titleScheduler.cancel(),[titleScheduler]);
 const books=data?.books??BOOKS;
 const groups=useMemo(()=>canonicalGroups(books),[books]);
 const [filtersOpen,setFiltersOpen]=useState(false),[menuOpen,setMenuOpen]=useState(false);
 const menuButton=useRef(null),menuPanel=useRef(null),menuClose=useRef(null);
 const toggleMenu=(next,restore=true)=>{setMenuOpen(next);if(next){setFiltersOpen(false);requestAnimationFrame(()=>menuClose.current?.focus({preventScroll:true}));}else if(restore)requestAnimationFrame(()=>menuButton.current?.focus({preventScroll:true}));};
 const filterButton=useRef(null),filterPanel=useRef(null),filterClose=useRef(null);
 const toggleFilters=(next,restore=true)=>{
   setFiltersOpen(next);if(next)setMenuOpen(false);
   if(next)requestAnimationFrame(()=>filterClose.current?.focus({preventScroll:true}));
   else if(restore)requestAnimationFrame(()=>filterButton.current?.focus({preventScroll:true}));
 };

 const inventory=useMemo(()=>nikayaInventory(books,data?.collectionCounts),[books,data?.collectionCounts]);
 const scopeIds=useMemo(()=>booksInScope(collection,books),[collection,books]);
 const journeys=data?.manifest?.journeys??JOURNEYS;
 const [loadingParts,setLoadingParts]=useState(0),[partError,setPartError]=useState(null);
 const requestEpoch=useRef(0),receiptRequestToken=useRef(0),activeReceiptRequests=useRef(new Map());
 const [receiptRequests,setReceiptRequests]=useState(()=>new Map());
 const clickStarted=useRef(null),prefetchLive=useRef(null),selectionMetrics=useRef(null);
 const [pendingSelection,setPendingSelection]=useState(null);
 prefetchLive.current=(kind,id)=>{
   if(!data)return;
   const pack=kind==='edge'?data.edges.find(e=>e.id===id)?.book:bookForReference(id,books);
   if(pack)return loader.prefetch(pack,'shard');
   const candidates=kind==='node'&&id.startsWith('galaxy:')?groups.find(g=>g.id===id.slice(7))?.packs.map(p=>[p,1]):[...data.entityAttestations.get(id)??[]];
   const best=(candidates??[]).filter(([p])=>scopeIds.includes(p)).sort((a,b)=>b[1]-a[1])[0]?.[0];
   if(best)return loader.prefetch(best,'title');
 };
 // Committed partitions belong to the active exploration. Explicitly loaded
 // summaries/paths remain pinned only until that exploration changes.
 const activePins=useRef({shards:new Set(),overviews:new Set()});
 const applyPins=useCallback(()=>{
   const latest=loader.setPins(activePins.current);
   if(latest)setData(latest);
 },[loader]);
 const pinParts=useCallback((kind,ids)=>{
   for(const id of ids)activePins.current[kind].add(id);
   applyPins();
 },[applyPins]);
 const resetPins=(scope=collection,nextMode=mode,extra=[],family=relationFamily)=>{
   const ids=booksInScope(scope,books);
   activePins.current={
     shards:new Set([...(nextMode==='full'?ids:[]),...extra]),
     overviews:new Set([...(scope!=='all'||nextMode!=='galaxy'||!['all','lexical'].includes(family)?ids:[]),...extra])
   };
   applyPins();
 };
 const hoverPrefetch=useMemo(()=>createDwellPrefetch((kind,id)=>prefetchLive.current?.(kind,id)),[loader]);
 useEffect(()=>()=>hoverPrefetch.cancel(),[hoverPrefetch]);
 useLayoutEffect(()=>{
   const start=clickStarted.current;if(!start)return;
   if(start.kind==='galaxy'?selectedGalaxy!==start.id:(selected?.id!==start.id||selected?.kind!==start.kind))return;
   clickStarted.current=null;
   const elapsed=performance.now()-start.at;
   const measurement={id:start.id,kind:start.kind,commitMs:elapsed};selectionMetrics.current=measurement;
   const element=document.getElementById('graph-inspector');
   if(element){delete element.dataset.selectionFrameCallbackMs;element.dataset.selectionCommitMs=elapsed.toFixed(2);element.dataset.selectionId=start.id;}
   requestAnimationFrame(()=>{if(selectionMetrics.current===measurement&&element)element.dataset.selectionFrameCallbackMs=(performance.now()-start.at).toFixed(2);});
 },[selected,selectedGalaxy]);

 const fetchPart=useCallback(async(selection,byCollection=true)=>{
   const token=++receiptRequestToken.current,epoch=requestEpoch.current;
   const requested=byCollection?[selection]:booksInScope(selection,loader.snapshot()?.books??BOOKS);
   pinParts('shards',requested);
   for(const book of requested)activeReceiptRequests.current.set(book,token);
   setReceiptRequests(prev=>receiptRequestTransition(prev,requested,token,'loading'));
   setLoadingParts(n=>n+1);
   setPartError(null);
   try{
     const graph=await(byCollection?loader.loadShard(selection):loader.loadScope(selection));
     // Include all shards that finished concurrently, not a stale request snapshot.
     const latest=loader.snapshot()??graph;
     setData(latest);setReceiptRequests(prev=>receiptRequestTransition(prev,requested,token,'ready'));return latest;
   }catch(error){
     const mismatch=error.name==='ManifestMismatch';
     setReceiptRequests(prev=>receiptRequestTransition(prev,requested,token,'error',mismatch));
     if(epoch===requestEpoch.current&&requested.some(book=>activeReceiptRequests.current.get(book)===token))setPartError({selection,byCollection,mismatch});return null;
   }finally{setLoadingParts(n=>Math.max(0,n-1));}
 },[loader,pinParts]);
 const fetchOverview=useCallback(async(selection)=>{
   const epoch=requestEpoch.current;
   const requested=Array.isArray(selection)?selection:booksInScope(selection,loader.snapshot()?.books??BOOKS);
   pinParts('overviews',requested);
   setLoadingParts(n=>n+1);setPartError(null);
   try{
     const graph=Array.isArray(selection)?await loader.loadOverviewBooks(selection):await loader.loadOverviewScope(selection);
     const latest=loader.snapshot()??graph;setData(latest);return latest;
   }catch(error){if(epoch===requestEpoch.current)setPartError({selection,overview:true,mismatch:error.name==='ManifestMismatch'});return null;}
   finally{setLoadingParts(n=>Math.max(0,n-1));}
 },[loader,pinParts]);
 useEffect(()=>{if(data&&relationFamily!=='all'&&relationFamily!=='lexical'){const missing=scopeIds.filter(book=>!loader.hasOverview(book));if(missing.length)fetchOverview(missing);}},[relationFamily,collection,Boolean(data),loader,fetchOverview]);
 const [journeyStep,setJourneyStep]=useState(-1);
 const [flyEdgeId,setFlyEdgeId]=useState(null);
 const [showAllLabels,setShowAllLabels]=useState(false);
 const [inspecting,setInspecting]=useState(Boolean(initial.node||initial.journey||initial.from&&initial.to));
 const [fontSize,setFontSize]=useState(()=>{try{const state=localStorage.getItem('tipitaka-reading-size');return ['small','normal','large'].includes(state)?state:'normal';}catch{return 'normal';}});
 const launcher=useRef(null),commandEpoch=useRef(0),inspectorButton=useRef(null),inspectorScroll=useRef(null),closeButton=useRef(null),pathFocus=useRef(null);
 const l=(name,values)=>t(language,name,values);
 useEffect(()=>{try{localStorage.setItem('tipitaka-reading-size',fontSize);}catch{}},[fontSize]);
 useEffect(()=>{document.documentElement.lang=({en:'en',sinhala:'si',pali:'pi-Sinh'})[language]??'en';document.title=l('siteTitle');},[language]);
 const chooseLanguage=value=>{persistLanguage(value);lang(value);};
 const inspectorTop=()=>requestAnimationFrame(()=>inspectorScroll.current?.scrollTo({top:0,behavior:'instant'}));
 const openInspector=(focus=false)=>{
   setInspecting(true);
   if(focus)requestAnimationFrame(()=>closeButton.current?.focus({preventScroll:true}));
 };
 const closeInspector=(restore=true)=>{
   setInspecting(false);setFlyEdgeId(null);
   if(restore)requestAnimationFrame(()=>inspectorButton.current?.focus({preventScroll:true}));
 };
 const showReceipt=()=>requestAnimationFrame(()=>drawer.current?.scrollIntoView({behavior:reduceMotion()?'instant':'smooth',block:'nearest'}));
 const drawer=useRef(null), initialApplied=useRef(false), shareInput=useRef(null);
 const clearSelection=(scope=collection,family=relationFamily,nextMode=mode)=>{resetPins(scope,nextMode,[],family);setPendingSelection(null);setSelectedGalaxy('');setSelectedAttestation(null);setFlyEdgeId(null);select(null);receiptId('');setReceiptOverride(null);setJourneyStep(-1);setVerseLocal({enabled:false,book:''});};
 const pick=(kind,id,{hydrate=true,heading=null,receiptBook=null}={})=>{
   hoverPrefetch.cancel();clickStarted.current={kind,id,at:performance.now()};
   const pendingPack=kind==='node'?bookForReference(id,books):data?.edges.find(e=>e.id===id)?.book;
   resetPins(collection,mode,[pendingPack,receiptBook].filter(Boolean));
   setPendingSelection(kind==='node'&&(!data?.nodes.has(id)||pendingPack&&!loader.hasBook(pendingPack))?{id,heading:heading??data?.nodes.get(id)}:null);
   setSelectedGalaxy('');setSelectedAttestation(null);
   requestEpoch.current++;setPartError(null);setFlyEdgeId(null);
   chooseJourney('');setJourneyStep(-1);setVerseLocal({enabled:false,book:''});
   if(kind==='node'){
     if(isContextual(data?.nodes.get(id)))setMode('contextual');
     setComputed(null);setA('');setB('');
     const chosen=data?.nodes.get(id);
     if(hydrate&&mode==='galaxy'&&chosen?.node_tier==='canonical'){
       const pack=[...data.entityAttestations.get(id)??[]].filter(([p,count])=>count>0&&scopeIds.includes(p)).sort((a,b)=>b[1]-a[1])[0]?.[0];
       if(pack){pinParts('shards',[pack]);setVerseLocal({enabled:true,book:pack});if(!loader.hasBook(pack))fetchPart(pack);}
     }
   }else{
     const e=data?.edges.find(x=>x.id===id);
     if(e&&[e.source_id,e.target_id].some(id=>isContextual(data.nodes.get(id))))setMode('contextual');
   }
   select({kind,id});receiptId('');setReceiptOverride(null);
   toggleFilters(false,false);toggleMenu(false,false);openInspector();if(kind==='node')inspectorTop();else showReceipt();
 };
 const closeCommand=()=>{commandEpoch.current++;titleScheduler.cancel();setTitleBusy(false);setTitleError('');setCommandBusy(false);setCommandOpen(false);setCommandError('');};
 const openCommand=()=>{setCommandError('');setCommandOpen(true);};
 const escapeSelection=useRef(null);
 escapeSelection.current=()=>{requestEpoch.current++;closeInspector();clearSelection();chooseJourney('');setComputed(null);setA('');setB('');};
 useEffect(()=>{
   const listener=e=>{
     if(e.defaultPrevented||document.querySelector('dialog[open]'))return;
     const typing=e.target instanceof HTMLElement&&(e.target.matches('input,textarea,select')||e.target.isContentEditable);
     const shortcut=(e.key==='/'&&!typing&&!e.ctrlKey&&!e.metaKey&&!e.altKey)||((e.metaKey||e.ctrlKey)&&!e.altKey&&e.key.toLowerCase()==='k');
     if(shortcut){e.preventDefault();setCommandError('');setCommandOpen(true);}
     if(e.key==='Escape'){
       if(filterPanel.current&&!filterPanel.current.hidden){e.preventDefault();toggleFilters(false);return;}
       if(menuPanel.current&&!menuPanel.current.hidden){e.preventDefault();toggleMenu(false);return;}
       if(portalReturn.current){e.preventDefault();portalReturn.current();return;}
       escapeSelection.current?.();
     }
   };
   window.addEventListener('keydown',listener);
   return()=>window.removeEventListener('keydown',listener);
 },[]);
 useEffect(()=>{
   if(!data)return;
   const params=new URLSearchParams(serializeUrlState({node:selected?.kind==='node'?selected.id:'',from:a,to:b,mode,collection,language:LANG_CODE[language],journey:journeyId},{manifest:data.manifest,includeLanguage:true}));
   if(new URLSearchParams(location.search).get('view')==='cosmos')params.set('view','cosmos');
   if(topic!=='all')params.set('topic',topic);
   if(relationFamily!=='all')params.set('relation',relationFamily);
   if(verseLocal.enabled&&verseLocal.book)params.set('verses',verseLocal.book);
   const next=location.pathname+(params.size?'?'+params.toString():'')+location.hash;
   if(next!==location.pathname+location.search+location.hash){history.replaceState(history.state,'',next);setShareStatus('');}
 },[selected,a,b,mode,collection,language,journeyId,data?.manifest,Boolean(data),topic,verseLocal,relationFamily]);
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
 const scoped=useMemo(()=>data?scopeGraph(data,collection):null,[data,collection]);
 const baseVisible=useMemo(()=>scoped?(mode==='galaxy'?galaxyOverview(scoped):constellation(scoped,mode)):null,[scoped,mode]);
 useEffect(()=>{if(mode==='full'&&data&&scopeIds.some(id=>!data.loadedBooks.has(id)))fetchPart(collection,false);},[mode,collection,Boolean(data),fetchPart]);
 useEffect(()=>{
   if(!data)return;
   if(mode==='full')pinParts('shards',scopeIds);
   else if(collection!=='all'||mode!=='galaxy'||!['all','lexical'].includes(relationFamily))pinParts('overviews',scopeIds);
 },[mode,collection,relationFamily,Boolean(data),scopeIds,pinParts]);
 const nodes=useMemo(()=>scoped?[...scoped.nodes.values()]:[],[scoped]);
 const options=useMemo(()=>nodes.filter(n=>n.type==='Concept').sort((a,b)=>label(a,language).localeCompare(label(b,language))),[nodes,language]);
 const cachedTitleScope=titleCache.get(collection)??titleCache.get('all');
 const titleData=lazyTitles?.loader===loader&&(lazyTitles.scope===collection||lazyTitles.scope==='all')?lazyTitles:cachedTitleScope;
 const titleCovered=useMemo(()=>new Set([...data?.loadedOverviews??[],...titleData?.packs??[]]),[data?.loadedOverviews,titleData]);
 const titleCoverage={loaded:scopeIds.filter(id=>titleCovered.has(id)).length,total:scopeIds.length};
 titleSearchLive.current=async scope=>{
   const active=()=>titleContext.current.open&&titleContext.current.loader===loader&&titleContext.current.scope===scope;
   if(!active())return;
   const cached=titleCache.get(scope)??titleCache.get('all');
   if(cached){setLazyTitles(cached);setTitleBusy(false);return;}
   setTitleBusy(true);setTitleError('');
   let pending=titlePending.get(scope);
   if(!pending){
     pending=loader.loadTitleIndex(scope).then(found=>{
       const result={loader,scope,nodes:found,packs:booksInScope(scope,books)};
       titleCache.set(scope,result);
       while(titleCache.size>4)titleCache.delete(titleCache.keys().next().value);
       return result;
     }).finally(()=>titlePending.delete(scope));
     titlePending.set(scope,pending);
   }
   try{const result=await pending;if(active())setLazyTitles(result);}
   catch(error){if(active())setTitleError(error.name==='ManifestMismatch'?'reloadData':'failed');}
   finally{if(active())setTitleBusy(false);}
 };
 useEffect(()=>{
   titleScheduler.cancel();setTitleBusy(false);setTitleError('');
   if(!commandOpen||!data)return;
   if(cachedTitleScope){setLazyTitles(cachedTitleScope);return;}
   if(titlePending.has(collection)){titleSearchLive.current?.(collection);return;}
   if(collection==='all'||query.trim().length<2||titleCoverage.loaded===titleCoverage.total)return;
   titleScheduler.schedule(collection);
   return()=>titleScheduler.cancel();
 },[loader,Boolean(data),commandOpen,collection,query,titleCoverage.loaded,titleCoverage.total,titleScheduler]);
 const requestTitleSearch=()=>{titleScheduler.cancel();setTitleError('');titleScheduler.schedule(collection,{explicit:true});};
 useEffect(()=>{
   if(!data||mode==='full'||(mode==='galaxy'&&collection==='all'))return;
   const missing=scopeIds.filter(id=>!loader.hasOverview(id));
   if(missing.length)fetchOverview(missing);
 },[mode,collection,Boolean(data),fetchOverview,loader]);
 // Scoped books can hydrate their relevant overviews. In the global Galaxy,
 // core attestations are immediate; the dossier's explicit Load Summaries
 // hydrates physical packs on request.
 useEffect(()=>{
   if(!data||selected?.kind!=='node'||mode==='full')return;
   const missing=autoConceptOverviewBooks(data,selected.id,collection,mode,book=>loader.hasOverview(book));
   if(missing.length)fetchOverview(missing);
 },[selected?.id,selected?.kind,collection,mode,Boolean(data),fetchOverview,loader]);
 // Guided journey exact receipts never require a full corpus download.
 useEffect(()=>{
   if(!data||!journeyId)return;
   const journey=journeys.find(j=>j.id===journeyId);
   const journeyBooks=journeyId==='nibbana-across-texts'?[...data.entityAttestations.get('nibbana')?.keys()??[]]:(journey?.steps??[]).map(step=>bookForReference(step.sutta_ref,books)).filter(Boolean);
   const missing=[...new Set(journeyBooks)].filter(book=>!loader.hasOverview(book));
   if(missing.length)fetchOverview(missing);
 },[journeyId,Boolean(data),loader,fetchOverview]);
 // The macro galaxy uses only the verified core attestations and manifest counts.
 // Book headings and exact semantic links hydrate on an explicit focus, scope,
 // guided journey or dossier request, never on a cold-start timer.
 const commandNodes=useMemo(()=>{
   const allowed=new Set(scopeIds);
   return [...nodes,...(titleData?.nodes??[]).filter(n=>!data?.nodes.has(n.id)&&allowed.has(bookForReference(n.id,books)))];
 },[nodes,titleData,data,scopeIds,books]);
 const commandIndex=useMemo(()=>{
   const started=performance.now(),entries=commandIndexer.update(commandNodes,books);
   return {entries,ms:performance.now()-started};
 },[commandIndexer,commandNodes,books]);
 const commandResult=useMemo(()=>{
   const started=performance.now(),groups=commandOptions({query,index:commandIndex.entries,books,counts:data?.collectionCounts,scope:collection,language,journeys});
   return {groups,ms:performance.now()-started,query};
 },[query,commandIndex,books,data?.collectionCounts,collection,language,journeys]);
 const chooseCommand=item=>{
   if(commandBusy)return;
   if(item.kind==='guide'){closeCommand();launchJourney(item.id);return;}
   if(item.kind==='book'){closeCommand();setScope(item.scope);return;}
   const selectedBook=item.book??bookForReference(item.id,books);
   if(!selectedBook&&!data?.nodes.has(item.id))return;
   // Commit selection and open the inspector before any network work.
   closeCommand();pick('node',item.id,{heading:item.node??{id:item.id}});
   if(selectedBook&&!loader.hasBook(selectedBook))fetchPart(selectedBook);
 };
 const node=selected?.kind==='node'&&scoped?.nodes.get(selected.id);
 const edge=selected?.kind==='edge'&&(scoped?.edges.find(e=>e.id===selected.id)??data?.edges.find(e=>e.id===selected.id&&scopeIds.includes(e.book)));
 useEffect(()=>{if(pendingSelection&&data?.loadedBooks.has(bookForReference(pendingSelection.id,books)))setPendingSelection(null);},[pendingSelection,data,books]);
 const citations=useMemo(()=>node?[...new Map((scoped.links.get(node.id)||[]).map(e=>[e.sutta_ref,e])).values()].sort((a,b)=>a.sutta_ref.localeCompare(b.sutta_ref,'en',{numeric:true})):edge?[edge]:[],[scoped,node,edge]);
 const shown=pendingSelection?null:(receiptOverride??citations.find(e=>e.sutta_ref===receipt)??citations[0]??(computed?.path?.edges?.length?scoped?.edges.find(e=>e.id===computed.path.edges[0]):null));
 const journey=useMemo(()=>data&&journeyId?resolveJourney(data,journeyId):null,[data,journeyId]);
 const journeyEdgeIds=useMemo(()=>journey?.steps.filter(s=>s.available&&s.edge).map(s=>s.edge.id)??[],[journey]);
 const followConnection=(neighborId,relationship)=>{
   if(relationship?.status!=='verified'||!scoped?.nodes.has(neighborId))return;
   pick('node',neighborId,{receiptBook:relationship.book});
   receiptId(relationship.sutta_ref);setReceiptOverride(relationship);
 };
 const path=computed?.path;
 const focusVerseBooks=useMemo(()=>verseBooks(scoped,node?.id,collection),[scoped,node,collection]);
 const verseBook=focusVerseBooks.includes(verseLocal.book)?verseLocal.book:focusVerseBooks[0]??'';
 const verseEnabled=verseLocal.enabled&&Boolean(verseBook)&&(mode==='contextual'||!isContextual(node));
 const verseLens={
   enabled:verseEnabled,book:verseBook,books:focusVerseBooks.map(id=>({id,label:collectionLabel(id,language,books)})),
   available:focusVerseBooks.length>0,loading:verseEnabled&&!data?.loadedBooks.has(verseBook)&&loadingParts>0,
   onToggle:next=>{
     const enabled=typeof next==='boolean'?next:!verseEnabled;
     setVerseLocal({enabled,book:verseBook});if(enabled&&verseBook&&!data?.loadedBooks.has(verseBook))fetchPart(verseBook);
   },
   onBook:book=>{
     if(!focusVerseBooks.includes(book))return;
     setVerseLocal({enabled:verseEnabled,book});if(verseEnabled&&!data?.loadedBooks.has(book))fetchPart(book);
   },
 };
 // Every fly stop already belongs to the route/guide edge set. Keep the
 // renderer's graph identity constant while stepping; changing the selected
 // receipt must not destroy the camera/scene and restart the simulation.
 const flyActive=Boolean(flyEdgeId&&(path?.edges?.includes(flyEdgeId)||journeyEdgeIds.includes(flyEdgeId)));
 const sceneSelection=useMemo(()=>flyActive?null:selectedGalaxy?{kind:'node',id:'galaxy:'+selectedGalaxy}:selected,[flyActive,selectedGalaxy,selected]),sceneEdge=flyActive?null:edge;
 // Compute the expensive scope/topic view only when topology or filters change.
 // Focus changes layer a small verified neighborhood over that stable view.
 const themedVisible=useMemo(()=>{
   if(!baseVisible||!scoped)return baseVisible;
   const clean=mode==='canonical'?expandCanonicalFocus(baseVisible,scoped,{showAll:true}):baseVisible;
   if(topic==='all')return clean;
   const themed=applyTopic(scoped,topic);
   const matchingBooks=mode==='galaxy'?new Set([...themed.nodes.keys()].flatMap(id=>[...scoped.entityAttestations.get(id)??[]].filter(([,n])=>n>0).map(([pack])=>canonicalId(books,pack)))):null;
   return mode==='galaxy'?{...clean,nodes:new Map([...clean.nodes].map(([id,n])=>[id,{...n,topicDim:n.type==='Collection'?!matchingBooks.has(id.slice(7)):!['Vagga','Sutta'].includes(n.type)&&!themed.nodes.has(id)}])),filaments:clean.filaments.map(f=>({...f,dim:!themed.nodes.has(f.source_id)})),edges:clean.edges.filter(e=>themed.nodes.has(e.source_id)&&themed.nodes.has(e.target_id))}:applyTopic(clean,topic);
 },[mode,baseVisible,scoped,topic,books]);
 const rawVisible=useMemo(()=>{
   if(!themedVisible||!scoped)return themedVisible;
   if(mode==='galaxy'&&topic==='all'&&!sceneSelection&&!sceneEdge&&!path&&!journeyEdgeIds.length&&!verseEnabled)return themedVisible;
   const focused=themedVisible;
   const nodeIds=[...(path?.nodes??[]),...(sceneSelection?.kind==='node'?[sceneSelection.id]:[])];
   if(sceneEdge)nodeIds.push(sceneEdge.source_id,sceneEdge.target_id);
   const edgeIds=[...(path?.edges??[]),...journeyEdgeIds,...(sceneEdge?[sceneEdge.id]:[])];
   const next=includeVerifiedFocus(focused,scoped,nodeIds,edgeIds,{allowContext:mode==='contextual',allowVerses:mode==='full',neighborhood:node?.id??''});
   const withVerses=verseEnabled?withLocalVerses(next,scoped,{focus:node?.id,book:verseBook}):next;
   const nodeLimit=mode==='full'?1800:mode==='galaxy'?1500:180,edgeLimit=mode==='full'?4200:720;
   if(withVerses.nodes.size<=nodeLimit&&withVerses.edges.length<=edgeLimit)return withVerses;
   const neighbors=node?.id?withVerses.edges.filter(e=>e.source_id===node.id||e.target_id===node.id).sort((a,b)=>Number(b.relation_type==='mentions')-Number(a.relation_type==='mentions')||String(a.id).localeCompare(String(b.id))).slice(0,82):[];
   const keepEdges=[...edgeIds.slice(0,112),...neighbors.map(e=>e.id)];
   return renderBudget(withVerses,{nodeLimit,edgeLimit,keep:nodeIds.slice(0,112),keepEdges});
 },[mode,themedVisible,scoped,sceneSelection,sceneEdge,path,journeyEdgeIds,topic,verseEnabled,node?.id,verseBook]);
 const visible=useMemo(()=>filterRelationView(rawVisible,relationFamily,[...(path?.edges??[]),...journeyEdgeIds,...(sceneEdge?[sceneEdge.id]:[])]),[rawVisible,relationFamily,path,journeyEdgeIds,sceneEdge]);
 const pinnedPassages=()=>[verseLocal.book,shown?.book,selected?.kind==='node'?bookForReference(selected.id,books):edge?.book,...(path?.edges??[]).map(id=>scoped?.edges.find(e=>e.id===id)?.book),...(journey?.steps??[]).map(step=>step.edge?.book)].filter(Boolean);
 const selectMode=next=>{requestEpoch.current++;resetPins(collection,next,pinnedPassages());setMode(next);};
 const activateRoute=(result,needsCollection=false,graph=data)=>{
   if(result?.nodes.some(id=>isContextual(graph.nodes.get(id))))setMode('contextual');
   setComputed({path:result,needsCollection});
 };
 const routeFor=async(from,to,scope,graph)=>{
   const request=++requestEpoch.current;
   const booksToLoad=booksInScope(scope,graph.books).filter(book=>!loader.hasOverview(book));
   if(booksToLoad.length){const filled=await fetchOverview(booksToLoad);if(!filled||request!==requestEpoch.current)return;graph=filled;}
   const current=scopeGraph(graph,scope);
   const semantic=preferredPath(current,from,to);
   if(semantic?.semanticOnly||booksInScope(scope,graph.books).every(book=>graph.loadedBooks.has(book))){
     activateRoute(semantic,false,graph);return;
   }
   if(scope==='all'){activateRoute(null,true);return;}
   const filled=await fetchPart(scope,false);
   if(filled&&request===requestEpoch.current)activateRoute(preferredPath(scopeGraph(filled,scope),from,to),false,filled);
 };
 const showPath=()=>{
   chooseJourney('');setJourneyStep(-1);openInspector();
   routeFor(a,b,collection,data);
   requestAnimationFrame(()=>pathFocus.current?.scrollIntoView({behavior:reduceMotion()?'instant':'smooth',block:'nearest'}));
 };
 useEffect(()=>{
   if(!scoped||initialApplied.current)return;
   initialApplied.current=true;
   if(initial.collection!=='all'&&!booksInScope(initial.collection,books).length)setCollection('all');
   if(initial.journey&&!journeys.some(j=>j.id===initial.journey))chooseJourney('');
   if(initial.node){
     const refBook=bookForReference(initial.node,books);
     const restoreBook=initialVerses;
     if(!scoped.nodes.has(initial.node)){
       if(refBook&&booksInScope(initial.collection,books).includes(refBook)){
         const request=++requestEpoch.current;
         setPendingSelection({id:initial.node,heading:{id:initial.node}});
         fetchPart(refBook).then(graph=>{if(request===requestEpoch.current&&graph&&!graph.nodes.has(initial.node))select(null);});
       }else select(null);
     }else {
       if(isContextual(scoped.nodes.get(initial.node)))setMode('contextual');
       if(restoreBook&&verseBooks(scoped,initial.node,collection).includes(restoreBook)){
         setVerseLocal({enabled:true,book:restoreBook});fetchPart(restoreBook);
       }
     }
   }
   if(initial.from&&initial.to&&scoped.nodes.get(initial.from)?.type==='Concept'&&scoped.nodes.get(initial.to)?.type==='Concept')
     routeFor(initial.from,initial.to,booksInScope(initial.collection,books).length?initial.collection:'all',data);
   else {if(!scoped.nodes.has(initial.from))setA('');if(!scoped.nodes.has(initial.to))setB('');}
 },[scoped]);
 const openJourneyStep=(step,index,scroll=true)=>{
   if(!step.available||!step.edge)return;
   requestEpoch.current++;
   const e=step.edge;
   if(!scopeIds.includes(e.book))setCollection('all');
   if((journey?.steps??[step]).some(s=>s.edge&&[s.edge.source_id,s.edge.target_id].some(id=>isContextual(data.nodes.get(id)))))setMode('contextual');
   setVerseLocal({enabled:false,book:''});
   setComputed(null);setA('');setB('');setJourneyStep(index);
   if(scroll){select({kind:'edge',id:e.id});receiptId('');setReceiptOverride(null);openInspector();}
   else {select({kind:'edge',id:e.id});receiptId('');setReceiptOverride(null);}
 };
 const launchJourney=id=>{
   chooseJourney(id);clearSelection();setComputed(null);setA('');setB('');
   const chosen=resolveJourney(data,id);
   const first=chosen?.steps.findIndex(step=>step.available)??-1;
   if(chosen?.steps.some(s=>s.edge&&[s.edge.source_id,s.edge.target_id].some(n=>isContextual(data.nodes.get(n)))))setMode('contextual');
   if(first>=0)openJourneyStep(chosen.steps[first],first);
 };
 useEffect(()=>{
   if(!journey||journeyStep>=0||(initial.journey===journeyId&&(initial.node||(initial.from&&initial.to))))return;
   const first=journey.steps.findIndex(step=>step.available);
   if(first>=0)openJourneyStep(journey.steps[first],first,false);
 },[data,journeyId,journeyStep]);
 const summary=groups.flatMap(group=>{
   const packs=group.packs.filter(id=>scopeIds.includes(id));
   if(!packs.length)return [];
   const counts=packs.map(id=>data?.collectionCounts?.[id]);
   const total=k=>counts.every(c=>Number.isInteger(c?.[k]))?counts.reduce((n,c)=>n+c[k],0):null;
   return [{book:group.id,title:packs.length===1&&collection!=='all'&&collection===packs[0]?collectionLabel(packs[0],language,books):canonicalName(group,language),count:total(group.id==='dhp'?'receipts':'suttas'),rows:total('receipts')}];
 });
 const setScope=(value,nextMode=mode,family=relationFamily)=>{requestEpoch.current++;setCollection(value);clearSelection(value,family,nextMode);chooseJourney('');setComputed(null);setA('');setB('');};
 const selectGalaxy=id=>{
   const group=groups.find(g=>g.id===id);if(!group)return;
   hoverPrefetch.cancel();clickStarted.current={kind:'galaxy',id,at:performance.now()};
   setScope(bookScope(id),'galaxy');setSelectedGalaxy(id);setMode('galaxy');
   toggleFilters(false,false);toggleMenu(false,false);openInspector();inspectorTop();
   const missing=group.packs.filter(pack=>!loader.hasOverview(pack));if(missing.length)fetchOverview(missing);
 };
 const selectAttestation=id=>{
   const f=visible.filaments?.find(e=>e.id===id);if(!f)return;
   const group=groups.find(g=>g.id===f.book);if(!group)return;
   setScope(bookScope(group.id));pick('node',f.source_id,{hydrate:false});setSelectedAttestation({book:group.id,concept:f.source_id,count:f.count});
   const packs=group.packs.filter(pack=>data.entityAttestations.get(f.source_id)?.get(pack)>0);
   const missing=packs.filter(pack=>!loader.hasOverview(pack));if(missing.length)fetchOverview(missing);
   // Exact lexical receipts are loaded only for one attesting pack, not the whole corpus.
   const first=packs.sort((a,b)=>(data.entityAttestations.get(f.source_id)?.get(b)??0)-(data.entityAttestations.get(f.source_id)?.get(a)??0))[0];
   if(first){setVerseLocal({enabled:true,book:first});if(!loader.hasBook(first))fetchPart(first);}
 };
 const handleZoomTier=(tier,id)=>{
   if(tier!=='micro'||mode!=='galaxy'||verseLocal.enabled&&selected?.kind==='node')return;
   const focus=selected?.kind==='node'?selected.id:id;
   if(!focus||focus.startsWith('galaxy:'))return;
   const n=data.nodes.get(focus);if(!n||!['Concept','Person'].includes(n.type))return;
   if(selected?.id!==focus)pick('node',focus);
   const packs=verseBooks(scoped,focus,collection);
   const best=packs.sort((a,b)=>(data.entityAttestations.get(focus)?.get(b)??0)-(data.entityAttestations.get(focus)?.get(a)??0))[0];
   if(best){setVerseLocal({enabled:true,book:best});if(!loader.hasBook(best))fetchPart(best);}
 };
 const galaxyGroup=groups.find(g=>g.id===selectedGalaxy);
 const galaxyDossier=galaxyGroup?{group:galaxyGroup,summary:galaxyGroup.packs.reduce((tot,pack)=>{const cnt=data?.collectionCounts?.[pack]??{};return {edges:tot.edges+(cnt.edges??0),receipts:tot.receipts+(cnt.receipts??0),suttas:tot.suttas+(cnt.suttas??0)};},{edges:0,receipts:0,suttas:0}),headings:[...scoped.nodes.values()].filter(n=>['Vagga','Sutta'].includes(n.type))}:null;
 const backToCosmos=()=>{setScope('all','galaxy');setMode('galaxy');closeInspector(false);};
 portalReturn.current=portalScope?backToCosmos:null;
 const selectHeading=id=>{const pack=bookForReference(id,books);pick('node',id);if(pack&&!loader.hasBook(pack))fetchPart(pack);};
 const resetFilters=()=>{setRelationFamily('all');setTopic('all');setMode('galaxy');setScope('all','galaxy','all');};
 const chooseRelation=family=>{setRelationFamily(family);clearSelection(collection,family);chooseJourney('');setComputed(null);setA('');setB('');};
 const openPathMenu=()=>{toggleFilters(false,false);toggleMenu(false,false);openInspector(true);requestAnimationFrame(()=>{if(pathFocus.current){pathFocus.current.open=true;pathFocus.current.scrollIntoView({block:'start'});pathFocus.current.querySelector('summary')?.focus();}});};
 const openCompareMenu=()=>{toggleFilters(false,false);toggleMenu(false,false);if(!node||node.node_tier!=='canonical'){const target=scoped.nodes.get('nibbana')??[...scoped.nodes.values()].find(n=>n.node_tier==='canonical');if(target)pick('node',target.id);else openInspector(true);}else openInspector(true);};
 const openFlyMenu=()=>{toggleMenu(false,false);openInspector(true);requestAnimationFrame(()=>{const active=document.querySelector('.fly-path[data-fly-active=true]');if(active){active.scrollIntoView({block:'start'});return;}const start=document.querySelector('.fly-path>button:not(:disabled)');if(start){start.click();start.closest('.fly-path')?.scrollIntoView({block:'start'});}else openPathMenu();});};
 const activeFilterCount=Number(topic!=='all')+Number(collection!=='all')+Number(mode!=='galaxy')+Number(relationFamily!=='all');
 const totalEdges=collection==='all'?data?.corpusCounts?.edges:scopeIds.reduce((sum,book)=>sum+(data?.collectionCounts?.[book]?.edges??0),0);
 const receiptStatus=receiptEvidence({selected,node,shown,citations,scopeBooks:scopeIds,attestations:data?.entityAttestations,
   loadedBooks:data?.loadedBooks,requests:receiptRequests,referenceBook:selected?.kind==='node'?bookForReference(selected.id,books):null,pendingSelection:Boolean(pendingSelection)});
 const entities=nodes.filter(n=>(n.type==='Concept'||n.type==='Person')&&!isContextual(n)).length;
 const phraseCount=nodes.filter(isContextual).length;
 const displayJourney=journey?localizedJourney(journey,language):null;
 const routeSteps=path?.edges.map((id,index)=>{
   const link=scoped.edges.find(x=>x.id===id);
   if(!link)return null;
   const reverse=link.source_id!==path.nodes[index];
   return {id,edge:link,reverse,available:true,anchor:data.anchors.get(link.sutta_ref),manifest:data.manifest,record:data.records.get(link.sutta_ref),title:label(data.nodes.get(path.nodes[index]),language)+(reverse?' ← ':' → ')+label(data.nodes.get(path.nodes[index+1]),language)};
 }).filter(Boolean)??[];
 const journeySteps=journey?.steps.map((step,index)=>({...step,id:index,title:displayJourney?.steps?.[index]?.title??step.title,anchor:step.receipt?.anchor,edge:step.edge,manifest:data.manifest,record:data.records.get(step.sutta_ref),reverse:false}))??[];
 const legend=[...(mode==='galaxy'?[['#D9A46D','attestedLinks']]:[]),['#D4AF37','crossTextBridge'],['#5E9C87','canonical'],['#C85A38','causalArcs'],...((mode==='contextual'&&phraseCount)||[...(visible?.nodes.values()??[])].some(isContextual)?[['#A18FBD','contextual']]:[])];
 const displayed=displayedGalaxyLinks(visible);
 const closeJourney=()=>{chooseJourney('');clearSelection();};
 const clearPath=()=>{requestEpoch.current++;resetPins(collection,mode,[verseLocal.book,shown?.book,edge?.book].filter(Boolean));setFlyEdgeId(null);setComputed(null);setA('');setB('');};
 const setActiveReceipt=(ref,edge)=>{const pack=edge?.book??bookForReference(ref,books);if(pack)pinParts('overviews',[pack]);receiptId(ref);setReceiptOverride(edge?.sutta_ref===ref?edge:null);};
 const inspectorJourney=displayJourney?{title:displayJourney.title,description:displayJourney.description,steps:journeySteps,activeIndex:journeyStep,onStep:index=>openJourneyStep(journey.steps[index],index,false),onClose:closeJourney}:null;
 const pathControls={from:a,to:b,options,setFrom:value=>{requestEpoch.current++;setA(value);setComputed(null);},setTo:value=>{requestEpoch.current++;setB(value);setComputed(null);},computed,path,routeSteps,
  activeIndex:routeSteps.findIndex(step=>step.id===selected?.id),onStep:index=>{const step=routeSteps[index];if(step?.edge){select({kind:'edge',id:step.id});receiptId('');setReceiptOverride(null);}},onFind:()=>{clearSelection();showPath();},onClear:clearPath};
 return <div className="sacred" data-label-language={language} data-view-mode={mode} data-inspecting={inspecting} data-filter-open={filtersOpen} data-menu-open={menuOpen} data-active-filters={activeFilterCount} data-loading-parts={loadingParts} data-loader-metrics={JSON.stringify(loader.metrics())} data-loader-cache={JSON.stringify(loader.cacheState())} data-relation-family={relationFamily} data-visible-links={displayed.total} data-visible-verified-edges={displayed.edges} data-visible-attestations={displayed.filaments} data-visible-verses={visible?[...visible.nodes.values()].filter(isVerse).length:0}>
  <main className="cosmos-floor" aria-label={l('graphRegion')}>
   {error?<div className="scene-state glass" role="alert"><h2>{l(error==='mismatch'?'dataMismatch':'loadError')}</h2><button type="button" onClick={()=>error==='mismatch'?location.reload():retry(n=>n+1)}>{l(error==='mismatch'?'reloadData':'retry')}</button></div>:
    !data?<div className="scene-state glass" role="status">{l('loading')}</div>:
    <><Cosmos data={visible} onPortalReset={portalScope?backToCosmos:null} onHover={hoverPrefetch.hover} flyEdgeId={flyActive?flyEdgeId:null} pick={(kind,id)=>{if(kind==='attestation'){selectAttestation(id);return;}if(kind==='node'&&id.startsWith('galaxy:')){selectGalaxy(id.slice(7));return;}const pack=kind==='node'?bookForReference(id,books):null;pick(kind,id);if(pack&&!data.loadedBooks.has(pack))fetchPart(pack);}} onZoomTier={handleZoomTier} path={path} selected={sceneSelection} language={language} mode={mode} topic={topic} inspecting={inspecting} filtersOpen={filtersOpen||menuOpen} showAllLabels={showAllLabels} onShowAllLabels={setShowAllLabels} journeyEdgeIds={journeyEdgeIds} onInspect={()=>{toggleFilters(false,false);toggleMenu(false,false);openInspector(true);}}/>{!visible.nodes.size&&<div className="scene-state glass" role="status">{l('noVisibleNodes')}</div>}</>}
   {portalScope&&data&&<button type="button" className="portal-return glass" onClick={backToCosmos}>← {l('backFullCosmos')}</button>}
  </main>
  <header className="masthead glass">
   <div className="site-id"><h1>{l('siteTitle')}</h1><span className="eyebrow">{l('collectionCount',{count:groups.length})}{data&&<> · {l('verifiedLinks',{count:number(data.corpusCounts?.edges??totalEdges??scoped.edges.length)})}</>}</span></div>
   <div className="command-launch"><span className="command-icon" aria-hidden="true">⌕</span><input type="search" ref={launcher} aria-haspopup="dialog" aria-expanded={commandOpen} aria-label={l('commandSearch')} placeholder={l('commandPlaceholder')} value="" onClick={openCommand} onChange={e=>{search(e.target.value);openCommand();}} onKeyDown={e=>{if(e.key==='Enter'||e.key==='/'){e.preventDefault();openCommand();}}}/><kbd aria-hidden="true">/</kbd></div>
   <div className="header-controls">
    <div className="language-buttons" role="group" aria-label={l('labels')}>{[['en','EN','languageEnglish'],['sinhala','සිං','languageSinhala'],['pali','පාලි','languagePali']].map(([id,short,name])=><button type="button" key={id} aria-label={l(name)} title={l(name)} aria-pressed={language===id} onClick={()=>chooseLanguage(id)}>{short}</button>)}</div>
    <button ref={filterButton} type="button" className="filter-launch" aria-expanded={filtersOpen} aria-controls="heritage-filter-drawer" disabled={!data} aria-label={l('filterDrawer')+' · '+l('activeFilters',{count:activeFilterCount})} onClick={()=>{if(!filtersOpen)closeInspector(false);toggleFilters(!filtersOpen);}}>{l('filterDrawer')}{activeFilterCount>0&&<span className="filter-badge" aria-hidden="true">{activeFilterCount}</span>}</button>
    <button type="button" ref={menuButton} className="menu-launch" aria-expanded={menuOpen} aria-controls="heritage-menu-drawer" disabled={!data} onClick={()=>toggleMenu(!menuOpen)}>{l('menu')}</button>
    <div className="header-mcp"><McpDialog language={language}/></div>
    <button className="icon-button inspector-toggle" type="button" ref={inspectorButton} aria-label={l(inspecting?'closeInspector':'openInspector')} aria-expanded={inspecting} aria-controls="graph-inspector" onClick={()=>{toggleFilters(false,false);toggleMenu(false,false);inspecting?closeInspector(false):openInspector(true);}} title={l('inspector')}>☰</button>
   </div>
  </header>
  <CommandPalette language={language} launcher={launcher} open={commandOpen} onClose={closeCommand} query={query} onQuery={value=>{commandEpoch.current++;setCommandBusy(false);setCommandError('');search(value);}} groups={commandResult.groups} searchMetrics={{query:commandResult.query,ms:commandResult.ms,indexMs:commandIndex.ms,indexed:commandIndex.entries.length,scope:collection}} coverage={titleCoverage} titleBusy={titleBusy} titleError={titleError==='reloadData'?l('reloadData'):titleError?commandCopy(language,'failed'):''} onLoadTitles={requestTitleSearch} onHover={item=>hoverPrefetch.hover(item&&item.kind!=='book'?'node':null,item?.kind!=='book'?item?.id:undefined)} onChoose={chooseCommand} busy={commandBusy} error={commandError}/>
  {data&&<>
   <aside id="heritage-filter-drawer" ref={filterPanel} hidden={!filtersOpen} className="filter-drawer glass" aria-labelledby="heritage-filter-heading">
    <div className="filter-heading"><h2 id="heritage-filter-heading">{l('filterDrawer')}</h2><button ref={filterClose} type="button" aria-label={l('closeFilters')} onClick={()=>toggleFilters(false)}>×</button></div>
    <nav className="explore-tools" aria-label={l('topicFilters')}>
    <h3>{l('topicFilters')}</h3>
    <div className="topic-pills" role="group" aria-label={l('topicFilters')}>{TOPICS.map(([id,name])=><button type="button" key={id} aria-pressed={topic===id} onClick={()=>{requestEpoch.current++;setTopic(id);clearSelection();chooseJourney('');setComputed(null);setA('');setB('');}}>{l(name)}</button>)}</div>
    <h3>{l('relationFilters')}</h3><div className="topic-pills" role="group" aria-label={l('relationFilters')}>{RELATION_FAMILIES.map(([value,key])=><button key={value} type="button" aria-pressed={relationFamily===value} onClick={()=>chooseRelation(value)}>{l(key)}</button>)}</div><p className="subtle">{l('relationScopeNote')}</p>
    <h3>{l('viewMode')}</h3>
    <div className="secondary-controls">
     <label className="collection-filter"><span className="sr-only">{l('collection')}</span><select value={collection} onChange={e=>setScope(e.target.value)}><option value="all">{l('allCollections')}</option>{inventory.map(nikaya=><optgroup key={nikaya.id} label={l(nikayaLabelKey(nikaya.id))}>{nikaya.groups.flatMap(group=>{const value=group.packs.length===1?group.packs[0]:bookScope(group.id),count=(value)=>value==null?'—':number(value);return [<option key={value} value={value}>{canonicalName(group,language)} · {l('verifiedLinks',{count:count(group.totals.edges)})} · {l('compareReceipts',{count:count(group.totals.receipts)})}</option>,...(group.packs.length>1?group.packs.map(book=><option key={book} value={book}>　{collectionLabel(book,language,books)} · {l('verifiedLinks',{count:count(data?.collectionCounts?.[book]?.edges)})} · {l('compareReceipts',{count:count(data?.collectionCounts?.[book]?.receipts)})}</option>):[])];})}</optgroup>)}</select></label>
     <div className="cosmos-switch" role="group" aria-label={l('viewMode')}>{[['galaxy','galaxyMode'],['canonical','conceptMode'],['full','fullMode']].map(([value,copy])=><button key={value} type="button" aria-pressed={mode===value||value==='canonical'&&mode==='contextual'} onClick={()=>selectMode(value)}>{l(copy)}</button>)}</div>
     {(mode==='canonical'||mode==='contextual')&&<button type="button" className="context-toggle" aria-pressed={mode==='contextual'} onClick={()=>selectMode(mode==='contextual'?'canonical':'contextual')}>{l('showContextual')}</button>}
     <button type="button" onClick={resetFilters}>{l('resetFilters')}</button>
     <button className="icon-button" type="button" onClick={copyLink} aria-label={l('share')} title={l('share')}><svg aria-hidden="true" width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round"><path d="M5 5h6v6M11 5 5 11"/><rect x="2" y="2" width="12" height="12" rx="3"/></svg></button>
     <span className="share-status" role="status">{shareStatus==='Link copied'?l('copied'):''}</span>{shareStatus==='Copy this link'&&<input ref={shareInput} readOnly value={location.href} aria-label={l('copyFailed')}/>}
    </div>
   </nav>
   <section className="filter-inventory" aria-label={l('worldStats')}>
    <h3>{l('worldStats')}</h3>
    <div className="legend-keys">{legend.map(([clr,name])=><span key={name}><i style={{background:clr}}/>{l(name)}</span>)}</div>
    <p className="subtle">{l('displayedBreakdown',{edges:displayed.edges,filaments:displayed.filaments})}</p>
    <div className="stats">{summary.map(({book,count,rows,title})=><span key={book}>{title} · {l(book==='dhp'?'verse':'sutta')} <strong>{count??'—'}</strong>{book!=='dhp'&&<> · {l('segments')} <strong>{rows??'—'}</strong></>}</span>)}<span>{l('verifiedLinks',{count:number(totalEdges??scoped.edges.length)})}</span><span>{l('canonical')} <strong>{entities}</strong></span><span>{l('contextual')} <strong>{phraseCount}</strong></span></div>
   </section>
   </aside>
   <aside id="heritage-menu-drawer" ref={menuPanel} hidden={!menuOpen} className="filter-drawer menu-drawer glass" aria-labelledby="heritage-menu-heading">
    <div className="filter-heading"><h2 id="heritage-menu-heading">{l('menu')}</h2><button ref={menuClose} type="button" aria-label={l('closeMenu')} onClick={()=>toggleMenu(false)}>×</button></div>
   <nav className="journey-list" aria-label={l('journeys')}>
    <h3>{l('journeys')}</h3><div>{journeys.map(j=><button type="button" key={j.id} aria-pressed={journeyId===j.id} onClick={()=>{toggleMenu(false,false);launchJourney(j.id);}}>{localizedJourney(j,language).title}</button>)}</div>
   </nav>
   <nav aria-label={l('toolsMenu')}><h3>{l('toolsMenu')}</h3><div className="menu-tools"><a href="/?view=search">{discoveryCopy(language,"searchTitle")}</a><a href="/daily">{discoveryCopy(language,"daily")}</a><button type="button" onClick={openPathMenu}>{l('suttaPathHeading')}</button><button type="button" onClick={openFlyMenu}>{l('flyMenu')}</button><button type="button" onClick={openCompareMenu}>{l('menuCompare')}</button><a href="https://github.com/DhammaAtlas/tipitaka-knowledge-graph/blob/main/graph/verification_report.json" target="_blank" rel="noopener noreferrer">{l('reportMenu')}</a><McpDialog language={language}/></div></nav>
   <nav aria-label={l('atlasMenu')}><h3>{l('atlasMenu')}</h3><div className="menu-tools"><a href="https://dhamma-atlas-nibbana.web.app/" target="_blank" rel="noopener noreferrer">{l('atlasPortal')}</a><a href="https://dhamma-atlas-jataka.web.app/" target="_blank" rel="noopener noreferrer">{l('atlasJataka')}</a><a href="https://dhamma-atlas-historical.web.app/" target="_blank" rel="noopener noreferrer">{l('atlasHistorical')}</a><a href="https://dhamma-atlas-nibbana.web.app/verify/" target="_blank" rel="noopener noreferrer">{l('atlasVerify')}</a></div></nav>
   </aside>
   {!commandOpen&&(loadingParts>0||partError)&&<div className="scene-state glass" role={partError?'alert':'status'} style={{zIndex:4}}>{partError?<><p>{l(partError.mismatch?'dataMismatch':'collectionLoadError')}</p><button type="button" onClick={()=>partError.mismatch?location.reload():(partError.overview?fetchOverview(partError.selection):fetchPart(partError.selection,partError.byCollection))}>{l(partError.mismatch?'reloadData':'retry')}</button></>:l('loadingCollection')}</div>}
   <section className="legend heritage-hud" aria-label={l('worldStats')}>
     <span>{displayed.filaments?l('summaryArcCount',{count:number(displayed.filaments)}):l('displayedLinks',{count:number(displayed.edges)})}</span>{displayed.filaments>0&&displayed.edges>0&&<><span aria-hidden="true">·</span><span>{l('displayedLinks',{count:number(displayed.edges)})}</span></>}<span aria-hidden="true">·</span><span>{l('verifiedLinks',{count:number(totalEdges??scoped.edges.length)})}</span>
     {visible.renderLimited&&<span className="subtle">{l('renderLimit')}</span>}
   </section>
  </>}
  {data&&<InspectorPanel {...{language,inspecting,fontSize,closeButton,closeInspector,inspectorScroll,drawer,pathFocus,data,books,loader,scoped,node,edge,shown,selected,citations,receiptStatus,fetchPart,fetchOverview,followConnection,verseLens,pathControls}}
   pendingSelection={pendingSelection} galaxyDossier={galaxyDossier} selectedAttestation={selectedAttestation} backToCosmos={backToCosmos} selectHeading={selectHeading} flyFocus={setFlyEdgeId} onFontSize={setFontSize} onSelectReceipt={setActiveReceipt} journey={inspectorJourney}/>}

 </div>;
}

