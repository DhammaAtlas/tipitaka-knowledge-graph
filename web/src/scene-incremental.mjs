// The renderer's ownership is independent of any graph payload. Fixed galaxy
// headings and verified edges can be patched without replacing custom objects
// for unchanged concepts/books. Orbit geometry changes use a scoped rebuild.
const heading=n=>['Sutta','Vagga','Verse','Segment'].includes(n?.type);
const coords=(view,id)=>{const p=view.positions?.get(id);return p?[p.x,p.y,p.z]:null;};
const exact=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const signature=n=>[n?.type,n?.name_en,n?.name_sinhala,n?.name_pali,n?.node_tier,n?.galaxy,n?.galaxyColor,n?.galaxyHub];
const mapEntries=m=>[...m??[]];
export function fixedGalaxyPatchBlocker(before,after,mode,nextMode,hasBridge){
 if(!before||!after||mode!=='galaxy'||nextMode!==mode||before.collection!==after.collection)return 'scope';
 if(!exact(before.galaxyFrame,after.galaxyFrame)||!exact(mapEntries(before.decorations),mapEntries(after.decorations))||!exact(before.filaments,after.filaments))return 'orbit-or-filaments';
 const aRoots=[...before.nodes.values()].filter(n=>n.type==='Collection'),bRoots=[...after.nodes.values()].filter(n=>n.type==='Collection');
 if(!exact(aRoots.map(n=>n.id),bRoots.map(n=>n.id)))return 'book-roots';
 // Portal radius and ornamental rings depend on the complete member layout.
 const portal=aRoots.length===1;
 const curveEndpoints=new Set((before.filaments??[]).flatMap(f=>[f.source_id,f.target_id]));
 for(const [id,n] of before.nodes){
   const next=after.nodes.get(id);
   if(!next){if(!heading(n)||portal)return 'nonheading-removal';continue;}
   if(!exact(signature(n),signature(next))||hasBridge(n,before)!==hasBridge(next,after))return 'node-appearance';
   const prior=coords(before,id),nextPosition=coords(after,id);
   if(!exact(prior,nextPosition)&&(portal||n.type==='Collection'||n.galaxyHub||curveEndpoints.has(id)))return 'orbital-position';
   if(prior&&!nextPosition)return 'fixed-position-removed';
 }
 // A newly hydrated non-hub concept does not change the central armillary
 // radius. It receives a real custom graph object without replacing peers.
 for(const [id,n] of after.nodes)if(!before.nodes.has(id)&&(portal||n.galaxyHub||n.type==='Collection'))return 'orbital-addition';
 return null;
}
export function reconcileFixedNodes(previous,next,positions){
 const old=new Map(previous.map(n=>[n.id,n]));
 return [...next.values()].map(n=>{
   const p=positions?.get(n.id),retained=old.get(n.id),row=retained??{};
   // Reset the only optional renderer field changed by topic scope.
   if(retained&&!Object.hasOwn(n,'topicDim'))delete row.topicDim;
   Object.assign(row,n,p?{...p,fx:p.x,fy:p.y,fz:p.z}:{});
   return row;
 });
}
export function reconcileVerifiedLinks(previous,next){
 const old=new Map(previous.map(e=>[e.id,e]));
 return next.map(e=>{const retained=old.get(e.id);
   if(retained&&retained.source_id===e.source_id&&retained.target_id===e.target_id){
      Object.assign(retained,e);return retained;
   }
   return {...e,source:e.source_id,target:e.target_id};
 });
}
export function headingLayoutChanged(before,after){
 const items=view=>[...view.nodes].filter(([,n])=>heading(n)).map(([id,n])=>[id,coords(view,id),signature(n)]);
 return !exact(items(before),items(after));
}

export function canPatchFixedGalaxy(...args){return fixedGalaxyPatchBlocker(...args)===null;}

export function fixedPositionsChanged(before,after){
 return !exact([...before.nodes.keys()].map(id=>[id,coords(before,id)]),[...after.nodes.keys()].map(id=>[id,coords(after,id)]));
}
