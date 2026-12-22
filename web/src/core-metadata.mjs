// Versioned, lossless packing of source-free core locators and MCP comparison rows.
const legacyEncoding='scoped-locators-v1';
const dictionaryEncoding='scoped-locators-v2';
export const coreMetadataEncoding='scoped-locators-v3';
const knownKinds=['verse','segment'];
const filePattern=/^[a-z][a-z0-9-]{1,34}$/;
const posPattern=/^(0|[1-9][0-9]{0,4})-(0|[1-9][0-9]{0,4})$/;
const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const fail=()=>{throw Error('Invalid packed core metadata.');};
const count=n=>Number.isSafeInteger(n)&&n>=0;
const entries=(o,f)=>object(o)?Object.fromEntries(Object.entries(o).map(f)):fail();
const get=(o,k)=>Object.hasOwn(o??{},k)?o[k]:fail();
const prefix=(ref)=>ref.split('#')[0];
const filename=(collections,id)=>{
 const file=get(collections,id)?.filename;
 return typeof file==='string'&&filePattern.test(file)?file:fail();
};
const anchorParts=(a)=>{
 const p=typeof a==='string'?a.split('/'):[];
 return p.length===2&&filePattern.test(p[0])&&posPattern.test(p[1])?p:fail();
};
const indexed=(list,i)=>count(i)&&i<list.length?list[i]:fail();
const compactAnchor=(a,f)=>{const [from,pos]=anchorParts(a);return f===from?pos:a;};
const expandAnchor=(a,f)=>{if(typeof a==='string'&&posPattern.test(a))return f+'/'+a;anchorParts(a);return a;};

export function compactCoreMetadata(raw){
 if(Object.hasOwn(raw,'metadata_encoding'))fail();
 // Empty/synthetic cores may omit the registered collections and stay in object form.
 if(!object(raw.collections)||!Object.keys(raw.record_metadata??{}).length)return raw;
 const collections=raw.collections, books=Object.keys(collections), ids=new Map(books.map((b,i)=>[b,i]));
 const record_metadata=entries(raw.record_metadata,([ref,o])=>{
  const {collection,kind,bjt_anchor,sutta_id,source_entries,bjt_anchor_end,...unknown}=o;
  const i=ids.get(collection),type=knownKinds.indexOf(kind),file=filename(collections,collection),canonical=prefix(ref);
  if(!count(i)||type<0||Object.keys(unknown).length||typeof sutta_id!=='string'||!sutta_id.trim()||
    Boolean(source_entries)!==Boolean(bjt_anchor_end))fail();
  const row=[i,type,compactAnchor(bjt_anchor,file)];
  if(sutta_id!==canonical||source_entries)row.push(sutta_id===canonical?null:sutta_id);
  if(source_entries)row.push(source_entries,compactAnchor(bjt_anchor_end,file));
  return [ref,row];
 });
 const packExamples=(list,file)=>{
  if(!Array.isArray(list))fail();
  return list.map(row=>{
   if(!Array.isArray(row)||row.length<2||row.length>4||typeof row[0]!=='string')fail();
   const [r,a,...rest]=row;return [r,compactAnchor(a,file),...rest];
  });
 };
 const compare_summary=Object.hasOwn(raw,'compare_summary')?entries(raw.compare_summary,([concept,perBook])=>[concept,entries(perBook,([b,o])=>{
  const {verified_edges,distinct_receipts,relation_counts,examples,...unknown}=o;
  if(Object.keys(unknown).length||!count(verified_edges)||!count(distinct_receipts)||!object(relation_counts))fail();
  return [b,[verified_edges,verified_edges===distinct_receipts?null:distinct_receipts,relation_counts,packExamples(examples,filename(collections,b))]];
 })]):undefined;
 if(!compare_summary)return {...raw,record_metadata,metadata_encoding:legacyEncoding};
 const byBook=new Map();
 for(const perBook of Object.values(compare_summary))for(const [book,row] of Object.entries(perBook)){
  if(!byBook.has(book))byBook.set(book,new Map());
  const pool=byBook.get(book);
  for(const example of row[3])pool.set(JSON.stringify(example),example);
 }
 const example_dictionary=Object.fromEntries([...byBook].map(([book,pool])=>[book,[...pool.entries()]
   .sort(([a],[b])=>a<b?-1:a>b?1:0).map(([,value])=>value)]));
 const indexes=new Map(Object.entries(example_dictionary).map(([book,list])=>
  [book,new Map(list.map((example,index)=>[JSON.stringify(example),index]))]));
 for(const perBook of Object.values(compare_summary))for(const [book,row] of Object.entries(perBook)){
  const index=indexes.get(book), width=exampleWidth(index.size);
  row[3]=row[3].map(ex=>index.get(JSON.stringify(ex)).toString(36).padStart(width,'0')).join('');
 }
 const frontcoded=entries(example_dictionary,([book,list])=>[book,packReferencePrefixes(list)]);
 return {...raw,record_metadata,compare_summary,example_dictionary:frontcoded,metadata_encoding:coreMetadataEncoding};
}

