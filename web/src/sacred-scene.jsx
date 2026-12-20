import React,{useState,useEffect,useRef} from 'react';
import {label,isSemantic,hubLabels,mainCluster,BOOKS,galaxyForce,galaxyColor,isContextual} from './logic.mjs';
import {t,relationLabel} from './i18n.mjs';
export const sacredColor=(n,data)=>{
 if(!isContextual(n)&&data.memberships.get(n.id)?.size===3&&n.type==='Concept')return '#E5B567';
 if(n.type==='Vagga')return '#F59E0B';
 if(isContextual(n))return '#AD9BBF';
 if(n.type==='Concept'||n.type==='Person')return '#5EEAD4';
 return galaxyColor(n,data);
};
const reduceMotion=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const during=ms=>reduceMotion()?0:ms;
export default function Cosmos({data,pick,path,selected,language,mode,onInspect}) {
 const host=useRef(null), graph=useRef(null), props=useRef({}), updateLabels=useRef(()=>{}),fitView=useRef(()=>{}),styleView=useRef(()=>{}),focusView=useRef(()=>{}),zoomView=useRef(()=>{}),orbitView=useRef(()=>{}),[failed,fail]=useState(false),[orbiting,setOrbiting]=useState(()=>!reduceMotion());
 const countFor=id=>data.links.get(id)?.length??0;
 props.current={pick,path,selected,language,countFor,orbiting};
 useEffect(()=>{
  let active=true, observer, instance, timer, settled=false, height=400,ticks=0,paintFrame=0,mix=.98;
  const groups=new Map(), sprites=new Map(), hubs=hubLabels(data), decorations=[];
  const idleParticles=new Set(mode==='canonical'?data.edges.filter(e=>isSemantic(e,data)).filter((_,i)=>i%5===0).slice(0,14).map(e=>e.id):[]);
  const blend=(a,b,t)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('');
  const cluster=mode==='full'&&data.collection!=='all'?mainCluster(data):null;
  const dispose=id=>{const item=sprites.get(id);if(!item)return;item.sprite.removeFromParent();item.sprite.material.map?.dispose();item.sprite.material.dispose();sprites.delete(id);};
  const fit=(duration=420,all=false)=>{const el=host.current;if(!el||!instance)return;const pad=Math.max(36,Math.min(118,Math.round(Math.min(el.clientWidth,el.clientHeight)*.135)));instance.zoomToFit(during(duration),pad,!all&&cluster?.size?(n=>cluster.has(n.id)):undefined);};
  fitView.current=fit;
  fail(false);
  (async()=>{
   try {
    const [{default:ForceGraph3D},THREE]=await Promise.all([import('3d-force-graph'),import('three')]);
    if(!active) return;
    instance=new ForceGraph3D(host.current,{controlType:'orbit',rendererConfig:{alpha:true,antialias:true}});
    instance.renderer().setClearAlpha(0);
    const controls=instance.controls();controls.autoRotateSpeed=.28;
    orbitView.current=()=>{controls.autoRotate=props.current.orbiting&&!reduceMotion()&&!props.current.selected&&!props.current.path;};
    orbitView.current();
    zoomView.current=delta=>{
      const current=instance.camera().position,target=controls.target;
      const shift=current.clone().sub(target),old=shift.length();if(!old)return;
      shift.setLength(Math.min(4600,Math.max(35,old*(delta<0?.74:1.35))));
      instance.cameraPosition(target.clone().add(shift),target,during(260));
    };
    graph.current=instance;
    const ringGeometry=new THREE.TorusGeometry(6, .22, 8, 40);
    const haloGeometry=new THREE.SphereGeometry(5.3,16,12);
    const ringMaterial=new THREE.MeshBasicMaterial({color:'#E5B567',transparent:true,opacity:.8});
    const haloMaterial=new THREE.MeshBasicMaterial({color:'#E5B567',transparent:true,opacity:.1,depthWrite:false,blending:THREE.AdditiveBlending});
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
    instance.graphData({nodes,links})
     .nodeLabel(n=>{
       const lang=props.current.language, card=document.createElement('div');card.className='sacred-tooltip';
       for(const [code,key] of [['si','sinhala'],['pi-Sinh','pali'],['en','en']]){
         const row=document.createElement('div');row.className='tooltip-row';
         const badge=document.createElement('small');badge.textContent=t(lang,{sinhala:'languageSinhala',pali:'languagePali',en:'languageEnglish'}[key]);
         const word=document.createElement('strong');word.lang=code;
         word.textContent=typeof n['name_'+key]==='string'&&n['name_'+key].trim()?n['name_'+key]:'—';
         row.append(badge,word);card.append(row);
       }
       const count=document.createElement('footer');count.textContent=t(lang,'verifiedLinks',{count:props.current.countFor(n.id)});card.append(count);
       return card;
     })
     .linkLabel(e=>safe(relationLabel(e.relation_type,props.current.language)+' · '+e.sutta_ref))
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
          const h=(emphasized?23:19)*.932/height;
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
        const mat=new THREE.SpriteMaterial({map:texture,transparent:true,depthWrite:false,depthTest:false,sizeAttenuation:false});
        mat.toneMapped=false;
        const sprite=new THREE.Sprite(mat), ratio=canvas.width/canvas.height, h=(emphasized?23:19)*.932/height;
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
      g.nodeColor(n=>selected?.id===n.id?'#F4F1EA':path&&highlightNodes.has(n.id)?'#E5B567':highlightNodes.has(n.id)?sacredColor(n,data):blend(sacredColor(n,data),'#384b65',value))
       .linkColor(e=>highlightEdges.has(e.id)?'#E5B567':blend(BOOKS[e.book]?.color??'#536886','#29384f',value));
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
  return()=>{active=false;cancelAnimationFrame(paintFrame);clearTimeout(timer);observer?.disconnect();for(const id of [...sprites.keys()])dispose(id);decorations.forEach(x=>x.dispose());updateLabels.current=()=>{};fitView.current=()=>{};zoomView.current=()=>{};orbitView.current=()=>{};focusView.current=()=>{};styleView.current=()=>{};instance?._destructor?.();graph.current=null;};
 },[data,mode]);
 useEffect(()=>{styleView.current();updateLabels.current();focusView.current(true);orbitView.current();},[path,selected]);
 useEffect(()=>orbitView.current(),[orbiting]);
 useEffect(()=>{updateLabels.current();},[language]);
 return <div className="canvas" aria-label={t(language,'graphRegion')}><div className="scene" ref={host}/>{failed?<div className="canvas-note glass webgl-fallback"><p>{t(language,'webglUnavailable')}</p><button type="button" onClick={onInspect}>{t(language,'openInspector')}</button></div>:<div className="camera-tools glass" role="group" aria-label={t(language,'cameraControls')}>
  <button type="button" aria-label={t(language,'zoomIn')} title={t(language,'zoomIn')} onClick={()=>zoomView.current(-1)}>+</button>
  <button type="button" aria-label={t(language,'zoomOut')} title={t(language,'zoomOut')} onClick={()=>zoomView.current(1)}>−</button>
  <button type="button" aria-label={t(language,'resetCamera')} title={t(language,'resetCamera')} onClick={()=>fitView.current(450,true)}>⌖</button>
  <button type="button" aria-label={t(language,orbiting?'orbitPause':'orbitPlay')} title={t(language,orbiting?'orbitPause':'orbitPlay')} disabled={reduceMotion()} onClick={()=>setOrbiting(!orbiting)}>{orbiting?'Ⅱ':'▷'}</button>
 </div>}</div>;
}
