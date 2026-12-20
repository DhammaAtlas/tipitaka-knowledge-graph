import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js';
import {indexGraph} from './graph.mjs';
const nodes=[
 {id:'nibbana',name_en:'Nibbāna',name_pali:'නිබ්බාන',name_sinhala:'නිවන්',type:'Concept'},
 {id:'dukkha',name_en:'Suffering',type:'Concept'},
 {id:'appamada',name_en:'Heedfulness',type:'Concept'},
];
const p='පාලි\n2',s='සිංහල\n2';
const edge=(source_id,target_id,sutta_ref,status='verified')=>({source_id,target_id,sutta_ref,status,evidence_quote_pali:p,evidence_quote_sinhala:s,relation_type:'leads_to'});
const raw={nodes,anchors:{dhp21:'kn-dhp/1-3','ud1.1#s02':'kn-ud/0-9','iti1#s01':'kn-iti/0-2'},edges:[
 edge('appamada','nibbana','dhp21'),edge('dukkha','nibbana','ud1.1#s02'),edge('dukkha','nibbana','iti1#s01'),edge('appamada','dukkha','bogus','needs_review')
]};
test('strict graph loading rejects conflicts and missing anchors',()=>{
 assert.throws(()=>indexGraph({...raw,anchors:{}}),/invalid receipt/);
 assert.throws(()=>indexGraph({...raw,edges:[...raw.edges,{...raw.edges[0],evidence_quote_pali:'different'}]}),/Conflicting/);
});
test('MCP stdio initializes, lists and actually calls all four tools',async()=>{
 const folder=process.env.TIPITAKA_TEST_GRAPH?null:await mkdtemp(join(tmpdir(),'tipitaka-mcp-test-'));
 const path=process.env.TIPITAKA_TEST_GRAPH??join(folder,'verified_graph.json');
 if(!process.env.TIPITAKA_TEST_GRAPH) await writeFile(path,JSON.stringify(raw));
 const client=new Client({name:'tipitaka-smoke',version:'1'});
 try{
  await client.connect(new StdioClientTransport({command:process.execPath,args:[fileURLToPath(new URL('./server.mjs',import.meta.url)),path]}));
  const {tools}=await client.listTools();
  assert.deepEqual(tools.map(x=>x.name).sort(),['compare_concept_across_texts','find_sutta_path','get_verse_receipt','search_concepts']);
  assert.ok(tools.every(t=>t.annotations.readOnlyHint));
  const call=async(name,args)=>{const r=await client.callTool({name,arguments:args});assert.ok(!r.isError,r.content[0].text);return JSON.parse(r.content[0].text);};
  for(const query of ['Nibbāna','නිබ්බා','නිවන්']){
   const matches=await call('search_concepts',{query});assert.ok(matches.some(x=>x.id==='nibbana'));
  }
  const miss=await call('get_verse_receipt',{ref:'dn99'});
  assert.equal(miss.reason,'not_indexed');assert.ok(miss.indexed_collections.includes('dhp')&&miss.coverage_note);
  const typo=await call('search_concepts',{query:'Nibbanna',limit:1,collection:'Dhammapada'});
  assert.equal(typo[0]?.id,'nibbana');assert.equal(typo.length,1);
  const negative=await call('search_concepts',{query:'Dīgha Nikāya',collection:'ud'});
  assert.deepEqual(negative.results,[]);assert.equal(negative.collection,'ud');
  const limitError=await client.callTool({name:'search_concepts',arguments:{query:'Nibbāna',limit:51}});
  assert.ok(limitError.isError);
  const receipt=await call('get_verse_receipt',{ref:'dhp21'});
  assert.ok(receipt.pali&&receipt.sinhala&&receipt.source_pali.startsWith('https://tipitaka.lk/kn-dhp/'));
  const udReceipt=await call('get_verse_receipt',{ref:'ud1.1#s02'});
  assert.ok(udReceipt.pali&&udReceipt.sinhala&&udReceipt.source_pali.startsWith('https://tipitaka.lk/kn-ud/'));
  const udGroup=await call('get_verse_receipt',{ref:'ud1.1'});
  assert.ok(udGroup.segments.some(x=>x.ref==='ud1.1#s02'));
  const pathResult=await call('find_sutta_path',{from_concept:'appamada',to_concept:'dukkha'});
  assert.ok(pathResult.found&&pathResult.hops.every(x=>x.receipt.pali&&x.receipt.sinhala));
  const comparison=await call('compare_concept_across_texts',{concept_id:'nibbana'});
  assert.ok(comparison.texts.dhp.verified_edges&&comparison.texts.ud.verified_edges);
  if(comparison.texts.iti){
   const itiReceipt=await call('get_verse_receipt',{ref:'iti1#s01'});
   assert.ok(itiReceipt.pali&&itiReceipt.sinhala&&itiReceipt.source_sinhala.startsWith('https://tipitaka.lk/kn-iti/'));
  }
  if(!process.env.TIPITAKA_TEST_GRAPH){
   assert.equal(receipt.pali,p);assert.equal(pathResult.distance,2);
   assert.equal((await call('get_verse_receipt',{ref:'ud1.1'})).segments[0].ref,'ud1.1#s02');
  }
 }finally{await client.close();if(folder)await rm(folder,{recursive:true,force:true});}
});
