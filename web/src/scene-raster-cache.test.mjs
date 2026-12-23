import test from 'node:test';
import assert from 'node:assert/strict';
import {haloRaster,galaxyDustRaster} from './scene-raster-cache.mjs';
function fakeDocument(){
 const calls={canvas:0,arc:0,fill:0,drawImage:0,gradient:0,fillRect:0};
 const doc={createElement(tag){
  assert.equal(tag,'canvas');calls.canvas++;
  const ctx={clearRect(){},createRadialGradient(){calls.gradient++;return{addColorStop(){}};},fillRect(){calls.fillRect++;},drawImage(){calls.drawImage++;},beginPath(){},arc(){calls.arc++;},fill(){calls.fill++;}};
  return {getContext(type){assert.equal(type,'2d');return ctx;}};
 }};
 return {doc,calls};
}
test('one immutable halo and dust raster per Document; repeated scene creation avoids every raster draw',()=>{
 const {doc,calls}=fakeDocument();
 const halo=haloRaster(doc);
 assert.deepEqual([halo.width,halo.height],[64,64]);assert.deepEqual(calls,{canvas:1,arc:0,fill:0,drawImage:0,gradient:1,fillRect:1});
 const disk=galaxyDustRaster(doc);
 assert.deepEqual([disk.width,disk.height],[512,512]);
 assert.deepEqual(calls,{canvas:3,arc:3780,fill:3780,drawImage:630,gradient:3,fillRect:3});
 const first={...calls};for(let i=0;i<8;i++){assert.equal(haloRaster(doc),halo);assert.equal(galaxyDustRaster(doc),disk);}
 assert.deepEqual(calls,first);
});
test('a new document has independent raster canvases and deterministic work, no renderer data retained',()=>{
 const a=fakeDocument(),b=fakeDocument();
 assert.notEqual(galaxyDustRaster(a.doc),galaxyDustRaster(b.doc));
 assert.notEqual(haloRaster(a.doc),haloRaster(b.doc));
 assert.deepEqual(a.calls,b.calls);
});
