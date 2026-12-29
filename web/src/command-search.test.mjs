import test from 'node:test';
import assert from 'node:assert/strict';
import {createCommandIndex,commandOptions,createTitleSearchScheduler,commandCopy} from './command-search.mjs';
import {searchKeys} from './search-aliases.mjs';
import {BOOKS} from './logic.mjs';
const node={id:'tanha',type:'Concept',name_en:'Craving',name_sinhala:'තණ්හාව',name_pali:'තණ්හා'};
test('incremental index normalizes once per stable node across query, locale and hydration updates',()=>{
 let normalized=0;
 const index=createCommandIndex({normalize:n=>{normalized++;return searchKeys(n);}});
 let entries=index.update([node],BOOKS);
 for(const [query,language,title] of [['craving','en','Craving'],['taṇhā','pali','තණ්හා'],['තණ්හාව','sinhala','තණ්හාව']]){
   const result=commandOptions({query,index:entries,books:BOOKS,language}).get('concept');
   assert.deepEqual(result.map(x=>[x.id,x.title]),[['tanha',title]]);
 }
 assert.equal(normalized,1);
 entries=index.update([node,{id:'ud1.1',type:'Sutta',name_en:'Awakening',name_pali:'බෝධි',name_sinhala:'බෝධිය'}],BOOKS);
 assert.equal(normalized,2);
 assert.equal(commandOptions({query:'Awakening',index:entries,books:BOOKS}).get('sutta')[0].id,'ud1.1');
 assert.equal(commandOptions({query:'Dhammapada',index:entries,books:BOOKS,language:'sinhala'}).get('book')[0].title,'ධම්මපදය');
 assert.equal(normalized,2);
});
test('global keystrokes schedule zero title fetches; explicit global or scoped input is debounced and cancellable',()=>{
 let seq=0;const pending=new Map(),calls=[],validators=[];
 const scheduler=createTitleSearchScheduler((scope,valid)=>{calls.push(scope);validators.push(valid)},{setTimer:(fn,ms)=>{assert.equal(ms,120);pending.set(++seq,fn);return seq;},clearTimer:n=>pending.delete(n)});
 for(let i=0;i<10;i++)assert.equal(scheduler.schedule('all'),false);
 assert.equal(pending.size,0);assert.deepEqual(calls,[]);
 scheduler.schedule('dhp');scheduler.schedule('ud');
 assert.equal(pending.size,1);
 const execute=()=>{for(const [id,fn] of pending){pending.delete(id);fn();}};
 execute();assert.deepEqual(calls,['ud']);assert.equal(validators[0](),true);
 scheduler.cancel();assert.equal(validators[0](),false);
 scheduler.schedule('all',{explicit:true});execute();
 assert.deepEqual(calls,['ud','all']);
 scheduler.schedule('iti');scheduler.cancel();execute();assert.deepEqual(calls,['ud','all']);
});
test('localized partial coverage and explicit action distinguish incomplete title search',()=>{
 for(const locale of ['en','sinhala','pali']){
   const partial=commandCopy(locale,'partial',{loaded:3,total:83});
   assert.match(partial,/3\/83/);
   assert.notEqual(commandCopy(locale,'none'),commandCopy(locale,'complete'));
   if(locale!=='en')assert.doesNotMatch(commandCopy(locale,'allTitles'),/[A-Za-z]/);
 }
});
test('bounded top-eight ranking preserves exact reference and canonical order',()=>{
 const nodes=Array.from({length:25},(_,i)=>({id:'x'+i,type:'Concept',name_en:'Craving '+String(i).padStart(2,'0'),node_tier:i%2?'contextual_phrase':'canonical'}));
 nodes.push(node);
 const results=commandOptions({query:'craving',index:createCommandIndex().update(nodes,BOOKS),books:BOOKS}).get('concept');
 assert.equal(results.length,8);assert.equal(results[0].id,'tanha');
 const exact=commandOptions({query:'dhp 9',index:[],books:BOOKS,counts:{dhp:{receipts:423}}}).get('verse');
 assert.equal(exact[0].id,'dhp9');
});

test('query narrowing and repeated locale/scope searches match an uncached full scan',()=>{
 const nodes=[
  node,
  {id:'nibbana',type:'Concept',name_en:'Liberation',name_sinhala:'නිවන්',name_pali:'නිබ්බාන',aliases:['Nibbāna','nirvana']},
  {id:'sankhara',type:'Concept',name_en:'Volitional formations',name_sinhala:'සංස්කාර',name_pali:'සඞ්ඛාර',aliases:['saṅkhāra']},
  {id:'dhp9',type:'Verse',name_en:'Verse nine',name_sinhala:'නව වැනි ගාථාව',name_pali:'නවමගාථා'},
  ...Array.from({length:70},(_,i)=>({id:'ud1.'+(i+1),type:'Sutta',name_en:'Awakening '+i,name_sinhala:'බෝධිය '+i,name_pali:'බොධි '+i}))
 ];
 const indexer=createCommandIndex(),index=indexer.update(nodes,BOOKS),uncached=[...index];
 const sequence=['t','ta','taṇ','taṇhā','taṇh','ත','තණ','තණ්හා','n','ni','nibbāna','ni','nirvana','s','san','saṅkhāra','saṅ khāra','saṅ-khāra','dhp 9','dhp9','dhp','aw','awake','awakening','awakening 3','awakening 30','awakening 3','no match','nibbana','nibbana'];
 for(const query of sequence)for(const language of ['en','si','pi'])for(const scope of ['all','dhp','book-ud']){
   const args={query,language,scope,books:BOOKS};
   assert.deepEqual(commandOptions({...args,index}),commandOptions({...args,index:uncached}),query+' '+language+' '+scope);
 }
 const changed=indexer.update([nodes[1],...nodes.slice(3)],BOOKS);
 const args={query:'taṇhā',books:BOOKS};
 assert.deepEqual(commandOptions({...args,index:changed}),commandOptions({...args,index:[...changed]}));
 assert.equal(commandOptions({...args,index:changed}).get('concept').length,0);
});

test('an exact ID hit is not lost when a custom alias normalizer omits the ID',()=>{
 const nodes=[{id:'x1',type:'Concept',name_en:'First'},{id:'x12',type:'Concept',name_en:'Second'}];
 const index=createCommandIndex({normalize:()=>['separate alias']}).update(nodes,BOOKS);
 const args={books:BOOKS};
 assert.equal(commandOptions({...args,query:'x1',index}).get('concept')[0].id,'x1');
 assert.equal(commandOptions({...args,query:'x12',index}).get('concept')[0].id,'x12');
});

test('broad query above cache cap does not hide later matches or stale results',()=>{
 const many=Array.from({length:4140},(_,i)=>({id:'term'+i,type:'Concept',name_en:'Common '+i}));
 const index=createCommandIndex().update(many,BOOKS),uncached=[...index];
 for(const query of ['c','co','common','common 4139','co','common 8','not found'])
   assert.deepEqual(commandOptions({query,index,books:BOOKS}),commandOptions({query,index:uncached,books:BOOKS}),query);
});
