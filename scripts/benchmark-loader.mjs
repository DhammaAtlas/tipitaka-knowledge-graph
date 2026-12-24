// Local decoded asset replay: measures JS graph loading, not network or browser paint.
import {performance} from 'node:perf_hooks';
import {readFileSync,existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
const root=fileURLToPath(new URL('../',import.meta.url));
const args=process.argv.slice(2),arg=(name,fallback)=>{const i=args.indexOf(name);return i<0?fallback:args[i+1];};
const data=resolve(arg('--data',existsSync(resolve(root,'web/dist/data/core_graph.json'))?resolve(root,'web/dist/data'):resolve(root,'web/public/data')));
const baseline=arg('--baseline',null),scope=arg('--scope','book-jat'),trials=Number(arg('--trials','1'));
if(!Number.isSafeInteger(trials)||trials<1||trials>10)throw Error('trials must be 1–10');
const modules=[...(baseline?[['baseline',resolve(baseline)]]:[]),['candidate',resolve(root,'web/src/graph-loader.mjs')]];
const hash=rows=>createHash('sha256').update(JSON.stringify(rows)).digest('hex');
const identity=graph=>({nodes:graph.nodes.size,edges:graph.edges.length,anchors:graph.anchors.size,
 nodeIds:hash([...graph.nodes.keys()].sort()),edgeIds:hash(graph.edges.map(e=>e.id).sort()),
 anchorPairs:hash([...graph.anchors].sort(([a],[b])=>a.localeCompare(b))),loaded:[...graph.loadedBooks].sort()});
const records=[];
for(const [name,module] of modules){
 const {createGraphLoader}=await import(pathToFileURL(module));
 for(let i=0;i<trials;i++){
   let calls=0;
   const fetcher=async url=>{const path=new URL(url).pathname.replace(/^\/data\//,'');calls++;return {ok:true,json:async()=>JSON.parse(readFileSync(resolve(data,path),'utf8'))};};
   const loader=createGraphLoader({base:'https://benchmark.invalid/index.html',fetcher});
   const phases={};
   const measure=async(key,fn)=>{const n=calls,start=performance.now(),value=await fn();phases[key]={ms:performance.now()-start,requests:calls-n};return value;};
   const core=await measure('coldCore',()=>loader.loadCore());
   await measure('singleOverview',()=>loader.loadOverview('dhp'));
   const part=await measure('singleShard',()=>loader.loadShard('dhp'));
   const warm=await measure('warmCachedShard',()=>loader.loadShard('dhp'));
   if(part!==warm)throw Error('Warm snapshot identity unexpectedly changed.');
   const full=await measure('scopedBooks',()=>loader.loadScope(scope));
   if(scope==='all'&&(full.nodes.size!==core.corpusCounts.nodes||full.edges.length!==core.corpusCounts.edges||full.anchors.size!==core.corpusCounts.receipts))throw Error('Full scope counts mismatch.');
   const result={implementation:name,trial:i+1,scope,phases,identity:identity(full),loaderMetrics:loader.metrics?.()??[]};
   if(records.length&&JSON.stringify(records[0].identity)!==JSON.stringify(result.identity))throw Error('Graph identity mismatch between trials/loaders.');
   records.push(result);
   console.log(JSON.stringify(result));
 }
}
