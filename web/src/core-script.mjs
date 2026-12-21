// A versioned, lossless wire alphabet for Sinhala labels. Its printable single-byte
// alphabet improves gzip efficiency; the live graph/search receive original Unicode.
const legacyEncoding='sinhala-labels-v1';
export const coreScriptEncoding='sinhala-labels-v2';
const wireAlphabet=[...Array.from({length:95},(_,i)=>String.fromCharCode(32+i))
 .filter(c=>c!=='"'&&c!=='\\'&&c!=='~'),...Array.from({length:36},(_,i)=>String.fromCharCode(0x100+i))];
const index=new Map(wireAlphabet.map((x,i)=>[x,i]));
const sinhala=/[\u0d80-\u0dff]/u;
const fail=()=>{throw Error('Invalid packed Sinhala core label.');};
const compact=value=>{
 if(typeof value!=='string')fail();
 if(!sinhala.test(value))return value.startsWith('~')?'~'+value:value;
 return '~:'+Array.from(value,c=>{
  const n=c.codePointAt(0)-0x0d80;
  return n>=0&&n<128?wireAlphabet[n]:(index.has(c)||c==='~')?'~'+c:c;
 }).join('');
};
const restore=value=>{
 if(typeof value!=='string')fail();
 if(!value.startsWith('~'))return value;
 if(value.startsWith('~~'))return value.slice(1);
 if(!value.startsWith('~:')||sinhala.test(value))fail();
 const chars=Array.from(value.slice(2));
 let text='';
 for(let i=0;i<chars.length;i++){
  const c=chars[i];
  if(c==='~'){
   const literal=chars[++i];
   if(literal!=='~'&&!index.has(literal))fail();
   text+=literal;
  }else if(index.has(c))text+=String.fromCharCode(0x0d80+index.get(c));
  else text+=c;
 }
 if(!sinhala.test(text))fail();
 return text;
};
function labels(rows,transform){
 if(!Array.isArray(rows))fail();
 return rows.map(row=>{
  if(!Array.isArray(row)||row.length<5)fail();
  return [row[0],row[1],transform(row[2]),transform(row[3]),...row.slice(4)];
 });
}
// The manifest is ordinary data after decoding. Transform values only: keys,
 // collection order, IDs, hashes and URLs survive byte-for-byte.
function manifestValues(value,transform){
 if(typeof value==='string')return transform(value);
 if(Array.isArray(value))return value.map(item=>manifestValues(item,transform));
 if(value!==null&&typeof value==='object')return Object.fromEntries(
  Object.entries(value).map(([key,item])=>[key,manifestValues(item,transform)]));
 return value;
}
const manifest=(core,fn)=>Object.hasOwn(core,'manifest')?{manifest:manifestValues(core.manifest,fn)}:{};
export function compactViewerScript(core){
 if(!core?.record_encoding||Object.hasOwn(core,'script_encoding'))fail();
 return {...core,...manifest(core,compact),nodes:labels(core.nodes,compact),script_encoding:coreScriptEncoding};
}
export function restoreViewerScript(core){
 if(!Object.hasOwn(core??{},'script_encoding'))return core;
 if(![legacyEncoding,coreScriptEncoding].includes(core.script_encoding)||!core.record_encoding)fail();
 const {script_encoding,...rest}=core;
 return {...rest,...(script_encoding===coreScriptEncoding?manifest(rest,restore):{}),nodes:labels(rest.nodes,restore)};
}
