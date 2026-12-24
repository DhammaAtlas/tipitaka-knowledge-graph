import test from 'node:test';
import assert from 'node:assert/strict';
import {createParsedSourceCache} from './source-cache.mjs';
test('parsed source LRU bounds count and file-byte proxy; active results remain immutable',async()=>{
 const cache=createParsedSourceCache({limit:2,maxSourceBytes:6});let reads=0;
 const acquire=key=>cache.get(key,async()=>({sourceBytes:3,value:Object.freeze({key,read:++reads})}));
 const [a,b]=await Promise.all([acquire('a'),acquire('a')]);assert.equal(a,b);assert.equal(reads,1);
 await acquire('b');await acquire('a');await acquire('c');
 assert.deepEqual(cache.stats(),{entries:2,sourceBytes:6,inflight:0});
 assert.equal(await acquire('a'),a);assert.notEqual(await acquire('b'),b);
 assert.equal(a.key,'a'); // evicting cache never mutates resolved receipts
});
test('oversize parsed sources are served but not cached; failed in-flight retry remains possible',async()=>{
 const cache=createParsedSourceCache({limit:1,maxSourceBytes:4});let reads=0;
 const get=()=>cache.get('big',async()=>({sourceBytes:5,value:++reads}));
 assert.equal(await get(),1);assert.equal(await get(),2);
 assert.equal(cache.stats().entries,0);
 await assert.rejects(cache.get('a',async()=>{throw Error('bad source');}),/bad source/);
 assert.equal(await cache.get('a',async()=>({sourceBytes:1,value:3})),3);
});
