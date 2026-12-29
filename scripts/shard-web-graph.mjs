import {dossierClaimBucket,dossierSeedEncoding} from '../web/src/concept-dossier-seed.mjs';
import {compactCoreNodeColumns,coreNodeColumnEncoding} from '../web/src/core-node-columns.mjs';
import {packPublisherSources} from '../web/src/core-publisher.mjs';
import {compactCoreFrontcode} from '../web/src/core-frontcode.mjs';
import {compactCoreEditorial,coreEditorialEncoding} from '../web/src/core-editorial.mjs';
import {coreScriptEncoding,compactViewerScript} from '../web/src/core-script.mjs';
import {coreCatalogEncoding,compactViewerCatalog} from '../web/src/core-catalog.mjs';
import {coreAnchorEncoding,compactCoreAnchors} from '../web/src/core-anchors.mjs';
import {coreMetadataEncoding,browserLocatorEncoding,compactCoreMetadata} from '../web/src/core-metadata.mjs';
// Generate disposable viewer assets. Public bundles deliberately carry no BJT
// passages: Path Nirvana does not grant redistribution of the Sinhala text.
import {mkdir,readFile,writeFile,readdir,rm} from 'node:fs/promises';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {romanizePali} from './romanize-pali.mjs';
import {coreRecordEncoding,encodeViewerCore} from '../web/src/core-transport.mjs';
import {resolve,relative,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gzipSync} from 'node:zlib';
const root=fileURLToPath(new URL('../',import.meta.url));
const structure=new Set(['mentions','part_of']);
const nodeKeys=['id','type','name_pali','name_sinhala','name_en','description','node_tier'];
const edgeKeys=['source_id','target_id','relation_type','sutta_ref','status','editorial_scope','editorial_conditions'];
const recordKeys=['collection','kind','sutta_id','bjt_anchor','source_commit','anchor_origin','source_entries','bjt_anchor_end'];
const pick=(object,fields)=>Object.fromEntries(fields.filter(key=>Object.hasOwn(object,key)).map(key=>[key,object[key]]));
export const schemaVersion=2;
export const partitionVersion=1;
export const encodePublicViewerCore=core=>compactCoreNodeColumns(packPublisherSources(compactCoreFrontcode(compactCoreEditorial(compactViewerScript(compactViewerCatalog(compactCoreMetadata(compactCoreAnchors(encodeViewerCore(core)))))))));
const packDir=resolve(root,'packs');
const readPack=name=>JSON.parse(readFileSync(resolve(packDir,name),'utf8'));

