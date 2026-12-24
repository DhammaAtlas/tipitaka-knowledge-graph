// Fixed canonical galaxy orbs, rendered as per-instance Phong spheres.
// Native graph roots retain exact hit identities; batched graphics never
// participate in picking. The original halo/ring remain graph-root children.
export const isFixedCanonicalOrb=n=>['Concept','Person'].includes(n?.type)&&n.node_tier==='canonical'&&[n.x,n.y,n.z].every(Number.isFinite);
export function createCanonicalOrbProxy(THREE,radius,bboxGeometry=null,bboxMaterial=null){
 const root=new THREE.Group(),sphere=new THREE.Sphere(),hit=new THREE.Vector3();
 root.userData.verifiedOrbProxy=true;root.userData.hitRadius=radius;
 // three-forcegraph's getGraphBbox recursively reads geometry even if its
 // mesh is invisible. Preserve the real orb bounds for camera fits without
 // a rendered draw object or second pick target.
 if(bboxGeometry&&bboxMaterial){const bounds=new THREE.Mesh(bboxGeometry,bboxMaterial);bounds.visible=false;bounds.raycast=()=>{};bounds.scale.setScalar(radius);root.add(bounds);root.bboxProxy=bounds;}
 root.setHitRadius=value=>{root.userData.hitRadius=value;root.bboxProxy?.scale.setScalar(value);};
 root.raycast=function(raycaster,intersects){
   this.getWorldPosition(sphere.center);sphere.radius=this.userData.hitRadius;
   const p=raycaster.ray.intersectSphere(sphere,hit);if(!p)return;
   const distance=raycaster.ray.origin.distanceTo(p);
   if(distance<raycaster.near||distance>raycaster.far)return;
   intersects.push({distance,point:p.clone(),object:this});
 };
 return root;
}
export function canonicalOrbMaterial(THREE,dim,dimOpacity=1){
   const material=new THREE.MeshPhongMaterial({color:0xffffff,shininess:72,specular:'#f5dda5',emissive:0xffffff,emissiveIntensity:.19,transparent:dim,opacity:dim?dimOpacity:1,depthWrite:!dim});
   // Instancing colors are already multiplied into diffuse by Three.js.
   // Preserve the former per-node emissive tint too, instead of glowing
   // white or silently substituting a different material.
   material.onBeforeCompile=shader=>{
     const token='#include <emissivemap_fragment>';
     if(!shader.fragmentShader.includes(token))throw Error('Pinned Phong shader lacks emissive fragment');
     shader.fragmentShader=shader.fragmentShader.replace(token,token+'\n#ifdef USE_COLOR\n totalEmissiveRadiance *= vColor.rgb;\n#endif');
   };
   material.customProgramCacheKey=()=> 'canonical-instanced-phong-emissive-v1';
   return material;
}

const geomKey=(detail,dim)=>detail==='high'?(dim?'highDim':'highLit'):(dim?'lowDim':'lowLit');
export function createCanonicalOrbBatch(THREE,nodes,{highGeometry,lowGeometry,radius,color,detail,dimOpacity=1}){
 const group=new THREE.Group();group.name='verified-canonical-orb-batch';
 const entries=new Map(),known=new Set(nodes.map(n=>n.id)),transform=new THREE.Matrix4(),rgb=new THREE.Color();
 let disposed=false,dirty=true,capacity=0,meshes={};
 const lit=canonicalOrbMaterial(THREE,false,dimOpacity),dimmed=canonicalOrbMaterial(THREE,true,dimOpacity);
 const add=n=>{if(!isFixedCanonicalOrb(n))return;entries.set(n.id,{node:n,x:n.x,y:n.y,z:n.z,size:radius(n),color:color(n),detail:detail(n),dim:false});dirty=true;};
 for(const n of nodes)add(n);
 function allocate(){
   const wanted=Math.max(16,2**Math.ceil(Math.log2(Math.max(1,entries.size))));
   if(wanted<=capacity)return;
   for(const mesh of Object.values(meshes)){mesh.removeFromParent();mesh.dispose();}
   meshes={};capacity=wanted;
   for(const [key,geo,mat] of [['lowLit',lowGeometry,lit],['lowDim',lowGeometry,dimmed],['highLit',highGeometry,lit],['highDim',highGeometry,dimmed]]){
     const mesh=new THREE.InstancedMesh(geo,mat,capacity);
     mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);mesh.count=0;mesh.visible=false;
     mesh.raycast=()=>{};mesh.frustumCulled=false;mesh.userData.verifiedCanonicalOrbBatch=true;
     group.add(mesh);meshes[key]=mesh;
   }
 }
 function commit(){
   if(disposed||!dirty)return false;
   allocate();const counts={lowLit:0,lowDim:0,highLit:0,highDim:0};
   for(const r of entries.values()){
     const key=geomKey(r.detail,r.dim),mesh=meshes[key],i=counts[key]++;
     transform.makeScale(r.size,r.size,r.size);transform.setPosition(r.x,r.y,r.z);
     mesh.setMatrixAt(i,transform);mesh.setColorAt(i,rgb.set(r.color));
   }
   for(const [key,mesh] of Object.entries(meshes)){
     mesh.count=counts[key];mesh.visible=mesh.count>0;mesh.instanceMatrix.needsUpdate=true;
     if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
   }
   dirty=false;return true;
 }
 commit();
 return {group,has:id=>entries.has(id),get count(){return entries.size;},get drawObjects(){return Object.values(meshes).filter(m=>m.visible).length;},get meshes(){return meshes;},
   // A node that was previously a conventional sphere must keep that
   // custom root in a same-identity digest. Only NEW fixed nodes enter the
   // batch; retained orb members simply update their coordinates.
   reconcile(next){
     if(disposed)return;
     const ids=new Set(next.map(n=>n.id));
     for(const id of entries.keys())if(!ids.has(id)){entries.delete(id);dirty=true;}
     for(const n of next){const r=entries.get(n.id);
       if(r){if(!isFixedCanonicalOrb(n))throw Error('Retained canonical orb lost fixed coordinates');r.node=n;if(r.x!==n.x||r.y!==n.y||r.z!==n.z){r.x=n.x;r.y=n.y;r.z=n.z;dirty=true;}}
       else if(!known.has(n.id))add(n);
       known.add(n.id);
     }
   },
   setStyle(id,style){
     const r=entries.get(id);if(!r||disposed)return false;
     const {size,color,detail,dim}=style;
     if(r.size===size&&r.color===color&&r.detail===detail&&r.dim===dim)return false;
     Object.assign(r,style);dirty=true;return true;
   },
   setDimOpacity(opacity){if(!disposed)dimmed.opacity=opacity;},
   commit,
   dispose(){if(disposed)return;disposed=true;group.removeFromParent();for(const mesh of Object.values(meshes))mesh.dispose();lit.dispose();dimmed.dispose();}
 };
}
