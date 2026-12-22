// Split identifier/type/English title lanes after label front-coding. Adjacent
// records become cheaper to gzip; the decoder reconstructs exact input tuples.
export const coreNodeColumnEncoding='browser-node-columns-v1';
const invalid=()=>{throw Error('Invalid browser core node columns.');};
function allowed(core){
 return core?.record_encoding==='varint-columns-v5'&&['front-code-v1','front-code-v2'].includes(core.frontcode_encoding);
}
export function compactCoreNodeColumns(core){
 if(!allowed(core)||Object.hasOwn(core,'node_column_encoding')||!Array.isArray(core.nodes))invalid();
 const ids=[],types=[],en=[],tails=[];
 for(const row of core.nodes){
  if(!Array.isArray(row)||row.length<5||row.length>8)invalid();
  const [id,type,pi,si,english,...rest]=row;
  ids.push(id);types.push(type);en.push(english);tails.push([pi,si,...rest]);
 }
 return {...core,nodes:[tails,[ids,types,en]],node_column_encoding:coreNodeColumnEncoding};
}
export function restoreCoreNodeColumns(core){
 if(!Object.hasOwn(core??{},'node_column_encoding'))return core;
 const {node_column_encoding,...rest}=core;
 if(node_column_encoding!==coreNodeColumnEncoding||!allowed(rest)||
    !Array.isArray(rest.nodes)||rest.nodes.length!==2)invalid();
 const [tails,cols]=rest.nodes;
 if(!Array.isArray(tails)||!Array.isArray(cols)||cols.length!==3||
    !cols.every(c=>Array.isArray(c)&&c.length===tails.length))invalid();
 const [ids,types,en]=cols;
 const nodes=tails.map((row,i)=>{
  if(!Array.isArray(row)||row.length<2||row.length>5)invalid();
  return [ids[i],types[i],row[0],row[1],en[i],...row.slice(2)];
 });
 return {...rest,nodes};
}
