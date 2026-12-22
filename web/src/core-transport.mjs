import {restoreCoreNodeColumns} from './core-node-columns.mjs';
import {restorePublisherSources} from './core-publisher.mjs';
import {restoreCoreFrontcode} from './core-frontcode.mjs';
import {restoreCoreEditorial} from './core-editorial.mjs';
// Lossless, versioned transport for the browser and public MCP core indexes.
import {restoreViewerScript} from './core-script.mjs';
import {restoreViewerCatalog} from './core-catalog.mjs';
import {restoreCoreMetadata} from './core-metadata.mjs';
// Physical collection shards retain the shared object schema.
const nodeRequired=['id','type','name_pali','name_sinhala','name_en'];
const nodeFields=[...nodeRequired,'description','node_tier','aliases'];
const edgeRequired=['source_id','target_id','relation_type','sutta_ref','status','edge_index'];
const edgeFields=[...edgeRequired,'editorial_scope','editorial_conditions'];
const legacyEncoding='record-tuples-v1';
const indexedEncoding='indexed-records-v2';
const deltaEncoding='delta-records-v3';
const fixedColumnEncoding='column-records-v4';
export const coreRecordEncoding='varint-columns-v5';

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

const malformed=()=>{throw Error('Invalid encoded core columns.');};
// Base 31 little-endian digits: the upper half of the alphabet marks continuation.
const digits='0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
function packColumn(values,delta){
 let previous=0;
 return values.map(value=>{
  const diff=value-previous;previous=value;
  let n=delta?(diff>=0?2*diff:-2*diff-1):value,text='';
  while(n>=31){text+=digits[31+n%31];n=Math.floor(n/31);}
  return text+digits[n];
 }).join('');
}
function unpackVariableColumn(data,n,delta){
 if(typeof data!=='string'||data.length<n||data.length>n*11)malformed();
 const values=[];
 let value=0,place=1,previous=0;
 for(const ch of data){
  const digit=digits.indexOf(ch);
  if(digit<0||values.length>=n)malformed();
  value+=(digit%31)*place;
  if(!Number.isSafeInteger(value))malformed();
  if(digit>=31){place*=31;if(!Number.isSafeInteger(place))malformed();continue;}
  if(place!==1&&digit===0)malformed(); // Nonminimal representations.
  const next=delta?previous+(value%2?-(value+1)/2:value/2):value;
  if(!Number.isSafeInteger(next)||next<0)malformed();
  previous=next;values.push(next);value=0;place=1;
 }
 if(place!==1||values.length!==n)malformed();
 return values;
}
function unpackColumns(columns,variable){
 if(!Array.isArray(columns)||columns.length!==3)malformed();
 const [indexColumns,gaps,editorial]=columns;
 if(!Array.isArray(indexColumns)||indexColumns.length!==4||!Array.isArray(gaps)||
    !Array.isArray(editorial)||editorial.length!==gaps.length)malformed();
 const indexes=indexColumns.map((col,i)=>{
  if(variable)return unpackVariableColumn(col,gaps.length,i===3);
  if(!Array.isArray(col)||col.length!==2)malformed();
  const [width,data]=col;
  if(!Number.isInteger(width)||width<1||width>11||typeof data!=='string'||
      data.length!==width*gaps.length||!/^[a-z0-9]*$/.test(data))malformed();
  return gaps.map((_,i)=>Number.parseInt(data.slice(i*width,(i+1)*width),36));
 });
 return gaps.map((gap,i)=>{
  const tail=editorial[i];
  if(!Array.isArray(tail)||tail.length>2)malformed();
  return [...indexes.map(col=>col[i]),gap,...tail];
 });
}
export function encodeViewerCore(core){
 if(Object.hasOwn(core,'record_encoding')||Object.hasOwn(core,'relation_dictionary'))
  throw Error('Core graph is already encoded.');
 const trimTail=row=>{while(row.at(-1)===null)row.pop();return row;};
 const nodes=core.nodes.map(n=>trimTail(encode(n,nodeRequired,nodeFields)));
 const tuples=core.edges.map(e=>encode(e,edgeRequired,edgeFields));
 const ids=nodes.map(n=>n[0]),idIndex=indexOf(ids),refIndex=indexOf(refsOf(core));
 if(idIndex.size!==ids.length)throw Error('Duplicate core node ID.');
 const relation_dictionary=[...new Set(tuples.map(e=>e[2]))].sort();
 const relationIndex=indexOf(relation_dictionary);
 let last=0;
 const edges=tuples.map(e=>{
  const parts=[idIndex.get(e[0]),idIndex.get(e[1]),relationIndex.get(e[2]),refIndex.get(e[3])];
  if(parts.some(x=>x===undefined))throw Error('Core edge has no matching endpoint or source record.');
  if(e[4]!=='verified'||!Number.isSafeInteger(e[5])||e[5]<0)throw Error('Invalid verified core edge.');
  const gap=e[5]-last;last=e[5];
  return trimTail([...parts,gap,...e.slice(6)]);
 });
 const node_type_dictionary=[...new Set(nodes.map(n=>n[1]))].sort();
 const nodeTypes=indexOf(node_type_dictionary);
 const nodeRows=nodes.map(([id,type,...rest])=>[id,nodeTypes.get(type),...rest]);
 const edgeColumns=[[0,1,2,3].map(i=>packColumn(edges.map(e=>e[i]),i===3)),
  edges.map(e=>e[4]),edges.map(e=>e.slice(5))];
 return {...core,record_encoding:coreRecordEncoding,relation_dictionary,node_type_dictionary,nodes:nodeRows,edges:edgeColumns};
}

