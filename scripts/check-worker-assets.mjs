// Validate staged release bytes (including non-JSON OFL font files) and public routes.
// Run against the same Worker build that passes check-worker-budget.mjs.
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {releaseAssetType,isThreeVendorRoute,THREE_LICENSE_ROUTE} from '../mcp/release-asset-types.mjs';

const [modulePath,assetDir,staticDir]=process.argv.slice(2);
if(!modulePath||!assetDir||!staticDir)throw Error('Usage: node scripts/check-worker-assets.mjs WorkerModule ReleaseAssetDirectory ViteDist');
const root=resolve(assetDir),dist=resolve(staticDir);
const manifest=JSON.parse(await readFile(resolve(root,'asset-manifest.json'),'utf8'));
const externalStatic=[];
for(const [route,info] of Object.entries(manifest)){
 const type=releaseAssetType(route);
 assert.ok(type,'Unauthorized external route: '+route);
 const bytes=await readFile(resolve(root,'.'+route));
 assert.equal(bytes.length,info.size,route);
 assert.equal(createHash('sha256').update(bytes).digest('hex'),info.sha256,route);
 if(type.startsWith('application/json')){
  JSON.parse(bytes.toString('utf8'));
  assert.doesNotMatch(bytes.toString('utf8'),/evidence_quote_(?:pali|sinhala)/);
 }else{
  externalStatic.push(route);
  assert.deepEqual(bytes,await readFile(resolve(dist,'.'+route)),route+' differs from the public UI build');
 }
}
assert.equal(externalStatic.length,8,'Expected four fonts, two OFL notices, one hashed Three.js vendor chunk and MIT notice');
assert.equal(externalStatic.filter(isThreeVendorRoute).length,1,'Only one Three.js vendor chunk allowed');
assert.ok(externalStatic.includes(THREE_LICENSE_ROUTE),'Missing original Three.js license');
assert.deepEqual(await readFile(resolve(root,'.'+THREE_LICENSE_ROUTE)),await readFile(resolve(dist,'../node_modules/three/LICENSE')),'Three.js license must match locked dependency');
async function walk(dir,base=''){
 for(const entry of await readdir(dir,{withFileTypes:true})){
  const route=base+'/'+entry.name,path=resolve(dir,entry.name);
  if(entry.isDirectory())await walk(path,route);
  else assert.ok(entry.isFile()&&(route==='/asset-manifest.json'||Object.hasOwn(manifest,route)),'Unexpected staged asset: '+route);
 }
}
await walk(root);
// Use a pinned mock origin for tests even when building a release-pinned worker.
const req=route=>new Request('https://worker.example'+route);
const fetchAsset=async request=>{
 const path=new URL(typeof request==='object'&&request.url?request.url:request).pathname;
 const route=Object.keys(manifest).find(r=>path.endsWith(r));
 return route?new Response(await readFile(resolve(root,'.'+route))):new Response('not found',{status:404});
};
const originalFetch=globalThis.fetch;globalThis.fetch=fetchAsset;
try{
 const {default:worker}=await import(pathToFileURL(resolve(modulePath)).href);
 const env={ASSETS:{fetch:fetchAsset}};
 for(const route of externalStatic){
  const response=await worker.fetch(req(route),env);
  assert.equal(response.status,200,route);
  assert.equal(response.headers.get('content-type'),releaseAssetType(route),route);
  assert.equal(response.headers.get('x-content-type-options'),'nosniff');
  assert.deepEqual(Buffer.from(await response.arrayBuffer()),await readFile(resolve(root,'.'+route)));
  const head=await worker.fetch(new Request(req(route),{method:'HEAD'}),env);
  assert.equal(head.status,200,route);
  assert.equal(await head.text(),'');
  const post=await worker.fetch(new Request(req(route),{method:'POST'}),env);
  assert.equal(post.status,405,route);
 }
 assert.equal((await worker.fetch(req('/graph/verified_graph.json'),env)).status,410);
 assert.equal((await worker.fetch(req('/assets/unapproved.js'),env)).status,404);
 const graph=await worker.fetch(req('/data/core_graph.json'),env);
 assert.equal(graph.status,200);
 assert.deepEqual(Buffer.from(await graph.arrayBuffer()),await readFile(resolve(root,'data/core_graph.json')));
 const index=await worker.fetch(req('/'),env);
 assert.equal(index.status,200);
 assert.deepEqual(Buffer.from(await index.arrayBuffer()),await readFile(resolve(dist,'index.html')));
 for(const route of ['/daily','/daily/']){
  const response=await worker.fetch(req(route),env);
  assert.equal(response.status,200,route);
  assert.deepEqual(Buffer.from(await response.arrayBuffer()),await readFile(resolve(dist,'index.html')),route);
  const head=await worker.fetch(new Request(req(route),{method:'HEAD'}),env);
  assert.equal(head.status,200,route);assert.equal((await head.arrayBuffer()).byteLength,0);
  assert.equal((await worker.fetch(new Request(req(route),{method:'POST'}),env)).status,405,route);
 }

}finally{globalThis.fetch=originalFetch;}
console.log('Verified '+Object.keys(manifest).length+' staged SHA-256/length assets; '+externalStatic.length+' external font/license/vendor routes with exact bytes and MIME.');
