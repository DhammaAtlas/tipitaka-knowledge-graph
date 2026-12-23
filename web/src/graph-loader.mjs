import {createInteractionCache} from './interaction-cache.mjs';
import {restoreCoreAnchors} from './core-anchors.mjs';
import {scopePacks} from './canonical-books.mjs';
import {inferPack,manifestRelease,normalizeManifest,ManifestMismatch} from './manifest.mjs';
import {BOOKS,bookOf,verifiedGraph} from './logic.mjs';
import {decodeViewerCore} from './core-transport.mjs';

export const collectionIds=Object.freeze(Object.keys(BOOKS));
export const booksInScope=(scope,books=BOOKS)=>scopePacks(scope,books);
export const edgeIdentity=e=>JSON.stringify([e.source_id,e.relation_type,e.target_id,e.sutta_ref]);
const own=(object,key)=>object&&Object.hasOwn(object,key);
const nonempty=x=>typeof x==='string'&&Boolean(x.trim());
const bookPrefix=s=>/^dhp(?:[0-9]|-)/i.test(s)?'dhp':/^ud(?:[0-9]|-)/i.test(s)?'ud':/^iti(?:[0-9]|-)/i.test(s)?'iti':null;
export function bookForReference(input,books){
 const normalized=String(input??'').trim().toLowerCase().replace(/^\s*(dhp|ud|iti)\s+(?=\d)/,'$1');
 if(books)return inferPack(normalized.replace(/^([a-z][a-z0-9_-]*)\s+(?=\d)/,'$1'),books);
 return /^(?:dhp|ud|iti)(?:\d[\d.#s-]*|-vagga-\d+)$/.test(normalized)?bookPrefix(normalized):null;
}
export function graphAsset(base,relative){
 if(typeof relative!=='string'||!/^\/?data\/(?:[a-z0-9_-]+\/)*[a-z0-9_-]+\.json$/i.test(relative))throw Error('Invalid graph file path.');
 const folder=new URL('.',base);
 const url=new URL(relative.replace(/^\//,''),folder);
 if(url.origin!==folder.origin||!url.pathname.startsWith(new URL('data/',folder).pathname))throw Error('Invalid graph file path.');
 return url;
}
const read=async(fetcher,url,signal,cache='default')=>{
 const response=await fetcher(url,{signal,cache,credentials:'same-origin',redirect:'error'});
 if(!response.ok)throw Error('The verified graph file is unavailable.');
 return response.json();
};
const attr=(raw)=>Object.fromEntries(Object.entries(raw??{}).filter(([k])=>!['__proto__','prototype','constructor'].includes(k)));
function receiptEntries(receipts){
 if(Array.isArray(receipts))return receipts.map(r=>[r?.sutta_ref??r?.ref??r?.id,r]);
 return Object.entries(receipts??{});
}
function unpack(raw,{linked=false,collection=null,manifest=null}={}){
 if(!Array.isArray(raw?.nodes)||!Array.isArray(raw?.edges))throw Error('Invalid graph file.');
 if(collection&&raw.collection!==collection)throw Error('The collection file declared a different collection.');
 const anchors=attr(raw.anchors);
 const records=attr(raw.record_metadata);
 const receipts=new Map(receiptEntries(raw.receipts));
 for(const [id,value] of receipts){
   const book=bookOf(id,manifest?.collections);
   if(!book||(collection&&book!==collection)||!value||typeof value!=='object')throw Error('Invalid collection receipt.');
   const anchor=value.anchor??value.bjt_anchor;
   if(anchor!==undefined){
     if(own(anchors,id)&&anchors[id]!==anchor)throw Error('Conflicting source locators.');
     anchors[id]=anchor;
   }
   if(value.record_metadata??value.metadata)records[id]=value.record_metadata??value.metadata;
 }
 const edges=raw.edges.map(e=>{
   if(e?.status!=='verified')throw Error('Unverified edge in published graph.');
   const book=bookOf(e.sutta_ref,manifest?.collections);
   if(!book||(collection&&book!==collection))throw Error('Invalid edge collection.');
   if(linked)return e;
   const receipt=receipts.get(e.sutta_ref);
   return {...e,evidence_quote_pali:e.evidence_quote_pali??receipt?.evidence_quote_pali??receipt?.pali,evidence_quote_sinhala:e.evidence_quote_sinhala??receipt?.evidence_quote_sinhala??receipt?.sinhala};
 });
 return {nodes:raw.nodes,edges,anchors,record_metadata:records,receipts};
}
function verifyPublishedData(combined,core,manifest){
 const graph=verifiedGraph(combined,{linked:true,stableIds:true,manifest});
 const entityAttestations=new Map();
 for(const [id,counts] of Object.entries(core.entity_attestations??{})){
   if(!graph.nodes.has(id)||!counts||typeof counts!=='object')continue;
   const covered=graph.memberships.get(id)??new Set(),known=new Map();
   for(const [book,count] of Object.entries(counts))if(Object.hasOwn(graph.books,book)&&Number.isInteger(count)&&count>0){covered.add(book);known.set(book,count);}
   graph.memberships.set(id,covered);entityAttestations.set(id,known);
 }
 return {...graph,partitioned:core.partition_version===1,entityAttestations,webShards:core.web_shards??{},corpusCounts:core.graph_counts??{},collectionCounts:core.collection_counts??{},sourceMetadata:core.source_metadata??null};
}
export function createGraphLoader({base=globalThis.document?.baseURI,fetcher=globalThis.fetch,linked=true}={}){
 let core,manifest,coreUnpack,corePromise,lastGraph,revision=0,lastGraphRevision=-1;
 const shards=new Map(),pending=new Map(),titleCache=new Map(),overviews=new Map(),overviewPending=new Map();
 const transport=createInteractionCache();
 const versionedRead=(url,mismatch,prefetch=false)=>transport.get((manifest?.release??'legacy')+'|'+url.href,async()=>{
   let raw=await read(fetcher,url);if(mismatch(raw))raw=await read(fetcher,url,undefined,'reload');
   if(mismatch(raw))throw new ManifestMismatch();return raw;
 },{prefetch});
 const snapshot=()=>{
   if(!core)return null;
   if(lastGraph&&revision===lastGraphRevision)return lastGraph;
   const nodes=new Map(),edges=new Map(),anchors=new Map(),records=new Map();
   for(const part of [coreUnpack,...overviews.values(),...shards.values()]){
     for(const n of part.nodes){
       if(!n||!nonempty(n.id))throw Error('Invalid node identifier.');
       const prior=nodes.get(n.id);
       if(prior&&prior.type!==n.type)throw Error('Conflicting node type.');
       if(!prior)nodes.set(n.id,n);
     }
     for(const e of part.edges){
       const id=edgeIdentity(e),previous=edges.get(id);
       if(previous&&(!linked&&(previous.evidence_quote_pali!==e.evidence_quote_pali||previous.evidence_quote_sinhala!==e.evidence_quote_sinhala)))throw Error('Conflicting verified evidence.');
       if(previous&&['source_id','target_id','relation_type','sutta_ref','status','edge_index'].some(k=>previous[k]!==e[k]))throw Error('Conflicting verified edge identity.');
       if(!previous)edges.set(id,e);
     }
     for(const [id,a] of Object.entries(part.anchors)){
       if(anchors.has(id)&&anchors.get(id)!==a)throw Error('Conflicting source locators.');
       anchors.set(id,a);
     }
     for(const [id,metadata] of Object.entries(part.record_metadata)){
       if(!records.has(id))records.set(id,metadata);
     }
   }
   lastGraph=verifyPublishedData({nodes:[...nodes.values()],edges:[...edges.values()],anchors:Object.fromEntries(anchors),record_metadata:Object.fromEntries(records)},core,manifest);
   lastGraph.loadedBooks=new Set(shards.keys());
   lastGraph.loadedOverviews=new Set([...overviews.keys(),...shards.keys()]);
   lastGraphRevision=revision;
   return lastGraph;
 };
 const loadCore=()=>{
   if(!corePromise)corePromise=read(fetcher,graphAsset(base,'data/core_graph.json'))
      .then(wire=>{
        const raw=restoreCoreAnchors(decodeViewerCore(wire));
        const mapping=raw.web_shards;
        manifest=normalizeManifest(raw);
        const ids=Object.keys(manifest?.collections??BOOKS);
        if(!mapping||ids.some(key=>!own(mapping,key))||Object.keys(mapping).length!==ids.length)throw Error('The collection manifest is incomplete.');
        for(const key of ids)graphAsset(base,mapping[key]);
        if(raw.partition_version===1){
          const overview=raw.overview_shards;
          if(!overview||ids.some(key=>!own(overview,key))||Object.keys(overview).length!==ids.length)throw Error('The overview manifest is incomplete.');
          for(const key of ids)if(overview[key]!=='data/titles/'+key+'.json')throw Error('Invalid overview path.');
          if(raw.nodes.some(n=>!['Concept','Person'].includes(n.type))||raw.edges.length||Object.keys(raw.anchors??{}).length)throw Error('Unexpected corpus records in partitioned core.');
        }
        const unpacked=unpack(raw,{linked,manifest});
        if(unpacked.edges.some(e=>['mentions','part_of'].includes(e.relation_type)))throw Error('Structural edge in the core graph.');
        const verified=verifyPublishedData(unpacked,raw,manifest);
        core=raw;coreUnpack=unpacked;lastGraph={...verified,loadedBooks:new Set(),loadedOverviews:new Set()};lastGraphRevision=revision;
        return lastGraph;
      }).catch(error=>{corePromise=null;throw error;});
   return corePromise;
 };
 const loadShard=async book=>{
   await loadCore();
   if(!Object.hasOwn(manifest?.collections??BOOKS,book))throw Error('Unknown graph collection.');
   if(shards.has(book))return snapshot();
   if(pending.has(book))return pending.get(book);
   const url=graphAsset(base,core.web_shards[book]);
   const mismatch=data=>manifest&&(data?.schema_version!==2||manifestRelease(data)!==manifest.release);
   const promise=versionedRead(url,mismatch).then(raw=>{
     if(mismatch(raw))throw new ManifestMismatch();
     const part=unpack(raw,{linked,collection:book,manifest});
     if(!linked)for(const ref of Object.keys(part.anchors)){
       const receipt=part.receipts.get(ref);
       if(!nonempty(receipt?.pali??receipt?.evidence_quote_pali)||!nonempty(receipt?.sinhala??receipt?.evidence_quote_sinhala))throw Error('A private collection receipt is not bilingual.');
     }
     const prior=overviews.get(book);
     if(prior){
       const byEdge=new Map(part.edges.map(e=>[edgeIdentity(e),e])), byNode=new Map(part.nodes.map(n=>[n.id,n]));
       if(prior.edges.some(e=>JSON.stringify(byEdge.get(edgeIdentity(e)))!==JSON.stringify(e))||prior.nodes.some(n=>JSON.stringify(byNode.get(n.id))!==JSON.stringify(n))||Object.entries(prior.anchors).some(([ref,a])=>part.anchors[ref]!==a))throw Error('Collection does not match its versioned overview.');
     }
     overviews.delete(book);shards.set(book,part);revision++;
     try{return snapshot();}catch(error){shards.delete(book);if(prior)overviews.set(book,prior);revision++;throw error;}
   }).finally(()=>pending.delete(book));
   pending.set(book,promise);
   return promise;
 };
 const loadOverview=async (book,{defer=false}={})=>{
   await loadCore();
   if(!Object.hasOwn(manifest?.collections??BOOKS,book))throw Error('Unknown graph collection.');
   if(!core.overview_shards||!linked){return loadShard(book);}
   if(shards.has(book)||overviews.has(book))return defer?null:snapshot();
   if(overviewPending.has(book)){await overviewPending.get(book);return defer?null:snapshot();}
   const url=graphAsset(base,core.overview_shards[book]);
   const mismatch=raw=>raw?.schema_version!==2||raw.partition_version!==1||manifestRelease(raw)!==manifest.release;
   const promise=versionedRead(url,mismatch).then(raw=>{
     if(mismatch(raw))throw new ManifestMismatch();
     if(raw.collection!==book||!Array.isArray(raw.nodes)||raw.nodes.length>50_000||raw.nodes.some(n=>!['Sutta','Vagga'].includes(n.type)||bookForReference(n.id,manifest.collections)!==book))throw Error('Invalid collection headings.');
     const part=unpack(raw,{linked,collection:book,manifest});
     if(part.edges.some(e=>['mentions','part_of'].includes(e.relation_type)))throw Error('Structural edge in overview.');
     if(shards.has(book))return null;
     // Validate the partition against only its stable entity endpoints and its
     // own anchors before joining it to the current graph.
     verifyPublishedData({nodes:[...coreUnpack.nodes,...part.nodes],edges:part.edges,anchors:part.anchors,record_metadata:part.record_metadata},core,manifest);
     overviews.set(book,part);revision++;
     return null;
   }).finally(()=>overviewPending.delete(book));
   overviewPending.set(book,promise);await promise;return defer?null:snapshot();
 };
 const loadOverviewBooks=async books=>{
   await loadCore();
   if(!core.overview_shards)return snapshot(); // legacy core already contains all semantics
   const unique=[...new Set(books)];
   for(const id of unique)if(!Object.hasOwn(manifest.collections,id))throw Error('Unknown graph collection.');
   const prior=new Set(overviews.keys());
   try{for(let i=0;i<unique.length;i+=4)await Promise.all(unique.slice(i,i+4).map(book=>loadOverview(book,{defer:true})));return snapshot();}
   catch(error){for(const id of unique)if(!prior.has(id))overviews.delete(id);revision++;throw error;}
 };
 const loadOverviewScope=async scope=>{
   await loadCore();
   const books=booksInScope(scope,manifest?.collections);
   if(!books.length)throw Error('Unknown graph collection.');
   return loadOverviewBooks(books);
 };
 const loadTitleIndex=async scope=>{
   await loadCore();
   const books=booksInScope(scope,manifest?.collections).filter(book=>core.overview_shards||manifest.collections[book]?.defer_suttas);
   if(core.overview_shards){const graph=await loadOverviewBooks(books);return [...graph.nodes.values()].filter(n=>n.type==='Sutta'&&books.includes(bookForReference(n.id,manifest.collections)));}
   const fetchTitles=book=>{
     if(titleCache.has(book))return titleCache.get(book);
     const path='data/titles/'+book+'.json',url=graphAsset(base,path);
     const mismatch=raw=>raw?.schema_version!==2||manifestRelease(raw)!==manifest.release;
     const promise=versionedRead(url,mismatch).then(raw=>{
       if(mismatch(raw))throw new ManifestMismatch();
       if(raw.collection!==book||!Array.isArray(raw.nodes)||raw.nodes.length>5000)throw Error('Invalid deferred title index.');
       const seen=new Set();
       for(const n of raw.nodes){
         if(n?.type!=='Sutta'||bookForReference(n.id,manifest.collections)!==book||seen.has(n.id)||
           !['name_pali','name_sinhala','name_en'].every(k=>nonempty(n[k])))throw Error('Invalid deferred title node.');
         seen.add(n.id);
       }
       return raw.nodes;
     }).catch(err=>{titleCache.delete(book);throw err;});
     titleCache.set(book,promise);while(titleCache.size>12)titleCache.delete(titleCache.keys().next().value);return promise;
   };
   const nodes=[];
   for(let i=0;i<books.length;i+=4)nodes.push(...(await Promise.all(books.slice(i,i+4).map(fetchTitles))).flat());
   return nodes;
 };
 const loadScope=async scope=>{
   await loadCore();
   const books=booksInScope(scope,manifest?.collections);
   if(!books.length)throw Error('Unknown graph collection.');
   for(let i=0;i<books.length;i+=4)await Promise.all(books.slice(i,i+4).map(loadShard));
   return snapshot();
 };
 const loadReceipt=async(ref,expectedAnchor)=>{
   await loadCore();
   const book=bookOf(ref,manifest?.collections);
   if(!book)throw Error('Invalid passage reference.');
   await loadShard(book);
   const part=shards.get(book),anchor=part.anchors[ref];
   if(!nonempty(anchor)||(expectedAnchor&&anchor!==expectedAnchor))throw Error('A matching verified passage locator is unavailable.');
   const receipt=part.receipts.get(ref);
   const pali=receipt?.pali??receipt?.evidence_quote_pali,sinhala=receipt?.sinhala??receipt?.evidence_quote_sinhala;
   if(!linked&&(!nonempty(pali)||!nonempty(sinhala)))throw Error('A private collection receipt is not bilingual.');
   return {anchor,pali:linked?undefined:pali,sinhala:linked?undefined:sinhala,record:part.record_metadata[ref],manifest};
 };
 const prefetch=async(book,kind='shard')=>{
   await loadCore();
   if(!Object.hasOwn(manifest?.collections??BOOKS,book))return;
   if(kind==='shard'?(shards.has(book)||pending.has(book)):(shards.has(book)||overviews.has(book)||overviewPending.has(book)))return;
   const path=kind==='shard'?core.web_shards[book]:core.overview_shards?.[book]??'data/titles/'+book+'.json';
   const mismatch=raw=>manifest&&(raw?.schema_version!==2||manifestRelease(raw)!==manifest.release||(kind==='title'&&core.overview_shards&&raw.partition_version!==1));
   await versionedRead(graphAsset(base,path),mismatch,true);
 };
 return {prefetch,loadCore,loadShard,loadScope,loadOverview,loadOverviewScope,loadOverviewBooks,loadTitleIndex,loadReceipt,snapshot,hasBook:book=>shards.has(book),hasOverview:book=>shards.has(book)||overviews.has(book)};
}
