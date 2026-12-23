import test from 'node:test';
import assert from 'node:assert/strict';
import {createInteractionCache,createDwellPrefetch} from './interaction-cache.mjs';
import {createGraphLoader} from './graph-loader.mjs';
import {readFileSync,existsSync} from 'node:fs';
test('hover waits 120ms, cancels stale target, and repeated same hover never double-fetches',async()=>{
 const jobs=new Map();let id=0;const calls=[];
 const dwell=createDwellPrefetch((...args)=>calls.push(args),{setTimer:(f,ms)=>{assert.equal(ms,120);const key=++id;jobs.set(key,()=>{jobs.delete(key);f();});return key;},clearTimer:key=>jobs.delete(key)});
 dwell.hover('node','tanha');dwell.hover('node','tanha');assert.equal(jobs.size,1);
 dwell.hover('edge','verified-edge');assert.equal(jobs.size,1);
 [...jobs.values()][0]();await Promise.resolve();assert.deepEqual(calls,[['edge','verified-edge']]);
 dwell.hover(null,null);dwell.hover('node','dukkha');dwell.cancel();assert.equal(jobs.size,0);
});
test('demand reuses speculative in-flight response, bounds speculative concurrency and evicts LRU',async()=>{
 const cache=createInteractionCache({limit:2,maxSpeculative:1});let resolve,calls=0;
 const pending=cache.get('a',()=>{calls++;return new Promise(r=>resolve=r);},{prefetch:true});
 const demand=cache.get('a',()=>{throw Error('duplicate read')});
 assert.equal(await cache.get('b',()=>1,{prefetch:true}),undefined);
 resolve(7);assert.equal(await pending,7);assert.equal(await demand,7);assert.equal(calls,1);
 await cache.get('b',()=>2);await cache.get('a',()=>0);await cache.get('c',()=>3);assert.equal(cache.size(),2);
 assert.equal(await cache.get('b',()=>4),4);
 await assert.rejects(cache.get('bad',()=>{throw Error('fetch failed');}),/fetch failed/);
 assert.equal(await cache.get('bad',()=>5),5);
});
const dir=new URL('../public/data/',import.meta.url);
test('speculative versioned title and collection reads never publish graph state; demand reuses parsed JSON',{skip:!existsSync(new URL('core_graph.json',dir))},async()=>{
 const calls=[];const loader=createGraphLoader({base:'https://example.test/',fetcher:async url=>{
   const path=url.pathname.slice(6);calls.push(path);return {ok:true,json:async()=>JSON.parse(readFileSync(new URL(path,dir),'utf8'))};
 }});
 const core=await loader.loadCore();
 await loader.prefetch('dhp','title');assert.equal(loader.snapshot(),core);assert.equal(loader.hasOverview('dhp'),false);
 const overview=await loader.loadOverview('dhp');assert.ok(overview.edges.length>0);
 assert.equal(calls.filter(x=>x==='titles/dhp.json').length,1);
 await loader.prefetch('dhp','shard');assert.equal(loader.snapshot(),overview);assert.equal(loader.hasBook('dhp'),false);
 const shard=await loader.loadShard('dhp');assert.ok(shard.loadedBooks.has('dhp'));
 assert.equal(calls.filter(x=>x==='collections/dhp.json').length,1);
});
