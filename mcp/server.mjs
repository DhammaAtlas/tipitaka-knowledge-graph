import {statSync,readFileSync} from 'node:fs';
import {StdioServerTransport} from '@modelcontextprotocol/sdk/server/stdio.js';
import {makeServer} from './tools.mjs';
import {indexGraph} from './graph.mjs';
try{
  const source=process.argv[2]??new URL('../graph/verified_graph.json',import.meta.url);
  const info=statSync(source);
  if(!info.isFile()||info.size>32*1024*1024) throw Error('Expected a local verified graph file under 32 MiB.');
  const graph=indexGraph(JSON.parse(readFileSync(source,'utf8')));
  const server=makeServer(graph);
  await server.connect(new StdioServerTransport());
}catch(error){console.error('Tipitaka MCP:',error.message);process.exitCode=1;}
