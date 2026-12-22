// Preserve the logical manifest, while storing shared immutable publisher pins once.
const mode='publisher-sources-v1';
const bad=()=>{throw Error('Invalid publisher source catalog.');};
const fields=['url','sha256','page_count','reader','max_bytes'];
const validTuple=row=>Array.isArray(row)&&row.length===4&&
 typeof row[0]==='string'&&/^https:\/\/raw\.githubusercontent\.com\/pathnirvana\/tipitaka\.lk\/[a-f0-9]{40}\/public\/static\/text\/[a-z0-9-]+\.json$/.test(row[0])&&
 typeof row[1]==='string'&&/^[a-f0-9]{64}$/.test(row[1])&&
 row.slice(2).every(n=>Number.isSafeInteger(n)&&n>0);
const plain=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const slug=x=>typeof x==='string'&&/^[a-z][a-z0-9-]*$/.test(x);
export function packPublisherSources(core){
 if(Object.hasOwn(core,'publisher_source_catalog'))bad();
 const original=core.manifest?.collections;
 if(!plain(original)||!Object.keys(original).length)return core;
 const catalog=[],known=new Map(),entries=[];
 for(const [id,entry] of Object.entries(original)){
  const {source,id:declared,...rest}=entry??{};
  if(!slug(id)||id!==declared||!plain(source)||Object.keys(source).length!==fields.length||
      !fields.every(key=>Object.hasOwn(source,key))||!slug(source.reader))return core;
  const row=[source.url,source.sha256,source.page_count,source.max_bytes];
  if(!validTuple(row))return core; // Generic fixtures or other publishers retain explicit pins.
  const key=JSON.stringify(row);
  if(!known.has(key)){known.set(key,catalog.length);catalog.push(row);}
  entries.push([id,{...rest,source:source.reader===id?known.get(key):[known.get(key),source.reader]}]);
 }
 return {...core,manifest:{...core.manifest,collections:Object.fromEntries(entries)},publisher_source_catalog:[mode,catalog]};
}
export function restorePublisherSources(core){
 if(!Object.hasOwn(core??{},'publisher_source_catalog'))return core;
 const {publisher_source_catalog:wire,...ordinary}=core;
 if(!Array.isArray(wire)||wire.length!==2||wire[0]!==mode||!Array.isArray(wire[1])||
     !wire[1].length||!wire[1].every(validTuple)||!plain(core.manifest?.collections))bad();
 const used=new Set();
 const collections=Object.fromEntries(Object.entries(core.manifest.collections).map(([id,entry])=>{
  if(!slug(id)||!plain(entry)||Object.hasOwn(entry,'id'))bad();
  const {source,...rest}=entry;
  const [i,reader]=Array.isArray(source)?source:[source,id];
  if(Array.isArray(source)&&source.length!==2||!Number.isSafeInteger(i)||i<0||i>=wire[1].length||!slug(reader))bad();
  const [url,sha256,page_count,max_bytes]=wire[1][i]; used.add(i);
  return [id,{id,...rest,source:{url,sha256,page_count,reader,max_bytes}}];
 }));
 if(used.size!==wire[1].length)bad();
 return {...ordinary,manifest:{...core.manifest,collections}};
}
