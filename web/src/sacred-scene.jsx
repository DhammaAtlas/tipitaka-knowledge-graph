import {createCameraHomeStore} from './scene-camera-home.mjs';
import {createLabelGestureGuard} from './label-gesture.mjs';
import {createShaderWarmup} from './shader-warmup.mjs';
import {createCanonicalOrbBatch,createCanonicalOrbProxy} from './canonical-orb-batch.mjs';
import {createLayoutCache,createScreenPickCache} from './scene-projection-cache.mjs';
import {fixedPositionsChanged,fixedGalaxyPatchBlocker,reconcileFixedNodes,reconcileVerifiedLinks,headingLayoutChanged} from './scene-incremental.mjs';
import {onceSceneTeardown} from './scene-lifecycle.mjs';
import {haloRaster,galaxyDustRaster} from './scene-raster-cache.mjs';
import {linkWidthFor,nodeDetailFor,emphasizedParticleIds} from './focus-render-policy.mjs';
import {FIXED_GALAXY_LAYOUT_TICKS,createSettledGalaxyFit} from './scene-initialization.mjs';
import {createHeadingBatch,createHeadingHitProxy} from './heading-batch.mjs';
import {createFilamentBatch} from './filament-batch.mjs';
import React,{useState,useEffect,useRef} from 'react';
import {label,isSemantic,hubLabels,mainCluster,galaxyForce,isContextual,canonicalAttestationCount} from './logic.mjs';
import {t,relationLabel} from './i18n.mjs';
import {sceneFocus} from './scene-focus.mjs';
import {defaultGalaxyLabels,showGalaxyNodeLabel,spiralStars,isFlagshipHub} from './galaxy-model.mjs';
import {createDecorativeStarBatch,createDecorativeDustBatch} from './decorative-stars.mjs';
import {layoutLabels} from './label-layout.mjs';
import {framebufferPolicy,MAX_FRAMEBUFFER_PIXELS} from './framebuffer-policy.mjs';
import {ARMILLARY_PALETTE,centralRadius,portalRadius,orbitRadius,createArmillary,createBookGlass,advanceArmillary,createPortalOrbits} from './armillary-geometry.mjs';
import './scene-labels.css';

