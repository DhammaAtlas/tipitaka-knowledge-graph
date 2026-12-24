import {defineConfig} from 'vite';
import {readFileSync} from 'node:fs';
import {isThreeVendorRoute,THREE_LICENSE_ROUTE} from '../mcp/release-asset-types.mjs';

// Build-time ownership gate for the only externally hosted executable.  Fail
// closed if bundling ever changes and includes application or other code.
function threeVendorProof(){
 return {name:'three-vendor-release-proof',apply:'build',generateBundle(_options,bundle){
  const candidates=Object.values(bundle).filter(entry=>isThreeVendorRoute('/'+entry.fileName));
  if(candidates.length!==1||candidates[0].type!=='chunk')throw Error('Expected one hashed Three.js vendor chunk.');
  const ids=Object.keys(candidates[0].modules);
  if(!ids.length||ids.some(id=>!id.replaceAll('\\','/').includes('/node_modules/three/')))throw Error('Three.js vendor chunk includes non-Three.js code.');
  this.emitFile({type:'asset',fileName:THREE_LICENSE_ROUTE.slice(1),source:readFileSync(new URL('./node_modules/three/LICENSE',import.meta.url))});
 }};
}


export default defineConfig({
  plugins:[threeVendorProof()],
  server:{host:'127.0.0.1',cors:false},
  preview:{host:'127.0.0.1',cors:false},
});
