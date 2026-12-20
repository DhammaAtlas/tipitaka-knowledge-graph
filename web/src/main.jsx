import McpDialog from './mcp-dialog.jsx';
import React,{useState,useEffect,useMemo,useRef} from 'react';
import {createRoot} from 'react-dom/client';
import {key,label,verifiedGraph,preferredPath,viewGraph,isSemantic,hubLabels,mainCluster,scopeGraph,BOOKS,galaxyForce,galaxyColor,isContextual} from './logic.mjs';
import '@fontsource/noto-sans-sinhala/sinhala-400.css';
import './style.css';
import {loadInlineReceipt} from './inline-source.mjs';

const HOSTED=import.meta.env.VITE_HOSTED_RECEIPTS==='1';

const colors={Vagga:'#f0b85d',Verse:'#7eafff',Sutta:'#7eafff',Concept:'#71dcba',Person:'#ff91ad',Place:'#c1a5ff',Event:'#ffe19d'};
const edgeName=x=>x?.replaceAll('_',' ');
const normType=t=>t==='Segment'?'Sutta segment':t;
function Cosmos({data,pick,path,selected,language,mode}) {
 const host=useRef(null), graph=useRef(null), props=useRef({}), updateLabels=useRef(()=>{}),fitView=useRef(()=>{}),[failed,fail]=useState(false);
 props.current={pick,path,selected,language};
 useEffect(()=>{
  let active=true, observer, instance, timer, settled=false, height=400,ticks=0;
  const groups=new Map(), sprites=new Map(), hubs=hubLabels(data);
  const cluster=mode==='full'&&data.collection!=='all'?mainCluster(data):null;
  const dispose=id=>{const item=sprites.get(id);if(!item)return;item.sprite.removeFromParent();item.sprite.material.map?.dispose();item.sprite.material.dispose();sprites.delete(id);};
  const fit=(duration=420,all=false)=>{const el=host.current;if(!el||!instance)return;const pad=Math.max(16,Math.min(43,Math.round(Math.min(el.clientWidth,el.clientHeight)*.072)));instance.zoomToFit(duration,pad,!all&&cluster?.size?(n=>cluster.has(n.id)):undefined);};
  fitView.current=fit;
  fail(false);
  (async()=>{
   try {
    const [{default:ForceGraph3D},THREE]=await Promise.all([import('3d-force-graph'),import('three')]);
    if(!active) return;
    instance=new ForceGraph3D(host.current,{controlType:'orbit'});
    graph.current=instance;
    const safe=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    const nodes=[...data.nodes.values()].map(n=>({...n}));
    const links=data.edges.map(e=>({...e,source:e.source_id,target:e.target_id}));
    instance.backgroundColor('#0b1424').graphData({nodes,links})
     .nodeLabel(n=>{
        const lang=props.current.language, el=document.createElement('span');
        el.lang=lang==='sinhala'?'si':lang==='pali'?'pi-Sinh':'en';
        el.textContent=label(n,lang);
        return el;
     })
     .linkLabel(e=>safe(edgeName(e.relation_type)+' · '+e.sutta_ref))
     .nodeThreeObject(n=>{const g=new THREE.Group();groups.set(n.id,g);queueMicrotask(()=>active&&updateLabels.current());return g;})
     .nodeThreeObjectExtend(true)
     .nodeVal(n=>isContextual(n)?1.6:data.memberships.get(n.id)?.size===3?12:n.type==='Vagga'?8:['Verse','Segment'].includes(n.type)?1.2:3)
     .onNodeClick(n=>props.current.pick('node',n.id))
     .onLinkClick(e=>props.current.pick('edge',e.id))
     .cooldownTicks(160).onEngineTick(()=>{if(++ticks===25||ticks===75)fit(250);}).onEngineStop(()=>{settled=true;fit();});
    if(data.collection==='all'&&new Set(data.edges.map(e=>e.book)).size>1)instance.d3Force('book-galaxies',galaxyForce(data.memberships,mode));
    updateLabels.current=()=>{
      const {selected,language}=props.current;
      const wanted=new Set(hubs);
      if(selected?.kind==='node'&&data.nodes.has(selected.id))wanted.add(selected.id);
      for(const id of sprites.keys()) if(!wanted.has(id))dispose(id);
      for(const id of wanted){
        const group=groups.get(id), node=data.nodes.get(id);
        if(!group||!node)continue;
        const emphasized=selected?.kind==='node'&&selected.id===id;
        const caption=label(node,language);
        const current=sprites.get(id);
        if(current && current.caption===caption && current.emphasized===emphasized && current.group===group){
          const h=(emphasized?21:17)*.932/height;
          current.sprite.scale.set(h*current.ratio,h,1);continue;
        }
        dispose(id);
        const canvas=document.createElement('canvas'), ctx=canvas.getContext('2d');
        const font='400 36px "Noto Sans Sinhala", system-ui, sans-serif';
        ctx.font=font;const short=caption.length>36?caption.slice(0,35)+'…':caption;
        canvas.width=Math.ceil(ctx.measureText(short).width+24);canvas.height=62;
        ctx.font=font;ctx.textBaseline='middle';ctx.textAlign='center';
        ctx.fillStyle=emphasized?'#5a4627':'#13213a';
        ctx.beginPath();ctx.roundRect(0,0,canvas.width,canvas.height,12);ctx.fill();
        ctx.fillStyle=emphasized?'#ffe6aa':'#f3f7ff';ctx.fillText(short,canvas.width/2,canvas.height/2+1);
        const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
        const mat=new THREE.SpriteMaterial({map:texture,transparent:true,depthWrite:false,sizeAttenuation:false});
        mat.toneMapped=false;
        const sprite=new THREE.Sprite(mat), ratio=canvas.width/canvas.height, h=(emphasized?21:17)*.932/height;
        sprite.position.y=node.type==='Vagga'?9:6;sprite.scale.set(h*ratio,h,1);
        group.add(sprite);sprites.set(id,{sprite,caption,emphasized,group,ratio});
      }
    };
    if(document.fonts)document.fonts.load('400 36px "Noto Sans Sinhala"','සිංහල').then(()=>{if(active){for(const id of [...sprites.keys()])dispose(id);updateLabels.current();}}).catch(()=>{});

    observer=new ResizeObserver(([entry])=>{ const {width,height}=entry.contentRect;if(width&&height){instance.width(width).height(height); sizeLabels(height); if(settled){clearTimeout(timer);timer=setTimeout(()=>active&&fit(250),100);}}});
    function sizeLabels(value){height=value;updateLabels.current();}
    observer.observe(host.current);
    updateLabels.current();
    style();
   } catch { if(active)fail(true); }
  })();
  function style(){
   const g=graph.current;if(!g)return;
   g.nodeColor(n=>props.current.selected?.kind==='node'&&props.current.selected.id===n.id?'#fff4b9':props.current.path?.nodes.includes(n.id)?'#f8c577':galaxyColor(n,data))
    .linkColor(e=>props.current.path?.edges.includes(e.id)|| (props.current.selected?.kind==='edge'&&props.current.selected.id===e.id)?'#ffd485':(BOOKS[e.book]?.color??'#536886'))
    .linkWidth(e=>props.current.path?.edges.includes(e.id)|| (props.current.selected?.kind==='edge'&&props.current.selected.id===e.id)?2:0.2)
    .linkOpacity(0.82);
  }
  return()=>{active=false;clearTimeout(timer);observer?.disconnect();for(const id of [...sprites.keys()])dispose(id);updateLabels.current=()=>{};fitView.current=()=>{};instance?._destructor?.();graph.current=null;};
 },[data,mode]);
 useEffect(()=>{
   const g=graph.current;if(!g)return;
   g.nodeColor(n=>selected?.kind==='node'&&selected.id===n.id?'#fff4b9':path?.nodes.includes(n.id)?'#f8c577':galaxyColor(n,data))
    .linkColor(e=>path?.edges.includes(e.id)||(selected?.kind==='edge'&&selected.id===e.id)?'#ffd485':(BOOKS[e.book]?.color??'#536886'))
    .linkWidth(e=>path?.edges.includes(e.id)||(selected?.kind==='edge'&&selected.id===e.id)?2:0.2);
   updateLabels.current();
 },[path,selected,language]);
 return <div className="canvas" aria-label="3D network of verified relationships"><div className="scene" ref={host}/>{failed?<p className="canvas-note">3D rendering is unavailable on this device. Search, receipts, and Sutta Path still work.</p>:<div className="canvas-note"><span>Drag to orbit · Scroll or pinch to zoom</span><div className="fit-controls">{mode==='full'&&data.collection!=='all'&&<button onClick={()=>fitView.current(450)}>Focus main cluster</button>}<button onClick={()=>fitView.current(450,true)}>Fit graph</button></div></div>}</div>;
}
function EditorialNote({edge}){
 const detail=Array.isArray(edge?.editorial_conditions)?edge.editorial_conditions.filter(x=>typeof x==='string'&&x.trim()):[];
 return edge?.editorial_scope||detail.length>0 ? <div className="editorial-note">
  <strong>Editorial context</strong>
  {typeof edge.editorial_scope==='string'&&<p>{edgeName(edge.editorial_scope)}</p>}
  {detail.length>0&&<ul>{detail.map((condition,i)=><li key={i}>{condition}</li>)}</ul>}
 </div>:null;
}
function ReceiptBody({edge,anchor}) {
 const [fetched,setFetched]=useState(null),[attempt,retry]=useState(0);
 const ref=edge.sutta_ref;
 const local=!HOSTED ? {pali:edge.evidence_quote_pali,sinhala:edge.evidence_quote_sinhala} : null;
 useEffect(()=>{
  if(!HOSTED||!anchor)return;
  let active=true;
  loadInlineReceipt({sutta_ref:ref,bjt_anchor:anchor})
   .then(pair=>{if(active)setFetched({ref,anchor,attempt,pair});})
   .catch(error=>{if(active)setFetched({ref,anchor,attempt,error:error.message});});
  return()=>{active=false;};
 },[ref,anchor,attempt]);
 const current=fetched?.ref===ref&&fetched?.anchor===anchor&&fetched?.attempt===attempt?fetched:null;
 const shown=local||current?.pair;
 return <>
  {shown?<div className="bilingual-verse">
   <div><h4>Pāli · <span lang="pi-Sinh">පාළි</span></h4><blockquote lang="pi-Sinh">{shown.pali}</blockquote></div>
   <div><h4>Sinhala · <span lang="si">සිංහල</span></h4><blockquote lang="si">{shown.sinhala}</blockquote></div>
  </div>:current?.error?<div className="source-state" role="status"><p>{current.error}</p><button type="button" onClick={()=>retry(n=>n+1)}>Retry inline verse</button></div>:<p className="source-state" role="status">Loading the verified verse from Path Nirvana…</p>}
  {HOSTED&&anchor&&<div className="source-links" aria-label="Open original verse">
   <a target="_blank" rel="noopener noreferrer" href={'https://tipitaka.lk/'+anchor+'/pali'}>Read Pāli at Tipitaka.lk</a>
   <a target="_blank" rel="noopener noreferrer" href={'https://tipitaka.lk/'+anchor+'/sinh'}>Read Sinhala at Tipitaka.lk</a>
  </div>}
 </>;
}
function App() {
 const [mode,setMode]=useState('full'),[includeContext,setIncludeContext]=useState(false),[collection,setCollection]=useState('all');
 const [data,setData]=useState(null),[error,setError]=useState(''),[attempt,retry]=useState(0),[language,lang]=useState('sinhala'),[query,search]=useState(''),[selected,select]=useState(null),[receipt,receiptId]=useState(''),[a,setA]=useState(''),[b,setB]=useState(''),[computed,setComputed]=useState(null);
 const pick=(kind,id)=>{if(kind==='node' && data && !visible?.nodes.has(id))setMode('full');select({kind,id});receiptId('');};
 useEffect(()=>{
  let active=true;const c=new AbortController();
  setError('');
  fetch(new URL('graph/verified_graph.json',document.baseURI),{signal:c.signal})
   .then(r=>{if(!r.ok)throw Error('The verified graph is unavailable. If running locally, generate it using the repository README, then retry.');return r.json();})
   .then(raw=>verifiedGraph(raw,{linked:HOSTED})).then(x=>{if(active)setData(x);}).catch(e=>{if(active)setError(e.message);});
  return()=>{active=false;c.abort();};
 },[attempt]);
 const scoped=useMemo(()=>data?scopeGraph(data,collection):null,[data,collection]);
 const visible=useMemo(()=>scoped?viewGraph(scoped,mode,includeContext):null,[scoped,mode,includeContext]);
 const nodes=useMemo(()=>scoped?[...scoped.nodes.values()]:[],[scoped]);
 const options=useMemo(()=>nodes.filter(n=>n.type==='Concept').sort((a,b)=>label(a,language).localeCompare(label(b,language))),[nodes,language]);
 const matches=useMemo(()=>{
   const q=key(query);if(!q)return [];
   return nodes.map(n=>{
     const labels=[n.id,n.name_en,n.name_pali,n.name_sinhala,...(Array.isArray(n.aliases)?n.aliases:[])].map(key);
     return {n,rank:labels.includes(q)?0:labels.some(x=>x.startsWith(q))?1:labels.some(x=>x.includes(q))?2:3};
   }).filter(x=>x.rank<3).sort((a,b)=>a.rank-b.rank||Number(isContextual(a.n))-Number(isContextual(b.n))||a.n.id.localeCompare(b.n.id)).map(x=>x.n);
 },[query,nodes]);
 const node=selected?.kind==='node'&&scoped?.nodes.get(selected.id);
 const edge=selected?.kind==='edge'&&scoped?.edges.find(e=>e.id===selected.id);
 const citations=node?[...new Map((scoped.links.get(node.id)||[]).map(e=>[e.sutta_ref,e])).values()].sort((a,b)=>a.sutta_ref.localeCompare(b.sutta_ref,'en',{numeric:true})):edge?[edge]:[];
 const shown=citations.find(e=>e.sutta_ref===receipt)||citations[0];
 const path=computed?.path;
 const openConceptGraph=()=>{
   if(path?.semanticOnly&&path.nodes.some(id=>isContextual(scoped.nodes.get(id))))setIncludeContext(true);
   if(path&&!path.semanticOnly)setComputed(null);
   setMode('concept');
 };
 const showPath=()=>{const result=preferredPath(scoped,a,b);if(result){if(!result.semanticOnly)setMode('full');else if(result.nodes.some(id=>isContextual(scoped.nodes.get(id))))setIncludeContext(true);}setComputed({path:result});};
 const refs=new Set(scoped?.edges.map(e=>e.sutta_ref)??[]);
 const verseCount=[...refs].filter(ref=>ref.startsWith('dhp')).length;
 const udRefs=[...refs].filter(ref=>ref.startsWith('ud'));
 const itiRefs=[...refs].filter(ref=>ref.startsWith('iti'));
 const discourseCount=new Set(udRefs.map(ref=>ref.split('#')[0])).size;
 const itiCount=new Set(itiRefs.map(ref=>ref.split('#')[0])).size;
 const setScope=value=>{setCollection(value);select(null);receiptId('');setComputed(null);setA('');setB('');};
 const phraseCount=nodes.filter(isContextual).length;
 const entities=nodes.filter(n=>(n.type==='Concept'||n.type==='Person')&&!isContextual(n)).length;
 return <div data-label-language={language}>
 <header><div><span className="eyebrow">TIPIṬAKA KNOWLEDGE GRAPH / KHUDDAKA NIKĀYA</span><h1>Tipiṭaka Cosmos</h1><p>Explore the Dhammapada, Udāna and Itivuttaka, connected through shared concepts.</p></div>
 <div className="header-controls"><McpDialog/><label>Node labels<select value={language} onChange={e=>lang(e.target.value)}><option value="en">English</option><option value="pali">Pāli</option><option value="sinhala">සිංහල</option></select>{language==='pali'&&<small className="subtle">Analytic labels are editorial; see receipts for source wording.</small>}</label></div></header>
 {error?<main className="notice" role="alert"><strong>Could not load the verified graph.</strong><p>{error}</p><button onClick={()=>retry(n=>n+1)}>Retry</button></main>:!data?<main className="notice" role="status">Loading verified graph…</main>:
 <main className="layout">
 <section aria-label="Graph explorer">
  <div className="modes" aria-label="Graph view"><label className="collection-filter">Collection<select value={collection} onChange={e=>setScope(e.target.value)}><option value="all">All Collections</option><option value="dhp">Dhammapada</option><option value="ud">Udāna</option><option value="iti">Itivuttaka</option></select></label><button aria-pressed={mode==='concept'} onClick={openConceptGraph}>Concept Graph</button><button aria-pressed={mode==='full'} onClick={()=>setMode('full')}>Full Cosmos</button><div className="stats" aria-label="Graph totals">{(collection==='all'||collection==='dhp')&&<span>Dhammapada verses <strong>{verseCount}</strong></span>}{(collection==='all'||collection==='ud')&&<span>Udāna suttas <strong>{discourseCount}</strong> · segments <strong>{udRefs.length}</strong></span>}{(collection==='all'||collection==='iti')&&<span>Itivuttaka suttas <strong>{itiCount}</strong> · segments <strong>{itiRefs.length}</strong></span>}<span>Verified Edges <strong>{scoped.edges.length}</strong></span><span>Canonical entities <strong>{entities}</strong></span>{phraseCount>0&&<span>Contextual phrases <strong>{phraseCount}</strong></span>}</div></div>
  {mode==='concept'&&phraseCount>0&&<label className="context-control"><input type="checkbox" checked={includeContext} onChange={e=>{setIncludeContext(e.target.checked);setComputed(null);if(!e.target.checked&&node&&isContextual(node)){select(null);receiptId('');}}}/> Show contextual phrases in Concept Graph</label>}
  <nav className="legend" aria-label="Node colours">{Object.entries(BOOKS).filter(([book])=>collection==='all'||collection===book).map(([book,info])=><span key={book}><i style={{background:info.color}}/>{info.label}</span>)}<span><i style={{background:'#72dfb7'}}/>Shared by 2 books</span><span><i style={{background:'#c9ff72'}}/>Shared by all 3</span>{phraseCount>0&&(mode==='full'||includeContext)&&<span><i style={{background:'#ac9bbc'}}/>Contextual phrase</span>}<span className="counts">{visible.nodes.size} visible nodes · {visible.edges.length} links</span></nav>
  {visible.nodes.size?<Cosmos data={visible} pick={pick} path={path} selected={selected} language={language} mode={mode}/>:<p className="notice">No connected nodes in this view. Switch to Full Cosmos or use search.</p>}
 </section>
 <aside>
 <section>
  <h2>Find a node</h2><label>Search Sinhala, Pāli or English<input type="search" value={query} onChange={e=>search(e.target.value)} placeholder="e.g. Dukkha, dhp278, ud1.1, iti1"/></label>
  {query.trim()&&<><p role="status" className="subtle">{matches.length} results{matches.length>30?' · showing 30':''}</p><ul className="results">{matches.slice(0,30).map(n=><li key={n.id}><button onClick={()=>pick('node',n.id)}><i style={{background:galaxyColor(n,data)}}/>{label(n,language)} <span className="subtle">{isContextual(n)?'Contextual phrase':normType(n.type)}</span></button></li>)}</ul></>}
 </section>
 <section>
  <h2>Sutta Path</h2><p className="subtle">Within the selected collection. Semantic relations first. If none connect the concepts, minimise non-semantic hops, then total hops. Browsing either way does not reverse a link’s meaning.</p>
  <div className="pair">{[[a,setA,'From'],[b,setB,'To']].map(([v,set,t])=><label key={t}>{t}<select value={v} onChange={e=>{set(e.target.value);setComputed(null);}}><option value="">Choose a concept</option>{options.map(n=><option value={n.id} key={n.id}>{label(n,language)}</option>)}</select></label>)}</div>
  <button className="primary" disabled={!a||!b} onClick={showPath}>Find shortest path</button>{computed&&<button onClick={()=>setComputed(null)}>Clear</button>}
  <div aria-live="polite">{computed&&(path?<><p>{path.edges.length} verified hops · {path.semanticOnly?'Semantic route':'Route includes verse or chapter links'}</p><ol className="path">{path.edges.map((id,index)=>{const e=scoped.edges.find(x=>x.id===id);return <li key={id}><details open><summary>{label(data.nodes.get(path.nodes[index]),language)} {e.source_id===path.nodes[index]?'→':'←'} {label(data.nodes.get(path.nodes[index+1]),language)}</summary><p className="subtle">{e.source_id!==path.nodes[index]&&'Traversed against the recorded direction · '}{edgeName(e.relation_type)} · {e.sutta_ref}{isSemantic(e,data)?' · semantic':''}</p><button className="link" onClick={()=>pick('edge',id)}>Open receipt drawer</button><EditorialNote edge={e}/><ReceiptBody edge={e} anchor={data.anchors.get(e.sutta_ref)}/></details></li>;})}</ol></>:<p>No verified path connects those concepts.</p>)}</div>
 </section>
 <section aria-live="polite" className="receipt receipt-drawer" tabIndex={0} aria-label="Scrollable citation receipt drawer">
  <h2>Citation receipt</h2>
  {node&&<><h3>{label(node,language)}</h3>{isContextual(node)&&<p className="subtle">Contextual phrase, not a canonical concept hub.</p>}{node.description&&<p className="subtle">{node.description}</p>}</>}
  {edge&&<h3>{label(data.nodes.get(edge.source_id),language)} → {edgeName(edge.relation_type)} → {label(data.nodes.get(edge.target_id),language)}</h3>}
  {!shown?<p className="subtle">{selected?'No receipt on this node.':'Select a node or link in the graph, search results, or Sutta Path.'}</p>:<>
   {citations.length>1&&<label>Verified source passage<select value={shown.sutta_ref} onChange={e=>receiptId(e.target.value)}>{citations.map(x=><option value={x.sutta_ref} key={x.sutta_ref}>{x.sutta_ref}</option>)}</select></label>}
   <span className="tag">{BOOKS[shown.book]?.label} · {shown.sutta_ref} · VERIFIED</span>
   <EditorialNote edge={shown}/><ReceiptBody edge={shown} anchor={data.anchors.get(shown.sutta_ref)}/>
  </>}
 </section>
 </aside>
 </main>}
 </div>;
}

createRoot(document.getElementById('root')).render(<App/>);
