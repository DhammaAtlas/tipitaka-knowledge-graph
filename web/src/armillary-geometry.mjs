// Renderer-only armillary furniture. No object created here is a corpus
// entity, receipt, edge, or claim; actual graph picks remain on the scene root.
const TAU = Math.PI * 2;
const clamp = (x, min, max) => Math.min(max, Math.max(min, x));
const GOLD = '#D4AF37';

export const ARMILLARY_PALETTE = Object.freeze({
  gold: GOLD, pearl: '#F5DE96', warm: '#F0E7D8', dim: '#A7803B',
});

export function centralRadius(nodes, positions) {
  let extent = 0;
  for (const node of nodes.values()) {
    if (!node.galaxyHub) continue;
    const p = positions.get(node.id);
    if (p && [p.x,p.y,p.z].every(Number.isFinite)) extent = Math.max(extent, Math.hypot(p.x,p.y,p.z));
  }
  return extent ? clamp(extent + 48, 195, 390) : 0;
}

export function portalRadius(root, nodes, positions, base) {
  const center = positions.get(root.id);
  if (!center) return 0;
  let extent = 0;
  for (const node of nodes.values()) {
    if (node.id === root.id || node.galaxy !== root.galaxy) continue;
    const p = positions.get(node.id);
    if (!p || ![p.x,p.y,p.z].every(Number.isFinite)) continue;
    extent = Math.max(extent, Math.hypot(p.x-center.x,p.y-center.y,p.z-center.z));
  }
  return Math.max(base * 1.8, extent + 28);
}

export function orbitRadius(decoration, portal = false) {
  const radius = decoration?.radius;
  if (!Number.isFinite(radius) || radius <= 0) return 0;
  return radius * (portal ? 1.8 : .65);
}

const skipRaycast = obj => { obj.raycast = () => {}; };

function line(THREE, points, material, loop = false) {
  const geometry = new THREE.BufferGeometry().setFromPoints(points);
  const obj = loop ? new THREE.LineLoop(geometry, material) : new THREE.LineSegments(geometry, material);
  skipRaycast(obj);
  return obj;
}

function ring(THREE, radius, material, tilt) {
  const points = Array.from({length: 128}, (_, i) => {
    const a = TAU * i / 128;
    return new THREE.Vector3(Math.cos(a)*radius, Math.sin(a)*radius, 0);
  });
  const obj = line(THREE, points, material, true);
  obj.rotation.set(...tilt);
  return obj;
}

function engraved(THREE, radius, material, tilt) {
  const points = [];
  for (let i=0; i<72; i++) {
    const a = TAU * i/72, length = i%6 === 0 ? .032 : .012;
    points.push(new THREE.Vector3(radius*Math.cos(a),radius*Math.sin(a),0),
      new THREE.Vector3(radius*(1-length)*Math.cos(a),radius*(1-length)*Math.sin(a),0));
  }
  const obj = line(THREE, points, material);
  obj.rotation.set(...tilt);
  return obj;
}

// All rings are non-pickable and
// registered for explicit disposal by the caller. Three tilted circles and
// inset engraving are independent from the true evidence links.
export function createArmillary(THREE, radius, {portal=false,color=GOLD}={}) {
  const group = new THREE.Group();
  const mat = new THREE.LineBasicMaterial({color,transparent:true,opacity:portal?.42:.58,depthWrite:false});
  const fine = new THREE.LineBasicMaterial({color:portal?color:'#F5DE96',transparent:true,opacity:.48,depthWrite:false});
  const bandMat = new THREE.MeshPhongMaterial({color:portal?color:'#C6A25A',specular:'#F5DDA5',shininess:72,side:THREE.DoubleSide,transparent:true,opacity:.23,depthWrite:false});
  const tilts = portal ? [[.13,0,.5],[.7,.45,.5],[-.6,.3,.3]] : [[0,0,0],[.72,.3,.6],[-.67,.46,-.44]];
  tilts.forEach((tilt,i)=>{
    const r=radius*(1+i*.10);
    const band = new THREE.Mesh(new THREE.RingGeometry(r*.940,r,128),bandMat);
    band.rotation.set(...tilt);skipRaycast(band);
    group.add(band,ring(THREE,r,mat,tilt), ring(THREE,r*.940,fine,tilt), engraved(THREE,r*.987,fine,tilt));
  });
  group.userData.decorative = true;
  group.userData.armillaryRings = 3;
  const resources = [mat,fine,bandMat,...group.children.map(x=>x.geometry)];
  return {group,resources,materials:[{mat,opacity:mat.opacity},{mat:fine,opacity:fine.opacity},{mat:bandMat,opacity:bandMat.opacity}]};
}

