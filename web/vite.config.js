import {defineConfig} from 'vite';
import {readFileSync} from 'node:fs';
import {parseClaimGenres} from './src/discovery-model.mjs';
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


// Bind the optional reviewed register at build time, exposing only exact tuple
// identities and reviewed context tags (never source excerpts or review notes).
function reviewedGenreTags(){
 const key='virtual:claim-genres',id='\0'+key;
 return {name:'reviewed-claim-genres',resolveId(source){if(source===key)return id;},load(source){
  if(source!==id)return;
  let raw='';try{raw=readFileSync(new URL('../graph/claim_genre.tsv',import.meta.url),'utf8');}catch(error){if(error.code!=='ENOENT')throw error;}
  return 'export default '+JSON.stringify([...parseClaimGenres(raw).entries()])+';';
 }};
}
export default defineConfig({
  plugins:[reviewedGenreTags(),threeVendorProof()],
  server:{host:'127.0.0.1',cors:false},
  preview:{host:'127.0.0.1',cors:false},
});
