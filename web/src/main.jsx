import React,{useState,useEffect,useMemo,useRef} from 'react';
import {createRoot} from 'react-dom/client';
import {key,label,verifiedGraph,shortest} from './logic.mjs';
import './style.css';

const colors={Vagga:'#f0b85d',Verse:'#7eafff',Sutta:'#7eafff',Concept:'#71dcba',Person:'#ff91ad',Place:'#c1a5ff',Event:'#ffe19d'};
const edgeName=x=>x?.replaceAll('_',' ');
const normType=t=>t==='Sutta'?'Verse':t;
function Cosmos({data,pick,path,selected,language}) {
 const host=useRef(null), graph=useRef(null), props=useRef({}),[failed,fail]=useState(false);
 props.current={pick,path,selected,language};
 useEffect(()=>{
  let active=true, observer, instance;
  fail(false);
  (async()=>{
   try {
    const {default:ForceGraph3D}=await import('3d-force-graph');
    if(!active) return;
    instance=new ForceGraph3D(host.current,{controlType:'orbit'});
    graph.current=instance;
    const safe=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    const nodes=[...data.nodes.values()].map(n=>({...n}));
    const links=data.edges.map(e=>({...e,source:e.source_id,target:e.target_id}));
    instance.backgroundColor('#0b1424').graphData({nodes,links})
     .nodeLabel(n=>safe(label(n,props.current.language)))
     .linkLabel(e=>safe(edgeName(e.relation_type)+' · '+e.sutta_ref))
     .nodeVal(n=>n.type==='Vagga'?8:n.type==='Verse'?1.2:3)
     .onNodeClick(n=>props.current.pick('node',n.id))
     .onLinkClick(e=>props.current.pick('edge',e.id))
     .cooldownTicks(160).onEngineStop(()=>instance.zoomToFit(450,38));
    observer=new ResizeObserver(([entry])=>{ const {width,height}=entry.contentRect;if(width&&height)instance.width(width).height(height);});
    observer.observe(host.current);
    style();
   } catch { if(active)fail(true); }
  })();
  function style(){
   const g=graph.current;if(!g)return;
   g.nodeColor(n=>props.current.selected?.kind==='node'&&props.current.selected.id===n.id?'#fff4b9':props.current.path?.nodes.includes(n.id)?'#f8c577':colors[n.type]||'#b7c7db')
    .linkColor(e=>props.current.path?.edges.includes(e.id)|| (props.current.selected?.kind==='edge'&&props.current.selected.id===e.id)?'#ffd485':'#536886')
    .linkWidth(e=>props.current.path?.edges.includes(e.id)|| (props.current.selected?.kind==='edge'&&props.current.selected.id===e.id)?2:0.2)
    .linkOpacity(0.82);
  }
  return()=>{active=false;observer?.disconnect();instance?._destructor?.();graph.current=null;};
 },[data]);
 useEffect(()=>{
   const g=graph.current;if(!g)return;
   g.nodeColor(n=>selected?.kind==='node'&&selected.id===n.id?'#fff4b9':path?.nodes.includes(n.id)?'#f8c577':colors[n.type]||'#b7c7db')
    .linkColor(e=>path?.edges.includes(e.id)||(selected?.kind==='edge'&&selected.id===e.id)?'#ffd485':'#536886')
    .linkWidth(e=>path?.edges.includes(e.id)||(selected?.kind==='edge'&&selected.id===e.id)?2:0.2);
 },[path,selected]);
 return <div className="canvas" aria-label="3D network of verified relationships"><div className="scene" ref={host}/>{failed?<p className="canvas-note">3D rendering is unavailable on this device. Search, receipts, and Sutta Path still work.</p>:<div className="canvas-note"><span>Drag to orbit · Scroll or pinch to zoom</span><button onClick={()=>graph.current?.zoomToFit(500,36)}>Fit graph</button></div>}</div>;
}
function App() {
 const [data,setData]=useState(null),[error,setError]=useState(''),[attempt,retry]=useState(0),[language,lang]=useState('en'),[query,search]=useState(''),[selected,select]=useState(null),[receipt,receiptId]=useState(''),[a,setA]=useState(''),[b,setB]=useState(''),[computed,setComputed]=useState(null);
 const pick=(kind,id)=>{select({kind,id});receiptId('');};
 useEffect(()=>{
  let active=true;const c=new AbortController();
  setError('');
  fetch('/graph/verified_graph.json',{signal:c.signal})
   .then(r=>{if(!r.ok)throw Error('Generate the local graph with the commands in the repository README, then retry.');return r.json();})
   .then(verifiedGraph).then(x=>{if(active)setData(x);}).catch(e=>{if(active)setError(e.message);});
  return()=>{active=false;c.abort();};
 },[attempt]);
 const nodes=useMemo(()=>data?[...data.nodes.values()]:[],[data]);
 const options=useMemo(()=>nodes.filter(n=>n.type==='Concept').sort((a,b)=>label(a,language).localeCompare(label(b,language))),[nodes,language]);
 const matches=useMemo(()=>{const q=key(query);return q?nodes.filter(n=>[n.id,n.name_en,n.name_pali,n.name_sinhala,...(Array.isArray(n.aliases)?n.aliases:[])].some(x=>key(x).includes(q))):[];},[query,nodes]);
 const node=selected?.kind==='node'&&data?.nodes.get(selected.id);
 const edge=selected?.kind==='edge'&&data?.edges.find(e=>e.id===selected.id);
 const citations=node?[...new Map((data.links.get(node.id)||[]).map(e=>[e.sutta_ref,e])).values()].sort((a,b)=>+a.sutta_ref.slice(3)-+b.sutta_ref.slice(3)):edge?[edge]:[];
 const shown=citations.find(e=>e.sutta_ref===receipt)||citations[0];
 const path=computed?.path;
 const showPath=()=>setComputed({path:shortest(data,a,b)});
 return <>
 <header><div><span className="eyebrow">TIPIṬAKA KNOWLEDGE GRAPH / DHAMMAPADA</span><h1>Dhammapada Cosmos</h1><p>Explore verses and verified connections in three languages.</p></div>
 <label>Node labels<select value={language} onChange={e=>lang(e.target.value)}><option value="en">English</option><option value="pali">Pāli</option><option value="sinhala">සිංහල</option></select></label></header>
 {error?<main className="notice" role="alert"><strong>Could not load the verified graph.</strong><p>{error}</p><button onClick={()=>retry(n=>n+1)}>Retry</button></main>:!data?<main className="notice" role="status">Loading verified graph…</main>:
 <main className="layout">
 <section aria-label="Graph explorer">
  <nav className="legend" aria-label="Node colours">{Object.entries(colors).filter(([t])=>nodes.some(n=>n.type===t)).map(([t,c])=><span key={t}><i style={{background:c}}/>{normType(t)}</span>)}<span className="counts">{nodes.length} nodes · {data.edges.length} verified links</span></nav>
  <Cosmos data={data} pick={pick} path={path} selected={selected} language={language}/>
 </section>
 <aside>
 <section>
  <h2>Find a node</h2><label>Search Sinhala, Pāli or English<input type="search" value={query} onChange={e=>search(e.target.value)} placeholder="e.g. Dukkha or dhp278"/></label>
  {query.trim()&&<><p role="status" className="subtle">{matches.length} results{matches.length>30?' · showing 30':''}</p><ul className="results">{matches.slice(0,30).map(n=><li key={n.id}><button onClick={()=>pick('node',n.id)}><i style={{background:colors[n.type]}}/>{label(n,language)} <span className="subtle">{normType(n.type)}</span></button></li>)}</ul></>}
 </section>
 <section>
  <h2>Sutta Path</h2><p className="subtle">Shortest route by link count. Links may be traversed either way; that does not reverse their meaning.</p>
  <div className="pair">{[[a,setA,'From'],[b,setB,'To']].map(([v,set,t])=><label key={t}>{t}<select value={v} onChange={e=>{set(e.target.value);setComputed(null);}}><option value="">Choose a concept</option>{options.map(n=><option value={n.id} key={n.id}>{label(n,language)}</option>)}</select></label>)}</div>
  <button className="primary" disabled={!a||!b} onClick={showPath}>Find shortest path</button>{computed&&<button onClick={()=>setComputed(null)}>Clear</button>}
  <div aria-live="polite">{computed&&(path?<><p>{path.edges.length} verified links</p><ol className="path">{path.nodes.map((id,index)=><li key={id}><button onClick={()=>pick('node',id)}>{label(data.nodes.get(id),language)}</button>{index<path.edges.length&&<button className="link" onClick={()=>pick('edge',path.edges[index])}>View link receipt</button>}</li>)}</ol></>:<p>No verified path connects those concepts.</p>)}</div>
 </section>
 <section aria-live="polite" className="receipt">
  <h2>Citation receipt</h2>
  {node&&<><h3>{label(node,language)}</h3>{node.description&&<p className="subtle">{node.description}</p>}</>}
  {edge&&<h3>{label(data.nodes.get(edge.source_id),language)} → {edgeName(edge.relation_type)} → {label(data.nodes.get(edge.target_id),language)}</h3>}
  {!shown?<p className="subtle">{selected?'No receipt on this node.':'Select a node or link in the graph, search results, or Sutta Path.'}</p>:<>
   {citations.length>1&&<label>Verified verse<select value={shown.sutta_ref} onChange={e=>receiptId(e.target.value)}>{citations.map(x=><option value={x.sutta_ref} key={x.sutta_ref}>{x.sutta_ref}</option>)}</select></label>}
   <span className="tag">{shown.sutta_ref} · VERIFIED</span>
   <h4>Pāli · <span lang="pi-Sinh">පාළි</span></h4><blockquote lang="pi-Sinh">{shown.evidence_quote_pali}</blockquote>
   <h4>Sinhala · <span lang="si">සිංහල</span></h4><blockquote lang="si">{shown.evidence_quote_sinhala}</blockquote>
  </>}
 </section>
 </aside>
 </main>}
 </>;
}

createRoot(document.getElementById('root')).render(<App/>);
