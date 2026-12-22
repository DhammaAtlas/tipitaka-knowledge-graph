/** Lossless compact transport for large lazy MCP graph partitions. IDs and
 * relation names are indexed; fixed tuple schemas avoid repeating field names.
 * Root remains plain JSON. No source text is encoded or reconstructed. */
const format='mcp-partition-tuples-v1';
const own=(o,k)=>Object.hasOwn(o,k);
const str=x=>typeof x==='string'&&x.length>0;
const optionalString=x=>x===null||str(x);
const dict=x=>Array.isArray(x)&&x.every(str)&&new Set(x).size===x.length;
const bad=()=>{throw Error('Invalid MCP partition transport.');};
const trim=row=>{while(row.at(-1)===null)row.pop();return row;};
const pad=(row,n)=>[...row,...Array(n-row.length).fill(null)];
const lookup=(values,i)=>Number.isSafeInteger(i)&&i>=0&&i<values.length?values[i]:bad();
const nodeFields=['id','type','name_pali','name_sinhala','name_en','node_tier','aliases'];
const metadataFields=['collection','kind','sutta_id','bjt_anchor','source_commit','anchor_origin','source_entries','bjt_anchor_end'];
const fields=(obj,keys)=>Object.keys(obj).every(k=>keys.includes(k));
const nullable=(obj,key)=>own(obj,key)?obj[key]:null;
function dictionary(){
 const values=[],indexes=new Map();
 return {values,index(value){
   if(value===null||value===undefined)return null;
   if(!str(value))bad();
   if(!indexes.has(value)){indexes.set(value,values.length);values.push(value);}
   return indexes.get(value);
 }};
}
export function encodeMcpPartition(raw){
 const {nodes,edges,anchors,record_metadata,...version}=raw;
 const endpoints=dictionary(),relations=dictionary(),collections=dictionary(),commits=dictionary(),origins=dictionary();
 const refIndexes=new Map(),records=[];
 for(const [ref,anchor] of Object.entries(anchors)){
   const r=record_metadata[ref];
   if(!r||!fields(r,metadataFields)||!str(ref)||!str(anchor)||!str(r.collection))bad();
   refIndexes.set(ref,records.length);
   records.push(trim([ref,anchor,collections.index(r.collection),nullable(r,'kind'),
     r.sutta_id===ref.split('#')[0]?true:nullable(r,'sutta_id'),
     r.bjt_anchor===anchor?true:nullable(r,'bjt_anchor'),
     commits.index(r.source_commit),origins.index(r.anchor_origin),nullable(r,'source_entries'),nullable(r,'bjt_anchor_end')]));
 }
 if(Object.keys(record_metadata).length!==records.length)bad();
 const nodeRows=nodes.map(n=>{
   if(!fields(n,nodeFields)||!str(n.id)||!str(n.type))bad();
   return trim([endpoints.index(n.id),n.type,...nodeFields.slice(2).map(k=>nullable(n,k))]);
 });
 const edgeRows=edges.map(e=>{
   const {source_id,target_id,relation_type,sutta_ref,status,edge_index}=e;
   if(!fields(e,['source_id','target_id','relation_type','sutta_ref','status','edge_index','editorial_scope','editorial_conditions'])||
     status!=='verified'||!Number.isSafeInteger(edge_index)||edge_index<0||!refIndexes.has(sutta_ref))bad();
   return trim([endpoints.index(source_id),endpoints.index(target_id),relations.index(relation_type),refIndexes.get(sutta_ref),edge_index,
     nullable(e,'editorial_scope'),nullable(e,'editorial_conditions')]);
 });
 return {...version,wire_format:format,endpoint_ids:endpoints.values,relation_types:relations.values,collection_ids:collections.values,
   source_commits:commits.values,anchor_origins:origins.values,nodes:nodeRows,edges:edgeRows,records};
}
export function decodeMcpPartition(wire){
 const {wire_format,endpoint_ids,relation_types,collection_ids,source_commits,anchor_origins,nodes,edges,records,...version}=wire??{};
 if(wire_format!==format||![endpoint_ids,relation_types,collection_ids,source_commits,anchor_origins].every(dict)||
    ![nodes,edges,records].every(Array.isArray)||
    !fields(version,['kind','collection','partition','schema_version','build_id','mcp_partition_version']))bad();
 const anchors=Object.create(null),record_metadata=Object.create(null),refs=[];
 const unpackMeta=(index,items)=>index===null?null:lookup(items,index);
 for(const value of records){
   if(!Array.isArray(value)||value.length<3||value.length>10)bad();
   const [ref,anchor,collection,kind,sutta,anchorFlag,commit,origin,entries,end]=pad(value,10);
   if(!str(ref)||!str(anchor)||own(anchors,ref)||!optionalString(kind)||
     !(sutta===true||optionalString(sutta))||!(anchorFlag===true||optionalString(anchorFlag))||!optionalString(end)||
     (entries!==null&&(!entries||typeof entries!=='object'||Array.isArray(entries))))bad();
   const row={collection:lookup(collection_ids,collection)};
   const optional={kind,sutta_id:sutta===true?ref.split('#')[0]:sutta,bjt_anchor:anchorFlag===true?anchor:anchorFlag,
     source_commit:unpackMeta(commit,source_commits),anchor_origin:unpackMeta(origin,anchor_origins),source_entries:entries,bjt_anchor_end:end};
   for(const [k,v] of Object.entries(optional))if(v!==null)row[k]=v;
   anchors[ref]=anchor;record_metadata[ref]=row;refs.push(ref);
 }
 const unpackedNodes=nodes.map(value=>{
   if(!Array.isArray(value)||value.length<2||value.length>7)bad();
   const [id,type,...rest]=pad(value,7);
   if(!str(type)||rest.slice(0,4).some(v=>!optionalString(v))||
     !(rest[4]===null||Array.isArray(rest[4])&&rest[4].every(str)))bad();
   const node={id:lookup(endpoint_ids,id),type};
   for(const [i,k] of nodeFields.slice(2).entries())if(rest[i]!==null)node[k]=rest[i];
   return node;
 });
 const unpackedEdges=edges.map(value=>{
   if(!Array.isArray(value)||value.length<5||value.length>7)bad();
   const [src,dst,relation,ref,edge_index,scope,conditions]=pad(value,7);
   if(!Number.isSafeInteger(edge_index)||edge_index<0||!optionalString(scope)||
     !(conditions===null||Array.isArray(conditions)&&conditions.every(str)))bad();
   return {source_id:lookup(endpoint_ids,src),target_id:lookup(endpoint_ids,dst),
     relation_type:lookup(relation_types,relation),sutta_ref:lookup(refs,ref),status:'verified',edge_index,
     ...(scope!==null?{editorial_scope:scope}:{}),...(conditions!==null?{editorial_conditions:conditions}:{})};
 });
 return {...version,nodes:unpackedNodes,edges:unpackedEdges,anchors,record_metadata};
}