export function makeManifest(graph,{allowFixtures=false}={}){
  const {pin}=readPack('source.json');
  if(!/^[a-f0-9]{40}$/.test(pin))throw Error('Invalid release source pin.');
  const ids=Object.keys(graph.collections);
  // Exact compact hierarchy ranges, derived from verified structural edges.
  // Some native headings (notably Buddhavaṃsa) use a canonical book prefix
  // instead of the physical shard's passage prefix.
  const headings=new Map(graph.nodes.filter(n=>n.type==='Vagga').map(n=>[n.id,/^([a-z][a-z0-9-]*-vagga-)([0-9]{1,5})$/.exec(n.id)]).filter(([,m])=>m));
  const ranges=new Map();
  for(const e of graph.edges)for(const id of [e.source_id,e.target_id]){
    const m=headings.get(id),book=graph.record_metadata[e.sutta_ref]?.collection;if(!m||!book)continue;
    if(!ranges.has(book))ranges.set(book,new Map());
    const prefix=ranges.get(book);if(!prefix.has(m[1]))prefix.set(m[1],new Set());prefix.get(m[1]).add(+m[2]);
  }
  const headingRanges=book=>[...ranges.get(book)??[]].flatMap(([prefix,values])=>{
    const spans=[];for(const n of [...values].sort((a,b)=>a-b))if(spans.at(-1)?.last===n-1)spans.at(-1).last=n;else spans.push({prefix,first:n,last:n});
    return spans;
  });
  const entries=ids.map(id=>{
    if(!/^[a-z][a-z0-9_-]*$/.test(id))throw Error('Invalid manifest collection slug.');
    let pack;
    try{pack=readPack(id+'.json');}catch(err){
      if(!allowFixtures||err?.code!=='ENOENT')throw err;
      return [id,{...graph.collections[id],id,title:{si:id,pi:id,en:id},color:'#aaaaaa'}];
    }
    const {title,color,source,page_count,max_source_bytes,source_reader,filename,record_kind,ref_prefix,canonical_book,defer_suttas}=pack;
    if(pack.id!==id||typeof title?.si!=='string'||typeof title.pi!=='string'||typeof title.en!=='string'||
        !/^#[a-f0-9]{6}$/i.test(color)||!/^public\/static\/text\/[a-z0-9-]+\.json$/.test(source?.path)||
        !/^[a-f0-9]{64}$/.test(source.sha256)||!Number.isSafeInteger(page_count)||page_count<1||!Number.isSafeInteger(max_source_bytes))
      throw Error('Invalid collection metadata for '+id);
    return [id,{id,title,filename,color,record_kind,...(ref_prefix?{ref_prefix}:{}),...(canonical_book?{canonical_book}:{}),...(defer_suttas?{defer_suttas:true}:{}),...(headingRanges(id).length?{heading_ranges:headingRanges(id)}:{}),
      source:{url:'https://raw.githubusercontent.com/pathnirvana/tipitaka.lk/'+pin+'/'+source.path,
        sha256:source.sha256,page_count,reader:source_reader,max_bytes:max_source_bytes}}];
  });
  const journeys=readPack('guided_journeys.json').filter(j=>
    j.steps.every(step=>Object.hasOwn(graph.record_metadata,step.sutta_ref)));
  return {collections:Object.fromEntries(entries),journeys,source_commit:pin};
}

const byteStats=json=>({bytes:Buffer.byteLength(json),gzip_bytes:gzipSync(json,{level:9}).byteLength});

export function publicGraph(ordinary) {
  if (!Array.isArray(ordinary?.nodes) || !Array.isArray(ordinary?.edges) ||
      !ordinary.anchors || !ordinary.record_metadata || !ordinary.collections)
    throw Error('Generate the verified multi-text graph before packaging.');
  const graph={
    nodes:ordinary.nodes.map(node=>{
      const fields=pick(node,nodeKeys);
      // Structural descriptions are generated repetitions of a title/type, not
      // source text. The public inspector/search use the localized names.
      if(!node.node_tier){delete fields.description;return fields;}
      const roman=romanizePali(node.name_pali);
      return roman?{...fields,aliases:[...new Set([roman,...(node.id==='ill_will'?['vyāpāda']:node.id==='energy'?['vīriya']:[])])]}:fields;
    }),
    edges:ordinary.edges.map(edge=>{
      if (edge.status!=='verified' || !ordinary.anchors[edge.sutta_ref] ||
          !edge.evidence_quote_pali?.trim() || !edge.evidence_quote_sinhala?.trim())
        throw Error('Expected only verified edges with exact bilingual receipts.');
      return pick(edge,edgeKeys);
    }),
    anchors:ordinary.anchors,
    record_metadata:Object.fromEntries(Object.entries(ordinary.record_metadata).map(([ref,row])=>[ref,pick(row,recordKeys)])),
    collections:ordinary.collections,
  };
  if (/evidence_quote_(?:pali|sinhala)/.test(JSON.stringify(graph))) throw Error('Public graph contains quote fields.');
  return graph;
}

