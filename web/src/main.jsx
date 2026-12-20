import CrossTextComparison from './cross-text.jsx';
import {parseUrlState,serializeUrlState} from './url-state.mjs';
import {JOURNEYS,resolveJourney} from './journeys.mjs';
import McpDialog from './mcp-dialog.jsx';
import React,{useState,useEffect,useMemo,useRef} from 'react';
import {createRoot} from 'react-dom/client';
import {key,label,verifiedGraph,preferredPath,viewGraph,isSemantic,hubLabels,mainCluster,scopeGraph,BOOKS,galaxyForce,galaxyColor,isContextual,constellation} from './logic.mjs';
import '@fontsource/noto-sans-sinhala/sinhala-400.css';
import './style.css';
import {loadInlineReceipt} from './inline-source.mjs';

const HOSTED=import.meta.env.VITE_HOSTED_RECEIPTS==='1';

const reduceMotion=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const during=ms=>reduceMotion()?0:ms;
const edgeName=x=>x?.replaceAll('_',' ');
const LANG={si:'sinhala',pi:'pali',en:'en'}, LANG_CODE={sinhala:'si',pali:'pi',en:'en'};
const normType=t=>t==='Segment'?'Sutta segment':t;
function Cosmos({data,pick,path,selected,language,mode}) {
 const host=useRef(null), graph=useRef(null), props=useRef({}), updateLabels=useRef(()=>{}),fitView=useRef(()=>{}),styleView=useRef(()=>{}),focusView=useRef(()=>{}),[failed,fail]=useState(false);
 props.current={pick,path,selected,language};
 useEffect(()=>{
  let active=true, observer, instance, timer, settled=false, height=400,ticks=0,paintFrame=0,mix=.98;
  const groups=new Map(), sprites=new Map(), hubs=hubLabels(data), decorations=[];
  const idleParticles=new Set(mode==='canonical'?data.edges.filter(e=>isSemantic(e,data)).filter((_,i)=>i%5===0).slice(0,14).map(e=>e.id):[]);
  const blend=(a,b,t)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('');
  const cluster=mode==='full'&&data.collection!=='all'?mainCluster(data):null;
  const dispose=id=>{const item=sprites.get(id);if(!item)return;item.sprite.removeFromParent();item.sprite.material.map?.dispose();item.sprite.material.dispose();sprites.delete(id);};
  const fit=(duration=420,all=false)=>{const el=host.current;if(!el||!instance)return;const pad=Math.max(16,Math.min(43,Math.round(Math.min(el.clientWidth,el.clientHeight)*.072)));instance.zoomToFit(during(duration),pad,!all&&cluster?.size?(n=>cluster.has(n.id)):undefined);};
  fitView.current=fit;
  fail(false);
  (async()=>{
   try {
    const [{default:ForceGraph3D},THREE]=await Promise.all([import('3d-force-graph'),import('three')]);
    if(!active) return;
    instance=new ForceGraph3D(host.current,{controlType:'orbit'});
    graph.current=instance;
    const ringGeometry=new THREE.TorusGeometry(6, .22, 8, 40);
    const haloGeometry=new THREE.SphereGeometry(5.3,16,12);
    const ringMaterial=new THREE.MeshBasicMaterial({color:'#bffb86',transparent:true,opacity:.8});
    const haloMaterial=new THREE.MeshBasicMaterial({color:'#a8f569',transparent:true,opacity:.1,depthWrite:false,blending:THREE.AdditiveBlending});
    decorations.push(ringGeometry,haloGeometry,ringMaterial,haloMaterial);
    const safe=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    const nodes=[...data.nodes.values()].map(n=>({...n}));
    const links=data.edges.map(e=>({...e,source:e.source_id,target:e.target_id}));
    const nodeById=new Map(nodes.map(n=>[n.id,n]));
    const linkById=new Map(links.map(e=>[e.id,e]));
    const stars=new Float32Array(1050), starColors=new Float32Array(stars.length);
    let seed=7303;
    const next=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;};
    for(let i=0;i<stars.length;i+=3){
      const z=next()*2-1,p=next()*Math.PI*2,r=1500+next()*1200;
      stars[i]=r*Math.sqrt(1-z*z)*Math.cos(p);stars[i+1]=r*Math.sqrt(1-z*z)*Math.sin(p);stars[i+2]=r*z;
      const brightness=.25+next()*.42;starColors[i]=brightness*.72;starColors[i+1]=brightness*.83;starColors[i+2]=brightness;
    }
    const sky=new THREE.BufferGeometry();
    sky.setAttribute('position',new THREE.BufferAttribute(stars,3));sky.setAttribute('color',new THREE.BufferAttribute(starColors,3));
    const starlight=new THREE.PointsMaterial({size:1.2,sizeAttenuation:false,vertexColors:true,transparent:true,opacity:.6,depthWrite:false});
    decorations.push(sky,starlight);
    instance.scene().add(new THREE.Points(sky,starlight));
    const focus=(force=false)=>{
      const {selected,path}=props.current;
      const link=selected?.kind==='edge'?linkById.get(selected.id):null;
      const ids=selected?.kind==='node'&&!path?[selected.id]:link&&!path?[link.source_id,link.target_id]:path?.nodes??[];
      const focusNodes=ids.map(id=>nodeById.get(id)).filter(n=>n&&[n.x,n.y,n.z].every(Number.isFinite));
      if(!focusNodes.length){if(force)fit();return;}
      if(focusNodes.length>1){const subset=new Set(focusNodes.map(n=>n.id));instance.zoomToFit(during(520),Math.max(44,Math.min(110,host.current.clientWidth*.15)),n=>subset.has(n.id));return;}
      const target=focusNodes[0], old=instance.camera().position;
      const dx=old.x-target.x,dy=old.y-target.y,dz=old.z-target.z,scale=Math.hypot(dx,dy,dz)||1;
      const distance=Math.max(62,Math.min(170,host.current.clientWidth*.26));
      instance.cameraPosition({x:target.x+dx/scale*distance,y:target.y+dy/scale*distance,z:target.z+(dz||1)/scale*distance},target,during(510));
    };
    focusView.current=focus;
    instance.backgroundColor('#080e1c').graphData({nodes,links})
     .nodeLabel(n=>{
        const lang=props.current.language, el=document.createElement('span');
        el.lang=lang==='sinhala'?'si':lang==='pali'?'pi-Sinh':'en';
        el.textContent=label(n,lang);
        return el;
     })
     .linkLabel(e=>safe(edgeName(e.relation_type)+' · '+e.sutta_ref))
      .nodeThreeObject(n=>{
       const g=new THREE.Group();groups.set(n.id,g);
       if(data.memberships.get(n.id)?.size===3&&!isContextual(n)&&n.type==='Concept'){
         const ring=new THREE.Mesh(ringGeometry,ringMaterial);ring.rotation.set(.36,.41,.19);g.add(ring,new THREE.Mesh(haloGeometry,haloMaterial));
       }
       if(hubs.has(n.id)||props.current.selected?.id===n.id)queueMicrotask(()=>active&&updateLabels.current());return g;
     })
     .nodeThreeObjectExtend(true)
     .nodeVal(n=>isContextual(n)?1.6:data.memberships.get(n.id)?.size===3?12:n.type==='Vagga'?8:['Verse','Segment'].includes(n.type)?1.2:3)
     .onNodeClick(n=>props.current.pick('node',n.id))
     .onLinkClick(e=>props.current.pick('edge',e.id))
     .cooldownTicks(140).onEngineTick(()=>{if(++ticks===22||ticks===64)focus(true);}).onEngineStop(()=>{settled=true;focus(true);});
    if(data.collection==='all'&&new Set(data.edges.map(e=>e.book)).size>1)instance.d3Force('book-galaxies',galaxyForce(data.memberships,mode));
    updateLabels.current=()=>{
      const {selected,language}=props.current;
      const wanted=new Set(props.current.path?.nodes??(selected?[]:hubs));
      if(selected?.kind==='edge'){const edge=linkById.get(selected.id);if(edge){wanted.add(edge.source_id);wanted.add(edge.target_id);}}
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

    observer=new ResizeObserver(([entry])=>{ const {width,height}=entry.contentRect;if(width&&height){instance.width(width).height(height); sizeLabels(height); if(settled){clearTimeout(timer);timer=setTimeout(()=>active&&focus(true),100);}}});
    function sizeLabels(value){height=value;updateLabels.current();}
    observer.observe(host.current);
    updateLabels.current();
    style();
   } catch { if(active)fail(true); }
  })();
  function style(){
    const g=graph.current;if(!g)return;
    const {selected,path}=props.current;
    const highlightNodes=new Set(path?.nodes??[]), highlightEdges=new Set(path?.edges??[]);
    if(selected?.kind==='node'){highlightNodes.add(selected.id);for(const e of data.edges)if(!path&&(e.source_id===selected.id||e.target_id===selected.id)){highlightEdges.add(e.id);highlightNodes.add(e.source_id);highlightNodes.add(e.target_id);}}
    if(selected?.kind==='edge'){highlightEdges.add(selected.id);const e=data.edges.find(e=>e.id===selected.id);if(e){highlightNodes.add(e.source_id);highlightNodes.add(e.target_id);}}
    const focused=highlightNodes.size>0;
    for(const [id,group] of groups)for(const object of group.children)if(object.isMesh)object.visible=!focused||highlightNodes.has(id);
    cancelAnimationFrame(paintFrame);
    const target=focused?1:0;
    const initial=mix;
    const paint=(value)=>{
      mix=value;
      g.nodeColor(n=>selected?.id===n.id?'#fff4b9':path&&highlightNodes.has(n.id)?'#f8c577':highlightNodes.has(n.id)?galaxyColor(n,data):blend(galaxyColor(n,data),'#384b65',value))
       .linkColor(e=>highlightEdges.has(e.id)?'#ffd485':blend(BOOKS[e.book]?.color??'#536886','#29384f',value));
    };
    if(reduceMotion()||mode==='full'||Math.abs(initial-target)<.02)paint(target);
    else {
      const start=performance.now();let last=0;
      const animate=now=>{
        if(!active)return;
        const t=Math.min(1,(now-start)/215);
        if(now-last>=38||t===1){paint(initial+(target-initial)*(1-Math.pow(1-t,3)));last=now;}
        if(t<1)paintFrame=requestAnimationFrame(animate);
      };
      paintFrame=requestAnimationFrame(animate);
    }
    g.linkWidth(e=>highlightEdges.has(e.id)?1.6:focused?.08:.21)
      .linkDirectionalArrowLength(e=>isSemantic(e,data)&&(!focused||highlightEdges.has(e.id))?2.7:0)
      .linkDirectionalArrowRelPos(.68)
      .linkDirectionalParticles(e=>!reduceMotion()&&isSemantic(e,data)&&(highlightEdges.has(e.id)||(!focused&&idleParticles.has(e.id)))?1:0)
      .linkDirectionalParticleSpeed(.006)
      .linkDirectionalParticleWidth(1.3)
      .linkOpacity(.74);
  }
  styleView.current=style;
  return()=>{active=false;cancelAnimationFrame(paintFrame);clearTimeout(timer);observer?.disconnect();for(const id of [...sprites.keys()])dispose(id);decorations.forEach(x=>x.dispose());updateLabels.current=()=>{};fitView.current=()=>{};focusView.current=()=>{};styleView.current=()=>{};instance?._destructor?.();graph.current=null;};
 },[data,mode]);
 useEffect(()=>{styleView.current();updateLabels.current();focusView.current(true);},[path,selected]);
 useEffect(()=>{updateLabels.current();},[language]);
 return <div className="canvas" aria-label="3D network of verified relationships"><div className="scene" ref={host}/>{failed?<p className="canvas-note">3D rendering is unavailable on this device. Search, receipts, and Sutta Path still work.</p>:<div className="canvas-note"><span>Drag to orbit · Pinch or scroll to zoom · Esc to clear focus</span><div className="fit-controls">{mode==='full'&&data.collection!=='all'&&<button onClick={()=>fitView.current(450)}>Focus main cluster</button>}<button onClick={()=>fitView.current(450,true)}>Reset camera</button></div></div>}</div>;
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
 const [initial]=useState(()=>parseUrlState(location.search));
 const [mode,setMode]=useState(initial.mode),[collection,setCollection]=useState(initial.collection);
 const [data,setData]=useState(null),[error,setError]=useState(''),[attempt,retry]=useState(0),[language,lang]=useState(LANG[initial.language]??'sinhala'),[query,search]=useState(''),[selected,select]=useState(initial.node?{kind:'node',id:initial.node}:null),[receipt,receiptId]=useState(''),[receiptOverride,setReceiptOverride]=useState(null),[a,setA]=useState(initial.from),[b,setB]=useState(initial.to),[computed,setComputed]=useState(null);
 const [journeyId,chooseJourney]=useState(initial.journey??''),[shareStatus,setShareStatus]=useState('');
 const [journeyStep,setJourneyStep]=useState(-1);
 const searchInput=useRef(null), drawer=useRef(null), initialApplied=useRef(false), shareInput=useRef(null);
 const clearSelection=()=>{select(null);receiptId('');setReceiptOverride(null);setJourneyStep(-1);};
 const pick=(kind,id)=>{
   if(kind==='node'){
     setComputed(null);setA('');setB('');
     if(data&&!visible?.nodes.has(id))setMode(isContextual(data.nodes.get(id))&&viewGraph(scoped,'concept',true).nodes.has(id)?'contextual':'full');
   }
   select({kind,id});receiptId('');setReceiptOverride(null);
   if(window.matchMedia('(max-width:760px)').matches)requestAnimationFrame(()=>drawer.current?.scrollIntoView({behavior:reduceMotion()?'instant':'smooth',block:'nearest'}));
 };
 useEffect(()=>{
   const listener=e=>{
     if(e.defaultPrevented||document.querySelector('dialog[open]'))return;
     const typing=e.target instanceof HTMLElement&&(e.target.matches('input,textarea,select')||e.target.isContentEditable);
     if(e.key==='/'&&!typing&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&searchInput.current){e.preventDefault();searchInput.current.focus();}
     if(e.key==='Escape'){
       if(e.target===searchInput.current&&searchInput.current.value){search('');return;}
       clearSelection();setComputed(null);setA('');setB('');
     }
   };
   window.addEventListener('keydown',listener);
   return()=>window.removeEventListener('keydown',listener);
 },[]);
 useEffect(()=>{
   const params=serializeUrlState({node:selected?.kind==='node'?selected.id:'',from:a,to:b,mode,collection,language:LANG_CODE[language],journey:journeyId});
   const next=location.pathname+(params?'?'+params:'')+location.hash;
   if(next!==location.pathname+location.search+location.hash){history.replaceState(history.state,'',next);setShareStatus('');}
 },[selected,a,b,mode,collection,language,journeyId]);
 const copyLink=async()=>{
   setShareStatus('');
   try { if(!navigator.clipboard?.writeText)throw Error(); await navigator.clipboard.writeText(location.href);setShareStatus('Link copied');}
   catch{setShareStatus('Copy this link');requestAnimationFrame(()=>{shareInput.current?.focus();shareInput.current?.select();});}
 };
 useEffect(()=>{
  let active=true;const c=new AbortController();
  setError('');
  fetch(new URL('graph/verified_graph.json',document.baseURI),{signal:c.signal})
   .then(r=>{if(!r.ok)throw Error('The verified graph is unavailable. If running locally, generate it using the repository README, then retry.');return r.json();})
   .then(raw=>verifiedGraph(raw,{linked:HOSTED})).then(x=>{if(active)setData(x);}).catch(e=>{if(active)setError(e.message);});
  return()=>{active=false;c.abort();};
 },[attempt]);
 const scoped=useMemo(()=>data?scopeGraph(data,collection):null,[data,collection]);
 const visible=useMemo(()=>scoped?constellation(scoped,mode):null,[scoped,mode]);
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
 const shown=receiptOverride??citations.find(e=>e.sutta_ref===receipt)??citations[0];
 const journey=useMemo(()=>data&&journeyId?resolveJourney(data,journeyId):null,[data,journeyId]);
 const path=computed?.path;
 const selectMode=next=>{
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
 const showPath=()=>activateRoute(preferredPath(scoped,a,b));
 useEffect(()=>{
   if(!scoped||initialApplied.current)return;
   initialApplied.current=true;
   if(initial.node&&!scoped.nodes.has(initial.node))select(null);
   else if(initial.node&&!visible.nodes.has(initial.node))setMode(isContextual(scoped.nodes.get(initial.node))&&viewGraph(scoped,'concept',true).nodes.has(initial.node)?'contextual':'full');
   if(initial.from&&initial.to&&scoped.nodes.get(initial.from)?.type==='Concept'&&scoped.nodes.get(initial.to)?.type==='Concept')activateRoute(preferredPath(scoped,initial.from,initial.to));
   else {if(!scoped.nodes.has(initial.from))setA('');if(!scoped.nodes.has(initial.to))setB('');}
 },[scoped]);
 const openJourneyStep=(step,index,scroll=true)=>{
   if(!step.available||!step.edge)return;
   const e=step.edge;
   if(collection!=='all'&&collection!==e.book)setCollection('all');
   if(mode==='canonical'&&[e.source_id,e.target_id].some(id=>isContextual(data.nodes.get(id))))setMode('contextual');
   setComputed(null);setA('');setB('');setJourneyStep(index);
   if(scroll)pick('edge',e.id);
   else {select({kind:'edge',id:e.id});receiptId('');setReceiptOverride(null);}
 };
 const launchJourney=id=>{
   chooseJourney(id);clearSelection();setComputed(null);setA('');setB('');
   const chosen=resolveJourney(data,id);
   const first=chosen?.steps.findIndex(step=>step.available)??-1;
   if(first>=0)openJourneyStep(chosen.steps[first],first);
 };
 useEffect(()=>{
   if(!journey||!initial.journey||journeyId!==initial.journey||initial.node||(initial.from&&initial.to))return;
   const first=journey.steps.findIndex(step=>step.available);
   if(first>=0)openJourneyStep(journey.steps[first],first,false);
 },[data]);
 const refs=new Set(scoped?.edges.map(e=>e.sutta_ref)??[]);
 const verseCount=[...refs].filter(ref=>ref.startsWith('dhp')).length;
 const udRefs=[...refs].filter(ref=>ref.startsWith('ud'));
 const itiRefs=[...refs].filter(ref=>ref.startsWith('iti'));
 const discourseCount=new Set(udRefs.map(ref=>ref.split('#')[0])).size;
 const itiCount=new Set(itiRefs.map(ref=>ref.split('#')[0])).size;
 const setScope=value=>{setCollection(value);clearSelection();setComputed(null);setA('');setB('');};
 const phraseCount=nodes.filter(isContextual).length;
 const entities=nodes.filter(n=>(n.type==='Concept'||n.type==='Person')&&!isContextual(n)).length;
 return <div data-label-language={language}>
 <header className="masthead"><div><span className="eyebrow">TIPIṬAKA KNOWLEDGE GRAPH / KHUDDAKA NIKĀYA</span><h1>Tipiṭaka Cosmos</h1><p>Three collections. A constellation of shared ideas, each traceable to its source.</p></div>
 <div className="header-controls"><div className="share-control"><button className="share-launch" type="button" onClick={copyLink}>Copy view link</button><span className="share-status" role="status">{shareStatus==='Link copied'?shareStatus:''}</span>{shareStatus==='Copy this link'&&<input ref={shareInput} readOnly value={location.href} aria-label="Copy this view URL"/>}</div><McpDialog/><label>Node labels<select value={language} onChange={e=>lang(e.target.value)}><option value="en">English</option><option value="pali">Pāli</option><option value="sinhala">සිංහල</option></select>{language==='pali'&&<small className="subtle">Analytic labels are editorial; see receipts for source wording.</small>}</label></div></header>
 {error?<main className="notice" role="alert"><strong>Could not load the verified graph.</strong><p>{error}</p><button onClick={()=>retry(n=>n+1)}>Retry</button></main>:!data?<main className="notice" role="status">Loading verified graph…</main>:
 <main className="layout" data-view-mode={mode}>
 <section aria-label="Graph explorer">
  <div className="modes">
    <div className="view-controls">
      <div className="view-tabs" role="group" aria-label="Graph view">
       {[['canonical','Canonical Graph'],['contextual','+ Contextual Phrases'],['full','Full Cosmos']].map(([id,title])=><button type="button" key={id} aria-pressed={mode===id} onClick={()=>selectMode(id)}>{title}</button>)}
      </div>
      <label className="collection-filter">Collection<select value={collection} onChange={e=>setScope(e.target.value)}><option value="all">All Collections</option><option value="dhp">Dhammapada</option><option value="ud">Udāna</option><option value="iti">Itivuttaka</option></select></label>
    </div>
    <div className="stats" aria-label="Graph totals">{(collection==='all'||collection==='dhp')&&<span>Dhammapada verses <strong>{verseCount}</strong></span>}{(collection==='all'||collection==='ud')&&<span>Udāna suttas <strong>{discourseCount}</strong> · segments <strong>{udRefs.length}</strong></span>}{(collection==='all'||collection==='iti')&&<span>Itivuttaka suttas <strong>{itiCount}</strong> · segments <strong>{itiRefs.length}</strong></span>}<span>Verified Edges <strong>{scoped.edges.length}</strong></span><span>Canonical entities <strong>{entities}</strong></span>{phraseCount>0&&<span>Contextual phrases <strong>{phraseCount}</strong></span>}</div>
  </div>
  <nav className="legend" aria-label="Node colours">{Object.entries(BOOKS).filter(([book])=>collection==='all'||collection===book).map(([book,info])=><span key={book}><i style={{background:info.color}}/>{info.label}</span>)}<span><i style={{background:'#72dfb7'}}/>Shared by 2 books</span><span><i style={{background:'#c9ff72'}}/>3-text bridge</span>{phraseCount>0&&(mode!=='canonical')&&<span><i style={{background:'#ac9bbc'}}/>Contextual phrase</span>}<span className="counts">{visible.nodes.size} visible nodes · {visible.edges.length} links</span></nav>
  {visible.nodes.size?<Cosmos data={visible} pick={pick} path={path} selected={selected} language={language} mode={mode}/>:<p className="notice">No connected nodes in this view. Switch to Full Cosmos or use search.</p>}
  <nav className="journey-bar" aria-label="Start a guided journey">
   <span>Guided journeys</span>
   <div>{JOURNEYS.map(j=><button type="button" key={j.id} aria-pressed={journeyId===j.id} onClick={()=>launchJourney(j.id)}>{j.title}</button>)}</div>
  </nav>
 </section>
 <aside aria-label="Explore and inspect">
 <section>
  <h2>Find a node <kbd>/</kbd></h2><label>Search Sinhala, Pāli or English<input ref={searchInput} type="search" value={query} onChange={e=>search(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&matches.length){e.preventDefault();pick('node',matches[0].id);}}} placeholder="e.g. Dukkha, dhp278, ud1.1, iti1"/></label>
  {query.trim()&&<><p role="status" className="subtle">{matches.length} results{matches.length>30?' · showing 30':''}</p><ul className="results">{matches.slice(0,30).map(n=><li key={n.id}><button onClick={()=>pick('node',n.id)}><i style={{background:galaxyColor(n,data)}}/>{label(n,language)} <span className="subtle">{isContextual(n)?'Contextual phrase':normType(n.type)}</span></button></li>)}</ul></>}
 </section>
 <section>
  <h2>Sutta Path</h2><p className="subtle">Within the selected collection. Semantic relations first. If none connect the concepts, minimise non-semantic hops, then total hops. Browsing either way does not reverse a link’s meaning.</p>
  <div className="pair">{[[a,setA,'From'],[b,setB,'To']].map(([v,set,t])=><label key={t}>{t}<select value={v} onChange={e=>{set(e.target.value);setComputed(null);}}><option value="">Choose a concept</option>{options.map(n=><option value={n.id} key={n.id}>{label(n,language)}</option>)}</select></label>)}</div>
  <button className="primary" disabled={!a||!b} onClick={showPath}>Find shortest path</button>{computed&&<button onClick={()=>{setComputed(null);setA('');setB('');}}>Clear</button>}
  <div aria-live="polite">{computed&&(path?<><p>{path.edges.length} verified hops · {path.semanticOnly?'Semantic route':'Route includes verse or chapter links'}</p><ol className="path">{path.edges.map((id,index)=>{const e=scoped.edges.find(x=>x.id===id);return <li key={id}><details open><summary>{label(data.nodes.get(path.nodes[index]),language)} {e.source_id===path.nodes[index]?'→':'←'} {label(data.nodes.get(path.nodes[index+1]),language)}</summary><p className="subtle">{e.source_id!==path.nodes[index]&&'Traversed against the recorded direction · '}{edgeName(e.relation_type)} · {e.sutta_ref}{isSemantic(e,data)?' · semantic':''}</p><button className="link" onClick={()=>pick('edge',id)}>Open receipt drawer</button><EditorialNote edge={e}/><ReceiptBody edge={e} anchor={data.anchors.get(e.sutta_ref)}/></details></li>;})}</ol></>:<p>No verified path connects those concepts.</p>)}</div>
 </section>
 {journey&&<section className="journey-panel">
  <h2>{journey.title}</h2>
  <p className="subtle">{journey.description}</p>{!journey.complete&&<p role="status">Some steps are unavailable in this verified build.</p>}
  <ol className="journey-steps">{journey.steps.map((step,index)=><li key={index}><button type="button" disabled={!step.available} aria-current={journeyStep===index?'step':undefined} onClick={()=>openJourneyStep(step,index)}>{step.title} <small>{step.sutta_ref}</small></button></li>)}</ol>
  <div className="journey-actions">{journey.steps.findIndex((step,i)=>i>journeyStep&&step.available)>=0&&<button type="button" onClick={()=>{const next=journey.steps.findIndex((step,i)=>i>journeyStep&&step.available);openJourneyStep(journey.steps[next],next);}}>Next step →</button>}<button type="button" onClick={()=>{chooseJourney('');clearSelection();}}>Close journey</button></div>
 </section>}
 {node&&<section className="comparison-panel"><CrossTextComparison key={node.id} focus={node} data={data} language={language} onSelectReceipt={(ref,e)=>{receiptId(ref);setReceiptOverride(e&&e.sutta_ref===ref?e:null);drawer.current?.focus({preventScroll:true});}}/></section>}
 <section ref={drawer} aria-live="polite" className="receipt receipt-drawer" tabIndex={0} aria-label="Scrollable citation receipt drawer">
  <h2>Citation receipt</h2>
  {node&&<><h3>{label(node,language)}</h3>{isContextual(node)&&<p className="subtle">Contextual phrase, not a canonical concept hub.</p>}{node.description&&<p className="subtle">{node.description}</p>}</>}
  {edge&&<h3>{label(data.nodes.get(edge.source_id),language)} → {edgeName(edge.relation_type)} → {label(data.nodes.get(edge.target_id),language)}</h3>}
  {!shown?<p className="subtle">{selected?'No receipt on this node.':'Select a node or link in the graph, search results, or Sutta Path.'}</p>:<>
   {citations.length>1&&<label>Verified source passage<select value={shown.sutta_ref} onChange={e=>{setReceiptOverride(null);receiptId(e.target.value);}}>{receiptOverride&&!citations.some(e=>e.sutta_ref===shown.sutta_ref)&&<option value={shown.sutta_ref}>{shown.sutta_ref} · cross-text</option>}{citations.map(x=><option value={x.sutta_ref} key={x.sutta_ref}>{x.sutta_ref}</option>)}</select></label>}
   <span className="tag">{BOOKS[shown.book]?.label} · {shown.sutta_ref} · VERIFIED</span>
   <EditorialNote edge={shown}/><ReceiptBody edge={shown} anchor={data.anchors.get(shown.sutta_ref)}/>
  </>}
 </section>
 </aside>
 </main>}
 </div>;
}

createRoot(document.getElementById('root')).render(<App/>);
