// Keep shader variants resident for the single persistent renderer. These
// small representative objects are never inserted in the displayed graph,
// cannot be picked, and do not carry corpus identities. An async compile
// avoids the first-click synchronous shader-link stalls. Retaining the
// materials keeps their programs alive across portal-content disposal.
import {canonicalOrbMaterial} from './canonical-orb-batch.mjs';
import {createBookGlass} from './armillary-geometry.mjs';
export function createShaderWarmup(THREE,renderer,camera,targetScene,lights=[],renderedDecorations=null){
 const group=new THREE.Scene(),geometry=new THREE.SphereGeometry(1,8,6);
 const rgbGeometry=geometry.clone(),rgbaGeometry=geometry.clone();
 const lineGeometry=new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute([0,0,0,1,0,0],3));
 rgbGeometry.setAttribute('color',new THREE.BufferAttribute(new Float32Array(rgbGeometry.attributes.position.count*3).fill(1),3));
 rgbaGeometry.setAttribute('color',new THREE.BufferAttribute(new Float32Array(rgbaGeometry.attributes.position.count*4).fill(1),4));
 const texture=new THREE.DataTexture(new Uint8Array([255,255,255,255]),1,1);texture.needsUpdate=true;
 // The renderer's initial compile target can have no resolved light state
 // until its first render. Clone only the actual scene lights (not graph
 // meshes) into the separate warm scene to compile the real lit variants.
 const warmLights=new Set(lights);targetScene.traverse(object=>{if(object.isLight)warmLights.add(object);});
 for(const light of warmLights){if(light.visible!==false)group.add(light.clone());}
 const materials=new Set(),instances=[];
 const add=(material,{kind='mesh',geometry:geo=geometry,instanceColor=false}={})=>{
   let object;
   if(kind==='instances'){object=new THREE.InstancedMesh(geo,material,1);object.setMatrixAt(0,new THREE.Matrix4());if(instanceColor)object.setColorAt(0,new THREE.Color(0xffffff));instances.push(object);}
   else if(kind==='points')object=new THREE.Points(geo,material);
   else if(kind==='line')object=new THREE.LineSegments(geo,material);
   else if(kind==='sprite')object=new THREE.Sprite(material);
   else object=new THREE.Mesh(geo,material);
   group.add(object);materials.add(material);
 };
 for(const transparent of [false,true]){
   const options={transparent,opacity:transparent?.18:1,depthWrite:!transparent};
   add(canonicalOrbMaterial(THREE,transparent),{kind:'instances',instanceColor:true});
   add(new THREE.MeshPhongMaterial(options));
   add(new THREE.MeshBasicMaterial(options),{kind:'instances',instanceColor:true});
   add(new THREE.MeshBasicMaterial(options));
   add(new THREE.MeshLambertMaterial(options),{kind:'instances'});
   add(new THREE.MeshLambertMaterial(options));
   add(new THREE.LineBasicMaterial(options),{kind:'line',geometry:lineGeometry});
 }
 // All decorations use the same basic material families and alpha layouts
 // as the visible macro and portal scenes. The 1-pixel texture is only a
 // shader-key representative; never rendered or used for actual labels.
 const additive={transparent:true,depthWrite:false,blending:THREE.AdditiveBlending};
 add(new THREE.SpriteMaterial({...additive,map:texture}),{kind:'sprite'});
 add(new THREE.MeshBasicMaterial({...additive,vertexColors:true,map:texture,side:THREE.DoubleSide}),{geometry:rgbaGeometry});
 add(new THREE.MeshBasicMaterial({...additive,vertexColors:true}),{geometry:rgbaGeometry});
 add(new THREE.LineBasicMaterial({...additive,vertexColors:true}),{kind:'line',geometry:rgbaGeometry});
 add(new THREE.PointsMaterial({...additive,vertexColors:true,map:texture,sizeAttenuation:false}),{kind:'points',geometry:rgbaGeometry});
 add(new THREE.PointsMaterial({transparent:true,depthWrite:false,vertexColors:true,sizeAttenuation:false}),{kind:'points',geometry:rgbGeometry});
 add(new THREE.MeshPhongMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide}));
 add(createBookGlass(THREE,geometry,1).material);
 const retainedDecorations=new Set();
 renderedDecorations?.traverse(object=>{
   if(object.isInstancedMesh||!object.geometry||!object.material||Array.isArray(object.material)||retainedDecorations.has(object.material)||retainedDecorations.size>=24)return;
   if(!(object.isMesh||object.isLine||object.isPoints||object.isSprite))return;
   retainedDecorations.add(object.material);
   const material=object.material.clone();
   material.onBeforeCompile=object.material.onBeforeCompile;
   material.customProgramCacheKey=object.material.customProgramCacheKey;
   add(material,{kind:object.isPoints?'points':object.isLine?'line':object.isSprite?'sprite':'mesh',geometry:object.geometry});
 });
 let disposed=false;
 const started=performance.now();
 // Three's documented asynchronous compile checks the parallel shader
 // completion extension, without disabling shader errors or using a
 // second WebGL context. Program uniforms are still initialized by the
 // real first draw after compilation.
 const ready=renderer.compileAsync(group,camera).then(async()=>{
   // The pinned Three renderer lazily initializes uniform locations and
   // checks shader link errors on first use, even after compileAsync. On
   // drivers without KHR_parallel_shader_compile this is the actual stall.
   // Finalize each unique program in a separate event-loop turn, while
   // the initial scene is preparing, not inside a user's selection frame.
   const programs=new Set();
   for(const material of materials){
     const cached=renderer.properties.get(material).programs;
     for(const program of cached?.values()??[])programs.add(program);
   }
   for(const program of programs){
     if(disposed)break;
     await new Promise(resolve=>setTimeout(resolve,0));
     if(disposed)break;
     program.getUniforms();
     if(program.diagnostics?.runnable===false)throw Error('Shader warmup failed');
   }
   // Drop actual geometry references after compilation. Only the bounded
   // material program references survive until the renderer is destroyed.
   group.clear();const retainedCount=retainedDecorations.size;retainedDecorations.clear();
   return {ms:performance.now()-started,materials:materials.size,programs:programs.size,lights:warmLights.size,retainedDecorations:retainedCount};
 });
 return {ready,dispose(){
   if(disposed)return;disposed=true;group.clear();for(const object of instances)object.dispose();
   for(const material of materials)material.dispose();geometry.dispose();rgbGeometry.dispose();rgbaGeometry.dispose();lineGeometry.dispose();texture.dispose();
 }};
}
