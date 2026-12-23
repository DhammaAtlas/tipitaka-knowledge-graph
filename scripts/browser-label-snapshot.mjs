// Serializable native DOM read: readiness and geometry must belong to the same
// browser task. A resize or scene remount can invalidate labels between CDP
// calls; never accept persistent emptiness or retry incorrect geometry.
export function readBrowserLabels(expected=null,env=globalThis){
 const {document,innerWidth,innerHeight}=env;
 const layer=document.querySelector('.scene-label-layer');
 if(expected&&!layer)return null;
 const els=layer?[...layer.querySelectorAll('.scene-label')]:[];
 if(expected){
  const rect=layer.getBoundingClientRect(),d=layer.dataset;
  if(innerWidth!==expected.width||Number(d.layoutWidth)!==Math.floor(rect.width)||Number(d.layoutHeight)!==Math.floor(rect.height)||d.layoutLocale!==expected.lang||!els.length||!els.every(e=>e.lang===expected.lang))return null;
 }
 const boxes=els.map(e=>e.getBoundingClientRect());
 return {count:els.length,book:els.filter(e=>e.dataset.emphasis==='book').length,bridge:els.filter(e=>e.dataset.emphasis==='bridge').length,langs:[...new Set(els.map(e=>e.lang))],inBounds:boxes.every(b=>b.left>=0&&b.top>=0&&b.right<=innerWidth&&b.bottom<=innerHeight),offenders:boxes.flatMap((b,i)=>b.left<0||b.top<0||b.right>innerWidth||b.bottom>innerHeight?[{id:els[i].dataset.labelId,left:b.left,top:b.top,right:b.right,bottom:b.bottom}]:[]),viewport:[innerWidth,innerHeight],nonoverlap:!boxes.some((a,i)=>boxes.slice(i+1).some(b=>a.left<b.right-1&&a.right>b.left+1&&a.top<b.bottom-1&&a.bottom>b.top+1))};
}
export async function waitForLabelSnapshot(read,{attempts=180,pause=()=>new Promise(r=>setTimeout(r,180)),description='rendered labels in the requested viewport and locale'}={}){
 for(let i=0;i<attempts;i++){
  const snapshot=await read();
  if(snapshot!==null)return snapshot; // Geometry failures are deliberately NOT retried.
  if(i+1<attempts)await pause();
 }
 throw Error('Timed out waiting for '+description);
}


// The fallback must belong to the newly navigated document, not a prior
// WebGL scene or intermediate hydration pass. Only readiness is polled; once
// ready, incorrect visible attestation counts are returned for strict assertion.
export function readBrowserFallback(expected,env=globalThis){
 const {document,location,innerWidth,innerHeight}=env;
 if(env.__tipitakaFallbackDocument!==expected.documentToken||document.readyState==='loading')return null;
 const params=new URLSearchParams(location.search);
 if(params.get('collection')!==expected.collection||params.get('relation')!==expected.relation||params.get('lang')!==expected.lang||['node','journey','from','to'].some(key=>params.has(key))||document.documentElement.lang!==expected.lang)return null;
 const sacred=document.querySelector('.sacred'),d=sacred?.dataset;
 if(!d||d.labelLanguage!==expected.lang||d.relationFamily!==expected.relation||d.viewMode!=='galaxy'||d.inspecting!=='false'||d.loadingParts!=='0'||!(Number(d.visibleVerifiedEdges)>0)||document.querySelector('.collection-filter select')?.value!==expected.collection)return null;
 if(expected.width!==undefined&&(innerWidth!==expected.width||innerHeight!==expected.height))return null;
 if(document.querySelector('.scene canvas'))return null;
 const fallback=document.querySelector('.galaxy-fallback');
 if(!fallback)return null;
 const paths=fallback.querySelectorAll('svg path').length,semanticPaths=fallback.querySelectorAll('svg path.semantic-svg-hit[data-edge-id]').length,choices=fallback.querySelectorAll('.galaxy-fallback-choices button').length;
 if(!paths||!semanticPaths||!choices)return null;
 return {paths,semanticPaths,choices,visibleAttestations:d.visibleAttestations,visibleVerifiedEdges:Number(d.visibleVerifiedEdges),viewport:[innerWidth,innerHeight]};
}
