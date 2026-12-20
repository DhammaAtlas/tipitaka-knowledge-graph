import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {Readable} from 'node:stream';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StreamableHTTPClientTransport} from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import {createRemoteMcpHandler} from './remote.mjs';

const fixture={
 nodes:[{id:'nibbana',type:'Concept',name_pali:'Nibbāna',name_sinhala:'නිවන්'},{id:'appamada',type:'Concept',name_en:'Heedfulness'}],
 collections:{dhp:{label:'Dhammapada'},ud:{label:'Udāna'},iti:{label:'Itivuttaka'}},
 anchors:{dhp21:'kn-dhp/1-3','ud1.1#s02':'kn-ud/0-9','iti1#s01':'kn-iti/0-2'},
 edges:['dhp21','ud1.1#s02','iti1#s01'].map(sutta_ref=>({source_id:'appamada',target_id:'nibbana',status:'verified',relation_type:'leads_to',sutta_ref})),
};
const graph=process.env.TIPITAKA_TEST_PUBLIC_GRAPH?JSON.parse(await readFile(process.env.TIPITAKA_TEST_PUBLIC_GRAPH,'utf8')):fixture;
test('source-free guard rejects source quotes at startup',()=>{
 assert.throws(()=>createRemoteMcpHandler({...fixture,edges:[{...fixture.edges[0],evidence_quote_sinhala:''}]}),/source-free/);
});
test('official SDK discovers and calls the public tools over loopback Streamable HTTP',async()=>{
 const fetchHandler=createRemoteMcpHandler(graph);
 const server=createServer(async(req,res)=>{
  try{
   const post=req.method==='POST';
   const resp=await fetchHandler(new Request('http://localhost'+req.url,{method:req.method,headers:req.headers,...(post?{body:Readable.toWeb(req),duplex:'half'}:{})}));
   res.writeHead(resp.status,Object.fromEntries(resp.headers));
   res.end(Buffer.from(await resp.arrayBuffer()));
  }catch(error){res.writeHead(500);res.end(String(error));}
 });
 await new Promise((resolve,reject)=>server.listen(0,'127.0.0.1',resolve).once('error',reject));
 const url=new URL('http://127.0.0.1:'+server.address().port+'/api/mcp');
 const client=new Client({name:'tipitaka-http-smoke',version:'1'});
 try {
  const headers={'content-type':'application/json',accept:'application/json, text/event-stream'};
  assert.equal((await fetch(url,{method:'GET'})).status,405);
  assert.equal((await fetch(url,{method:'POST',headers:{...headers,origin:'https://unexpected.test'},body:'{}'})).status,403);
  assert.equal((await fetch(url,{method:'POST',headers,body:' '.repeat(16*1024+1)})).status,413);
  assert.equal((await fetchHandler(new Request(url,{method:'POST',headers,body:new ReadableStream({start(c){c.enqueue(new Uint8Array(16*1024+1));c.close();}}),duplex:'half'}))).status,413);
  await client.connect(new StreamableHTTPClientTransport(url));
  assert.equal(client.getServerVersion().name,'tipitaka-receipts');
  const {tools}=await client.listTools();
  assert.deepEqual(tools.map(x=>x.name).sort(),['compare_concept_across_texts','find_sutta_path','get_verse_receipt','search_concepts']);
  assert.ok(tools.every(t=>t.annotations.readOnlyHint));
  const call=async(name,args)=>{const r=await client.callTool({name,arguments:args});assert.ok(!r.isError,r.content[0].text);return JSON.parse(r.content[0].text);};
  assert.ok((await call('search_concepts',{query:'නිවන්'})).some(n=>n.id==='nibbana'));
  for(const [ref,book] of [['dhp21','dhp'],['ud1.1#s02','ud'],['iti1#s01','iti']]){
   const r=await call('get_verse_receipt',{ref});
   assert.equal(r.ref,ref);assert.ok(r.source_pali.startsWith('https://tipitaka.lk/kn-'+book+'/'));
   assert.ok(!('pali' in r)&&!('sinhala' in r));
  }
  const negative=await call('get_verse_receipt',{ref:'dhp21',collection:'iti'});
  assert.equal(negative.reason,'outside_collection');assert.ok(negative.coverage_note);
  const typo=await call('search_concepts',{query:'Nibbanna',limit:1});
  assert.equal(typo[0]?.id,'nibbana');assert.equal(typo.length,1);
  const path=await call('find_sutta_path',{from_concept:'appamada',to_concept:'nibbana'});
  assert.ok(path.found&&path.hops.every(h=>h.receipt.ref&&!('pali' in h.receipt)&&!('sinhala' in h.receipt)));
  assert.deepEqual(Object.keys((await call('compare_concept_across_texts',{concept_id:'nibbana'})).texts).sort(),['dhp','iti','ud']);
 }finally{
  await client.close();
  await new Promise(resolve=>server.close(resolve));
 }
});