// A thin Fresnel rim gives the translucent golden planet appearance without
// a texture, second renderer or expensive per-frame post-processing.
export function createBookGlass(THREE, geometry, radius, {portal=false,color=GOLD}={}) {
  const uniforms={gold:{value:new THREE.Color(color)},opacity:{value:1}};
  const material = new THREE.ShaderMaterial({
    uniforms, transparent:true, depthWrite:false, side:THREE.FrontSide,
    // Evaluate rim and specular highlight per vertex; interpolation keeps
    // the golden glass look without per-pixel normalization/powers.
    vertexShader:`varying float rim; varying float glint; void main(){vec4 mv=modelViewMatrix*vec4(position,1.0);vec3 n=normalize(normalMatrix*normal);vec3 v=normalize(-mv.xyz);float f=1.-clamp(abs(dot(n,v)),0.,1.);rim=f*f*f;float h=max(0.,dot(n,vec3(-.4472,.5367,.7155)));float h2=h*h;float h4=h2*h2;glint=h4*h4;gl_Position=projectionMatrix*mv;}`,
    fragmentShader:`uniform vec3 gold; uniform float opacity; varying float rim; varying float glint; void main(){vec3 col=mix(gold,vec3(1.,.94,.73),clamp(rim*.4+glint*.9,0.,1.));gl_FragColor=vec4(col,(.055+rim*.61+glint*.20)*opacity);}`
  });
  const mesh = new THREE.Mesh(geometry,material);
  mesh.scale.setScalar(radius);
  mesh.userData.decorative=true;
  // At macro scale the shell is the existing canonical book's own hit area.
  // In a portal it must not obscure actual sutta/concept hit testing.
  if(portal)skipRaycast(mesh);
  return {mesh,material,resources:[material],setDim(dim){uniforms.opacity.value=dim?.20:1;}};
}

// Delta integration, no accumulated leaps from hidden tabs. Reduced motion
// pauses in place; it never turns a static reading experience into a reset.
export function advanceArmillary(group, deltaMs, reducedMotion=false) {
  if(!group || reducedMotion || !Number.isFinite(deltaMs)) return;
  const dt=clamp(deltaMs,0,40);
  group.rotation.z = (group.rotation.z + dt*.000016) % TAU;
  group.rotation.y = .10*Math.sin(group.rotation.z);
}

// Portal placement is based only on actual hydrated members. Concepts and
// people occupy inner shells; chapter headings and suttas occupy outer tiers.
// Dense tiers use additional concentric rings, never fabricated graph dots.
export function portalCoordinates(members) {
 const ordered=[...members].sort((a,b)=>a.id.localeCompare(b.id,'en',{numeric:true}));
 const tiers=[
   ordered.filter(n=>n.type==='Concept'||n.type==='Person'),
   ordered.filter(n=>n.type==='Vagga'),
   ordered.filter(n=>n.type==='Sutta'),
 ];
 const out=new Map();let radius=75;
 for(const tier of tiers){
   let used=0,ringIndex=0;
   while(used<tier.length){
     const capacity=Math.max(8,Math.floor(TAU*radius/19));
     const count=Math.min(capacity,tier.length-used);
     for(let i=0;i<count;i++){
       const a=(i+.17*(ringIndex%4))*TAU/count;
       out.set(tier[used+i].id,{x:radius*Math.cos(a),y:radius*Math.sin(a),z:Math.sin(a*2+ringIndex)*Math.min(32,radius*.13)});
     }
     used+=count;radius+=31;ringIndex++;
   }
   if(tier.length)radius+=12;
 }
 return out;
}

// Subtle interior orbit guides follow the actual concentric placement radii.
// They are guides, not claims; graph relations remain independently rendered.
export function createPortalOrbits(THREE, root, nodes, positions) {
 const center=positions.get(root.id),group=new THREE.Group();
 if(!center)return {group,resources:[],materials:[]};
 const radii=new Set();
 for(const n of nodes.values()){
  if(n.id===root.id||n.galaxy!==root.galaxy)continue;
  const p=positions.get(n.id);if(!p||![p.x,p.y].every(Number.isFinite))continue;
  const r=Math.round(Math.hypot(p.x-center.x,p.y-center.y));if(r>5)radii.add(r);
 }
 const sorted=[...radii].sort((a,b)=>a-b),stride=Math.max(1,Math.ceil(sorted.length/24));
 const mat=new THREE.LineBasicMaterial({color:'#D4AF37',transparent:true,opacity:.24,depthWrite:false});
 sorted.filter((_,i)=>i%stride===0).forEach(r=>group.add(ring(THREE,r,mat,[0,0,0])));
 group.position.set(center.x,center.y,center.z);group.userData.decorative=true;
 return {group,resources:[mat,...group.children.map(x=>x.geometry)],materials:[{mat,opacity:mat.opacity}]};
}
