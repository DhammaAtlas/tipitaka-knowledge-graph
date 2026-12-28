import React,{useState,useEffect,useMemo,useRef,Suspense,lazy} from 'react';
import {createGraphLoader} from './graph-loader.mjs';
import {initialLanguage,persistLanguage} from './locale-preference.mjs';
import {collectionLabel} from './i18n.mjs';
import {label} from './logic.mjs';
const ReceiptBody=lazy(()=>import('./reading.jsx').then(module=>({default:module.ReceiptBody})));
import {code,cosmosHref,discoveryMatches,discoveryPacks,discoveryReceipts,dailyVerse,linkedConcepts,citationText} from './discovery-model.mjs';
import {discoveryCopy as tr} from './discovery-copy.mjs';
import '@fontsource/noto-sans-sinhala/sinhala-400.css';
import './discovery.css';

function Citation({row,graph,language,loader,daily=false,initialExpanded=false}){
 const l=k=>tr(language,k);
 const [expanded,setExpanded]=useState(daily||initialExpanded),[copied,setCopied]=useState(false),[manual,setManual]=useState('');
 const citation=citationText(row.ref,row.anchor,graph.manifest,row.record);
 const concepts=linkedConcepts(graph,row.ref);
 async function copy(){
  try{await navigator.clipboard.writeText(citation);setCopied(true);setManual('');}
  catch{setManual(citation);}
 }
 return <article className="discovery-card" data-receipt-ref={row.ref}>
  <header><div><p className="discovery-kicker">{collectionLabel(row.record.collection,language,graph.books)}</p>
  <h2>{label(row.node,language)||row.ref}</h2><bdi className="discovery-ref">{row.ref}</bdi></div>
   {!daily&&<button type="button" aria-expanded={expanded} onClick={()=>setExpanded(v=>!v)}>{l(expanded?'hide':'read')}</button>}
  </header>
  {expanded&&<Suspense fallback={<p role="status">{l("loadingPassages")}</p>}><ReceiptBody edge={row.edge} anchor={row.anchor} record={row.record} manifest={graph.manifest} {...{loader,language}}/></Suspense>}
  {!!concepts.length&&<section className="discovery-concepts"><h3>{l('linked')}</h3><div>{concepts.map(n=><a key={n.id} href={cosmosHref(language,n.id)}>{label(n,language)}</a>)}</div></section>}
  <footer><a href={cosmosHref(language,row.ref)}>{l('open')}</a><a href="https://tipitaka.lk" target="_blank" rel="noopener noreferrer">{l('source')}</a>
  {citation&&<button type="button" onClick={copy}>{l('copy')}</button>}
  {copied&&<span role="status">{l('copied')}</span>}
  {manual&&<label className="citation-fallback">{l('copyFallback')}<textarea readOnly autoFocus value={manual} onFocus={e=>e.currentTarget.select()}/></label>}</footer>
 </article>
}

