import {statSync,readFileSync} from 'node:fs';
import {McpServer} from '@modelcontextprotocol/sdk/server/mcp.js';
import {StdioServerTransport} from '@modelcontextprotocol/sdk/server/stdio.js';
import {z} from 'zod';
import {indexGraph} from './graph.mjs';
try{
  const source=process.argv[2]??new URL('../graph/verified_graph.json',import.meta.url);
  const info=statSync(source);
  if(!info.isFile()||info.size>32*1024*1024) throw Error('Expected a local verified graph file under 32 MiB.');
  const graph=indexGraph(JSON.parse(readFileSync(source,'utf8')));
  const server=new McpServer({name:'tipitaka-receipts',version:'1.0.0'});
  const field=z.string().trim().min(1).max(120);
  const annotations={readOnlyHint:true,destructiveHint:false,idempotentHint:true,openWorldHint:false};
  function tool(name,description,inputSchema,query){
    server.registerTool(name,{description,inputSchema,annotations},async args=>{
      try{return {content:[{type:'text',text:JSON.stringify(query(args))}]};}
      catch(error){return {isError:true,content:[{type:'text',text:error.message}]};}
    });
  }
  tool('search_concepts','Find up to 20 verified-graph concepts or people by Sinhala, Pāli or English labels and IDs.',{query:field},({query})=>graph.search(query));
  tool('get_verse_receipt','Return exact bilingual verse/segment text and original Tipitaka.lk source links. A sutta ID lists its exact segment IDs.',{ref:field},({ref})=>graph.receipt(ref));
  tool('find_sutta_path','Find the shortest verified route between concept/person IDs, with exact receipt for each hop.',{from_concept:field,to_concept:field},({from_concept,to_concept})=>graph.path(from_concept,to_concept));
  tool('compare_concept_across_texts','Count verified connections and sample source references by text for a concept ID.',{concept_id:field},({concept_id})=>graph.compare(concept_id));
  await server.connect(new StdioServerTransport());
}catch(error){console.error('Tipitaka MCP:',error.message);process.exitCode=1;}
