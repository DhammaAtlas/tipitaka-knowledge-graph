/** Quote-free benchmark against the full-scan ranking path on the exact graph.
 * Pass --baseline PATH for a source-identical earlier command-search module
 * (place it alongside the current module to preserve relative imports).
 * Timing is diagnostic; exact result equality is the deterministic gate.
 */
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {performance} from 'node:perf_hooks';
import {pathToFileURL} from 'node:url';
import * as current from '../web/src/command-search.mjs';
import {normalizeManifest} from '../web/src/manifest.mjs';
import {decodeViewerCore} from '../web/src/core-transport.mjs';
const root=new URL('../',import.meta.url);
const baselinePath=process.argv[process.argv.indexOf('--baseline')+1];
const baseline=process.argv.includes('--baseline')?await import(pathToFileURL(baselinePath).href):current;
const data=JSON.parse(fs.readFileSync(new URL('graph/verified_graph.json',root)));
const core=decodeViewerCore(JSON.parse(fs.readFileSync(new URL('web/public/data/core_graph.json',root))));
const books=normalizeManifest(core).collections;
const queries=['d','du','duk','dukk','dukkha','dukkh','dukkha','t','ta','tan','taṇ','taṇh','taṇhā','ත','තණ','තණ්','තණ්හ','තණ්හා','n','ni','nib','nibb','nibbā','nibbāna','m','me','met','mett','mettā','dhp 9','dhp 99','dhp9','dhp','ja','jat','jat2','jat22','jat22.','jat22.1','s','sa','san','sankh','saṅkhāra','dependent orig','paticca','paticcasamuppada','zznoanswer','zznoanswers','dukkha','dukkha','dukkha'];
const build=m=>m.createCommandIndex().update(data.nodes,books);
const older=()=>{const index=build(baseline);return baseline===current?[...index]:index};
const prior=older(),next=build(current);
const sig=x=>[...x].map(([k,v])=>[k,v.map(y=>[y.id,y.rank,y.title])]);
let comparisons=0;
for(const query of queries)for(const language of ['en','si','pi'])for(const scope of ['all','book-dhp']){
 const args={query,books,language,scope};
 assert.deepEqual(sig(current.commandOptions({...args,index:next})),sig(baseline.commandOptions({...args,index:prior})),query+' '+language+' '+scope);
 comparisons++;
}
const samples={baseline:[],candidate:[]};
for(let i=0;i<6;i++){
 for(const [name,mod,builder] of (i%2?[['candidate',current,()=>build(current)],['baseline',baseline,older]]:[['baseline',baseline,older],['candidate',current,()=>build(current)]])){
  const index=builder(),started=performance.now();
  for(let j=0;j<5;j++)for(const query of queries)mod.commandOptions({query,index,books});
  samples[name].push(performance.now()-started);
 }
}
const median=a=>{const b=[...a].sort((x,y)=>x-y);return (b[2]+b[3])/2};
const b=median(samples.baseline),c=median(samples.candidate);
console.log(JSON.stringify({entries:prior.length,queries:queries.length,comparisons,queriesPerSample:queries.length*5,baseline:baseline===current?'uncached full scan':'prior source',baselineMs:b,candidateMs:c,speedup:b/c,samples},null,2));
