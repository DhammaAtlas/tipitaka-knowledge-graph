// Lossless browser-core transport. MCP and collection shards retain objects.
// This encoding is versioned separately from the shared shard schema.
const nodeRequired=['id','type','name_pali','name_sinhala','name_en'];
const nodeFields=[...nodeRequired,'description','node_tier','aliases'];
const edgeRequired=['source_id','target_id','relation_type','sutta_ref','status','edge_index'];
const edgeFields=[...edgeRequired,'editorial_scope','editorial_conditions'];
export const coreRecordEncoding='record-tuples-v1';

const nonempty=x=>typeof x==='string'&&Boolean(x.trim());
const textOrNull=x=>x===null||typeof x==='string';
const stringsOrNull=x=>x===null||(Array.isArray(x)&&x.every(y=>typeof y==='string'));
function encode(record,required,fields){
 if(required.some(key=>!Object.hasOwn(record,key))||Object.keys(record).some(key=>!fields.includes(key))||
   Object.values(record).some(x=>x===null||x===undefined))throw Error('Unexpected field in core graph transport.');
 return fields.map(key=>Object.hasOwn(record,key)?record[key]:null);
}
const decode=(row,fields)=>Object.fromEntries(fields.flatMap((key,i)=>row[i]===null?[]:[[key,row[i]]]));

export function encodeViewerCore(core){
 return {...core,record_encoding:coreRecordEncoding,
  nodes:core.nodes.map(n=>encode(n,nodeRequired,nodeFields)),
  edges:core.edges.map(e=>encode(e,edgeRequired,edgeFields))};
}

export function decodeViewerCore(core){
 // Already deployed schema-2 core bundles without an encoding remain valid.
 if(!Object.hasOwn(core??{},'record_encoding'))return core;
 if(core.record_encoding!==coreRecordEncoding||!Array.isArray(core.edges)||!Array.isArray(core.nodes))
  throw Error('Unsupported core record encoding.');
 const nodes=core.nodes.map(row=>{
  if(!Array.isArray(row)||row.length!==nodeFields.length||row.slice(0,5).some(x=>typeof x!=='string')||
   !nonempty(row[0])||!nonempty(row[1])||!textOrNull(row[5])||!textOrNull(row[6])||!stringsOrNull(row[7]))
   throw Error('Invalid encoded core node.');
  return decode(row,nodeFields);
 });
 const edges=core.edges.map(row=>{
  if(!Array.isArray(row)||row.length!==edgeFields.length||row.slice(0,5).some(x=>!nonempty(x))||
   !Number.isSafeInteger(row[5])||row[5]<0||!textOrNull(row[6])||!stringsOrNull(row[7]))
   throw Error('Invalid encoded core edge.');
  return decode(row,edgeFields);
 });
 return {...core,nodes,edges};
}
