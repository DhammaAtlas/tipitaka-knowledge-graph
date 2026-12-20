import test from 'node:test';
import assert from 'node:assert/strict';
import {createInlineReceiptLoader,BJT_SOURCE_URL,BJT_SOURCE_SHA256} from './inline-source.mjs';

const book={filename:'kn-dhp',pages:Array.from({length:52},()=>({pali:{entries:[]},sinh:{entries:[]}}))};
const text1='1.(1) Pāli සිංහල\n second line.';
const text2='1. සිංහල පරිවර්තනය \u200d.';
const digest=async()=>Uint8Array.from(BJT_SOURCE_SHA256.match(/../g),b=>parseInt(b,16)).buffer;
const valid={sutta_ref:'dhp1',bjt_anchor:'kn-dhp/0-0'};
book.pages[0].pali.entries=[{type:'gatha',text:text1},{type:'gatha',text:'2.(2) Another'}];
book.pages[0].sinh.entries=[{type:'paragraph',text:text2},{type:'paragraph',text:'2. වෙනත්'}];

test('lazy and memory-only shared request; preserves raw newlines and joiners',async()=>{
  let n=0; const fetchSource=async(url,opts)=>{
    ++n;
    assert.equal(url,BJT_SOURCE_URL);
    assert.equal(opts.credentials,'omit');
    assert.equal(opts.cache,'no-store');
    assert.equal(opts.mode,'cors');
    assert.equal(opts.redirect,'error');
    assert.equal(opts.referrerPolicy,'no-referrer');
    return new Response(JSON.stringify(book));
  };
  const get=createInlineReceiptLoader({fetchSource,digest});
  assert.equal(n,0);
  const [a,b]=await Promise.all([get(valid),get({...valid,sutta_ref:'dhp2',bjt_anchor:'kn-dhp/0-1'})]);
  assert.equal(n,1);
  assert.deepEqual(a,{...valid,pali:text1,sinhala:text2});
  assert.equal(b.sinhala,'2. වෙනත්');
});

test('bad locators rejected without network; cross-verse and one-language mismatch rejected',async()=>{
  let n=0;
  const forged=structuredClone(book);
  forged.pages[0].sinh.entries[1].text='1. mismatched verse number';
  const get=createInlineReceiptLoader({digest,fetchSource:async()=>{n++;return new Response(JSON.stringify(forged));}});
  for(const bad of [{sutta_ref:'dhp424',bjt_anchor:'kn-dhp/0-0'},{sutta_ref:'dhp1',bjt_anchor:'https://example.com'},{sutta_ref:1,bjt_anchor:'kn-dhp/0-0'}]) {
    await assert.rejects(get(bad),/invalid/i);
  }
  assert.equal(n,0);
  await assert.rejects(get({...valid,bjt_anchor:'kn-dhp/0-1'}),/both languages/);
  await assert.rejects(get({sutta_ref:'dhp2',bjt_anchor:'kn-dhp/0-1'}),/both languages/);
});

test('tampered source shows no quote; retry is possible after a rejected request',async()=>{
  let n=0;
  const get=createInlineReceiptLoader({fetchSource:async()=>new Response(JSON.stringify(book)),
    digest:async()=>++n===1?new ArrayBuffer(32):digest()});
  await assert.rejects(get(valid),/integrity/);
  assert.equal((await get(valid)).pali,text1);
});

test('network and oversized responses fail closed before any receipt is exposed',async()=>{
  const bad=createInlineReceiptLoader({digest,fetchSource:async()=>{throw new TypeError('blocked');}});
  await assert.rejects(bad(valid),/original verse link/);
  const oversize=createInlineReceiptLoader({digest,fetchSource:async()=>new Response('x',{headers:{'Content-Length':'1000001'}})});
  await assert.rejects(oversize(valid),/size check/);
});

import {buildUdLocatorMap} from './inline-source.mjs';
test('Udāna native anchors are deterministic and exclude headings and summaries',()=>{
 const p=(type,level,text)=>({type,level,text});
 const a=[p('heading',2,'chapter'),p('centered',1,'1.1.'),p('heading',1,'title'),p('gatha',1,'exact Pali'),p('unindented',0,'end'),p('gatha',1,'summary')];
 const b=a.map(x=>x.type==='gatha'?p('paragraph',1,'exact Sinhala'):x);
 const m=buildUdLocatorMap({pages:[{pali:{entries:a},sinh:{entries:b}}]});
 assert.equal(m.size,1);
 assert.deepEqual(m.get('ud1.1#s01'),{sutta_ref:'ud1.1#s01',bjt_anchor:'kn-ud/0-3',pali:'exact Pali',sinhala:'exact Sinhala'});
});

import {buildItiLocatorMap} from './inline-source.mjs';
test('Itivuttaka source order maps triple markers to global canonical sutta IDs',()=>{
 const q=(type,level,text)=>({type,level,text});
 const p=[q('centered',1,'1. 1. 1.'),q('heading',1,'title'),q('gatha',1,'row one'),q('heading',2,'chapter two'),q('centered',1,'1. 2. 1.'),q('heading',1,'title'),q('gatha',1,'row two'),q('unindented',0,'end'),q('gatha',1,'summary')];
 const s=p.map(x=>x.type==='gatha'?q('paragraph',0,'paired'):x);
 const m=buildItiLocatorMap({pages:[{pali:{entries:p},sinh:{entries:s}}]});
 assert.deepEqual([...m.keys()],['iti1#s01','iti2#s01']);
 assert.equal(m.get('iti2#s01').bjt_anchor,'kn-iti/0-6');
 assert.throws(()=>buildItiLocatorMap({pages:[{pali:{entries:p},sinh:{entries:s.map((x,i)=>i===0?q('centered',1,'1. 1. 2.'):x)}}]}));
});
