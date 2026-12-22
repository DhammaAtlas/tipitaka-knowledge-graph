// Lossless, deterministic token dictionary scoped to editorial metadata.
// Corpus evidence, IDs, ordering and record alignment are not transformed.
export const coreEditorialEncoding='editorial-words-v1';
const WORD=/[A-Za-z][A-Za-z'’-]* ?/g;
const SYMBOLS=Array.from({length:95},(_,i)=>String.fromCharCode(32+i)).filter(c=>!'"\\^'.includes(c));
const ESC='^';
const bad=()=>{throw Error('Invalid encoded core editorial text.');};
function rows(core,fn){
 const tail=core.edges?.[2];
 if(!['column-records-v4','varint-columns-v5'].includes(core.record_encoding)||!Array.isArray(tail)||core.edges.length!==3)bad();
 return tail.map(row=>{
  if(!Array.isArray(row)||row.length>2)bad();
  return row.map((v,i)=>{
   if(v===null)return null;
   if(i===1&&Array.isArray(v)&&v.every(x=>typeof x==='string'))return v.map(fn);
   if(i===0&&typeof v==='string')return fn(v);
   bad();
  });
 });
}
const byCode=(a,b)=>a<b?-1:a>b?1:0;
export function compactCoreEditorial(core){
 if(Object.hasOwn(core,'editorial_encoding'))bad();
 const frequency=new Map(),words=new Map();
 rows(core,s=>{
  for(const c of s)frequency.set(c,(frequency.get(c)??0)+1);
  for(const [w] of s.matchAll(WORD))if(w.length>=3)words.set(w,(words.get(w)??0)+1);
 });
 const score=w=>(w.length-1)*(words.get(w)-1);
 const tokens=[...words.keys()].filter(w=>score(w)>0).sort((a,b)=>score(b)-score(a)||byCode(a,b)).slice(0,48);
 if(tokens.length<8)return core;
 const symbols=[...SYMBOLS].sort((a,b)=>(frequency.get(a)??0)-(frequency.get(b)??0)||byCode(a,b)).slice(0,tokens.length);
 const dict=new Map(tokens.map((w,i)=>[w,symbols[i]])),used=new Set(symbols);
 const literal=s=>Array.from(s,c=>used.has(c)||c===ESC?ESC+c:c).join('');
 const tail=rows(core,s=>{
  let out='',start=0;
  for(const m of s.matchAll(WORD)){
   out+=literal(s.slice(start,m.index))+(dict.get(m[0])??literal(m[0]));
   start=m.index+m[0].length;
  }
  return out+literal(s.slice(start));
 });
 return {...core,edges:[core.edges[0],core.edges[1],tail],
  editorial_encoding:[coreEditorialEncoding,symbols.join(''),tokens]};
}
export function restoreCoreEditorial(core){
 if(!Object.hasOwn(core??{},'editorial_encoding'))return core;
 const {editorial_encoding:e,...rest}=core;
 if(!Array.isArray(e)||e.length!==3||e[0]!==coreEditorialEncoding)bad();
 const [,symbols,tokens]=e;
 if(typeof symbols!=='string'||symbols.length<8||symbols.length>48||new Set(symbols).size!==symbols.length||
    [...symbols].some(c=>!SYMBOLS.includes(c))||!Array.isArray(tokens)||tokens.length!==symbols.length||
    new Set(tokens).size!==tokens.length||tokens.some(w=>typeof w!=='string'||w.length<3||!(/^[A-Za-z][A-Za-z'’-]* ?$/).test(w)))bad();
 const dict=new Map([...symbols].map((c,i)=>[c,tokens[i]]));
 const tail=rows(core,s=>{
  let out='';
  for(let i=0;i<s.length;i++){
   const c=s[i];
   if(c===ESC){
    const next=s[++i];
    if(next!==ESC&&!dict.has(next))bad();
    out+=next;
   }else out+=dict.get(c)??c;
  }
  return out;
 });
 return {...rest,edges:[core.edges[0],core.edges[1],tail]};
}
