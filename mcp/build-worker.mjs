/** Bundle a public Worker from a hosted-mode Vite build and the verified local graph. */
import {readFile, readdir, mkdir} from 'node:fs/promises';
import {resolve,dirname,extname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gzipSync} from 'node:zlib';
import {build} from 'esbuild';

const here=dirname(fileURLToPath(import.meta.url));
const staticDir=resolve(process.argv[2] ?? resolve(here,'../web/dist'));
const output=resolve(process.argv[3] ?? resolve(here,'../deployment/server/index.js'));
const localGraph=resolve(process.argv[4] ?? resolve(here,'../graph/verified_graph.json'));
const ordinary=JSON.parse(await readFile(localGraph,'utf8'));
if (!Array.isArray(ordinary.nodes) || !Array.isArray(ordinary.edges) ||
    !ordinary.anchors || !ordinary.record_metadata || !ordinary.collections) {
  throw Error('Generate the verified multi-text graph before packaging.');
}
const used=['source_id','target_id','relation_type','sutta_ref','status','editorial_scope','editorial_conditions'];
const publicGraph={
  nodes:ordinary.nodes.map(({id,type,name_pali,name_sinhala,name_en,description,node_tier})=>({id,type,name_pali,name_sinhala,name_en,description,node_tier})),
  edges:ordinary.edges.map(edge=>{
    if (edge.status!=='verified' || !ordinary.anchors[edge.sutta_ref] ||
        typeof edge.evidence_quote_pali!=='string' || !edge.evidence_quote_pali.trim() ||
        typeof edge.evidence_quote_sinhala!=='string' || !edge.evidence_quote_sinhala.trim())
      throw Error('Expected only verified local edges with bilingual receipts.');
    return Object.fromEntries(used.map(k=>[k,edge[k]]));
  }),
  anchors:ordinary.anchors,
  record_metadata:Object.fromEntries(Object.entries(ordinary.record_metadata).map(([ref,m])=>{
    const {collection,kind,sutta_id,bjt_anchor,source_commit,anchor_origin}=m;
    return [ref,{collection,kind,sutta_id,bjt_anchor,source_commit,anchor_origin}];
  })),
  collections:ordinary.collections,
};
const graphJson=JSON.stringify(publicGraph);
if (/evidence_quote_(?:pali|sinhala)/.test(graphJson)) throw Error('Public graph contains verbatim quote fields.');
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.woff':'font/woff','.woff2':'font/woff2','.txt':'text/plain; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.ico':'image/x-icon'};
const packed={};
const add=(route,contentType,bytes)=>{packed[route]={type:contentType,gz:gzipSync(bytes,{level:9}).toString('base64')};};
add('/index.html',types['.html'],await readFile(resolve(staticDir,'index.html')));
for (const base of ['assets','licenses']) {
  const entries=await readdir(resolve(staticDir,base),{withFileTypes:true});
  for(const e of entries.sort((a,b)=>a.name.localeCompare(b.name))) {
    const type=types[extname(e.name)];
    if(!e.isFile()||!type||!(/^[a-zA-Z0-9._-]+$/.test(e.name))) throw Error('Unexpected path in static build: '+e.name);
    add('/'+base+'/'+e.name,type,await readFile(resolve(staticDir,base,e.name)));
  }
}
add('/graph/verified_graph.json','application/json; charset=utf-8',Buffer.from(graphJson,'utf8'));

const entry=`
import { createRemoteMcpHandler } from './remote.mjs';
const assets = ${JSON.stringify(packed)};
const graphRoute='/graph/verified_graph.json';
function bytes(asset){return Uint8Array.from(atob(asset.gz),c=>c.charCodeAt(0));}
function content(asset){return new Blob([bytes(asset)]).stream().pipeThrough(new DecompressionStream('gzip'));}
let remote;
async function handler(){
  remote ??= new Response(content(assets[graphRoute])).json().then(createRemoteMcpHandler).catch(error=>{remote=undefined;throw error;});
  return remote;
}
export default { async fetch(request) {
  const path=new URL(request.url).pathname;
  if(path==='/api/mcp')return (await handler())(request);
  const route=path==='/'?'/index.html':path;
  const asset=Object.hasOwn(assets,route)?assets[route]:null;
  if (!asset) return new Response('Not found',{status:404});
  if (!['GET','HEAD'].includes(request.method)) return new Response(null,{status:405,headers:{allow:'GET, HEAD'}});
  const headers={'content-type':asset.type,'x-content-type-options':'nosniff','referrer-policy':'no-referrer',
     'cache-control':route.startsWith('/assets/')?'public, max-age=31536000, immutable':'public, max-age=0, must-revalidate'};
  return new Response(request.method==='HEAD'?null:content(asset),{headers});
}};
`;
await mkdir(dirname(output),{recursive:true});
await build({stdin:{contents:entry,resolveDir:here,sourcefile:'tipitaka-worker-entry.js'},bundle:true,outfile:output,
  platform:'browser',format:'esm',target:'es2022',minify:true,legalComments:'inline',logLevel:'warning'});
console.log(`Packaged ${publicGraph.edges.length} verified links without source text at ${output}`);
