// A single merged BufferGeometry for all fixed-position decorative book stars.
// Unlike real graph nodes, these stars have no IDs, labels, receipts or pick hits.
// Each book retains its own range of RGBA vertices, so focus dimming changes only
// its alpha values and does not require rebuilding geometry/materials each frame.
export function createDecorativeStarBatch(THREE, groups, {map, size=5.2, defaultOpacity=.94}={}){
 const entries=groups.filter(group=>group.stars.length>0);
 if(!entries.length)return null;
 const count=entries.reduce((n,group)=>n+group.stars.length,0);
 const positions=new Float32Array(count*3),colors=new Float32Array(count*4);
 const ranges=new Map();
 let cursor=0, disposed=false, dirty=false;
 for(const {id,origin,color,stars,opacity=defaultOpacity} of entries){
   if(ranges.has(id))throw Error('Duplicate decorative star group');
   const rgb=new THREE.Color(color),start=cursor;
   for(const star of stars){
     positions.set([origin.x+star.x,origin.y+star.y,origin.z+star.z],cursor*3);
     colors.set([rgb.r*star.intensity,rgb.g*star.intensity,rgb.b*star.intensity,opacity],cursor*4);
     cursor++;
   }
   ranges.set(id,{start,end:cursor,opacity});
 }
 const geometry=new THREE.BufferGeometry();
 geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));
 const alphaColor=new THREE.BufferAttribute(colors,4).setUsage(THREE.DynamicDrawUsage);
 geometry.setAttribute('color',alphaColor);geometry.computeBoundingSphere();
 // Three.js PointsMaterial supports vertex alpha for itemSize=4. Keeping
 // per-book opacity in the existing RGBA shader preserves additive blending.
 const material=new THREE.PointsMaterial({map:map??null,size,sizeAttenuation:false,vertexColors:true,transparent:true,opacity:1,depthWrite:false,blending:THREE.AdditiveBlending});
 const points=new THREE.Points(geometry,material);
 points.name='decorative-book-stars';points.raycast=()=>{};
 points.userData.decorative=true;points.userData.starCount=count;points.userData.bookCount=entries.length;
 return {
   points,count,bookCount:entries.length,
   setOpacity(id,opacity){
     if(disposed)return false;
     const range=ranges.get(id);if(!range||range.opacity===opacity)return false;
     for(let i=range.start;i<range.end;i++)colors[4*i+3]=opacity;
     range.opacity=opacity;dirty=true;return true;
   },
   commit(){
     if(disposed||!dirty)return false;
     alphaColor.needsUpdate=true;dirty=false;return true;
   },
   dispose(){
     if(disposed)return;
     disposed=true;points.removeFromParent();geometry.dispose();material.dispose();
     // The owner shares the halo texture elsewhere and disposes it independently.
   }
 };
}

// Dust is one textured planar quad per galaxy. Since these quads are fixed,
// non-pickable, additive and do not write depth, merge them into one mesh.
// UV and per-book RGBA retain each original texture, tint and focus opacity.
export function createDecorativeDustBatch(THREE, groups, {map, defaultOpacity=1}={}){
 const entries=groups.filter(g=>g.radius>0);
 if(!entries.length)return null;
 const vertices=entries.length*6,positions=new Float32Array(vertices*3),uvs=new Float32Array(vertices*2),colors=new Float32Array(vertices*4),ranges=new Map();
 const quad=[[-.5,.5,0,1],[-.5,-.5,0,0],[.5,.5,1,1], [.5,.5,1,1],[-.5,-.5,0,0],[.5,-.5,1,0]];
 let cursor=0,dirty=false,disposed=false;
 for(const {id,origin,color,radius,angle=0,opacity=defaultOpacity} of entries){
   if(ranges.has(id))throw Error('Duplicate decorative dust group');
   const start=cursor,rgb=new THREE.Color(color),cos=Math.cos(angle),sin=Math.sin(angle);
   for(const [u,v,s,t] of quad){
     const x=u*radius*2.7,y=v*radius*2.1;
     positions.set([origin.x+x*cos-y*sin,origin.y+x*sin+y*cos,origin.z-4],cursor*3);
     uvs.set([s,t],cursor*2);colors.set([rgb.r,rgb.g,rgb.b,opacity],cursor*4);cursor++;
   }
   ranges.set(id,{start,end:cursor,opacity});
 }
 const geometry=new THREE.BufferGeometry();
 geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));
 geometry.setAttribute('uv',new THREE.BufferAttribute(uvs,2));
 const alphaColor=new THREE.BufferAttribute(colors,4).setUsage(THREE.DynamicDrawUsage);
 geometry.setAttribute('color',alphaColor);geometry.computeBoundingSphere();
 const material=new THREE.MeshBasicMaterial({map:map??null,vertexColors:true,transparent:true,opacity:1,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending});
 const mesh=new THREE.Mesh(geometry,material);
 mesh.name='decorative-book-dust';mesh.raycast=()=>{};mesh.userData.decorative=true;mesh.userData.bookCount=entries.length;
 return {
   mesh,bookCount:entries.length,
   setOpacity(id,opacity){
     if(disposed)return false;
     const range=ranges.get(id);if(!range||range.opacity===opacity)return false;
     for(let i=range.start;i<range.end;i++)colors[4*i+3]=opacity;
     range.opacity=opacity;dirty=true;return true;
   },
   commit(){
     if(disposed||!dirty)return false;
     alphaColor.needsUpdate=true;dirty=false;return true;
   },
   dispose(){
     if(disposed)return;
     disposed=true;mesh.removeFromParent();geometry.dispose();material.dispose();
   }
 };
}
