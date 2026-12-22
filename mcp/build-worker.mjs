/** Package the worker UI and stage quote-free graph assets for external hosting. */
import {readFile,readdir,mkdir,writeFile} from 'node:fs/promises';
import {resolve,dirname,extname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {gzipSync} from 'node:zlib';
import {build} from 'esbuild';
import {buildMcpShards,CORE_ROUTE,shardRoute} from './shard-index.mjs';

const here=dirname(fileURLToPath(import.meta.url));
const args=process.argv.slice(2),assetsOnly=args.includes('--assets-only');
const positional=args.filter(v=>v!=='--assets-only');
const staticDir=resolve(positional[0]??resolve(here,'../web/dist'));
const output=resolve(positional[1]??resolve(here,'../deployment/server/index.js'));
const localGraph=resolve(positional[2]??resolve(here,'../graph/verified_graph.json'));
const external=resolve(process.env.TIPITAKA_GRAPH_ASSET_DIR??resolve(dirname(output),'../graph-assets'));
const origin=process.env.TIPITAKA_GRAPH_ASSET_BASE??'';
if(origin){
 const url=new URL(origin);
 if(url.protocol!=='https:'||url.username||url.password||url.search||url.hash||!url.pathname.endsWith('/')||
    (url.hostname==='raw.githubusercontent.com'&&!/^\/[^/]+\/[^/]+\/[a-f0-9]{40}\//.test(url.pathname)))throw Error('Use a fixed HTTPS asset prefix; pin GitHub URLs to a full commit SHA.');
}
const graph=JSON.parse(await readFile(localGraph,'utf8'));
const {mcpCore,mcpShards,viewerCore,viewerShards,titleShards}=buildMcpShards(graph);
const manifest={};
async function stage(route,data,verifyBuild=false){
 const bytes=Buffer.from(JSON.stringify(data),'utf8');
 if(/evidence_quote_(?:pali|sinhala)/.test(bytes))throw Error('Quote key in a public graph asset.');
 if(verifyBuild&&!bytes.equals(await readFile(resolve(staticDir,'.'+route))))throw Error('Public web asset differs from verified source: '+route);
 const path=resolve(external,'.'+route);
 await mkdir(dirname(path),{recursive:true});await writeFile(path,bytes);
 manifest[route]={size:bytes.byteLength,sha256:createHash('sha256').update(bytes).digest('hex')};
}
await stage('/data/core_graph.json',viewerCore,true);
for(const [book,shard] of viewerShards)await stage('/data/collections/'+book+'.json',shard,true);
for(const [book,shard] of titleShards)await stage('/data/titles/'+book+'.json',shard,true);
await stage(CORE_ROUTE,mcpCore);
for(const [book,shard] of mcpShards)await stage(shardRoute(book),shard);
await writeFile(resolve(external,'asset-manifest.json'),JSON.stringify(manifest,null,2)+'\n');
console.log('Staged '+Object.keys(manifest).length+' quote-free immutable graph assets at '+external);
if(!assetsOnly){
 const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.woff':'font/woff','.woff2':'font/woff2','.txt':'text/plain; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.ico':'image/x-icon'};
 const packed={};
 const add=(route,contentType,bytes)=>{packed[route]={type:contentType,gz:gzipSync(bytes,{level:9}).toString('base64')};};
 add('/index.html',types['.html'],await readFile(resolve(staticDir,'index.html')));
 for(const base of ['assets','licenses']){
  const entries=await readdir(resolve(staticDir,base),{withFileTypes:true});
  for(const e of entries.sort((a,b)=>a.name.localeCompare(b.name))){
   const type=types[extname(e.name)];
   if(!e.isFile()||!type||!(/^[a-zA-Z0-9._-]+$/.test(e.name)))throw Error('Unexpected path in static build: '+e.name);
   add('/'+base+'/'+e.name,type,await readFile(resolve(staticDir,base,e.name)));
  }
 }
 const entry=`
import {createRemoteMcpHandler} from './remote.mjs';
import {createGraphAssetReader} from './graph-assets.mjs';
const assets=${JSON.stringify(packed)};
const externalOrigin=${JSON.stringify(origin)};
const graph=createGraphAssetReader(${JSON.stringify(manifest)},{origin:externalOrigin});
const instances=new WeakMap();
const externalOnly=createRemoteMcpHandler(null,{loadAsset:route=>graph.json(route)});
function mcp(env){
 if(!env||(!env.GRAPH_ASSETS&&(externalOrigin||!env.ASSETS)))return externalOnly;
 if(!instances.has(env))instances.set(env,createRemoteMcpHandler(null,{loadAsset:route=>graph.json(route,env)}));
 return instances.get(env);
}
function bytes(asset){return Uint8Array.from(atob(asset.gz),c=>c.charCodeAt(0));}
function content(asset){return new Blob([bytes(asset)]).stream().pipeThrough(new DecompressionStream('gzip'));}
export default { async fetch(request,env) {
 const path=new URL(request.url).pathname;
 if(path==='/api/mcp')return mcp(env)(request);
 if(path==='/graph/verified_graph.json')return new Response('Use the collection graph assets.',{status:410});
 const route=path==='/'?'/index.html':path;
 const asset=Object.hasOwn(assets,route)?assets[route]:null;
 if(!asset&&!graph.has(route))return new Response('Not found',{status:404});
 if(!['GET','HEAD'].includes(request.method))return new Response(null,{status:405,headers:{allow:'GET, HEAD'}});
 const headers={'content-type':asset?.type??'application/json; charset=utf-8','x-content-type-options':'nosniff','referrer-policy':'no-referrer',
   'cache-control':route.startsWith('/assets/')?'public, max-age=31536000, immutable':'public, max-age=0, must-revalidate'};
 if(!asset){
  try{return new Response(request.method==='HEAD'?null:await graph.bytes(route,env),{headers});}
  catch(error){console.error('Graph asset load failed',route,error?.message);return new Response('Graph asset temporarily unavailable.',{status:502,headers:{'cache-control':'no-store'}});}
 }
 headers.vary='Accept-Encoding';
 const gzip=(request.headers.get('accept-encoding')??'').split(',').some(value=>{
  const [coding,...parameters]=value.trim().toLowerCase().split(';');
  return coding.trim()==='gzip'&&!parameters.some(p=>/^\\s*q\\s*=\\s*0(?:\\.0*)?\\s*$/.test(p));
 });
 if(gzip)headers['content-encoding']='gzip';
 return new Response(request.method==='HEAD'?null:gzip?bytes(asset):content(asset),{headers,...(gzip?{encodeBody:'manual'}:{})});
}};
`;
 await mkdir(dirname(output),{recursive:true});
 await build({stdin:{contents:entry,resolveDir:here,sourcefile:'tipitaka-worker-entry.js'},bundle:true,outfile:output,
  platform:'browser',format:'esm',target:'es2022',minify:true,legalComments:'inline',logLevel:'warning'});
 console.log('Packaged Worker UI and fixed graph asset digests (no graph payload): '+output);
}
