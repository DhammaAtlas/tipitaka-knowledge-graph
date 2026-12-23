// Deterministic decorative CPU rasters are immutable after construction.
// Cache per Document, not per renderer. Each scene still owns its own GPU
// CanvasTexture and disposes that texture on teardown. No graph/evidence data.
const rasters=new WeakMap();
function cached(doc,key,build){
 let entry=rasters.get(doc);
 if(!entry){entry={};rasters.set(doc,entry);}
 if(!entry[key])entry[key]=build(doc);
 return entry[key];
}
export function haloRaster(doc){
 return cached(doc,'halo',document=>{
    const canvas=document.createElement('canvas');canvas.width=64;canvas.height=64;
    const haloCtx=canvas.getContext('2d');const glow=haloCtx.createRadialGradient(32,32,0,32,32,32);
    glow.addColorStop(0,'rgba(255,255,255,1)');glow.addColorStop(.12,'rgba(255,255,255,.66)');glow.addColorStop(.38,'rgba(255,255,255,.19)');glow.addColorStop(1,'rgba(255,255,255,0)');
    haloCtx.fillStyle=glow;haloCtx.fillRect(0,0,64,64);
    return canvas;
 });
}
export function galaxyDustRaster(doc){
 return cached(doc,'disk',document=>{
    const disk=document.createElement('canvas');disk.width=512;disk.height=512;
    const dc=disk.getContext('2d');dc.clearRect(0,0,512,512);dc.globalCompositeOperation='lighter';
    const dust=document.createElement('canvas');dust.width=64;dust.height=64;
    const dustCtx=dust.getContext('2d'),brush=dustCtx.createRadialGradient(32,32,0,32,32,32);
    brush.addColorStop(0,'rgba(255,255,255,.7)');brush.addColorStop(.28,'rgba(255,255,255,.26)');brush.addColorStop(1,'rgba(255,255,255,0)');dustCtx.fillStyle=brush;dustCtx.fillRect(0,0,64,64);
    let spiralSeed=8169;const prng=()=>{spiralSeed=(Math.imul(spiralSeed,1664525)+1013904223)>>>0;return spiralSeed/4294967296;};
    // Three broad, winding dust arms, plus finer star filaments.
    for(let arm=0;arm<3;arm++)for(let i=0;i<210;i++){
      const f=(i+1)/211,r=10+216*f,a=arm*Math.PI*2/3+f*6.7+.40*Math.sin(f*2);
      const size=45+20*Math.sin(Math.PI*f),x=256+r*Math.cos(a),y=256+r*Math.sin(a);
      dc.globalAlpha=.068*(1-f*.67);dc.drawImage(dust,x-size/2,y-size/2,size,size);
      for(let j=0;j<6;j++){const t=a+(prng()-.5)*(.17+.45*f),rr=r+(prng()-.5)*32*(.65+f),px=256+rr*Math.cos(t),py=256+rr*Math.sin(t);
        const ss=.35+prng()*1.7;dc.globalAlpha=(.25+prng()*.75)*(1-f*.6);dc.fillStyle='#fff';dc.beginPath();dc.arc(px,py,ss,0,Math.PI*2);dc.fill();}
    }
    const coreGlow=dc.createRadialGradient(256,256,0,256,256,105);
    coreGlow.addColorStop(0,'rgba(255,255,255,1)');coreGlow.addColorStop(.055,'rgba(255,255,255,.92)');coreGlow.addColorStop(.18,'rgba(255,255,255,.35)');coreGlow.addColorStop(.50,'rgba(255,255,255,.08)');coreGlow.addColorStop(1,'rgba(255,255,255,0)');dc.globalAlpha=1;dc.fillStyle=coreGlow;dc.fillRect(151,151,210,210);
    return disk;
 });
}
