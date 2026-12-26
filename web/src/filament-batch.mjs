// Real attestation arcs retain exact analytic curves and IDs. Render two
// merged line/glow geometries with curve-specific alpha, not individual meshes.
export function createFilamentBatch(THREE,entries,{color='#D4AF37'}={}){
 if(!entries.length)return null;
 const centerPositions=[],centerColors=[],glowPositions=[],glowColors=[],glowIndices=[],ranges=new Map();
 const rgb=new THREE.Color(color);
 for(const item of entries){
   const {e,curve,opacity,weight}=item;
   const endRgb=new THREE.Color(e.color??color),c=new THREE.Color();
   const cStart=centerPositions.length/3,gStart=glowPositions.length/3;
   const points=curve.getPoints(32);
   for(let i=1;i<points.length;i++){
     for(const [p,t] of [[points[i-1],(i-1)/(points.length-1)],[points[i],i/(points.length-1)]]){centerPositions.push(p.x,p.y,p.z);c.copy(rgb).lerp(endRgb,t);centerColors.push(c.r,c.g,c.b,opacity);}
   }
   const tube=new THREE.TubeGeometry(curve,20,1+weight*2,3,false),positions=tube.attributes.position.array;
   for(let i=0;i<positions.length;i+=3){
     glowPositions.push(positions[i],positions[i+1],positions[i+2]);c.copy(rgb).lerp(endRgb,Math.min(1,Math.floor(i/3/4)/20));glowColors.push(c.r,c.g,c.b,.06);
   }
   for(const index of tube.index.array)glowIndices.push(index+gStart);
   tube.dispose();
   ranges.set(e.id,{line:{start:cStart,end:centerPositions.length/3,opacity},glow:{start:gStart,end:glowPositions.length/3,opacity:.06}});
 }
 const materialConfig={color:0xffffff,vertexColors:true,transparent:true,opacity:1,depthWrite:false,blending:THREE.AdditiveBlending};
 const makeGeometry=(position,color,index)=>{
   const geometry=new THREE.BufferGeometry(),rgba=new THREE.Float32BufferAttribute(color,4).setUsage(THREE.DynamicDrawUsage);
   geometry.setAttribute('position',new THREE.Float32BufferAttribute(position,3));geometry.setAttribute('color',rgba);
   if(index)geometry.setIndex(index);geometry.computeBoundingSphere();return {geometry,rgba};
 };
 const l=makeGeometry(centerPositions,centerColors),g=makeGeometry(glowPositions,glowColors,glowIndices);
 const lm=new THREE.LineBasicMaterial(materialConfig),gm=new THREE.MeshBasicMaterial(materialConfig);
 const line=new THREE.LineSegments(l.geometry,lm),glow=new THREE.Mesh(g.geometry,gm),group=new THREE.Group();
 for(const object of [line,glow]){object.raycast=()=>{};object.userData.decorative=true;group.add(object);}
 let lineDirty=false,glowDirty=false,disposed=false;
 const proxy=(id,which)=>({
   get opacity(){return ranges.get(id)[which].opacity;},
   set opacity(value){
     const range=ranges.get(id)[which];if(disposed||range.opacity===value)return;
     const target=which==='line'?l:g;
     for(let i=range.start;i<range.end;i++)target.rgba.array[4*i+3]=value;
     range.opacity=value;if(which==='line')lineDirty=true;else glowDirty=true;
   }
 });
 return {
   group,line,glow,count:entries.length,
   records:entries.flatMap(({e,curve,opacity})=>[{mat:proxy(e.id,'line'),opacity,e,curve},{mat:proxy(e.id,'glow'),opacity:.06,e}]),
   commit(){
     if(disposed)return false;
     if(lineDirty)l.rgba.needsUpdate=true;if(glowDirty)g.rgba.needsUpdate=true;
     const dirty=lineDirty||glowDirty;lineDirty=glowDirty=false;return dirty;
   },
   dispose(){
     if(disposed)return;
     disposed=true;group.removeFromParent();l.geometry.dispose();g.geometry.dispose();lm.dispose();gm.dispose();
   }
 };
}