// Dictionary examples are already deterministically ordered. Preserve that order,
 // but store the repeated portion of each scoped reference only once.
function packReferencePrefixes(list){
 let previous='';
 return list.map(([ref,...rest])=>{
  let n=0;
  while(n<ref.length&&ref[n]===previous[n])n++;
  previous=ref;
  return [n,ref.slice(n),...rest];
 });
}
function unpackReferencePrefixes(list){
 if(!Array.isArray(list))fail();
 let previous='';
 return list.map(row=>{
  if(!Array.isArray(row)||row.length<3||row.length>5)fail();
  const [n,suffix,...rest]=row;
  if(!count(n)||n>previous.length||typeof suffix!=='string')fail();
  const ref=previous.slice(0,n)+suffix;
  if(!ref||packCommonLength(previous,ref)!==n)fail();
  previous=ref;
  return [ref,...rest];
 });
}
function packCommonLength(a,b){
 let n=0;
 while(n<b.length&&b[n]===a[n])n++;
 return n;
}
const exampleWidth=size=>Math.max(1,Math.max(0,size-1).toString(36).length);
function unpackExamples(text,pool){
 if(typeof text!=='string'||!Array.isArray(pool)||!/^[0-9a-z]*$/.test(text))fail();
 const width=exampleWidth(pool.length), result=[];
 if(text.length%width)fail();
 for(let i=0;i<text.length;i+=width)result.push(indexed(pool,Number.parseInt(text.slice(i,i+width),36)));
 return result;
}

export function restoreCoreMetadata(raw){
 if(!Object.hasOwn(raw??{},'metadata_encoding'))return raw;
 const frontcoded=raw.metadata_encoding===coreMetadataEncoding;
 const dictionary=frontcoded||raw.metadata_encoding===dictionaryEncoding;
 if(![legacyEncoding,dictionaryEncoding,coreMetadataEncoding].includes(raw.metadata_encoding)||!object(raw.collections)||
    (dictionary?(!object(raw.example_dictionary)||!object(raw.compare_summary)):Object.hasOwn(raw,'example_dictionary')))fail();
 const collections=raw.collections, books=Object.keys(collections);
 const record_metadata=entries(raw.record_metadata,([ref,row])=>{
  if(!Array.isArray(row)||![3,4,6].includes(row.length))fail();
  const [i,k,a,sid,source_entries,end]=row, collection=indexed(books,i),kind=indexed(knownKinds,k),file=filename(collections,collection);
  if(sid!==undefined&&sid!==null&&(typeof sid!=='string'||!sid.trim()))fail();
  if(row.length===6&&!object(source_entries))fail();
  return [ref,{collection,kind,sutta_id:sid??prefix(ref),bjt_anchor:expandAnchor(a,file),
     ...(row.length===6?{source_entries,bjt_anchor_end:expandAnchor(end,file)}:{})}];
 });
 const pool=frontcoded?entries(raw.example_dictionary,([book,list])=>[book,unpackReferencePrefixes(list)]):raw.example_dictionary;
 const compare_summary=Object.hasOwn(raw,'compare_summary')?entries(raw.compare_summary,([concept,perBook])=>[concept,entries(perBook,([b,row])=>{
  if(!Array.isArray(row)||row.length!==4)fail();
  const [verified_edges,distinct,relation_counts,exampleWire]=row,file=filename(collections,b);
  const exampleRows=dictionary?unpackExamples(exampleWire,get(pool,b)):exampleWire;
  if(!count(verified_edges)||(distinct!==null&&!count(distinct))||!object(relation_counts)||!Array.isArray(exampleRows))fail();
  const examples=exampleRows.map(ex=>{
   if(!Array.isArray(ex)||ex.length<2||ex.length>4||typeof ex[0]!=='string')fail();
   return [ex[0],expandAnchor(ex[1],file),...ex.slice(2)];
  });
  return [b,{verified_edges,distinct_receipts:distinct??verified_edges,relation_counts,examples}];
 })]):undefined;
 const {metadata_encoding, example_dictionary, ...rest}=raw;
 return {...rest,record_metadata,...(compare_summary?{compare_summary}:{})};
}
