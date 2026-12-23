// Fixed galaxy headings rendered in two instanced batches; each real node retains a graph hit proxy.
export const isFixedHeading=n=>['Sutta','Vagga','Verse','Segment'].includes(n.type)&&[n.x,n.y,n.z].every(Number.isFinite);
export function createHeadingBatch(THREE,nodes,{radius,color}){
 const entries=new Map(nodes.filter(isFixedHeading).map(n=>[n.id,{node:n,size:radius(n),color:color(n),dim:false}]));
 if(!entries.size)return null;
 const geometry=new THREE.SphereGeometry(1,8,6),litMat=new THREE.MeshBasicMaterial({color:0xffffff}),dimMat=new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.18,depthWrite:false});
 const lit=new THREE.InstancedMesh(geometry,litMat,entries.size),dim=new THREE.InstancedMesh(geometry,dimMat,entries.size),group=new THREE.Group();
 for(const mesh of [lit,dim]){
   mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
   mesh.raycast=()=>{};mesh.frustumCulled=false;mesh.userData.verifiedHeadingBatch=true;group.add(mesh);
 }
 const transform=new THREE.Matrix4(),rgb=new THREE.Color();
 let changed=true,disposed=false;
 function commit(){
   if(disposed||!changed)return false;
   let litCount=0,dimCount=0;
   for(const v of entries.values()){
     const mesh=v.dim?dim:lit,index=v.dim?dimCount++:litCount++;
     transform.makeScale(v.size,v.size,v.size);transform.setPosition(v.node.x,v.node.y,v.node.z);
     mesh.setMatrixAt(index,transform);mesh.setColorAt(index,rgb.set(v.color));
   }
   lit.count=litCount;dim.count=dimCount;
   for(const mesh of [lit,dim]){
     mesh.visible=mesh.count>0;mesh.instanceMatrix.needsUpdate=true;
     if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
   }
   changed=false;return true;
 }
 commit();
 return {
   group,lit,dim,count:entries.size,has:id=>entries.has(id),
   setStyle(id,{size,color,dim}){
     const v=entries.get(id);if(disposed||!v||v.size===size&&v.color===color&&v.dim===dim)return false;
     v.size=size;v.color=color;v.dim=dim;changed=true;return true;
   },commit,
   dispose(){
     if(disposed)return;
     disposed=true;group.removeFromParent();lit.dispose();dim.dispose();geometry.dispose();litMat.dispose();dimMat.dispose();
   }
 };
}
// Zero-geometry real graph root. ForceGraph pointer routing reaches the
// original graph object directly; no scene-level instance is pickable.
export function createHeadingHitProxy(THREE,radius){
 const root=new THREE.Group(),sphere=new THREE.Sphere(),hit=new THREE.Vector3();
 root.userData.verifiedHeadingProxy=true;
 root.userData.hitRadius=radius;
 root.raycast=function(raycaster,intersects){
   this.getWorldPosition(sphere.center);sphere.radius=this.userData.hitRadius;
   const p=raycaster.ray.intersectSphere(sphere,hit);if(!p)return;
   const distance=raycaster.ray.origin.distanceTo(p);
   if(distance<raycaster.near||distance>raycaster.far)return;
   intersects.push({distance,point:p.clone(),object:this});
 };
 return root;
}
