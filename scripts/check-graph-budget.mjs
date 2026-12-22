// Bound startup indexes separately from the Worker and cold collection shards.
import {readFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
const [web,mcp]=process.argv.slice(2);
if(!web||!mcp)throw Error('Pass the browser and MCP core-index JSON files.');
for(const [kind,file,rawLimit,compressedLimit] of [
 ['Web core',web,512*1024,64*1024],
 ['MCP core',mcp,768*1024,96*1024],
]){
 const body=readFileSync(file);
 const compressed=gzipSync(body,{level:9}).byteLength;
 console.log(`${kind}: ${body.byteLength}/${rawLimit} raw bytes; ${compressed}/${compressedLimit} gzip bytes`);
 if(body.byteLength>rawLimit||compressed>compressedLimit)throw Error(kind+' index budget exceeded; compact or partition it before publishing.');
 if(compressed>Math.floor(compressedLimit*.70))throw Error(kind+' index has less than 30% compressed headroom; partition it before adding more corpus.');
}