export default function Discovery({daily=false}){
 const [language,setLanguage]=useState(()=>initialLanguage(location.search)),[query,setQuery]=useState(''),[core,setCore]=useState(null),[graph,setGraph]=useState(null),[selection,setSelection]=useState(null),[pack,setPack]=useState(''),[rows,setRows]=useState([]),[error,setError]=useState(false),[busy,setBusy]=useState(true),[limit,setLimit]=useState(12),[retry,setRetry]=useState(0);
 const sequence=useRef(0),loader=useMemo(()=>createGraphLoader({base:new URL('/',location.href).href}),[retry]),l=k=>tr(language,k);
 const utcDate=useMemo(()=>new Date(),[]);
 const selectLanguage=value=>{persistLanguage(value);setLanguage(value);const p=new URLSearchParams(location.search);p.set('lang',code(value));if(!daily)p.set('view','search');history.replaceState(history.state,'',location.pathname+'?'+p);};
 useEffect(()=>{document.documentElement.lang=({en:'en',sinhala:'si',pali:'pi-Sinh'})[language];document.title=l(daily?'daily':'searchTitle');},[language,daily]);
 useEffect(()=>{let active=true;setBusy(true);setError(false);
   loader.loadCore().then(async c=>{
    if(!active)return;setCore(c);
    if(daily){loader.setPins({shards:['dhp']});const g=await loader.loadShard('dhp');if(!active)return;const row=dailyVerse(g,utcDate);if(!row)throw Error('Daily verse unavailable');setGraph(g);setRows([row]);}
   }).catch(()=>{if(active)setError(true);}).finally(()=>{if(active)setBusy(false);});
   return()=>{active=false;sequence.current++;};
 },[loader,daily,utcDate]);
 async function load(packToLoad,criteria){
  const generation=++sequence.current;setPack(packToLoad);setRows([]);setGraph(null);setLimit(12);setError(false);
  if(!packToLoad){setBusy(false);return;}
  setBusy(true);
  try{loader.setPins({shards:[packToLoad]});const g=await loader.loadShard(packToLoad);if(sequence.current!==generation)return;setGraph(g);setRows(discoveryReceipts(g,packToLoad,criteria.matches,criteria.reference,criteria));}
  catch{if(sequence.current===generation)setError(true);}
  finally{if(sequence.current===generation)setBusy(false);}
 }
 function search(e){e.preventDefault();if(!core)return;
  const matches=discoveryMatches(core,query),criteria={matches,...discoveryPacks(core,matches,query)};setSelection(criteria);load(criteria.titleQuery?'':criteria.packs[0]??'',criteria);
 }
 return <main className="discovery" data-discovery-view={daily?'daily':'search'} data-discovery-locale={code(language)}>
  <header className="discovery-nav"><a href="/?view=search" className="discovery-brand">{l('searchTitle')}</a>
   <nav aria-label={l('language')}>{[['en','EN'],['sinhala','සිං'],['pali','පාලි']].map(([value,title])=><button key={value} type="button" aria-pressed={language===value} onClick={()=>selectLanguage(value)}>{title}</button>)}</nav>
  </header>
  <div className="discovery-content"><div className="discovery-top"><p className="discovery-kicker">✦</p>
   <h1>{l(daily?'daily':'searchTitle')}</h1><p>{l(daily?'dailyNote':'intro')}</p>
   {daily?<p className="discovery-date">{l('date')}: {utcDate.toISOString().slice(0,10)}</p>:<form onSubmit={search}>
    <label htmlFor="discovery-query">{l('searchLabel')}</label><div><input type="search" id="discovery-query" value={query} onChange={e=>setQuery(e.target.value)} placeholder={l('placeholder')} required maxLength={160}/><button disabled={!core||!query.trim()}>{l('search')}</button></div>
   </form>}
   <nav className="discovery-actions"><a href={cosmosHref(language)} onClick={()=>{try{localStorage.setItem('tipitaka-discovery-seen','1');}catch{}}}>{l('cosmos')} ↗</a><a href={daily?'/?view=search&lang='+code(language):'/daily?lang='+code(language)}>{l(daily?'back':'daily')}</a></nav>
  </div>
   {error&&<div role="alert" className="discovery-state">{l('error')} <button onClick={()=>selection&&!daily?load(pack,selection):setRetry(n=>n+1)}>{l('retry')}</button></div>}
   {busy&&<p role="status" aria-busy="true" className="discovery-state">{l(selection?'loadingPassages':'loading')}</p>}
   {selection&&<section className="discovery-results" aria-label={l('results')}>
    <h2>{l('results')}</h2><p>{l('coverage')}</p>
    {selection.packs.length>0&&<label className="discovery-pack">{l('selectPack')} <select value={pack} onChange={e=>load(e.target.value,selection)}>{selection.titleQuery&&<option value="">{l('selectPack')}</option>}{selection.packs.map(id=><option value={id} key={id}>{collectionLabel(id,language,core.books)}</option>)}</select></label>}
    {!busy&&!error&&!rows.length&&<p role="status">{l(selection.titleQuery&&!pack?'selectPack':'noResults')}</p>}
    {!!rows.length&&<p className="discovery-result-count" role="status">{rows.length}</p>}
   </section>}
   <div className="discovery-list">{graph&&rows.slice(0,limit).map((row,index)=><Citation key={row.ref} initialExpanded={index===0} {...{row,graph,language,loader,daily}}/>)}</div>
   {rows.length>limit&&<button className="discovery-more" onClick={()=>setLimit(n=>n+12)}>{l('more')}</button>}
   </div>
 </main>
}
