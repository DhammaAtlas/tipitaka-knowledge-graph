import {fstatSync,readSync,openSync,closeSync} from 'node:fs';
import {StdioServerTransport} from '@modelcontextprotocol/sdk/server/stdio.js';
import {makeServer} from './tools.mjs';
import {indexGraph} from './graph.mjs';
try{
  const source=process.argv[2]??new URL('../graph/verified_graph.json',import.meta.url);
  const maxMiB=Number(process.env.TIPITAKA_MCP_MAX_GRAPH_MIB??128);
  if(!Number.isInteger(maxMiB)||maxMiB<1||maxMiB>256) throw Error('TIPITAKA_MCP_MAX_GRAPH_MIB must be an integer from 1 to 256.');
  const fd=openSync(source,'r');
  let data;
  try{
    const info=fstatSync(fd);
    if(!info.isFile()||info.size>maxMiB*1024*1024) throw Error('Expected a local verified graph file within the '+maxMiB+' MiB ceiling.');
    const bytes=Buffer.allocUnsafe(info.size);
    let offset=0;
    while(offset<bytes.length){
      const count=readSync(fd,bytes,offset,bytes.length-offset,null);
      if(count===0)throw Error('Graph file changed during read; rebuild or restart the server.');
      offset+=count;
    }
    if(readSync(fd,Buffer.alloc(1),0,1,null)!==0) throw Error('Graph file changed during read; rebuild or restart the server.');
    data=JSON.parse(bytes.toString('utf8'));
  }finally{closeSync(fd);}
  const graph=indexGraph(data);
  const server=makeServer(graph);
  await server.connect(new StdioServerTransport());
}catch(error){console.error('Tipitaka MCP:',error.message);process.exitCode=1;}