export function decodeViewerCore(core){
 core=restoreCoreMetadata(restoreViewerCatalog(restoreViewerScript(restoreCoreEditorial(restoreCoreFrontcode(restorePublisherSources(restoreCoreNodeColumns(core)))))));
 if(!Object.hasOwn(core??{},'record_encoding'))return core;
 const format=core.record_encoding;
 if(![legacyEncoding,indexedEncoding,deltaEncoding,fixedColumnEncoding,coreRecordEncoding].includes(format)||!Array.isArray(core.edges)||!Array.isArray(core.nodes))
  throw Error('Unsupported core record encoding.');
 const variable=format===coreRecordEncoding;
 const columnar=variable||format===fixedColumnEncoding;
 const delta=columnar||format===deltaEncoding;
 const types=core.node_type_dictionary;
 if(columnar&&(!Array.isArray(types)||!types.every(nonempty)||new Set(types).size!==types.length))malformed();
 const pad=(row,length)=>[...row,...Array(length-row.length).fill(null)];
 const nodes=core.nodes.map(value=>{
  if(!Array.isArray(value)||(delta?(value.length<nodeRequired.length||value.length>nodeFields.length):value.length!==nodeFields.length))
   throw Error('Invalid encoded core node.');
  const row=delta?pad(value,nodeFields.length):value;
  if(columnar){
   if(!validIndex(row[1],types))malformed();
   row[1]=types[row[1]];
  }
  if(row.length!==nodeFields.length||row.slice(0,5).some(x=>typeof x!=='string')||
   !nonempty(row[0])||!nonempty(row[1])||!textOrNull(row[5])||!textOrNull(row[6])||!stringsOrNull(row[7]))
   throw Error('Invalid encoded core node.');
  return decode(row,nodeFields);
 });
 const {relation_dictionary:relations,node_type_dictionary,...ordinary}=core, ids=nodes.map(n=>n.id),refs=refsOf(core);
 if(format!==legacyEncoding&&(!Array.isArray(relations)||!relations.every(nonempty)||
    new Set(relations).size!==relations.length||new Set(ids).size!==ids.length))
  throw Error('Invalid encoded core dictionaries.');
 let last=0;
 const edges=(columnar?unpackColumns(core.edges,variable):core.edges).map(value=>{
  let row=value;
  if(delta){
   if(!Array.isArray(value)||value.length<5||value.length>7||!Number.isSafeInteger(value[4]))throw Error('Invalid encoded core edge delta.');
   last+=value[4];
   row=pad([...value.slice(0,4),'verified',last,...value.slice(5)],edgeFields.length);
  }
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
