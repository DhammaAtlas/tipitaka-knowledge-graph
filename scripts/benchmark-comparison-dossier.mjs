/** Measure the exact indexed dossier model on a pinned comparator baseline.
 * No network, no mutation or added claims. Baseline modules must be from the
 * same source tree, adjacent to the current modules to resolve imports.
 */
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createGraphLoader} from '../web/src/graph-loader.mjs';
import {compareAcrossTexts} from '../web/src/cross-text-model.mjs';
import {conceptExplorer} from '../web/src/concept-explorer-model.mjs';
const flag=name=>{const i=process.argv.indexOf(name);return i<0?null:process.argv[i+1];};
const oldComparison=flag('--baseline-comparison'),oldConcept=flag('--baseline-concept');
assert.ok(oldComparison&&oldConcept,'Provide exact prior modules using the two baseline arguments.');
const previous=(await import(pathToFileURL(resolve(oldComparison)))).compareAcrossTexts;
const previousConcept=(await import(pathToFileURL(resolve(oldConcept)))).conceptExplorer;
const base='https://fixture.invalid/';
const loader=createGraphLoader({base,fetcher:async url=>({ok:true,json:async()=>JSON.parse(await readFile(new URL('../release-assets'+new URL(url).pathname,import.meta.url),'utf8'))})});
const cold=await loader.loadCore();
const books=Object.keys(cold.books);
const ids=[...cold.nodes.values()].filter(n=>n.node_tier==='canonical').map(n=>n.id);
const partial=await loader.loadOverviewBooks(books.slice(0,4));
const full=await loader.loadOverviewBooks(books);
const strip=section=>{
 const {loadedReceiptCount,chapters,...rest}=section;
 assert.equal(loadedReceiptCount,new Set(section.items.map(x=>x.ref)).size,'available count must be distinct refs');
 return {...rest,...(chapters?{chapters:chapters.map(strip)}:{})};
};
let checks=0;
for(const graph of [cold,partial,full]){
 for(const id of ids){
  const actual=compareAcrossTexts(graph,id,{includeSingle:true});
  const expected=previous(graph,id,{includeSingle:true});
  assert.deepEqual(actual?{...actual,sections:actual.sections.map(strip)}:actual,expected,id+' comparison');
  assert.deepEqual(conceptExplorer(graph,id),previousConcept(graph,id),id+' concept');
  checks+=2;
 }
}
const samples={baseline:[],candidate:[]};
for(let i=0;i<6;i++){
 for(const [name,compare,explore] of i%2?[['candidate',compareAcrossTexts,conceptExplorer],['baseline',previous,previousConcept]]:[['baseline',previous,previousConcept],['candidate',compareAcrossTexts,conceptExplorer]]){
  const started=performance.now();
  for(let j=0;j<3;j++)for(const id of ids){compare(full,id,{includeSingle:true});explore(full,id);}
  samples[name].push(performance.now()-started);
 }
}
const median=xs=>{const arr=[...xs].sort((a,b)=>a-b);return (arr[2]+arr[3])/2;};
const before=median(samples.baseline),after=median(samples.candidate);
console.log(JSON.stringify({canonical:ids.length,packs:books.length,parityChecks:checks,modelCallsPerSample:ids.length*6,baselineMs:before,candidateMs:after,speedup:before/after,samples,scope:'local fully hydrated overview model only (not browser FPS or site-wide latency)'},null,2));
