/** Stable route schema. Fixed-size fanout prevents global queries from fetching one
 * shard per physical collection, even as the corpus grows. Hashes address an
 * adjacency partition; they never validate or generate an evidence edge. */
export const MCP_PARTITION_VERSION=1;
export const MCP_PARTITION_COUNT=16;
export const CORE_ROUTE='/data/mcp_core_index.json';
export const shardRoute=id=>'/data/mcp_collections/'+id+'.json';
export const adjacencyIds=Object.freeze(Array.from({length:MCP_PARTITION_COUNT},(_,i)=>'entity-'+String(i).padStart(2,'0')));
export function adjacencyId(id){
 let hash=2166136261;
 for(const ch of id)hash=Math.imul(hash^ch.codePointAt(0),16777619);
 return adjacencyIds[(hash>>>0)%MCP_PARTITION_COUNT];
}
export const entityType=n=>n?.type==='Concept'||n?.type==='Person';

// The membership vector is ordered by lexically sorted physical collection ID.
// Encoding a bitset avoids O(entity count × repeated collection ID lengths) raw
// strings in the root even if every canonical entity spans every future book.
export const membershipEncoding='hex-bitset-v1';
export function encodeMembership(books,ordered){
 const values=new Uint8Array(Math.ceil(ordered.length/8)),positions=new Map(ordered.map((id,i)=>[id,i]));
 for(const book of books){
   const i=positions.get(book);
   if(i===undefined)throw Error('Unknown collection membership.');
   values[i>>3]|=1<<(i&7);
 }
 return Array.from(values,x=>x.toString(16).padStart(2,'0')).join('');
}
export function decodeMembership(encoded,ordered){
 const size=Math.ceil(ordered.length/8);
 if(typeof encoded!=='string'||encoded.length!==size*2||!/^[0-9a-f]*$/.test(encoded))throw Error('Invalid MCP entity coverage bitset.');
 const bytes=Array.from({length:size},(_,i)=>Number.parseInt(encoded.slice(i*2,i*2+2),16));
 if(ordered.length%8&&bytes.at(-1)>>(ordered.length%8))throw Error('Invalid MCP entity coverage padding.');
 return ordered.filter((_,i)=>bytes[i>>3]&(1<<(i&7)));
}