const GOLD='#E9C36B',TEAL='#6BC8A9',AMBER='#E4A865',LAVENDER='#A18FBD',TERRACOTTA='#C85A38';
const causal=new Set(['causes','conditions','leads_to','hinders','defiles']);
const liberating=new Set(['quells','quelled_by','restrains','counters','releases_from','realizes','transcends']);
const sufferingTerms=new Set(['dukkha','tanha','jati','jara','marana','samsara','dosa','lobha','moha','kodha','akusala','ignorance','lust','fear','grief','bad_destiny','niraya','avijja','upadana','ill_will','sensual_desire']);
const liberationTerms=new Set(['nibbana','liberation','ending_suffering','vimutti','freedom','arahant']);
const relationColor=e=>liberating.has(e.relation_type)||liberationTerms.has(e.target_id)&&e.relation_type==='leads_to'?TEAL:causal.has(e.relation_type)&&(sufferingTerms.has(e.source_id)||sufferingTerms.has(e.target_id))?TERRACOTTA:GOLD;
const bridge=(n,data)=>n.type==='Concept'&&!isContextual(n)&&canonicalAttestationCount(data,n.id)>=3;
export const sacredColor=(n,data)=>{
 if(n.galaxyHub||n.galaxyColor&&n.type!=='Collection')return ARMILLARY_PALETTE.gold;
 if(n.galaxyColor)return n.galaxyColor;
 if(bridge(n,data)||n.type==='Collection')return GOLD;
 if(['Collection','Vagga','Sutta'].includes(n.type))return AMBER;
 if(isContextual(n))return LAVENDER;
 return TEAL;
};
const reduceMotion=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const during=ms=>reduceMotion()?0:ms;
const entity=n=>n.type==='Concept'||n.type==='Person';
const finite=n=>n&&Number.isFinite(n.x)&&Number.isFinite(n.y)&&Number.isFinite(n.z);
const EMPTY=[];
export default function Cosmos({data:inputData,pick,path,selected,language,mode:inputMode,topic='all',onInspect,showAllLabels=false,onShowAllLabels,inspecting=false,filtersOpen=false,journeyEdgeIds=EMPTY,flyEdgeId=null,onZoomTier,onHover,onPortalReset}) {
 const host=useRef(null), layer=useRef(null), crowding=useRef(null), cameraBaselines=useRef(new Map()), previousView=useRef(null), live=useRef({}), api=useRef({}), sceneSerial=useRef(0), ownerRef=useRef(null), viewSpec=useRef(null), [viewEpoch,setViewEpoch]=useState(0), [failed,fail]=useState(false),[orbiting,setOrbiting]=useState(false);
 const data=inputData,mode=inputMode;
 live.current={pick,path,selected,language,orbiting,showAllLabels,inspecting,journeyEdgeIds,topic,filtersOpen,flyEdgeId,onZoomTier,onHover};
 // The mounted Canvas owns exactly one ForceGraph renderer/context, including
 // its camera and controls. A graph-view epoch owns only content resources.
 useEffect(()=>{
  const ownedHost=host.current;
  const owner={alive:true,g:null,promise:null,disposeView:null,manual:false,scope:null,viewUpdates:0,contentRebuilds:0,macroHomes:createCameraHomeStore()};
  ownerRef.current=owner;
  owner.ensure=()=>owner.promise??=Promise.all([import('3d-force-graph'),import('three')]).then(([{default:ForceGraph3D},THREE])=>{
    if(!owner.alive)return null;
    const renderStart=performance.now();
    const g=new ForceGraph3D(ownedHost,{controlType:'orbit',rendererConfig:{alpha:true,antialias:false}});
    owner.g=g;owner.serial=++sceneSerial.current;owner.defaults={charge:g.d3Force('charge'),center:g.d3Force('center'),strength:g.d3Force('link')?.strength()};
    g.showNavInfo(false);g.backgroundColor('rgba(11,10,8,0)');g.renderer().setClearAlpha(0);
    ownedHost.dataset.sceneInitSerial=String(owner.serial);ownedHost.dataset.sceneInitMs=(performance.now()-renderStart).toFixed(2);ownedHost.dataset.graphDataDigests='0';
    ownedHost.dataset.graphViewUpdates='0';ownedHost.dataset.graphContentRebuilds='0';
    return {g,THREE};
  });
  owner.destroy=onceSceneTeardown(()=>{owner.alive=false;owner.disposeView?.();},()=>{owner.shaderWarmup?.dispose();owner.g?._destructor?.();},()=>{ownedHost.replaceChildren();for(const key of Object.keys(ownedHost.dataset))delete ownedHost.dataset[key];});
  return ()=>{owner.destroy();if(ownerRef.current===owner)ownerRef.current=null;};
 },[]);
 useEffect(()=>{
  let data=inputData,mode=inputMode;
  viewSpec.current={data,mode};
  const owner=ownerRef.current,ownedHost=host.current,ownedLayer=layer.current,ownedHint=crowding.current,initStarted=performance.now();
  let alive=true,g,ownedWorld,observer,timer,frame,fade,settled=false,ticks=0,baseline=0,manualCamera=Boolean(owner?.manual),dirty=true,oldCamera='',last=0,userTierNavigation=false;
  const scope=mode+':'+data.collection,scopeChanged=owner.scope!==scope;
  let cameraMotionUntil=0;
  let returningPortal=false,returningMacroView=false,hoveredLink=null,tier="macro",previous=new Map(),width=1,height=1,focusSet=sceneFocus(data.edges,live.current),dimOpacity=1,hoveredId=null;
  const filamentMaterials=[],orbitMaterials=[],parts=[],spheres=new Map(),labelEls=new Map();let hubs=hubLabels(data),galaxyLabels=mode==='galaxy'?defaultGalaxyLabels(data):new Set();
  let compactGalaxyLabels=new Set([...galaxyLabels].slice(0,4));
  const cluster=mode==='full'&&data.collection!=='all'?mainCluster(data):null;
  const mark=()=>{dirty=true;};
  let pendingLabelValidation=null,deferredLabelInvalidation=false,deferredView=null;
  const labelGesture=createLabelGestureGuard({onChange:mark});
  const invalidateLabelLayout=()=>{
    if(labelGesture.locked()){deferredLabelInvalidation=true;mark();return;}
    deferredLabelInvalidation=false;
    // The CSS viewport can change before the throttled projection frame.
    // Never retain the old coordinate DOM while waiting for a new layout.
    for(const el of labelEls.values())el.remove();
    labelEls.clear();previous=new Map();pendingLabelValidation=null;mark();
    if(layer.current){delete layer.current.dataset.layoutWidth;delete layer.current.dataset.layoutHeight;delete layer.current.dataset.layoutLocale;}
    if(crowding.current)crowding.current.hidden=true;
  };
  const medium=window.matchMedia('(prefers-reduced-motion: reduce)');
  const updateMotion=()=>{if(g){g.controls().autoRotate=live.current.orbiting&&!medium.matches&&!focusSet.active;g.linkDirectionalParticleWidth(medium.matches?0:1.3);}mark();};
  const fit=(duration=450,all=false)=>{
    if(!g||!data.nodes.size||manualCamera&&!all&&!focusSet.active)return;
    if(all){manualCamera=false;owner.manual=false;}
    userTierNavigation=false;
    const pad=mode==='galaxy'?Math.round(Math.max(12,Math.min(35,Math.min(width,height)*.04))):Math.round(Math.max(37,Math.min(138,Math.min(width,height)*.15)));
    const macroHome=returningMacroView&&mode==='galaxy'&&data.collection==='all'&&!focusSet.active?owner.macroHomes.recall(width,height):null;
    if(mode==='galaxy'&&!macroHome){
      // Restore an oblique view of the XY book ring; then fit along the tilted camera direction.
      const target=g.controls().target,dist=Math.max(100,g.camera().position.distanceTo(target));
      const tilt=38*Math.PI/180;g.cameraPosition({x:target.x,y:target.y-dist*Math.sin(tilt),z:target.z+dist*Math.cos(tilt)},target,0);
      g.controls().update();g.camera().lookAt(g.controls().target);g.camera().updateMatrixWorld(true);
      host.current.dataset.galaxyTilt='38';
    }
    if(macroHome){
      returningPortal=false;g.cameraPosition(macroHome.position,macroHome.target,during(650));
      host.current.dataset.macroHomeRestored='true';
    }else if(returningPortal&&mode==='galaxy'){
      returningPortal=false;g.zoomToFit(during(650),pad);
    }else if(mode==='galaxy'&&width>=1000&&!live.current.inspecting&&!focusSet.active){
      g.zoomToFit(0,pad);
      const target=g.controls().target,offset=g.camera().position.clone().sub(target);
      if(offset.length()>0){offset.multiplyScalar(.89);const position=target.clone().add(offset);g.cameraPosition(position,target,during(duration));if(settled&&data.collection==='all')owner.macroHomes.remember(width,height,position,target);}
    }else g.zoomToFit(during(duration),pad,!all&&cluster?.size?n=>cluster.has(n.id):undefined);
    if(all||!baseline){clearTimeout(timer);timer=setTimeout(()=>{if(alive&&!manualCamera){baseline=g.camera().position.distanceTo(g.controls().target);cameraBaselines.current.set(mode+':'+data.collection+':'+width+'x'+height,baseline);if(settled&&mode==='galaxy'&&data.collection==='all'&&!focusSet.active&&!owner.macroHomes.recall(width,height))owner.macroHomes.remember(width,height,g.camera().position,g.controls().target);mark();}},during(macroHome?650:duration)+80);}
  };
  const ownedApi={fit,mark,orbit:updateMotion,deferView:(next,nextMode)=>{if(!labelGesture.pressed()){deferredView=null;return false;}deferredView={next,nextMode};return true;}};api.current=ownedApi;
  const teardown=onceSceneTeardown(
    ()=>{alive=false;labelGesture.cancel();cancelAnimationFrame(frame);cancelAnimationFrame(fade);clearTimeout(timer);observer?.disconnect();},
    ()=>g?.pauseAnimation?.(),
    ()=>{for(const item of parts){try{item.dispose();}catch{ /* continue releasing subsequent resources */ }}},
    ()=>ownedWorld?.removeFromParent(),
    ()=>{for(const el of labelEls.values())el.remove();labelEls.clear();ownedLayer?.replaceChildren();if(ownedLayer)for(const key of Object.keys(ownedLayer.dataset))delete ownedLayer.dataset[key];if(ownedHint)ownedHint.hidden=true;},
    ()=>{if(ownedHost)for(const key of Object.keys(ownedHost.dataset))if(!['sceneInitSerial','sceneInitMs','graphDataDigests','graphViewUpdates','graphContentRebuilds','shaderWarmup'].includes(key))delete ownedHost.dataset[key];},
    ()=>{if(api.current===ownedApi)api.current={};}
  );
  if(owner)owner.disposeView=teardown;
  fail(false);
  (async()=>{
   try {
    const engine=await owner.ensure();
    if(!alive||!engine)return;
    g=engine.g;const {THREE}=engine;
    g.pauseAnimation();ownedWorld=new THREE.Group();ownedWorld.name='sacred-view-resources';g.scene().add(ownedWorld);
    owner.scope=scope;owner.contentRebuilds++;
    ownedHost.dataset.graphContentRebuilds=String(owner.contentRebuilds);ownedHost.dataset.lastPatchBlocker=owner.lastPatchBlocker??'initial';
    if(scopeChanged){manualCamera=false;owner.manual=false;}
    const updateFramebuffer=(w,h)=>{
      const policy=framebufferPolicy(w,h,window.devicePixelRatio||1,mode);
      const renderer=g.renderer();
      if(renderer.getPixelRatio()!==policy.pixelRatio)renderer.setPixelRatio(policy.pixelRatio);
      host.current.dataset.framebufferPixelRatio=String(policy.pixelRatio);
      host.current.dataset.framebufferPixelBudget=String(MAX_FRAMEBUFFER_PIXELS);
      return policy;
    };
    updateFramebuffer(host.current.clientWidth,host.current.clientHeight);
    const controls=g.controls();controls.autoRotateSpeed=.28;controls.minDistance=65;controls.enableDamping=true;controls.dampingFactor=.09;controls.zoomSpeed=.85;
    const manualStart=()=>{manualCamera=true;owner.manual=true;userTierNavigation=true;clearTimeout(timer);if(!baseline){baseline=g.camera().position.distanceTo(controls.target);cameraBaselines.current.set(mode+':'+data.collection+':'+width+'x'+height,baseline);}mark();};
    controls.addEventListener('start',manualStart);parts.push({dispose:()=>controls.removeEventListener('start',manualStart)});
    const updateMaxDistance=()=>{controls.maxDistance=Math.max(4600,((data.galaxyFrame?.rx??0)+150)*4.6*Math.max(1,height/width));};
    updateMaxDistance();
    let nodes=[...data.nodes.values()].map(n=>{
       const p=mode==='galaxy'?data.positions?.get(n.id):null;
       return p?{...n,...p,fx:p.x,fy:p.y,fz:p.z}:{...n};
    });
    let links=data.edges.map(e=>({...e,source:e.source_id,target:e.target_id}));
    const nodeById=new Map(nodes.map(n=>[n.id,n])),linkById=new Map(links.map(e=>[e.id,e]));
    let eligibleCanonicalCount=nodes.filter(n=>n.node_tier==='canonical').length;
    const bookRoots=nodes.filter(n=>n.type==='Collection'),portal=mode==='galaxy'&&bookRoots.length===1;
    const portalBook=portal?bookRoots[0]:null;
    // A selected book lights its entire galaxy, but only a directly selected
    // concept/semantic neighbor needs close-up sphere tessellation.
    const closeDetail=(node)=>nodeDetailFor({mode,node,focused:focusSet.nodeIds.has(node.id)&&node.type!=='Collection',bridge:bridge(node,data)});
    const portalExtent=portalBook?portalRadius(portalBook,data.nodes,data.positions,data.decorations?.get(portalBook.id)?.radius??70):0;
    const portalHighlights=new Set(portal?nodes.filter(entity).sort((a,b)=>(data.links.get(b.id)?.length??0)-(data.links.get(a.id)?.length??0)||a.id.localeCompare(b.id)).slice(0,12).map(n=>n.id):[]);
    const glowVisible=(n,dim)=>!dim&&(mode!=='galaxy'||n.type==='Collection'||(portal?portalHighlights.has(n.id)||focusSet.nodeIds.has(n.id):!n.galaxyHub||galaxyLabels.has(n.id)||focusSet.nodeIds.has(n.id)));
    const glazes=new Map();let armillaryGroup=null,lastArmillaryFrame=0;
    const priorView=previousView.current;
    returningPortal=mode==='galaxy'&&!portal&&Boolean(priorView?.portal);returningMacroView=returningPortal;
    const enteringPortal=portal&&priorView&&!priorView.portal;
    const startExtent=portal&&priorView?.portal&&priorView.rootId===portalBook.id?priorView.extent:0;
    const animateScale=portal&&!medium.matches&&(enteringPortal||startExtent&&Math.abs(startExtent-portalExtent)>1);
    const initialScale=animateScale?Math.max(.20,Math.min(1.7,startExtent?startExtent/portalExtent:.28)):1;
    const transitionStart=performance.now(),transitionMs=520;
    let portalScale=initialScale;
    previousView.current={portal,rootId:portalBook?.id,extent:portalExtent};
    host.current.dataset.armillaryView=portal?'portal':mode==='galaxy'?'cosmos':'off';
    const dimMats=new Map(),brightMats=new Map();
    const geometry=new THREE.SphereGeometry(1,32,32),distantGeometry=new THREE.SphereGeometry(1,14,11);
    const macroOrbGeometry=new THREE.SphereGeometry(1,10,8),orbBboxGeometry=new THREE.BoxGeometry(2,2,2),orbBboxMaterial=new THREE.MeshBasicMaterial({visible:false});
    const ringGeometry=new THREE.TorusGeometry(1,.025,portal?12:8,portal?48:32),glassGeometry=new THREE.SphereGeometry(1,portal?32:20,portal?20:12);
    const ringMat=new THREE.MeshBasicMaterial({color:GOLD,transparent:true,opacity:.78,depthWrite:false});
    const canvas=haloRaster(document);
    const haloTexture=new THREE.CanvasTexture(canvas);const haloMat=new THREE.SpriteMaterial({map:haloTexture,color:GOLD,transparent:true,opacity:.56,depthWrite:false,blending:THREE.AdditiveBlending});
    parts.push(geometry,distantGeometry,macroOrbGeometry,orbBboxGeometry,orbBboxMaterial,ringGeometry,glassGeometry,ringMat,haloTexture,haloMat);
    // Decorative, deterministic galaxy light texture. It encodes no additional text,
    // concept, node or link. Point objects still represent the bounded real catalog.
    const disk=mode==='galaxy'?galaxyDustRaster(document):null;
    const diskTexture=disk?new THREE.CanvasTexture(disk):null;
    if(diskTexture){diskTexture.colorSpace=THREE.SRGBColorSpace;parts.push(diskTexture);}
    const material=(color,dim)=>{
      const palette=dim?dimMats:brightMats;
      if(!palette.has(color)){
        const m=new THREE.MeshPhongMaterial({color,shininess:72,specular:'#f5dda5',emissive:color,emissiveIntensity:.19,transparent:dim,opacity:dim?dimOpacity:1,depthWrite:!dim});
        parts.push(m);palette.set(color,m);
      }
      return palette.get(color);
    };
    const ambient=new THREE.HemisphereLight('#f0e7d8','#251b12',1.1),keyLight=new THREE.DirectionalLight('#fff3cf',1.65),fill=new THREE.DirectionalLight('#c4a676',.62);
    keyLight.position.set(-14,20,26);fill.position.set(12,-9,-16);ownedWorld.add(ambient,keyLight,fill);
    const stars=new Float32Array(2250),starColors=new Float32Array(stars.length);
    let seed=7303;const next=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;};
    for(let i=0;i<stars.length;i+=3){const z=next()*2-1,p=next()*Math.PI*2,r=1500+next()*1200;stars[i]=r*Math.sqrt(1-z*z)*Math.cos(p);stars[i+1]=r*Math.sqrt(1-z*z)*Math.sin(p);stars[i+2]=r*z;const b=.25+next()*.42;starColors[i]=b;starColors[i+1]=b*.89;starColors[i+2]=b*.70;}
    const sky=new THREE.BufferGeometry();sky.setAttribute('position',new THREE.BufferAttribute(stars,3));sky.setAttribute('color',new THREE.BufferAttribute(starColors,3));
    const starlight=new THREE.PointsMaterial({size:1.2,sizeAttenuation:false,vertexColors:true,transparent:true,opacity:.56,depthWrite:false});
    parts.push(sky,starlight);const skyPoints=new THREE.Points(sky,starlight);skyPoints.raycast=()=>{};ownedWorld.add(skyPoints);
    let filamentBatch=null;const filamentEntries=[];
    if(mode==='galaxy'){
      const {rx=0,ry=0}=data.galaxyFrame??{};
      const armRadius=portal?portalExtent:centralRadius(data.nodes,data.positions);
      if(armRadius){
        const arm=createArmillary(THREE,armRadius,{portal});
        if(portal){const p=data.positions.get(portalBook.id);arm.group.position.set(p.x,p.y,p.z);}
        armillaryGroup=arm.group;armillaryGroup.scale.setScalar(portalScale);ownedWorld.add(arm.group);parts.push(...arm.resources);orbitMaterials.push(...arm.materials);
        host.current.dataset.armillaryRings=String(arm.group.userData.armillaryRings);
        if(portal){const orbits=createPortalOrbits(THREE,portalBook,data.nodes,data.positions);ownedWorld.add(orbits.group);parts.push(...orbits.resources);orbitMaterials.push(...orbits.materials);host.current.dataset.portalOrbits=String(orbits.group.children.length);}
        else delete host.current.dataset.portalOrbits;
      }
      if(rx>0&&ry>0){
        // Guide orbits are decorative geometry, not graph nodes or claims.
        for(const [fraction,opacity] of [[.72,.10],[1,.18]]){
          const points=Array.from({length:180},(_,i)=>{const a=i/180*Math.PI*2;return new THREE.Vector3(rx*fraction*Math.cos(a),ry*fraction*Math.sin(a),-25);});
          const geo=new THREE.BufferGeometry().setFromPoints(points),mat=new THREE.LineBasicMaterial({color:'#D7B16A',transparent:true,opacity,depthWrite:false,blending:THREE.AdditiveBlending});
          parts.push(geo,mat);orbitMaterials.push({mat,opacity});const line=new THREE.LineLoop(geo,mat);line.raycast=()=>{};ownedWorld.add(line);
        }
        const centerMat=haloMat.clone();centerMat.color.set('#D4AF37');centerMat.opacity=.48;parts.push(centerMat);const centralGlow=new THREE.Sprite(centerMat);centralGlow.scale.set(470,360,1);centralGlow.position.set(0,0,-35);centralGlow.raycast=()=>{};ownedWorld.add(centralGlow);
        orbitMaterials.push({mat:centerMat,opacity:.48});
        const nucleusMat=haloMat.clone();nucleusMat.color.set('#F5DE96');nucleusMat.opacity=.36;parts.push(nucleusMat);const nucleus=new THREE.Sprite(nucleusMat);nucleus.scale.setScalar(178);nucleus.position.set(0,0,-19);nucleus.raycast=()=>{};ownedWorld.add(nucleus);orbitMaterials.push({mat:nucleusMat,opacity:.36});
      }
      for(const e of data.filaments??[]){
        const a=data.positions.get(e.source_id),b=data.positions.get(e.target_id);
        if(!a||!b)continue;
        const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||1,side=(e.arcIndex%2===0?1:-1)*(1+Math.floor(e.arcIndex/2)*.14);
        const offset=Math.min(230,d*.33)*side;
        const curve=new THREE.CubicBezierCurve3(new THREE.Vector3(a.x,a.y,a.z),
          new THREE.Vector3(a.x+dx*.22-dy/d*offset,a.y+dy*.22+dx/d*offset,a.z+80),
          new THREE.Vector3(a.x+dx*.76-dy/d*offset*.62,a.y+dy*.76+dx/d*offset*.62,b.z+45),
          new THREE.Vector3(b.x,b.y,b.z));
        const weight=Math.min(1,Math.log2(1+e.count)/10),opacity=.24;
        filamentEntries.push({e,curve,weight,opacity});
      }
      filamentBatch=createFilamentBatch(THREE,filamentEntries,{color:ARMILLARY_PALETTE.gold});
      if(filamentBatch){ownedWorld.add(filamentBatch.group);parts.push(filamentBatch);filamentMaterials.push(...filamentBatch.records);}
    }
    host.current.dataset.filamentBatchDrawObjects=String(filamentBatch?2:0);
    host.current.dataset.filamentBatchCurves=String(filamentBatch?.count??0);
    const decorativeGroups=mode==='galaxy'?nodes.filter(n=>n.type==='Collection'&&data.positions?.has(n.id)).map(n=>{
      const decor=data.decorations?.get(n.id);
      return {id:n.id,origin:data.positions.get(n.id),color:sacredColor(n,data),stars:spiralStars(n.id,decor,decor?.angle),radius:decor?.radius??0,angle:decor?.angle??0};
    }):[];
    const decorativeStars=createDecorativeStarBatch(THREE,decorativeGroups,{map:haloTexture,size:3.8,defaultOpacity:portal?.46:.70});
    const decorativeDust=createDecorativeDustBatch(THREE,decorativeGroups,{map:diskTexture,defaultOpacity:portal?.16:.40});
    if(decorativeStars){ownedWorld.add(decorativeStars.points);parts.push(decorativeStars);}
    if(decorativeDust){ownedWorld.add(decorativeDust.mesh);parts.push(decorativeDust);}
    host.current.dataset.decorativeStarBatches=String(decorativeStars?1:0);
    host.current.dataset.decorativeDustBatches=String(decorativeDust?1:0);
    host.current.dataset.decorativeStars=String(decorativeStars?.count??0);
    host.current.dataset.luminousGalaxies=String(decorativeDust?.bookCount??0);
    const glowColors=new Map();
    const glowMaterial=color=>{
      if(!glowColors.has(color)){const m=haloMat.clone();m.color.set(color);m.opacity=.49;glowColors.set(color,m);parts.push(m);}
      return glowColors.get(color);
    };
    const radius=n=>mode==='galaxy'&&n.type==='Collection'?10:mode==='galaxy'&&n.galaxyHub?(n.id==='nibbana'?11:galaxyLabels.has(n.id)?7.5:3.15):mode==='galaxy'&&entity(n)?4.2:mode==='galaxy'&&n.type==='Sutta'?2.35:mode==='galaxy'&&n.type==='Vagga'?3.6:isContextual(n)?3.15:bridge(n,data)?6.4:n.type==='Vagga'?5.2:['Verse','Segment'].includes(n.type)?2.25:4.2;
    const orbSize=(n,focused)=>radius(n)*(mode==='galaxy'&&focused&&!n.galaxyHub&&entity(n)?1.35:1);
    const orbBatch=mode==='galaxy'?createCanonicalOrbBatch(THREE,nodes,{
      highGeometry:geometry,lowGeometry:portal?distantGeometry:macroOrbGeometry,radius,
      color:n=>sacredColor(n,data),detail:closeDetail,dimOpacity
    }):null;
    const publishOrbCounters=()=>{
      const n=String(orbBatch?.count??0),draws=String(orbBatch?.drawObjects??0);
      if(ownedHost.dataset.canonicalOrbInstances!==n)ownedHost.dataset.canonicalOrbInstances=n;
      if(ownedHost.dataset.canonicalOrbDrawObjects!==draws)ownedHost.dataset.canonicalOrbDrawObjects=draws;
    };
    if(orbBatch){ownedWorld.add(orbBatch.group);parts.push(orbBatch);}
    publishOrbCounters();
    let headingBatch=mode==='galaxy'?createHeadingBatch(THREE,nodes,{radius,color:n=>sacredColor(n,data)}):null;
    if(headingBatch){ownedWorld.add(headingBatch.group);parts.push(headingBatch);}
    host.current.dataset.headingBatchInstances=String(headingBatch?.count??0);
    host.current.dataset.headingBatchDrawObjects=String(headingBatch?2:0);
    const appHost=ownedHost.closest('.sacred');
    const overlaySelectors=['.masthead','.portal-return','.filter-drawer:not([hidden])','.legend','.camera-tools','.all-label-toggle','.reading-dock','.scene-label-hint:not([hidden])','.inspector'];
    const layoutCache=createLayoutCache(()=>{
      const bounds=ownedHost.getBoundingClientRect(),layerBounds=ownedLayer?.getBoundingClientRect();
      const overlayRects=new Map(overlaySelectors.flatMap(sel=>{
        const el=appHost?.querySelector(sel);return el?[[sel,el.getBoundingClientRect()]]:[];
      }));
      return {bounds,layerBounds,overlayRects};
    });
    const invalidateDOMLayout=(ms=0)=>{layoutCache.invalidate(ms);mark();};
    api.current.invalidateLayout=invalidateDOMLayout;
    const updateProjection=(layout=layoutCache.get())=>{
      const camera=g.camera(),view=camera.view;
      if(!live.current.inspecting){if(view?.enabled)camera.clearViewOffset();return;}
      const {bounds,overlayRects}=layout,inspector=overlayRects.get('.inspector');
      if(!inspector)return;
      const mobile=width<641;
      const safeW=mobile?width:Math.max(width*.52,Math.min(width,inspector.left-bounds.left));
      const header=overlayRects.get('.masthead'),yStart=header?Math.min(height*.26,header.bottom-bounds.top+20):0;
      const safeH=mobile?Math.max(yStart+100,Math.min(height,inspector.top-bounds.top)):height;
      const desiredY=mobile?(safeH+yStart)/2:height/2;
      const ox=Math.round((width-safeW)/2),oy=Math.round(height/2-desiredY);
      if(view?.enabled&&view.fullWidth===width&&view.fullHeight===height&&view.offsetX===ox&&view.offsetY===oy)return;
      camera.setViewOffset(width,height,ox,oy,width,height);
    };
    let pointerFlightGuard=()=>{};
    const focus=(force=false)=>{
      if(!medium.matches){cameraMotionUntil=performance.now()+520;pointerFlightGuard();}
      updateProjection();
      const {selected,path,flyEdgeId}=live.current, edge=selected?.kind==='edge'?linkById.get(selected.id):null;
      const flying=focusSet.flight?linkById.get(flyEdgeId):null;
      let ids=flying?[flying.source_id,flying.target_id]:path?.nodes??(edge?[edge.source_id,edge.target_id]:selected?.kind==='node'?[selected.id]:[]);
      if(flying)host.current.dataset.flyFocusEdge=flying.id;else delete host.current.dataset.flyFocusEdge;
      if(selected?.kind==='node'&&selected.id.startsWith('galaxy:'))ids=nodes.filter(n=>n.galaxy===selected.id.slice(7)).map(n=>n.id);
      if(!path&&!edge&&selected?.kind==='node'&&focusSet.neighbors.size>0&&focusSet.neighbors.size<=15)
        ids=[...ids,...focusSet.neighbors];
      const group=ids.map(id=>nodeById.get(id)).filter(finite);
      if(portal&&selected?.kind==='node'&&selected.id===portalBook.id){
        userTierNavigation=false;
        const p=data.positions.get(portalBook.id);
        const target=new THREE.Vector3(p.x,p.y,p.z);
        const tilt=38*Math.PI/180, distance=Math.max(180,portalExtent*3.5*Math.max(1,height/width));
        g.cameraPosition({x:target.x,y:target.y-distance*Math.sin(tilt),z:target.z+distance*Math.cos(tilt)},target,during(520));return;
      }
      if(!group.length){if(force)fit();return;}
      userTierNavigation=false;
      if(group.length>1){
        if(mode==='galaxy'&&!flying&&!path&&selected?.kind==='node'){
          const target=group.reduce((v,n)=>v.add(new THREE.Vector3(n.x,n.y,n.z)),new THREE.Vector3()).multiplyScalar(1/group.length);
          const extent=Math.max(...group.map(n=>target.distanceTo(new THREE.Vector3(n.x,n.y,n.z))));
          const offset=g.camera().position.clone().sub(controls.target).normalize();
          const distance=Math.max(130,extent*3.2+60);g.cameraPosition(target.clone().add(offset.multiplyScalar(distance)),target,during(520));return;
        }
        const subset=new Set(group.map(n=>n.id));g.zoomToFit(during(flying?1120:520),Math.max(48,Math.min(118,width*.19)),n=>subset.has(n.id));return;}
      const [target]=group,delta=g.camera().position.clone().sub(target),scale=delta.length()||1;
      const distance=Math.max(90,Math.min(212,width*.30));
      g.cameraPosition({x:target.x+delta.x/scale*distance,y:target.y+delta.y/scale*distance,z:target.z+(delta.z||1)/scale*distance},target,during(490));
    };
    api.current.focus=focus;
    api.current.zoom=delta=>{
      const target=controls.target,offset=g.camera().position.clone().sub(target),old=offset.length();
      if(old){manualStart();offset.setLength(Math.min(controls.maxDistance,Math.max(65,old*(delta<0?.74:1.35))));g.cameraPosition(target.clone().add(offset),target,during(240));mark();}
    };
    // A zero-tick engine-stop fires before ForceGraph publishes world
    // transforms. Its premature zoomToFit compressed a 12-book universe
    // to a 65-unit camera minimum and stranded every label/summary curve.
    const settledGalaxyFit=createSettledGalaxyFit({
      isAlive:()=>alive,updateWorld:()=>g.scene().updateMatrixWorld(true),
      commitFit:()=>{settled=true;if(scopeChanged||!owner.manual)focus(true);mark();host.current.dataset.galaxyFitCommitted='true';}
    });
    parts.push({dispose:()=>settledGalaxyFit.cancel()});
    if(mode==='galaxy')host.current.dataset.galaxyFitCommitted='false';
    else delete host.current.dataset.galaxyFitCommitted;
    const refreshFilaments=()=>{for(const {mat,opacity,e} of filamentMaterials){
        const selectedId=live.current.selected?.kind==='node'?live.current.selected.id:null;
        const highlighted=e&&(live.current.selected?.id===e.id||e.source_id===selectedId||e.target_id===selectedId||e.source_id===hoveredId||e.target_id===hoveredId);
        mat.opacity=highlighted?(opacity===.24?.88:.15):focusSet.active?opacity*.21:e?.dim?opacity*.18:opacity;
      }filamentBatch?.commit();};
    ownedHost.dataset.graphDataDigests=String(Number(ownedHost.dataset.graphDataDigests??0)+1);
    g.graphData({nodes,links}).showNavInfo(false).enableNodeDrag(mode!=='galaxy').optimizeLinkRendering(mode==='galaxy').linkResolution(mode==='galaxy'?4:6).linkDirectionalArrowResolution(mode==='galaxy'?5:8).enablePointerInteraction(mode!=='galaxy')
      .nodeLabel(n=>{
        const lang=live.current.language,card=document.createElement('div');card.className='sacred-tooltip';
        const word=document.createElement('strong');word.lang=lang==='pali'?'pi-Sinh':lang==='sinhala'?'si':'en';word.textContent=label(n,lang);card.lang=word.lang;card.append(word);
        const count=document.createElement('footer');
        const dec=data.decorations?.get(n.id);
        const known=[...data.entityAttestations?.get(n.id)?.values()??[]].reduce((sum,value)=>sum+value,0);
        count.textContent=dec?t(lang,'bookReceiptSummary',{receipts:dec.receipts,suttas:dec.suttas}):known?t(lang,'indexedAttestations',{count:known}):t(lang,'verifiedLinks',{count:data.links.get(n.id)?.length??0});
        card.append(count);
        if(dec){const arcs=(data.filaments??[]).filter(f=>f.target_id===n.id);if(arcs.length){const arcCount=document.createElement('footer');arcCount.textContent=t(lang,'arcAttestations',{count:arcs.reduce((sum,f)=>sum+f.count,0)});card.append(arcCount);}}
        return card;
      })
      .linkLabel(e=>{const language=live.current.language,caption=document.createElement('span');caption.className='scene-link-tooltip';caption.lang=language==='pali'?'pi-Sinh':language==='sinhala'?'si':'en';caption.textContent=label(data.nodes.get(e.source_id),language)+' → '+relationLabel(e.relation_type,language)+' → '+label(data.nodes.get(e.target_id),language)+' · '+e.sutta_ref;return caption;})
      .nodeThreeObject(n=>{
        if(headingBatch?.has(n.id)){
          const proxy=createHeadingHitProxy(THREE,radius(n)*(focusSet.selectedNodes.has(n.id)?1.25:1));spheres.set(n.id,{heading:true,proxy,node:n});return proxy;
        }
        const selectedBook=live.current.selected?.kind==='node'&&live.current.selected.id.startsWith('galaxy:')?live.current.selected.id.slice(7):null;
        const r=radius(n),focused=focusSet.nodeIds.has(n.id)||Boolean(selectedBook&&n.galaxy===selectedBook),dim=focusSet.active&&!focused,isOrb=Boolean(orbBatch?.has(n.id));
        const group=isOrb?createCanonicalOrbProxy(THREE,orbSize(n,focused),orbBboxGeometry,orbBboxMaterial):new THREE.Group();
        // The real graph root remains the raycast target. Only the orb
        // sphere's rendering moves into the independent instanced batch.
        const ball=isOrb?null:new THREE.Mesh(closeDetail(n)==='low'?distantGeometry:geometry,material((focusSet.selectedNodes.has(n.id)||focusSet.routeNodes.has(n.id))?GOLD:sacredColor(n,data),dim));
        if(ball){ball.scale.setScalar(r);group.add(ball);}let ring,halo;
        if(bridge(n,data)){halo=new THREE.Sprite(haloMat);halo.scale.setScalar(r*4.3);group.add(halo);ring=new THREE.Mesh(ringGeometry,ringMat);ring.scale.setScalar(r*1.21);ring.rotation.set(.38,.45,.18);group.add(ring);ring.visible=halo.visible=glowVisible(n,dim);}
        if(!halo&&mode==='galaxy'&&(n.galaxyColor||n.galaxyHub)){halo=new THREE.Sprite(glowMaterial(sacredColor(n,data)));halo.scale.setScalar(r*(n.type==='Collection'?7:4.5));group.add(halo);halo.visible=glowVisible(n,dim);}
        if(mode==='galaxy'&&n.type==='Collection'){
          const decor=data.decorations?.get(n.id);
          const shellRadius=portal?portalExtent:orbitRadius(decor);
          if(shellRadius){
            const glaze=createBookGlass(THREE,glassGeometry,shellRadius,{portal,color:sacredColor(n,data)});
            group.add(glaze.mesh);parts.push(...glaze.resources);glaze.setDim(dim);glazes.set(n.id,glaze);if(portal)glaze.mesh.scale.setScalar(shellRadius*portalScale);
            host.current.dataset.bookGlazes=String(glazes.size);
          }
          if(decor?.count){
            const nucleus=new THREE.Sprite(glowMaterial(portal?sacredColor(n,data):'#fff3d2'));nucleus.scale.setScalar(decor.radius*.72);nucleus.visible=!dim;nucleus.raycast=()=>{};group.add(nucleus);
            if(halo)group.remove(halo);halo=nucleus;
          }
        }
        if(ring)ring.raycast=()=>{};if(halo)halo.raycast=()=>{};spheres.set(n.id,{ball,ring,halo,node:n,orb:isOrb,proxy:isOrb?group:null});return group;
      })
      .nodeThreeObjectExtend(false)
      .nodeVal(n=>radius(n))
      .onNodeClick(n=>live.current.pick('node',n.id))
      .onNodeHover(n=>{const next=n?.id??null;if(next!==hoveredId){hoveredId=next;refreshFilaments();}live.current.onHover?.('node',n?.id);mark();})
      .onLinkClick(e=>live.current.pick('edge',e.id))
      .onLinkHover(e=>{const id=e?.id??null;if(id!==hoveredLink){hoveredLink=id;live.current.onHover?.('edge',id);style();}})
      .cooldownTicks(mode==='galaxy'?FIXED_GALAXY_LAYOUT_TICKS:140)
      .onEngineTick(()=>{mark();if((++ticks===22||ticks===64)&&!manualCamera)focus(true);})
      .onEngineStop(()=>{
        mark();
        if(mode==='galaxy'&&!settled)settledGalaxyFit.schedule();
        else if(mode==='galaxy')mark();
        else {settled=true;if(scopeChanged||!owner.manual)focus(true);}
      });
    if(!medium.matches&&enteringPortal){
      const p=data.positions.get(portalBook.id),d=portalExtent*5.0;
      g.cameraPosition({x:p.x,y:p.y-d*.62,z:p.z+d*.78},p,0);
    }else if(!medium.matches&&returningPortal){
      const p=data.positions?.get(priorView.rootId);
      if(p){const d=Math.max(250,priorView.extent*1.35);g.cameraPosition({x:p.x,y:p.y-d*.62,z:p.z+d*.78},p,0);}
    }
    if(mode==='galaxy'){
      // All galaxy positions are explicitly fixed. Keep the link force at
      // zero strength so D3 still resolves source/target identifiers.
      g.d3Force('charge',null);g.d3Force('center',null);g.d3Force('link')?.strength(0);
    }else{
      g.d3Force('charge',owner.defaults.charge);g.d3Force('center',owner.defaults.center);g.d3Force('link')?.strength(owner.defaults.strength);
      g.d3Force('charge')?.strength(mode==='full'?-30:-90);
      g.d3Force('link')?.distance(mode==='full'?47:77);
    }
    g.d3Force('book-galaxies',null);
    if(mode!=='galaxy'&&data.collection==='all'&&new Set(links.map(e=>e.book)).size>1)g.d3Force('book-galaxies',galaxyForce(data.memberships,mode,data.books));
    let idleParticles=new Set((mode==='canonical'||mode==='galaxy')?links.filter(e=>isSemantic(e,data)).filter((_,i)=>i%5===0).slice(0,14).map(e=>e.id):[]);
    let lastLinkPresentation=null;
    const style=()=>{
      const styleStart=performance.now();
      focusSet=sceneFocus(links,live.current);pointerFlightGuard();
      cancelAnimationFrame(fade);
      const start=performance.now(),old=dimOpacity,target=focusSet.active?.14:1;
      const animate=now=>{
        const p=Math.min(1,(now-start)/220);
        dimOpacity=old+(target-old)*(1-Math.pow(1-p,3));
        for(const m of dimMats.values())m.opacity=dimOpacity;orbBatch?.setDimOpacity(dimOpacity);
        if(alive&&p<1)fade=requestAnimationFrame(animate);
      };
      if(medium.matches||mode==='full'){dimOpacity=target;for(const m of dimMats.values())m.opacity=target;orbBatch?.setDimOpacity(target);}
      else fade=requestAnimationFrame(animate);
      const selectedBook=live.current.selected?.kind==='node'&&live.current.selected.id.startsWith('galaxy:')?live.current.selected.id.slice(7):null;
      // Style new headings before ForceGraph's asynchronous node digest as
      // well as retained proxies, so focused additions never flash full-bright.
      if(headingBatch)for(const node of nodes)if(headingBatch.has(node.id)){
        const id=node.id,focused=focusSet.nodeIds.has(id)||Boolean(selectedBook&&node.galaxy===selectedBook),dim=focusSet.active&&!focused||!!node.topicDim&&!focused;
        headingBatch.setStyle(id,{size:radius(node)*(focusSet.selectedNodes.has(id)?1.25:1),color:(focusSet.selectedNodes.has(id)||focusSet.routeNodes.has(id))?GOLD:sacredColor(node,data),dim});
      }
      if(orbBatch)for(const node of nodes)if(orbBatch.has(node.id)){
        const id=node.id,focused=focusSet.nodeIds.has(id)||Boolean(selectedBook&&node.galaxy===selectedBook),dim=focusSet.active&&!focused||!!node.topicDim&&!focused;
        orbBatch.setStyle(id,{size:orbSize(node,focused),color:(focusSet.selectedNodes.has(id)||focusSet.routeNodes.has(id))?GOLD:sacredColor(node,data),dim,detail:closeDetail(node)});
      }
      for(const [id,{ball,ring,halo,node,heading,orb,proxy}] of spheres){
        const focused=focusSet.nodeIds.has(id)||Boolean(selectedBook&&node.galaxy===selectedBook),dim=focusSet.active&&!focused||!!node.topicDim&&!focused;
        if(heading){
          const size=radius(node)*(focusSet.selectedNodes.has(id)?1.25:1);
          proxy.userData.hitRadius=size;continue;
        }
        if(orb)proxy.setHitRadius(orbSize(node,focused));
        else{
          ball.geometry=closeDetail(node)==='low'?distantGeometry:geometry;
          ball.material=material((focusSet.selectedNodes.has(id)||focusSet.routeNodes.has(id))?GOLD:sacredColor(node,data),dim);
          ball.scale.setScalar(orbSize(node,focused));
        }
        const lit=glowVisible(node,dim);
        if(ring)ring.visible=lit;if(halo)halo.visible=lit;
        decorativeStars?.setOpacity(id,dim?.13:portal?.46:.70);
        decorativeDust?.setOpacity(id,dim?.10:portal?.16:.40);
        glazes.get(id)?.setDim(dim);
      }
      headingBatch?.commit();orbBatch?.commit();publishOrbCounters();decorativeStars?.commit();decorativeDust?.commit();
      refreshFilaments();
      for(const {mat,opacity} of orbitMaterials)mat.opacity=focusSet.active?opacity*.65:opacity;
      const signature=JSON.stringify([focusSet.active,[...focusSet.focusEdges].sort(),hoveredLink,focusSet.flight,live.current.flyEdgeId,medium.matches]);
      if(signature!==lastLinkPresentation){
        lastLinkPresentation=signature;
        const particleIds=mode==='galaxy'?emphasizedParticleIds(links,focusSet.focusEdges,e=>isSemantic(e,data)):focusSet.focusEdges;
        g.linkColor(e=>hoveredLink===e.id||focusSet.focusEdges.has(e.id)?GOLD:focusSet.active?'rgba(94,156,135,0.14)':e.relation_type==='part_of'?AMBER:relationColor(e))
         .linkCurvature(e=>isSemantic(e,data)?(e.relation_type==='contrasts_with'?-.14:.18):0)
         .linkWidth(e=>linkWidthFor({mode,focusActive:focusSet.active,focused:focusSet.focusEdges.has(e.id),hovered:hoveredLink===e.id,flying:focusSet.flight&&e.id===live.current.flyEdgeId}))
         .linkDirectionalArrowLength(e=>isSemantic(e,data)&&(!focusSet.active||focusSet.focusEdges.has(e.id)||hoveredLink===e.id)?2.55:0)
         .linkDirectionalArrowRelPos(.68)
         .linkDirectionalParticles(e=>!medium.matches&&isSemantic(e,data)&&(particleIds.has(e.id)||focusSet.flight&&e.id===live.current.flyEdgeId||(!focusSet.active&&idleParticles.has(e.id)))?(focusSet.flight&&e.id===live.current.flyEdgeId?2:1):0)
         .linkDirectionalParticleSpeed(.006).linkDirectionalParticleWidth(1.3).linkOpacity(.72);
        // A same-identity graph-data digest republishes bundled link transforms
        // through the bounded fixed layout. The locked engine's reheat method
        // incorrectly calls a missing resetCountdown on internal state.
        // Reuse every original node/edge object, not a rebuilt Three scene.
        if(mode==='galaxy'&&settled){ownedHost.dataset.graphDataDigests=String(Number(ownedHost.dataset.graphDataDigests??0)+1);g.graphData({nodes,links});}
      }
      updateMotion();mark();ownedHost.dataset.lastStyleMs=(performance.now()-styleStart).toFixed(2);
    };
    api.current.style=style;
    const metrics=document.createElement('canvas').getContext('2d'),measurements=new Map(),vec=new THREE.Vector3(),segmenter=typeof Intl.Segmenter==='function'?new Intl.Segmenter(undefined,{granularity:'grapheme'}):null;
    const projection=(x,y,z)=>{
      vec.set(x,y,z).project(g.camera());
      if(!Number.isFinite(vec.x)||!Number.isFinite(vec.y)||vec.z<-1||vec.z>1||Math.abs(vec.x)>1.05||Math.abs(vec.y)>1.05)return null;
      return {x:(vec.x+1)*width/2,y:(1-vec.y)*height/2};
    };
    const measure=(caption,font)=>{
      const cap=Math.floor(Math.min(width*.44,width<640?150:220));
      const k=[caption,font,cap].join('\0');
      if(measurements.has(k))return measurements.get(k);
      metrics.font='650 '+font+'px "Noto Sans Sinhala", system-ui, sans-serif';
      let text=caption;
      if(metrics.measureText(text).width+13>cap){
       const graphemes=segmenter?[...segmenter.segment(caption)].map(x=>x.segment):[...caption];
       let lo=1,hi=graphemes.length-1;
       while(lo<hi){const mid=Math.ceil((lo+hi)/2);if(metrics.measureText(graphemes.slice(0,mid).join('')+'…').width+13<=cap)lo=mid;else hi=mid-1;}
       text=graphemes.slice(0,lo).join('')+'…';
      }
      const result={caption:text,width:Math.max(22,Math.min(cap,Math.ceil(metrics.measureText(text).width)+13)),height:Math.ceil(font*1.32+7)};
      if(measurements.size>2400)measurements.clear();measurements.set(k,result);return result;
    };
    const syncViewport=(layout=layoutCache.get())=>{
      const rect=layout.bounds;if(!rect)return false;
      const w=Math.floor(rect.width),h=Math.floor(rect.height);
      if(!w||!h||w===width&&h===height)return false;
      invalidateLabelLayout();width=w;height=h;baseline=cameraBaselines.current.get(mode+':'+data.collection+':'+w+'x'+h)??0;
      updateMaxDistance();updateFramebuffer(width,height);g.width(width).height(height);
      const canvas=g.renderer().domElement;
      host.current.dataset.framebufferWidth=String(canvas.width);
      host.current.dataset.framebufferHeight=String(canvas.height);mark();
      if(settled)focus(true);
      return true;
    };
    const validateLabelGeometry=()=>{
      const pending=pendingLabelValidation;if(!pending)return;
      pendingLabelValidation=null;
      const {result,offscreenFocused,lang,labels}=pending;
      const currentLayout=layoutCache.get(),layerBox=currentLayout.layerBounds??pending.layerBox;
      if(layoutCache.pending()&&live.current.language!==({en:'en',si:'sinhala','pi-Sinh':'pali'}[lang]))return;
      // Every DOM read is completed together before any removals or metadata
      // writes. The previous frame committed CSS transforms/explicit sizes.
      const left=Math.max(0,layerBox.left),top=Math.max(0,layerBox.top),right=Math.min(window.innerWidth,layerBox.right),bottom=Math.min(window.innerHeight,layerBox.bottom);
      const actual=[...labelEls].map(([id,el])=>({id,el,box:el.getBoundingClientRect()})),positioned=new Map(result.labels.map(n=>[n.id,n]));
      let clippedMandatory=0;
      for(const {id,el,box} of actual)if(box.left<left||box.top<top||box.right>right||box.bottom>bottom){
        const n=positioned.get(id);if(n?.selected||n?.endpoint||n?.path||n?.neighbor)clippedMandatory++;
        el.remove();labelEls.delete(id);previous.delete(id);
      }
      labels.dataset.layoutWidth=String(width);labels.dataset.layoutHeight=String(height);labels.dataset.layoutLocale=lang;
      const hidden=result.hiddenMandatory.length+offscreenFocused+clippedMandatory;
      labels.dataset.hiddenMandatory=hidden;
      if(crowding.current&&crowding.current.hidden!==(hidden===0)){crowding.current.hidden=hidden===0;invalidateDOMLayout();}
      labels.dataset.focusNodes=focusSet.nodeIds.size;
    };
    let lastRenderInfoAt=0;
    const refresh=(now)=>{
      if(now-lastRenderInfoAt>=500){
        const info=g.renderer().info,actual=info?.render;
        if(actual){
          
          const values={renderFrame:actual.frame,renderDrawCalls:actual.calls,renderTriangles:actual.triangles,renderPoints:actual.points,renderLines:actual.lines,renderGeometries:info.memory.geometries,renderTextures:info.memory.textures,renderProgramCount:info.programs?.length??0};
          for(const [key,value] of Object.entries(values))if(ownedHost.dataset[key]!==String(value))ownedHost.dataset[key]=String(value);
        }
        lastRenderInfoAt=now;
      }
      advanceArmillary(armillaryGroup,lastArmillaryFrame?now-lastArmillaryFrame:0,medium.matches);lastArmillaryFrame=now;
      if(animateScale&&portalScale!==1){
        const elapsed=medium.matches?1:Math.min(1,Math.max(0,(now-transitionStart)/transitionMs));
        portalScale=elapsed===1?1:1+(initialScale-1)*Math.pow(1-elapsed,3);
        armillaryGroup?.scale.setScalar(portalScale);glazes.get(portalBook.id)?.mesh.scale.setScalar(portalExtent*portalScale);
      }
      if(!alive)return;
      frame=requestAnimationFrame(refresh);
      // Keep the currently pressed native button mounted until release/click.
      // A short hover hold also avoids a moving target during camera fits.
      if(labelGesture.locked())return;
      if(deferredView){const {next,nextMode}=deferredView;deferredView=null;if(!api.current.patch?.(next,nextMode)){if(owner.alive)setViewEpoch(n=>n+1);return;}}
      if(deferredLabelInvalidation)invalidateLabelLayout();
      // Bounds validation belongs to the prior frame's committed writes.
      validateLabelGeometry();
      const interval=mode==='full'?115:74;if(now-last<interval)return;
      const layoutPending=layoutCache.pending(),layout=layoutCache.get();
      // Stable RAFs consume cached CSS geometry. ResizeObserver/resize/scroll
      // invalidations and the bounded inspector transition are the only reads.
      if(layoutPending){syncViewport(layout);mark();}
      updateProjection(layout);
      if(host.current.dataset.viewportLayoutReads!==String(layoutCache.reads()))host.current.dataset.viewportLayoutReads=String(layoutCache.reads());
      const camera=g.camera(),position=camera.position,rotation=camera.quaternion;
      if(focusSet.flight){
        host.current.dataset.flyCameraTarget=[controls.target.x,controls.target.y,controls.target.z].map(v=>v.toFixed(3)).join(',');
        host.current.dataset.flyCameraPosition=[position.x,position.y,position.z].map(v=>v.toFixed(3)).join(',');
      }else{delete host.current.dataset.flyCameraTarget;delete host.current.dataset.flyCameraPosition;}
      if(mode==='galaxy'&&!focusSet.active){const dist=position.distanceTo(controls.target);if(dist)host.current.dataset.cameraElevation=String(Math.abs(Math.asin((position.y-controls.target.y)/dist)*180/Math.PI).toFixed(2));}
      const cameraKey=[position.x,position.y,position.z,rotation.x,rotation.y,rotation.z,rotation.w,camera.view?.enabled?camera.view.offsetX:0,camera.view?.enabled?camera.view.offsetY:0].map(v=>Math.round(v*10000)).join();
      if(settled&&!dirty&&oldCamera===cameraKey)return;
      dirty=false;oldCamera=cameraKey;last=now;
      const labels=layer.current;if(!labels||!width||!height)return;
      const {language,showAllLabels,inspecting,topic}=live.current;
      const x0=width*.5,y0=height*.52,currentDistance=position.distanceTo(controls.target);
      const zoom=Math.max(.1,(baseline||currentDistance||1)/(currentDistance||1));
      const nextTier=zoom>=2.1?"micro":zoom>=1.30?"meso":"macro";host.current.dataset.cameraDistance=currentDistance.toFixed(3);host.current.dataset.cameraBaseline=(baseline||currentDistance).toFixed(3);host.current.dataset.zoomRatio=zoom.toFixed(3);host.current.dataset.zoomTier=nextTier;if(baseline&&nextTier!==tier){tier=nextTier;
        // Camera fits, fly paths and portal transitions may briefly cross the
        // micro threshold. Only explicit pointer/wheel/zoom controls may
        // open a nearby concept and hydrate its verses.
        if(userTierNavigation){const near=nodes.filter(n=>finite(n)&&entity(n)).sort((a,b)=>Math.hypot(a.x-controls.target.x,a.y-controls.target.y,a.z-controls.target.z)-Math.hypot(b.x-controls.target.x,b.y-controls.target.y,b.z-controls.target.z))[0];live.current.onZoomTier?.(tier,near?.id);}
      }
      host.current.dataset.eligibleCanonical=String(eligibleCanonicalCount);
      const lang=language==='sinhala'?'si':language==='pali'?'pi-Sinh':'en';
      const candidates=[];let offscreenFocused=0;
      for(const node of nodes){
        if(!finite(node))continue;
        const id=node.id,selected=focusSet.selectedNodes.has(id),endpoint=focusSet.endpoints.has(id),neighbor=focusSet.neighbors.has(id),path=focusSet.routeNodes.has(id),isBridge=bridge(node,data);
        const selectedBook=live.current.selected?.kind==='node'&&live.current.selected.id.startsWith('galaxy:')?live.current.selected.id.slice(7):null;
        const focused=selected||endpoint||neighbor||path||Boolean(selectedBook&&node.galaxy===selectedBook);
        const hovered=hoveredId===id;
        if(focusSet.active&&!focused&&!hovered&&!(mode==='galaxy'&&node.type==='Collection'))continue;
        const canonical=entity(node)&&!isContextual(node),contextual=isContextual(node),vagga=node.type==='Vagga',galaxyTitle=mode==='galaxy'&&node.type==='Collection';
        if(mode==='galaxy'&&!showGalaxyNodeLabel({heading:galaxyTitle,focused,hovered,ranked:(width<640?compactGalaxyLabels:galaxyLabels).has(id),canonical,topic,zoom}))continue;
        if(mode!=='galaxy'&&!focused&&!hovered&&!isBridge){
          if(mode==='full'&&zoom<1.2)continue;
          if(mode==='canonical'&&!(showAllLabels&&canonical)&&!hubs.has(id))continue;
          if(mode==='contextual'&&zoom<1.2&&!hubs.has(id))continue;
        }
        const screen=projection(node.x,node.y,node.z);if(!screen){if(focused)offscreenFocused++;continue;}
        const isLocal=Math.hypot(screen.x-x0,screen.y-y0)<Math.min(width,height)*.32;
        if(!focused&&mode==='full'&&!isBridge&&!isLocal&&zoom<1.65)continue;
        const font=selected||galaxyTitle?16:focused||isBridge?13:11;
        candidates.push({id:'node:'+id,nodeId:id,lang,font,...screen,...measure(label(node,language),font),selected,endpoint,neighbor,path,hovered,bridge:isBridge||galaxyTitle,galaxyTitle,flagship:mode==='galaxy'&&galaxyLabels.has(id)&&isFlagshipHub(id),canonical,contextual,vagga,local:isLocal,radius:Math.min(20,radius(node)*Math.max(1.25,zoom)),degree:data.links.get(id)?.length??0,kind:'node',emphasis:selected||endpoint||path?'focus':galaxyTitle?'book':isBridge?'bridge':'plain'});
      }
      for(const id of focusSet.pillEdges){
        const e=linkById.get(id),a=e&&nodeById.get(e.source_id),b=e&&nodeById.get(e.target_id);
        if(!finite(a)||!finite(b))continue;
        const middle=e.__curve?.getPoint?.(.5);const screen=middle?projection(middle.x,middle.y,middle.z):projection((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2);if(!screen)continue;
        const font=10;
        candidates.push({id:'edge:'+id,lang,font,...screen,...measure(relationLabel(e.relation_type,language),font),neighbor:true,local:true,radius:0,degree:-1,kind:'edge',emphasis:'edge'});
      }
      const sceneBox=layout.bounds;
      const obstacles=[...layout.overlayRects].filter(([sel])=>sel!=='.inspector'||inspecting).map(([,r])=>({left:r.left-sceneBox.left-4,right:r.right-sceneBox.left+4,top:r.top-sceneBox.top-4,bottom:r.bottom-sceneBox.top+4}));
      const result=layoutLabels(candidates,{width,height,mode,zoom,showAllCanonical:mode==='canonical'&&showAllLabels,obstacles,previous});
      const visible=new Set(result.labels.map(n=>n.id));previous=new Map(result.labels.map(n=>[n.id,n]));
      for(const [id,el] of labelEls)if(!visible.has(id)){el.remove();labelEls.delete(id);}
      for(const n of result.labels){
        let el=labelEls.get(n.id);
        if(!el){el=document.createElement('button');el.type='button';el.className='scene-label';el.dataset.labelKind=n.kind;el.dataset.labelId=n.id;el.addEventListener('pointerenter',()=>{labelGesture.enter(n.id);live.current.onHover?.(n.kind,n.kind==='node'?n.nodeId:n.id.slice(5));});el.addEventListener('pointerleave',()=>{labelGesture.leave(n.id);live.current.onHover?.(null,null);});
        el.addEventListener('pointerdown',e=>{e.stopPropagation();if(labelGesture.begin(n.id,e)){try{el.setPointerCapture(e.pointerId);}catch{/* browser without capture still holds DOM */}}});
        el.addEventListener('pointerup',e=>labelGesture.end(n.id,e));
        el.addEventListener('pointercancel',e=>labelGesture.end(n.id,e,true));
        el.addEventListener('lostpointercapture',e=>labelGesture.end(n.id,e,true));
        el.addEventListener('click',e=>{e.stopPropagation();if(labelGesture.activate(n.id,e))live.current.pick(n.kind,n.kind==='node'?n.nodeId:n.id.slice(5));});labelEls.set(n.id,el);labels.append(el);}
        const fullCaption=n.kind==='node'?label(nodeById.get(n.nodeId),language):relationLabel(linkById.get(n.id.slice(5))?.relation_type,language);if(el.getAttribute('aria-label')!==fullCaption)el.setAttribute('aria-label',fullCaption);if(el.title!==fullCaption)el.title=fullCaption;
        if(el.textContent!==n.caption)el.textContent=n.caption;
        if(el.lang!==n.lang)el.lang=n.lang;
        if(el.dataset.emphasis!==n.emphasis)el.dataset.emphasis=n.emphasis;
        const transform='translate3d('+n.left+'px,'+n.top+'px,0)';
        if(el.dataset.labelTransform!==transform){el.style.transform=transform;el.dataset.labelTransform=transform;}
        if(el.style.width!==n.width+'px')el.style.width=n.width+'px';
        if(el.style.height!==n.height+'px')el.style.height=n.height+'px';
        if(el.style.fontSize!==n.font+'px')el.style.fontSize=n.font+'px';
      }
      // Commit DOM transforms/sizes here; validate their *actual* boxes at
      // the next frame's read phase, before reporting completed layout.
      delete labels.dataset.layoutLocale;
      pendingLabelValidation={result,offscreenFocused,lang,labels,layerBox:layout.layerBounds??layout.bounds};
      // Diagnostic screen points sampled from the actual rendered curves.
      // Keep this bounded and include visible points away from the endpoints.
      host.current.dataset.summaryHitTargets=JSON.stringify(activeCurves.slice(0,32).map(f=>{const p=f.curve.getPoint(.56),q=projection(p.x,p.y,p.z);return q&&{id:f.e.id,x:q.x,y:q.y};}).filter(Boolean));
      host.current.dataset.canonicalOrbHitTargets=JSON.stringify(orbBatch?nodes.filter(n=>orbBatch.has(n.id)&&finite(n)).sort((a,b)=>Number(galaxyLabels.has(b.id))-Number(galaxyLabels.has(a.id))||a.id.localeCompare(b.id)).slice(0,24).map(n=>{const p=projection(n.x,n.y,n.z);return p&&{id:n.id,x:p.x,y:p.y};}).filter(Boolean):[]);
    };

    // Only actual attestation summary curves receive dedicated hit tests.
    // Decoration rays remain disabled; exact semantic links use ForceGraph's handlers.
    const activeCurves=filamentMaterials.filter(f=>f.curve);
    let hoverArc=null,hoverPoint=null,pointerStart=null,lastHover=0,lastPointerKey='',pointerIdle=0,pointerPressed=false;
    const arcTip=document.createElement('div');arcTip.className='sacred-tooltip summary-tooltip';arcTip.setAttribute('role','tooltip');arcTip.hidden=true;arcTip.style.left='0';arcTip.style.top='0';host.current.append(arcTip);
    const pickCache=createScreenPickCache({project:projection,nodes:()=>nodes.filter(finite),radius,curves:activeCurves.map(record=>({record,controls:[record.curve.v0,record.curve.v1,record.curve.v2,record.curve.v3],points:Array.from({length:37},(_,i)=>record.curve.getPoint(i/36))}))});
    const screenPickKey=()=>{const camera=g.camera();return [width,height,...camera.matrixWorldInverse.elements,...camera.projectionMatrix.elements].join(',');};
    const arcAt=event=>{
      if(!activeCurves.length)return null;
      if(!settled)pickCache.invalidate();
      const {bounds}=layoutCache.get(),x=event.clientX-bounds.left,y=event.clientY-bounds.top;
      const result=pickCache.hit(screenPickKey(),x,y,event.pointerType==='touch'?15:7);
      const d=pickCache.diagnostics();host.current.dataset.summaryPickCacheBuilds=String(d.builds);host.current.dataset.summaryPickSegmentChecks=String(d.segmentChecks);host.current.dataset.summaryPickSampleProjections=String(d.sampleProjections);
      return result;
    };
    const setArcHover=(hit,event)=>{
      if(hoverArc&&hoverArc!==hit)hoverArc.mat.opacity=hoverArc.opacity*(focusSet.active?.21:hoverArc.e.dim?.18:1);
      hoverArc=hit;hoverPoint=hit?{x:event.clientX,y:event.clientY}:null;arcTip.hidden=!hit;if(!hit){filamentBatch?.commit();delete arcTip.dataset.summaryId;delete arcTip.dataset.summaryCount;return;}
      arcTip.dataset.summaryId=hit.e.id;arcTip.dataset.summaryCount=String(hit.e.count);
      hit.mat.opacity=1;filamentBatch?.commit();const lang=live.current.language;arcTip.lang=lang==='pali'?'pi-Sinh':lang==='sinhala'?'si':'en';
      arcTip.textContent=label(data.nodes.get(hit.e.source_id),lang)+' → '+t(lang,'attestedLinks')+' → '+label(data.nodes.get(hit.e.target_id),lang)+' · '+t(lang,'arcAttestations',{count:hit.e.count});
      const {bounds}=layoutCache.get(),x=Math.max(8,Math.min(width-270,event.clientX-bounds.left+12)),y=Math.max(8,Math.min(height-85,event.clientY-bounds.top+12));
      arcTip.style.transform='translate3d('+x+'px,'+y+'px,0)';
    };
    const hitCanvas=g.renderer().domElement;
    const enableCanvasPicking=()=>{if(!g.enablePointerInteraction())g.enablePointerInteraction(true);};
    const suspendIdlePicking=()=>{
      clearTimeout(pointerIdle);
      // The library clears its tooltip when suspended. Keep actual node/edge
      // tooltips live while hovered; background stationary raycasts are waste.
      if(mode==='galaxy'&&!pointerPressed&&(focusSet.flight||performance.now()<cameraMotionUntil||hoveredId===null&&hoveredLink===null))g.enablePointerInteraction(false);
    };
    const schedulePointerIdle=()=>{clearTimeout(pointerIdle);pointerIdle=setTimeout(suspendIdlePicking,240);};
    pointerFlightGuard=()=>{
      if((!focusSet.flight&&performance.now()>=cameraMotionUntil)||pointerPressed)return;
      clearTimeout(pointerIdle);if(g.enablePointerInteraction())g.enablePointerInteraction(false);
      if(hoveredId!==null||hoveredLink!==null){hoveredId=null;hoveredLink=null;live.current.onHover?.(null,null);}
      if(hoverArc)setArcHover(null,{});
    };
    const onPointerMove=e=>{
      if((focusSet.flight||performance.now()<cameraMotionUntil)&&!pointerPressed){suspendIdlePicking();return;}
      enableCanvasPicking();if(e.pointerType==='mouse'&&!pointerPressed)schedulePointerIdle();
      if(e.buttons||performance.now()-lastHover<38)return;
      const key=e.clientX+','+e.clientY+','+e.pointerType+','+screenPickKey();
      if(settled&&key===lastPointerKey)return;lastPointerKey=key;
      lastHover=performance.now();setArcHover(arcAt(e),e);
    };
    // Keep the visible hovered filament's identity across the native click.
    // The rotating camera can shift overlapping projected curves between hover,
    // pointerdown and click. Touch or a moved pointer still performs fresh picking.
    const onPointerDown=e=>{clearTimeout(pointerIdle);pointerPressed=true;enableCanvasPicking();
      const atHover=e.pointerType==='mouse'&&hoverArc&&hoverPoint&&!arcTip.hidden&&Math.hypot(e.clientX-hoverPoint.x,e.clientY-hoverPoint.y)<=2;
      pointerStart={x:e.clientX,y:e.clientY,arc:atHover?hoverArc:arcAt(e)};
    };
    const onPointerUp=e=>{pointerPressed=false;if(e.type==='pointercancel')pointerStart=null;if(e.pointerType==='mouse')schedulePointerIdle();};
    const onArcClick=e=>{const start=pointerStart;pointerStart=null;if(start&&Math.hypot(e.clientX-start.x,e.clientY-start.y)>8)return;
      const hit=start?start.arc:arcAt(e);if(hit){e.stopImmediatePropagation();e.preventDefault();live.current.pick('attestation',hit.e.id);}};
    const onLabelWheel=e=>{if(!e.target.closest('button.scene-label'))return;e.preventDefault();api.current.zoom?.(e.deltaY<0?-1:1);};layer.current?.addEventListener('wheel',onLabelWheel,{passive:false});parts.push({dispose:()=>layer.current?.removeEventListener('wheel',onLabelWheel)});
    const onLeave=e=>{
      clearTimeout(pointerIdle);pointerPressed=false;pointerStart=null;lastPointerKey='';setArcHover(null,{});
      // HTML labels and dossier are independently clickable. Never raycast
      // continuously under a stationary mouse that has left the canvas.
      // Touch remains enabled through its deferred native pointer-up click.
      if(mode==='galaxy'&&e.pointerType==='mouse'){
        g.enablePointerInteraction(false);
        if(hoveredId!==null){hoveredId=null;refreshFilaments();mark();}
        if(hoveredLink!==null){hoveredLink=null;style();}
      }
    };hitCanvas.addEventListener('pointermove',onPointerMove);hitCanvas.addEventListener('pointerdown',onPointerDown,true);hitCanvas.addEventListener('pointerup',onPointerUp,true);hitCanvas.addEventListener('pointercancel',onPointerUp,true);hitCanvas.addEventListener('click',onArcClick,true);hitCanvas.addEventListener('pointerleave',onLeave);
    parts.push({dispose:()=>{hitCanvas.removeEventListener('pointermove',onPointerMove);clearTimeout(pointerIdle);hitCanvas.removeEventListener('pointerdown',onPointerDown,true);hitCanvas.removeEventListener('pointerup',onPointerUp,true);hitCanvas.removeEventListener('pointercancel',onPointerUp,true);hitCanvas.removeEventListener('click',onArcClick,true);hitCanvas.removeEventListener('pointerleave',onLeave);arcTip.remove();}});
    const motionChange=()=>{style();};medium.addEventListener('change',motionChange);parts.push({dispose:()=>medium.removeEventListener('change',motionChange)});
    const onViewportResize=()=>{invalidateDOMLayout();syncViewport();};
    const onScroll=()=>invalidateDOMLayout();
    const onTransition=()=>invalidateDOMLayout(280);
    const onTransitionEnd=()=>invalidateDOMLayout();
    const onWindowBlur=()=>labelGesture.cancel();
    window.addEventListener('blur',onWindowBlur);window.addEventListener('resize',onViewportResize);window.addEventListener('scroll',onScroll,true);
    // Only overlays animate, not graph labels. Their actual screen rectangles
    // are refreshed for the bounded transition and once on transition end.
    appHost?.addEventListener('transitionrun',onTransition);appHost?.addEventListener('transitionend',onTransitionEnd);appHost?.addEventListener('transitioncancel',onTransitionEnd);
    parts.push({dispose:()=>{window.removeEventListener('blur',onWindowBlur);window.removeEventListener('resize',onViewportResize);window.removeEventListener('scroll',onScroll,true);appHost?.removeEventListener('transitionrun',onTransition);appHost?.removeEventListener('transitionend',onTransitionEnd);appHost?.removeEventListener('transitioncancel',onTransitionEnd);}});
    observer=new ResizeObserver(()=>{invalidateDOMLayout();syncViewport();});
    observer.observe(ownedHost);if(ownedLayer)observer.observe(ownedLayer);
    for(const sel of overlaySelectors){const element=appHost?.querySelector(sel);if(element)observer.observe(element);}
    syncViewport();
    document.fonts?.load('650 12px "Noto Sans Sinhala"','සිංහල').then(()=>{if(alive){measurements.clear();mark();}}).catch(()=>{});
    style();
    // Retain data/mesh identities through fixed-layout updates. A changing
    // book orbit/portal topology instead gets a content-only epoch; the
    // renderer, camera, controls and canvas stay owned by the mount.
    api.current.patch=(next,nextMode)=>{
      const blocker=fixedGalaxyPatchBlocker(data,next,mode,nextMode,bridge);if(blocker){owner.lastPatchBlocker=blocker;return false;}
      if(data===next)return true;
      const headingsChanged=headingLayoutChanged(data,next);
      const oldNodes=nodeById.size,oldLinks=linkById.size;
      const graphChanged=fixedPositionsChanged(data,next)||headingsChanged||JSON.stringify([...data.nodes.keys()])!==JSON.stringify([...next.nodes.keys()])||JSON.stringify(data.edges.map(e=>[e.id,e.source_id,e.target_id,e.relation_type,e.status,e.sutta_ref]))!==JSON.stringify(next.edges.map(e=>[e.id,e.source_id,e.target_id,e.relation_type,e.status,e.sutta_ref]));
      nodes=reconcileFixedNodes(nodes,next.nodes,next.positions);orbBatch?.reconcile(nodes);
      links=reconcileVerifiedLinks(links,next.edges);
      data=next;pickCache.invalidate();lastPointerKey='';
      nodeById.clear();for(const n of nodes)nodeById.set(n.id,n);
      linkById.clear();for(const e of links)linkById.set(e.id,e);
      for(const id of spheres.keys())if(!nodeById.has(id))spheres.delete(id);
      hubs=hubLabels(data);galaxyLabels=defaultGalaxyLabels(data);compactGalaxyLabels=new Set([...galaxyLabels].slice(0,4));
      eligibleCanonicalCount=nodes.filter(n=>n.node_tier==='canonical').length;
      if(headingsChanged){
        if(headingBatch){const i=parts.indexOf(headingBatch);if(i>=0)parts.splice(i,1);headingBatch.dispose();}
        headingBatch=createHeadingBatch(THREE,nodes,{radius,color:n=>sacredColor(n,data)});
        if(headingBatch){ownedWorld.add(headingBatch.group);parts.push(headingBatch);}
        host.current.dataset.headingBatchInstances=String(headingBatch?.count??0);
        host.current.dataset.headingBatchDrawObjects=String(headingBatch?2:0);
      }
      idleParticles=new Set(links.filter(e=>isSemantic(e,data)).filter((_,i)=>i%5===0).slice(0,14).map(e=>e.id));
      if(graphChanged)lastLinkPresentation=null;owner.viewUpdates++;ownedHost.dataset.graphViewUpdates=String(owner.viewUpdates);
      ownedHost.dataset.graphDelta=JSON.stringify({beforeNodes:oldNodes,afterNodes:nodes.length,beforeLinks:oldLinks,afterLinks:links.length,headingsChanged,graphChanged});
      // style() republishes exactly the retained graph objects, and updates
      // link color/visibility for verified focus. No forcegraph constructor.
      const digestsBefore=Number(ownedHost.dataset.graphDataDigests??0);style();if(graphChanged&&Number(ownedHost.dataset.graphDataDigests)===digestsBefore){ownedHost.dataset.graphDataDigests=String(digestsBefore+1);g.graphData({nodes,links});}
      mark();viewSpec.current={data,mode};return true;
    };
    ownedHost.dataset.sceneContentMs=(performance.now()-initStarted).toFixed(2);
    if(!owner.shaderWarmup){
      owner.shaderWarmup=createShaderWarmup(THREE,g.renderer(),g.camera(),g.scene(),[...g.lights(),ambient,keyLight,fill],ownedWorld);
      owner.shaderWarmup.ready.then(value=>{if(owner.alive)ownedHost.dataset.shaderWarmup=JSON.stringify(value);}).catch(()=>{});
    }
    await owner.shaderWarmup.ready;
    if(!alive||!owner.alive)return;
    g.resumeAnimation();frame=requestAnimationFrame(refresh);
   } catch {
    if(alive){teardown();owner.destroy();fail(true);}
   }
  })();
  return()=>teardown();
 },[viewEpoch]);
 useEffect(()=>{
  if(viewSpec.current?.data===inputData&&viewSpec.current?.mode===inputMode)return;
  if(api.current.deferView?.(inputData,inputMode)||api.current.patch?.(inputData,inputMode))return;
  if(ownerRef.current?.alive)setViewEpoch(n=>n+1);
 },[inputData,inputMode]);
 useEffect(()=>{api.current.style?.();api.current.focus?.(true);},[path,selected,journeyEdgeIds,flyEdgeId]);
 useEffect(()=>{api.current.orbit?.();},[orbiting]);
 useEffect(()=>{api.current.invalidateLayout?.(280);api.current.mark?.();const after=setTimeout(()=>{api.current.invalidateLayout?.();api.current.mark?.();},280);return()=>clearTimeout(after);},[language,showAllLabels,inspecting,topic,filtersOpen]);
 const labelToggle=mode==='canonical'&&onShowAllLabels&&<button type="button" className="all-label-toggle" aria-pressed={showAllLabels} onClick={()=>onShowAllLabels(!showAllLabels)}>{t(language,'showAllLabels')}</button>;
 return <div className="canvas" aria-label={t(language,'graphRegion')}><div className="scene" ref={host}/><div className="scene-label-layer" ref={layer}/><span className="scene-label-hint" ref={crowding} hidden lang={language==='pali'?'pi-Sinh':language==='sinhala'?'si':'en'}>{t(language,'labelCrowding')}</span>{failed&&(mode==='galaxy'?<GalaxyMap data={data} language={language} pick={pick} onHover={onHover} selected={selected}/>:<GraphFallback data={data} language={language} pick={pick} onHover={onHover} selected={selected}/>)}
 {failed?<div className="canvas-note glass webgl-fallback"><p>{t(language,'webglUnavailable')}</p><button type="button" onClick={onInspect}>{t(language,'openInspector')}</button>{labelToggle}</div>:<div className="camera-tools glass" role="group" aria-label={t(language,'cameraControls')}>
  <button type="button" aria-label={t(language,'zoomIn')} title={t(language,'zoomIn')} onClick={()=>api.current.zoom?.(-1)}>+</button>
  <button type="button" aria-label={t(language,'zoomOut')} title={t(language,'zoomOut')} onClick={()=>api.current.zoom?.(1)}>−</button>
  <button type="button" aria-label={t(language,'resetCamera')} title={t(language,'resetCamera')} onClick={()=>onPortalReset?onPortalReset():api.current.fit?.(450,true)}>⌖</button>
  <button type="button" aria-label={t(language,orbiting?'orbitPause':'orbitPlay')} title={t(language,orbiting?'orbitPause':'orbitPlay')} disabled={reduceMotion()} onClick={()=>setOrbiting(!orbiting)}>{orbiting?'Ⅱ':'▷'}</button>
  {labelToggle}
 </div>}</div>;
}

