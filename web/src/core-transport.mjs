// Lossless, versioned transport for the browser and public MCP core indexes.
import {restoreViewerCatalog} from './core-catalog.mjs';
import {restoreCoreMetadata} from './core-metadata.mjs';
// Physical collection shards retain the shared object schema.
const nodeRequired=['id','type','name_pali','name_sinhala','name_en'];
const nodeFields=[...nodeRequired,'description','node_tier','aliases'];
const edgeRequired=['source_id','target_id','relation_type','sutta_ref','status','edge_index'];
const edgeFields=[...edgeRequired,'editorial_scope','editorial_conditions'];
const legacyEncoding='record-tuples-v1';
export const coreRecordEncoding='indexed-records-v2';

const nonempty=x=>typeof x==='string'&&Boolean(x.trim());
const textOrNull=x=>x===null||typeof x==='string';
const stringsOrNull=x=>x===null||(Array.isArray(x)&&x.every(y=>typeof y==='string'));
const indexOf=keys=>new Map(keys.map((key,i)=>[key,i]));
const refsOf=core=>Object.keys(core.record_metadata??{});
const validIndex=(i,items)=>Number.isSafeInteger(i)&&i>=0&&i<items.length;
function encode(record,required,fields){
 if(required.some(key=>!Object.hasOwn(record,key))||Object.keys(record).some(key=>!fields.includes(key))||
   Object.values(record).some(x=>x===null||x===undefined))throw Error('Unexpected field in core graph transport.');
 return fields.map(key=>Object.hasOwn(record,key)?record[key]:null);
}
const decode=(row,fields)=>Object.fromEntries(fields.flatMap((key,i)=>row[i]===null?[]:[[key,row[i]]]));

export function encodeViewerCore(core){
 if(Object.hasOwn(core,'record_encoding')||Object.hasOwn(core,'relation_dictionary'))
  throw Error('Core graph is already encoded.');
 const nodes=core.nodes.map(n=>encode(n,nodeRequired,nodeFields));
 const tuples=core.edges.map(e=>encode(e,edgeRequired,edgeFields));
 const ids=nodes.map(n=>n[0]),idIndex=indexOf(ids),refIndex=indexOf(refsOf(core));
 if(idIndex.size!==ids.length)throw Error('Duplicate core node ID.');
 const relation_dictionary=[...new Set(tuples.map(e=>e[2]))].sort();
 const relationIndex=indexOf(relation_dictionary);
 const edges=tuples.map(e=>{
  const parts=[idIndex.get(e[0]),idIndex.get(e[1]),relationIndex.get(e[2]),refIndex.get(e[3])];
  if(parts.some(x=>x===undefined))throw Error('Core edge has no matching endpoint or source record.');
  return [...parts,...e.slice(4)];
 });
 return {...core,record_encoding:coreRecordEncoding,relation_dictionary,nodes,edges};
}

export function decodeViewerCore(core){
 core=restoreCoreMetadata(restoreViewerCatalog(core));
 if(!Object.hasOwn(core??{},'record_encoding'))return core;
 const format=core.record_encoding;
 if(![legacyEncoding,coreRecordEncoding].includes(format)||!Array.isArray(core.edges)||!Array.isArray(core.nodes))
  throw Error('Unsupported core record encoding.');
 const nodes=core.nodes.map(row=>{
  if(!Array.isArray(row)||row.length!==nodeFields.length||row.slice(0,5).some(x=>typeof x!=='string')||
   !nonempty(row[0])||!nonempty(row[1])||!textOrNull(row[5])||!textOrNull(row[6])||!stringsOrNull(row[7]))
   throw Error('Invalid encoded core node.');
  return decode(row,nodeFields);
 });
 const {relation_dictionary:relations,...ordinary}=core, ids=nodes.map(n=>n.id),refs=refsOf(core);
 if(format===coreRecordEncoding&&(!Array.isArray(relations)||!relations.every(nonempty)||
    new Set(relations).size!==relations.length||new Set(ids).size!==ids.length))
  throw Error('Invalid encoded core dictionaries.');
 const edges=core.edges.map(row=>{
  if(!Array.isArray(row)||row.length!==edgeFields.length||!nonempty(row[4])||
   !Number.isSafeInteger(row[5])||row[5]<0||!textOrNull(row[6])||!stringsOrNull(row[7]))
   throw Error('Invalid encoded core edge.');
  if(format===legacyEncoding){
   if(row.slice(0,4).some(x=>!nonempty(x)))throw Error('Invalid encoded core edge.');
   return decode(row,edgeFields);
  }
  const dictionaries=[ids,ids,relations,refs];
  if(dictionaries.some((items,i)=>!validIndex(row[i],items)))throw Error('Invalid encoded core edge index.');
  return decode([...dictionaries.map((items,i)=>items[row[i]]),...row.slice(4)],edgeFields);
 });
 return {...ordinary,nodes,edges};
}
