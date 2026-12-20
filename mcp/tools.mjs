import {McpServer} from '@modelcontextprotocol/sdk/server/mcp.js';
import {z} from 'zod';

export function makeServer(graph,{sourceFree=false}={}){
  function bounded(value){
    const text=JSON.stringify(value);
    if(new TextEncoder().encode(text).byteLength>64*1024) throw Error('The result exceeds 64 KiB; use a more specific reference or search.');
    return text;
  }
  const server=new McpServer({name:'tipitaka-receipts',version:'1.0.0'});
  const field=z.string().trim().min(1).max(120);
  const annotations={readOnlyHint:true,destructiveHint:false,idempotentHint:true,openWorldHint:false};
  function tool(name,description,inputSchema,query){
    server.registerTool(name,{description,inputSchema,annotations},async args=>{
      try{return {content:[{type:'text',text:bounded(query(args))}]};}
      catch(error){return {isError:true,content:[{type:'text',text:error.message}]};}
    });
  }
  tool('search_concepts','Find up to 20 verified-graph concepts or people by Sinhala, Pāli or English labels and IDs.',{query:field},({query})=>graph.search(query));
  tool('get_verse_receipt',sourceFree?'Return the exact verse/segment ID and original Tipitaka.lk links without quoting the source text.':'Return exact bilingual verse/segment text and original Tipitaka.lk source links. A sutta ID lists its exact segment IDs.',{ref:field},({ref})=>graph.receipt(ref));
  tool('find_sutta_path',sourceFree?'Find the shortest verified route between concept/person IDs, with citation IDs and source links for each hop.':'Find the shortest verified route between concept/person IDs, with exact receipt for each hop.',{from_concept:field,to_concept:field},({from_concept,to_concept})=>graph.path(from_concept,to_concept));
  tool('compare_concept_across_texts','Count verified connections and sample source references by text for a concept ID.',{concept_id:field},({concept_id})=>graph.compare(concept_id));
  return server;
}