function GalaxyMap({data,language,pick,onHover,selected}){
 const headings=[...data.nodes.values()].filter(n=>n.type==='Collection'&&data.positions?.has(n.id));
 if(!headings.length)return null;
 const rx=Math.ceil(Math.max(460,(data.galaxyFrame?.rx??0)+125)),ry=Math.ceil(Math.max(320,(data.galaxyFrame?.ry??0)+125));
 const spot=id=>data.positions?.get(id), show=id=>[spot(id)?.x??0,-(spot(id)?.y??0)];
 return <div className="galaxy-fallback">
  <svg viewBox={[-rx,-ry,2*rx,2*ry].join(' ')} aria-label={t(language,'graphRegion')}>
   {(data.filaments??[]).map(e=>{
    const [x,y]=show(e.source_id),[a,b]=show(e.target_id);
    return <g key={e.id}><defs><linearGradient id={`arc-${e.id}`} gradientUnits="userSpaceOnUse" x1={x} y1={y} x2={a} y2={b}><stop offset="0%" stopColor="#D4AF37"/><stop offset="100%" stopColor={e.color}/></linearGradient></defs><path d={`M${x} ${y} Q${(x+a)*.46} ${(y+b)*.54} ${a} ${b}`} stroke={`url(#arc-${e.id})`} fill="none" opacity={selected?.kind==='node'&&(selected.id===e.source_id||selected.id===e.target_id)?".88":e.dim?".05":".24"} role="button" tabIndex="0" aria-label={label(data.nodes.get(e.source_id),language)+" → "+label(data.nodes.get(e.target_id),language)+" · "+t(language,"arcAttestations",{count:e.count})} className="interactive-svg-link" onClick={()=>pick("attestation",e.id)} onKeyDown={event=>{if(event.key==="Enter"||event.key===" "){event.preventDefault();pick("attestation",e.id);}}}/></g>;
   })}
   {data.edges.filter(e=>spot(e.source_id)&&spot(e.target_id)).map(e=>{const [x,y]=show(e.source_id),[a,b]=show(e.target_id),d=`M${x} ${y} Q${(x+a)*.48+8} ${(y+b)*.48-8} ${a} ${b}`;return <g key={e.id}>
     <path d={d} stroke={relationColor(e)} fill="none" opacity={selected?.kind==='edge'&&selected.id===e.id?1:.56} pointerEvents="none"/>
     <path d={d} stroke="transparent" fill="none" role="button" tabIndex="0" className="semantic-svg-hit" data-edge-id={e.id} aria-pressed={selected?.kind==='edge'&&selected.id===e.id} aria-label={relationLabel(e.relation_type,language)+" · "+e.sutta_ref} onPointerEnter={()=>onHover?.('edge',e.id)} onPointerLeave={()=>onHover?.(null,null)} onClick={event=>{event.stopPropagation();pick("edge",e.id);}} onKeyDown={event=>{if(event.key==="Enter"||event.key===" "){event.preventDefault();event.stopPropagation();pick("edge",e.id);}}}/>
   </g>;})}
   {headings.map(n=>{
    const [x,y]=show(n.id),decor=data.decorations?.get(n.id);
    return <g key={'decoration:'+n.id} aria-hidden="true" pointerEvents="none" fill={sacredColor(n,data)}>
      <ellipse cx={x} cy={y} rx={(decor?.radius??0)*.9} ry={(decor?.radius??0)*.56} opacity=".075"/>
      {spiralStars(n.id,decor,decor?.angle).map((star,i)=><circle key={i} cx={x+star.x} cy={y-star.y} r={1.2+star.intensity*1.1} opacity={star.intensity}/>)}
    </g>;
   })}
   {[...data.nodes.values()].filter(n=>spot(n.id)).map(n=>{
    const [x,y]=show(n.id),r=n.type==='Collection'?8:n.galaxyHub?4:2.4,color=sacredColor(n,data);
    return <g key={n.id} pointerEvents="none"><circle cx={x} cy={y} r={r*2.7} fill={color} opacity=".15"/><circle cx={x} cy={y} r={r} fill={color}/></g>;
   })}
  </svg>
  <div className="galaxy-fallback-choices" aria-label={t(language,'collection')}>
   {headings.map(n=><button key={n.id} type="button" style={{borderColor:n.galaxyColor}} onPointerEnter={()=>onHover?.('node',n.id)} onPointerLeave={()=>onHover?.(null,null)} onClick={()=>pick('node',n.id)}>{label(n,language)}</button>)}
   {[...defaultGalaxyLabels(data)].map(id=>data.nodes.get(id)).filter(Boolean).slice(0,12).map(n=><button type="button" key={n.id} onPointerEnter={()=>onHover?.('node',n.id)} onPointerLeave={()=>onHover?.(null,null)} onClick={()=>pick('node',n.id)}>{label(n,language)}</button>)}
  </div>
 </div>;
}

