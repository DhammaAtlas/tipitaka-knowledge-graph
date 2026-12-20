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
  const scoped={limit:z.number().int().min(1).max(50).default(10).describe('Maximum returned results, receipt IDs, path hops or examples per text; defaults to 10.'),collection:field.optional().describe('Filter to one collection ID or label, such as dhp, ud, iti or All.')};
  const annotations={readOnlyHint:true,destructiveHint:false,idempotentHint:true,openWorldHint:false};
  function tool(name,description,inputSchema,query){
    server.registerTool(name,{description,inputSchema,annotations},async args=>{
      try{return {content:[{type:'text',text:bounded(await query(args))}]};}
      catch(error){return {isError:true,content:[{type:'text',text:error.message}]};}
    });
  }
  tool('search_concepts','Rank Sinhala, Pāli or English labels and curated aliases; then try bounded typo matching.',{...scoped,query:field},args=>graph.search(args.query,args));
  tool('get_verse_receipt',sourceFree?'Return the exact verse/segment ID and original Tipitaka.lk links without quoting the source text.':'Return exact bilingual verse/segment text and original Tipitaka.lk source links. A sutta ID lists its exact segment IDs.',{...scoped,ref:field},args=>graph.receipt(args.ref,args));
  tool('find_sutta_path',sourceFree?'Find the shortest verified route between concept/person IDs, with citation IDs and source links for each hop.':'Find the shortest verified route between concept/person IDs, with exact receipt for each hop.',{...scoped,from_concept:field,to_concept:field,directed:z.boolean().optional().describe('Follow asserted semantic edge directions only, excluding structural and mentions edges.')},args=>graph.path(args.from_concept,args.to_concept,args));
  tool('compare_concept_across_texts','Count verified connections and sample source references by text for a concept ID.',{...scoped,concept_id:field},args=>graph.compare(args.concept_id,args));
  return server;
}
