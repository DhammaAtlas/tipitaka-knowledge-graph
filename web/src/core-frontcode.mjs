// Additional lossless compression for adjacent labels and repeated editorial scope.
// Apply to the wire representation, after script and editorial encoding.
const legacyEncoding='front-code-v1';
const encoding='front-code-v2';
const labelColumns=[0,2,3,4];
const bad=()=>{throw Error('Invalid front-coded graph core.');};
function transform(core,decode,localLabels=true){
 if(!['column-records-v4','varint-columns-v5'].includes(core.record_encoding)||!Array.isArray(core.nodes)||
    !Array.isArray(core.edges)||core.edges.length!==3||!Array.isArray(core.edges[2]))bad();
 const nodes=[];
 for(const raw of core.nodes){
  if(!Array.isArray(raw))bad();
  const previous=decode?nodes.at(-1):core.nodes[nodes.length-1], row=[...raw];
  for(const col of labelColumns){
   const value=row[col], prior=previous?.[col];
   if(decode&&Array.isArray(value)){
    const [length,suffix,local]=value;
    const useLocal=localLabels&&value.length===3&&local===1&&col===3;
    const base=useLocal?row[2]:prior;
    if((value.length!==2&&!useLocal)||typeof base!=='string'||!Number.isSafeInteger(length)||
       length<3||length>base.length||typeof suffix!=='string')bad();
    row[col]=base.slice(0,length)+suffix;
   }else if(typeof value!=='string')bad();
   else if(!decode){
    const choices=[[prior,false],...(col===3?[[raw[2],true]]:[])];
    for(const [base,local] of choices){
     if(typeof base!=='string')continue;
     let length=0;
     while(length<value.length&&value[length]===base[length])length++;
     if(length>0&&/[\uD800-\uDBFF]/.test(value[length-1]))length--;
     const packed=local?[length,value.slice(length),1]:[length,value.slice(length)];
     if(length>=3&&JSON.stringify(packed).length<JSON.stringify(row[col]).length)row[col]=packed;
    }
   }
  }
  nodes.push(row);
 }
 const editorial=core.edges[2].map(row=>{
  if(!Array.isArray(row)||row.length>2)bad();
  const [scope,conditions]=row;
  if(decode&&(conditions===0||Array.isArray(conditions)&&conditions[0]===0)){
   if(typeof scope!=='string'||!scope)bad();
   return [scope,[scope,...(conditions===0?[]:conditions.slice(1))]];
  }
  if(!decode&&scope&&Array.isArray(conditions)&&conditions[0]===scope)
   return [scope,conditions.length===1?0:[0,...conditions.slice(1)]];
  return row;
 });
 return {...core,nodes,edges:[...core.edges.slice(0,2),editorial]};
}
export function compactCoreFrontcode(core){
 if(Object.hasOwn(core,'frontcode_encoding'))bad();
 return {...transform(core,false),frontcode_encoding:encoding};
}
export function restoreCoreFrontcode(core){
 if(!Object.hasOwn(core??{},'frontcode_encoding'))return core;
 const {frontcode_encoding,...rest}=core;
 if(![legacyEncoding,encoding].includes(frontcode_encoding))bad();
 return transform(rest,true,frontcode_encoding===encoding);
}
