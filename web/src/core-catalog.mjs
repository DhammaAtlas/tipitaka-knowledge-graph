// Lossless deduplication: viewer runtime still receives the original collections
// and web_shards maps. Older builds and MCP indexes need no format changes.
const legacyEncoding='manifest-catalog-v1';
export const coreCatalogEncoding='manifest-catalog-v2';
const alphabet='0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_';
function packCount(value){
 let out='';
 while(value>=32){out+=alphabet[32+value%32];value=Math.floor(value/32);}
 return out+alphabet[value];
}
function unpackCounts(text,length){
 if(typeof text!=='string'||text.length<length||text.length>11*length)fail();
 let value=0,place=1;
 const rows=[];
 for(const c of text){
  const digit=alphabet.indexOf(c);
  if(digit<0||rows.length>=length)fail();
  value+=(digit%32)*place;
  if(!Number.isSafeInteger(value))fail();
  if(digit<32){
   if(place>1&&digit===0)fail();
   rows.push(value);value=0;place=1;
  }else{
   place*=32;
   if(!Number.isSafeInteger(place))fail();
  }
 }
 if(place!==1||rows.length!==length)fail();
 return rows;
}
const fail=()=>{throw Error('Invalid viewer catalog encoding.');};
const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
function catalog(core){
 const source=core?.manifest?.collections;
 if(!object(source)||!Object.keys(source).length) return null;
 const collections={},web_shards={};
 for(const [id,entry] of Object.entries(source)){
  if(!/^[a-z][a-z0-9_-]*$/.test(id)||entry?.id!==id||
     typeof entry.title?.en!=='string'||!entry.title.en.trim()||
     typeof entry.filename!=='string'||!entry.filename.trim()||
     ['ref_prefix','canonical_book'].some(k=>Object.hasOwn(entry,k)&&
        (typeof entry[k]!=='string'||!entry[k].trim())))return null;
  collections[id]={label:entry.title.en,filename:entry.filename,
     ...(entry.ref_prefix?{ref_prefix:entry.ref_prefix}:{}),
     ...(entry.canonical_book?{canonical_book:entry.canonical_book}:{})};
  web_shards[id]='data/collections/'+id+'.json';
 }
 return {collections,web_shards};
}
function equalMap(a,b){
 if(!object(a)||Object.keys(a).join('|')!==Object.keys(b).join('|'))return false;
 return Object.entries(b).every(([id,entry])=>typeof entry==='string' ? a[id]===entry :
  object(a[id])&&Object.keys(a[id]).length===Object.keys(entry).length&&
  Object.entries(entry).every(([k,v])=>Object.hasOwn(a[id],k)&&a[id][k]===v));
}
function attestationDictionaries(core,maps){
 if(!Array.isArray(core.nodes)||core.nodes.some(n=>!Array.isArray(n)||typeof n[0]!=='string'))fail();
 const ids=core.nodes.map(n=>n[0]);
 if(new Set(ids).size!==ids.length)fail();
 return [ids,Object.keys(maps.collections)];
}
function packAttestations(core,maps){
 const [ids,books]=attestationDictionaries(core,maps);
 const idIndex=new Map(ids.map((k,i)=>[k,i])),bookIndex=new Map(books.map((k,i)=>[k,i]));
 if(!object(core.entity_attestations))fail();
 return Object.entries(core.entity_attestations).map(([id,values])=>{
  if(!idIndex.has(id)||!object(values))fail();
  const counts=Array(books.length).fill(0);
  for(const [book,count] of Object.entries(values)){
   if(!bookIndex.has(book)||!Number.isSafeInteger(count)||count<1)fail();
   counts[bookIndex.get(book)]=count;
  }
  return [idIndex.get(id),counts.map(packCount).join('')];
 });
}
function unpackAttestations(core,maps,format){
 const [ids,books]=attestationDictionaries(core,maps);
 const tuples=(rows,dictionary,get)=>{
  if(!Array.isArray(rows))fail();
  const seen=new Set();
  return Object.fromEntries(rows.map(row=>{
   if(!Array.isArray(row)||row.length!==2||!Number.isSafeInteger(row[0])||
      row[0]<0||row[0]>=dictionary.length||seen.has(row[0]))fail();
   seen.add(row[0]);
   return [dictionary[row[0]],get(row[1])];
  }));
 };
 if(format===coreCatalogEncoding)return tuples(core.entity_attestations,ids,text=>Object.fromEntries(
  unpackCounts(text,books.length).flatMap((count,i)=>count?[[books[i],count]]:[])));
 return tuples(core.entity_attestations,ids,counts=>tuples(counts,books,count=>{
   if(!Number.isSafeInteger(count)||count<1)fail();
   return count;
 }));
}
export function compactViewerCatalog(core){
 if(Object.hasOwn(core,'catalog_encoding'))fail();
 const maps=catalog(core);
 if(!maps||!equalMap(core.collections,maps.collections)||!equalMap(core.web_shards,maps.web_shards))return core;
 const {collections,web_shards,...rest}=core;
 return {...rest,...(Object.hasOwn(core,'entity_attestations')?{entity_attestations:packAttestations(core,maps)}:{}),
   catalog_encoding:coreCatalogEncoding};
}
export function restoreViewerCatalog(core){
 if(!Object.hasOwn(core??{},'catalog_encoding'))return core;
 if(![legacyEncoding,coreCatalogEncoding].includes(core.catalog_encoding)||Object.hasOwn(core,'collections')||Object.hasOwn(core,'web_shards'))fail();
 const maps=catalog(core);
 if(!maps)fail();
 const {catalog_encoding,...rest}=core;
 return {...rest,...maps,...(Object.hasOwn(core,'entity_attestations')?{entity_attestations:unpackAttestations(core,maps,catalog_encoding)}:{})};
}
