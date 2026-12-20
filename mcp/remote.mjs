import {WebStandardStreamableHTTPServerTransport} from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js';
import {indexGraph} from './graph.mjs';
import {makeServer} from './tools.mjs';
import {indexShardedGraph} from './sharded.mjs';

const maxBody=16*1024;
const encoder=new TextEncoder();
const fail=(status,message,headers={})=>Response.json(
  {jsonrpc:'2.0',error:{code:-32000,message},id:null},
  {status,headers:{'cache-control':'no-store',...headers}},
);

async function body(request){
  const stream=request.body?.getReader();
  if(!stream)return '';
  const chunks=[];
  let length=0;
  try{
    for(;;){
      const {value,done}=await stream.read();
      if(done)break;
      length+=value.byteLength;
      if(length>maxBody){void stream.cancel().catch(()=>{});return null;}
      chunks.push(value);
    }
    const result=new Uint8Array(length);
    let offset=0;
    for(const value of chunks){result.set(value,offset);offset+=value.byteLength;}
    return new TextDecoder('utf-8',{fatal:true}).decode(result);
  } finally {stream.releaseLock();}
}

/** A Worker-safe Fetch handler. Pass only a verified, quote-free graph. */
export function createRemoteMcpHandler(raw,{path='/api/mcp',allowedOrigins=[],loadAsset}={}){
  if(raw?.edges?.some(e=>Object.hasOwn(e,'evidence_quote_pali')||Object.hasOwn(e,'evidence_quote_sinhala'))){
    throw Error('Remote MCP requires the source-free graph export.');
  }
  const graph=loadAsset?indexShardedGraph(loadAsset):indexGraph(raw,{sourceFree:true});
  const allow=new Set(allowedOrigins);
  return async (request)=>{
    if(new URL(request.url).pathname!==path)return fail(404,'Not found');
    const origin=request.headers.get('origin');
    if(origin!==null&&!allow.has(origin))return fail(403,'Origin not allowed');
    if(request.method!=='POST')return fail(405,'Only POST is supported',{'allow':'POST'});
    if(!/^application\/json(?:\s*;|$)/i.test(request.headers.get('content-type')??''))return fail(415,'Expected application/json');
    if(Number(request.headers.get('content-length'))>maxBody)return fail(413,'Request exceeds 16 KiB');
    let parsedBody;
    try{
      const decoded=await body(request);
      if(decoded===null||encoder.encode(decoded).byteLength>maxBody)return fail(413,'Request exceeds 16 KiB');
      parsedBody=JSON.parse(decoded);
    }catch{return fail(400,'Invalid JSON request');}
    if(Array.isArray(parsedBody)||!parsedBody||typeof parsedBody!=='object')return fail(400,'Expected a single JSON-RPC message');
    const server=makeServer(graph,{sourceFree:true});
    const transport=new WebStandardStreamableHTTPServerTransport({sessionIdGenerator:undefined,enableJsonResponse:true});
    try{
      await server.connect(transport);
      const result=await transport.handleRequest(request,{parsedBody});
      const headers=new Headers(result.headers);
      headers.set('Cache-Control','no-store');
      headers.set('X-Content-Type-Options','nosniff');
      return new Response(result.body,{status:result.status,headers});
    }finally{await server.close();}
  };
}