export function shardGraph(ordinary,{includeQuotes=false,allowFixtures=false}={}) {
  const old=publicGraph(ordinary);
  const {nodes,edges,anchors,record_metadata:records,collections}=old;
  const web_shards=Object.fromEntries(Object.keys(collections).map(book=>{
    if(!/^[a-z][a-z0-9_-]*$/.test(book)) throw Error('Invalid collection slug: '+book);
    return [book,'data/collections/'+book+'.json'];
  }));
  const manifest=makeManifest(old,{allowFixtures});
  const manifestBytes=JSON.stringify({schemaVersion,partitionVersion,coreRecordEncoding,coreAnchorEncoding,coreMetadataEncoding,browserLocatorEncoding,coreCatalogEncoding,coreScriptEncoding,coreEditorialEncoding,coreNodeColumnEncoding,dossierSeedEncoding,manifest,old,includeQuotes});
  const build_id=createHash('sha256').update(manifestBytes).digest('hex');
  const bucket=collection=>({collection,schema_version:schemaVersion,build_id,nodes:[],edges:[],anchors:{},record_metadata:{},receipts:{}});
  const shards=new Map(Object.keys(web_shards).map(book=>[book,bucket(book)]));
  const overview_shards=Object.fromEntries(Object.keys(collections).map(book=>[book,'data/titles/'+book+'.json']));
  const core={...bucket('all'),partition_version:partitionVersion,collections,manifest,web_shards,overview_shards,entity_attestations:{},entity_dossier_packs:{},collection_counts:{},
    graph_counts:{nodes:nodes.length,edges:edges.length,receipts:Object.keys(anchors).length}};
  const endpoints=new Map(nodes.map(n=>[n.id,n]));
  const suttaBooks=new Map(Object.values(records).map(r=>[r.sutta_id,r.collection]));
  const structuralBooks=new Map();
  const isEntity=n=>n?.type==='Concept'||n?.type==='Person';
  for(const e of edges)for(const id of [e.source_id,e.target_id]){
    const n=endpoints.get(id),book=records[e.sutta_ref]?.collection;
    if(n&&!isEntity(n)){
      if(structuralBooks.has(id)&&structuralBooks.get(id)!==book)throw Error('Cross-shard structural endpoint: '+id);
      structuralBooks.set(id,book);
    }
  }
  const attested=new Map(),dossierPacks=new Map();
  for(const n of nodes){
    if(isEntity(n))core.nodes.push(n);
    else{
      const book=records[n.id]?.collection??suttaBooks.get(n.id)??structuralBooks.get(n.id);
      const target=shards.get(book);
      if(!target) throw Error('Missing collection for receipt or heading node '+n.id);
      target.nodes.push(n);
    }
  }
  for(const [ref,anchor] of Object.entries(anchors)){
    const r=records[ref], target=shards.get(r?.collection);
    if(!target) throw Error('Missing collection for receipt '+ref);
    target.anchors[ref]=anchor; target.record_metadata[ref]=r;
  }
  for(const [edge_index,e] of edges.entries()){
    const ref=e.sutta_ref, record=records[ref], book=record?.collection;
    const shard=shards.get(book);
    if(!shard) throw Error('Missing collection for edge '+ref);
    const edge={...e,edge_index};
    const target=shard;
    const ends=[endpoints.get(e.source_id),endpoints.get(e.target_id)];
    if(ends.some(n=>!n)) throw Error('Broken edge '+edge_index);
    if(!structure.has(e.relation_type)&&ends.some(n=>!isEntity(n)))throw Error('Semantic edge refers to a shard-only node: '+ref);
    for(const n of ends){
      if(['Verse','Segment'].includes(n.type)&&records[n.id]?.collection!==book)
        throw Error('Cross-shard structural endpoint: '+n.id+' at '+ref);
      if(n.node_tier==='canonical'&&dossierClaimBucket(e,n.id)){
        if(!dossierPacks.has(n.id))dossierPacks.set(n.id,new Set());
        dossierPacks.get(n.id).add(book);
      }
      if(n.node_tier){
        if(!attested.has(n.id)) attested.set(n.id,new Map());
        const byBook=attested.get(n.id);
        if(!byBook.has(book)) byBook.set(book,new Set());
        byBook.get(book).add(ref);
      }
    }
    target.edges.push(edge);
    if(includeQuotes){
      const {evidence_quote_pali:pali,evidence_quote_sinhala:sinhala}=ordinary.edges[edge_index];
      const pair=shard.receipts[ref];
      if(pair&&(pair.pali!==pali||pair.sinhala!==sinhala)) throw Error('Conflicting local receipt text: '+ref);
      shard.receipts[ref]={pali,sinhala};
    }
  }
  for(const [book,shard] of shards){
    const refs=Object.keys(shard.anchors);
    const edges=shard.edges;
    core.collection_counts[book]={
      nodes:new Set(edges.flatMap(e=>[e.source_id,e.target_id])).size,edges:edges.length,
      receipts:refs.length,suttas:new Set(refs.map(ref=>records[ref].sutta_id)).size,
    };
  }
  for(const [id,books] of attested)
    core.entity_attestations[id]=Object.fromEntries([...books].map(([book,refs])=>[book,refs.size]));
  for(const [id,books] of dossierPacks)core.entity_dossier_packs[id]=[...books];
  // Cold collection files carry the whole quote-free graph. Existing title URLs
  // now also carry a small, exact semantic/heading partition for progressive browsing.
  // No verses, lexical rows or duplicated source text cross this boundary.
  const titleShards=new Map([...shards].map(([book,shard])=>{
    const edges=shard.edges.filter(e=>!structure.has(e.relation_type));
    const refs=[...new Set(edges.map(e=>e.sutta_ref))];
    return [book,{collection:book,build_id,schema_version:schemaVersion,partition_version:partitionVersion,
      nodes:shard.nodes.filter(n=>!['Verse','Segment'].includes(n.type)),edges,
      anchors:Object.fromEntries(refs.map(ref=>[ref,shard.anchors[ref]])),
      record_metadata:Object.fromEntries(refs.map(ref=>[ref,shard.record_metadata[ref]]))}];
  }));
  return {old,core,shards,titleShards};
}
export async function writeWebShards(ordinary,dest,{includeQuotes=false}={}){
  const {old,core,shards,titleShards}=shardGraph(ordinary,{includeQuotes});
  await mkdir(resolve(dest,'collections'),{recursive:true});
  // Remove stale first-party JSON shards only; never retain withdrawn coverage.
  for(const entry of await readdir(resolve(dest,'collections'),{withFileTypes:true})){
    if(entry.isFile()&&/^[a-z][a-z0-9_-]*\.json$/.test(entry.name)&&!shards.has(entry.name.slice(0,-5)))
      await rm(resolve(dest,'collections',entry.name));
  }
  await mkdir(resolve(dest,'titles'),{recursive:true});
  for(const entry of await readdir(resolve(dest,'titles'),{withFileTypes:true}))
    if(entry.isFile()&&/^[a-z][a-z0-9_-]*\.json$/.test(entry.name)&&!titleShards.has(entry.name.slice(0,-5)))await rm(resolve(dest,'titles',entry.name));
  for(const [name,shard] of titleShards)await writeFile(resolve(dest,'titles',name+'.json'),JSON.stringify(shard));
  const data=JSON.stringify(encodePublicViewerCore(core));
  await writeFile(resolve(dest,'core_graph.json'),data);
  const sizes={before:byteStats(JSON.stringify(old)),initial:byteStats(data),collections:{}};
  for(const [name,shard] of shards){
    const text=JSON.stringify(shard);
    await writeFile(resolve(dest,'collections',name+'.json'),text);
    sizes.collections[name]=byteStats(text);
  }
  return sizes;
}
if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const args=process.argv.slice(2), includeQuotes=args.includes('--local-quotes');
  const paths=args.filter(arg=>arg!=='--local-quotes');
  const [input=resolve(root,'graph/verified_graph.json'),output=resolve(root,'web/public/data')]=paths;
  // Even a locally built public site must never inherit a quote-bearing build.
  if(includeQuotes && (!paths[1] || ['web','deployment'].some(dir=>{
    const path=relative(resolve(root,dir),resolve(output));
    return !path || (path!=='..' && !path.startsWith('..'+sep));
  }))) throw Error('Use an explicit private output outside web/ and deployment/ for --local-quotes.');
  const graph=JSON.parse(await readFile(input,'utf8'));
  const sizes=await writeWebShards(graph,output,{includeQuotes});
  console.log(JSON.stringify(sizes,null,2));
}