function GraphFallback({data,language,pick,onHover,selected}){
 const nodes=[...data.nodes.values()].slice(0,180),ids=new Set(nodes.map(n=>n.id)),links=data.edges.filter(e=>ids.has(e.source_id)&&ids.has(e.target_id));
 const points=new Map(nodes.map((n,i)=>{const a=i*Math.PI*(3-Math.sqrt(5)),r=24*Math.sqrt(i);return [n.id,[400+r*Math.cos(a),290+r*Math.sin(a)]];}));
 return <div className="galaxy-fallback graph-fallback">
  <svg viewBox="0 0 800 580" aria-label={t(language,'graphRegion')}>
    {links.map(e=>{const [x,y]=points.get(e.source_id),[a,b]=points.get(e.target_id),coords={x1:x,y1:y,x2:a,y2:b};return <g key={e.id}>
      <line {...coords} stroke={relationColor(e)} opacity={selected?.kind==='edge'&&selected.id===e.id?1:.45} pointerEvents="none"/>
      <line {...coords} stroke="transparent" role="button" tabIndex="0" className="semantic-svg-hit" data-edge-id={e.id} aria-pressed={selected?.kind==='edge'&&selected.id===e.id} aria-label={relationLabel(e.relation_type,language)+" · "+e.sutta_ref} onPointerEnter={()=>onHover?.('edge',e.id)} onPointerLeave={()=>onHover?.(null,null)} onClick={event=>{event.stopPropagation();pick("edge",e.id);}} onKeyDown={event=>{if(event.key==="Enter"||event.key===" "){event.preventDefault();event.stopPropagation();pick("edge",e.id);}}}/>
    </g>;})}
    {nodes.map(n=>{const [x,y]=points.get(n.id);return <g key={n.id} role="button" tabIndex="0" aria-label={label(n,language)} onClick={()=>pick('node',n.id)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();pick('node',n.id);}}}><title>{label(n,language)}</title><circle cx={x} cy={y} r={5} fill={sacredColor(n,data)}/></g>;})}
  </svg>
 </div>;
}
