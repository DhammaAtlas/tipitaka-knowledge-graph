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
 const entityDossierPacks=new Map();
 for(const [id,packs] of Object.entries(core.entity_dossier_packs??{})){
   if(graph.nodes.get(id)?.node_tier!=='canonical'||!Array.isArray(packs)||!packs.length||new Set(packs).size!==packs.length||packs.some(p=>!entityAttestations.get(id)?.has(p)))throw Error('Invalid dossier seed coverage.');
   entityDossierPacks.set(id,new Set(packs));
 }
 return {...graph,partitioned:core.partition_version===1,entityAttestations,entityDossierPacks,webShards:core.web_shards??{},corpusCounts:core.graph_counts??{},collectionCounts:core.collection_counts??{},sourceMetadata:core.source_metadata??null};
}
// Incremental, reference-counted publication index. Each contributor is
// validated before touching the live index; removal only visits its own rows.
function createPublicationIndex(coreGraph,linked,corePart){
 const nodes=new Map(),edgeMap=new Map(),anchors=new Map(),records=new Map(),links=new Map(),memberships=new Map();
 const owners={nodes:new Map(),edges:new Map(),anchors:new Map(),records:new Map()};
 const bookCounts=new Map();
 const rank=key=>key==='core'?0:key.startsWith('overview:')?1:2;
 const first=group=>{let best,bestRank=Infinity;for(const [key,value] of group){const r=rank(key);if(r<bestRank){best=value;bestRank=r;}}return best;};
 const maps={nodes,edges:edgeMap,anchors,records};
 function contribution(part){return {nodes:part.nodes,edges:part.edges,anchors:[...part.anchors],records:[...part.records]};}
 const entries=(type,rows)=>type==='nodes'?rows.map(n=>[n.id,n]):type==='edges'?rows.map(e=>[e.id,e]):rows;
 function validate(part,exclude){
   for(const [type,rows] of Object.entries(contribution(part)))for(const [id,value] of entries(type,rows)){
     const group=owners[type].get(id);
     if(!group)continue;
     for(const [key,prior] of group){
       if(key===exclude)continue;
       if(type==='nodes'&&prior.type!==value.type)throw Error('Conflicting node type.');
       if(type==='anchors'&&prior!==value)throw Error('Conflicting source locators.');
       if(type==='edges'){
         if(!linked&&(prior.evidence_quote_pali!==value.evidence_quote_pali||prior.evidence_quote_sinhala!==value.evidence_quote_sinhala))throw Error('Conflicting verified evidence.');
         if(['source_id','target_id','relation_type','sutta_ref','status','edge_index'].some(k=>prior[k]!==value[k]))throw Error('Conflicting verified edge identity.');
       }
     }
   }
 }
 function edgeChange(edge,delta,updates){
   for(const id of new Set([edge.source_id,edge.target_id])){
     let next=updates.get(id);
     if(!next){next=new Map((links.get(id)??[]).map(e=>[e.id,e]));updates.set(id,next);}
     if(delta===1)next.set(edge.id,edge);else next.delete(edge.id);
     const counts=bookCounts.get(id)??new Map(),count=(counts.get(edge.book)??0)+delta;
     if(count>0)counts.set(edge.book,count);else counts.delete(edge.book);
     if(counts.size)bookCounts.set(id,counts);else bookCounts.delete(id);
   }
 }
 function change(key,part,add){
   const updates=new Map();
   for(const [type,rows] of Object.entries(contribution(part)))for(const [id,value] of entries(type,rows)){
     const groups=owners[type],group=groups.get(id)??new Map(),before=maps[type].get(id);
     if(add){group.set(key,value);groups.set(id,group);}else{group.delete(key);if(!group.size)groups.delete(id);}
     const after=first(group);
     if(after===undefined)maps[type].delete(id);else maps[type].set(id,after);
     if(type==='edges'&&before!==after){
       if(before)edgeChange(before,-1,updates);
       if(after)edgeChange(after,1,updates);
     }
   }
   for(const [id,edges] of updates){
     if(edges.size)links.set(id,[...edges.values()]);else links.delete(id);
     const covered=new Set([...(coreGraph.entityAttestations.get(id)?.keys()??[]),...(bookCounts.get(id)?.keys()??[])]);
     if(covered.size)memberships.set(id,covered);else memberships.delete(id);
   }
 }
 for(const [id,books] of coreGraph.entityAttestations)memberships.set(id,new Set(books.keys()));
 change('core',corePart,true);
 return {validate,add:(key,part)=>change(key,part,true),remove:(key,part)=>change(key,part,false),
   snapshot:()=>({...coreGraph,nodes:new Map(nodes),edges:[...edgeMap.values()],anchors:new Map(anchors),records:new Map(records),links:new Map(links),memberships:new Map(memberships)})};
}
export function createGraphLoader({base=globalThis.document?.baseURI,fetcher=globalThis.fetch,linked=true,shardLimit=12,overviewLimit=24}={}){
 let core,manifest,coreUnpack,corePromise,lastGraph,index,revision=0,lastGraphRevision=-1;
 const samples=[];
 const measure=(phase,start)=>{samples.push({phase,ms:performance.now()-start,loaded:shards.size,overviews:overviews.size});if(samples.length>32)samples.shift();};
 const shards=new Map(),pending=new Map(),titleCache=new Map(),overviews=new Map(),overviewPending=new Map();
 const shardParts=new Map(),overviewParts=new Map(),operations=new Map(),transientOverviews=new Set();
 let pins={shards:new Set(),overviews:new Set()};
 const transport=createInteractionCache();
 const versionedRead=(url,mismatch,prefetch=false)=>transport.get((manifest?.release??'legacy')+'|'+url.href,async()=>{
   let raw=await read(fetcher,url);if(mismatch(raw))raw=await read(fetcher,url,undefined,'reload');
   if(mismatch(raw))throw new ManifestMismatch();return raw;
 },{prefetch});
 const snapshot=()=>{
   if(!core)return null;
   if(lastGraph&&revision===lastGraphRevision)return lastGraph;
   const started=performance.now();
   lastGraph=index.snapshot();
   lastGraph.loadedBooks=new Set(shards.keys());
   lastGraph.loadedOverviews=new Set([...overviews.keys(),...shards.keys()]);
   lastGraphRevision=revision;measure('snapshot',started);
   return lastGraph;
 };
 const touch=(map,key)=>{const value=map.get(key);map.delete(key);map.set(key,value);return value;};
 const remove=(map,parts,kind,key)=>{
   index.remove(kind+':'+key,parts.get(key));map.delete(key);parts.delete(key);if(kind==='overview')transientOverviews.delete(key);revision++;
 };
 const trim=(extra=[])=>{
   for(const [map,parts,kind,limit] of [[shards,shardParts,'shard',shardLimit],[overviews,overviewParts,'overview',overviewLimit]]){
     const keep=new Set([...extra,...operations.keys(),...pins.shards,...pins.overviews]);
     // The budget limits inactive entries; an explicit full scope remains complete.
     let inactive=[...map.keys()].filter(k=>!keep.has(k));
     while(inactive.length>Math.max(1,limit))remove(map,parts,kind,inactive.shift());
   }
 };
 const setPins=({shards:full=[],overviews:titles=[]}={})=>{
   pins={shards:new Set(full),overviews:new Set(titles)};
   if(core)trim();
   return snapshot();
 };
 const protect=async(books,work)=>{
   for(const b of books)operations.set(b,(operations.get(b)??0)+1);
   try{return await work();}finally{for(const b of books){const n=operations.get(b)-1;if(n)operations.set(b,n);else operations.delete(b);}}
 };
 const validatedPart=part=>verifiedGraph({
   // Stable entities and legacy anchors are the only cross-part dependencies.
   nodes:[...new Map([...coreUnpack.nodes,...part.nodes].map(n=>[n.id,n])).values()],
   edges:part.edges,anchors:{...coreUnpack.anchors,...part.anchors},record_metadata:part.record_metadata
 },{linked:true,stableIds:true,manifest});
 const localPart=(part,verified)=>({...verified,nodes:part.nodes,anchors:new Map(Object.entries(part.anchors)),records:new Map(Object.entries(part.record_metadata))});
 const publish=(book,part,kind)=>{
   const started=performance.now(),localNodes=new Map(),localEdges=new Map();
   for(const n of part.nodes){
     if(!n||!nonempty(n.id))throw Error('Invalid node identifier.');
     if(localNodes.has(n.id)&&localNodes.get(n.id).type!==n.type)throw Error('Conflicting node type.');
     if(!localNodes.has(n.id))localNodes.set(n.id,n);
   }
   for(const e of part.edges){
     const id=edgeIdentity(e),prior=localEdges.get(id);
     if(prior&&(!linked&&(prior.evidence_quote_pali!==e.evidence_quote_pali||prior.evidence_quote_sinhala!==e.evidence_quote_sinhala)))throw Error('Conflicting verified evidence.');
     if(prior&&prior.edge_index!==e.edge_index)throw Error('Conflicting verified edge identity.');
     if(!prior)localEdges.set(id,e);
   }
   part={...part,nodes:[...localNodes.values()],edges:[...localEdges.values()]};
   const verified=localPart(part,validatedPart(part));
   index.validate(verified,kind==='shard'?'overview:'+book:null);
   if(kind==='shard'&&overviews.has(book))remove(overviews,overviewParts,'overview',book);
   (kind==='shard'?shards:overviews).set(book,part);
   (kind==='shard'?shardParts:overviewParts).set(book,verified);
   index.add(kind+':'+book,verified);revision++;measure('publish:'+kind,started);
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
        core=raw;coreUnpack=unpacked;index=createPublicationIndex(verified,linked,{...verified,nodes:unpacked.nodes});lastGraph={...verified,loadedBooks:new Set(),loadedOverviews:new Set()};lastGraphRevision=revision;
        return lastGraph;
      }).catch(error=>{corePromise=null;throw error;});
   return corePromise;
 };
 const loadShard=async (book,{defer=false}={})=>{
   const started=performance.now();await loadCore();
   if(!Object.hasOwn(manifest?.collections??BOOKS,book))throw Error('Unknown graph collection.');
   if(shards.has(book)){touch(shards,book);return defer?null:snapshot();}
   if(pending.has(book)){await pending.get(book);return defer?null:snapshot();}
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
     publish(book,part,'shard');trim();
     return null;
   }).finally(()=>pending.delete(book));
   pending.set(book,promise);
   await promise;const graph=defer?null:snapshot();measure('loadShard',started);return graph;
 };
 const loadOverviewInternal=async (book,{defer=false}={})=>{
   await loadCore();
   if(!Object.hasOwn(manifest?.collections??BOOKS,book))throw Error('Unknown graph collection.');
   if(!core.overview_shards||!linked){return loadShard(book);}
   if(shards.has(book)||overviews.has(book)){touch(shards.has(book)?shards:overviews,book);return defer?null:snapshot();}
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
     publish(book,part,'overview');transientOverviews.add(book);trim();
     return null;
   }).finally(()=>overviewPending.delete(book));
   overviewPending.set(book,promise);await promise;return defer?null:snapshot();
 };
 const loadOverview=async(book,{defer=false}={})=>{
   if(defer)return loadOverviewInternal(book,{defer:true});
   await protect([book],async()=>{await loadOverviewInternal(book,{defer:true});transientOverviews.delete(book);});
   trim();return snapshot();
 };
 const rollbackOverviews=books=>{
   for(const id of books)if(transientOverviews.has(id)&&overviews.has(id)&&operations.get(id)===1)
     remove(overviews,overviewParts,'overview',id);
 };
 const commitOverviews=books=>{for(const id of books)transientOverviews.delete(id);};
 const loadOverviewBooks=async books=>{
   await loadCore();
   if(!core.overview_shards)return snapshot(); // legacy core already contains all semantics
   const unique=[...new Set(books)];
   for(const id of unique)if(!Object.hasOwn(manifest.collections,id))throw Error('Unknown graph collection.');
   return protect(unique,async()=>{
     try{for(let i=0;i<unique.length;i+=4)await Promise.allSettled(unique.slice(i,i+4).map(book=>loadOverview(book,{defer:true}))).then(results=>{const bad=results.find(x=>x.status==='rejected');if(bad)throw bad.reason;});commitOverviews(unique);return snapshot();}
     catch(error){rollbackOverviews(unique);throw error;}
   });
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
   if(core.overview_shards){const result=[];for(let i=0;i<books.length;i+=4){const batch=books.slice(i,i+4);await protect(batch,async()=>{try{const settled=await Promise.allSettled(batch.map(book=>loadOverview(book,{defer:true})));const bad=settled.find(x=>x.status==='rejected');if(bad)throw bad.reason;for(const book of batch)result.push(...(shards.get(book)??overviews.get(book)).nodes.filter(n=>n.type==='Sutta'&&bookForReference(n.id,manifest.collections)===book));commitOverviews(batch);}catch(error){rollbackOverviews(batch);throw error;}});}trim();return result;}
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
   const started=performance.now();await loadCore();
   const books=booksInScope(scope,manifest?.collections);
   if(!books.length)throw Error('Unknown graph collection.');
   return protect(books,async()=>{for(let i=0;i<books.length;i+=4)await Promise.all(books.slice(i,i+4).map(book=>loadShard(book,{defer:true})));const graph=snapshot();measure('loadScope',started);return graph;});
 };
 const loadReceipt=async(ref,expectedAnchor)=>{
   await loadCore();
   const book=bookOf(ref,manifest?.collections);
   if(!book)throw Error('Invalid passage reference.');
   try{return await protect([book],async()=>{await loadShard(book);
   const part=shards.get(book),anchor=part.anchors[ref];
   if(!nonempty(anchor)||(expectedAnchor&&anchor!==expectedAnchor))throw Error('A matching verified passage locator is unavailable.');
   const receipt=part.receipts.get(ref);
   const pali=receipt?.pali??receipt?.evidence_quote_pali,sinhala=receipt?.sinhala??receipt?.evidence_quote_sinhala;
   if(!linked&&(!nonempty(pali)||!nonempty(sinhala)))throw Error('A private collection receipt is not bilingual.');
   return {anchor,pali:linked?undefined:pali,sinhala:linked?undefined:sinhala,record:part.record_metadata[ref],manifest};});}finally{trim();}
 };
 const prefetch=async(book,kind='shard')=>{
   await loadCore();
   if(!Object.hasOwn(manifest?.collections??BOOKS,book))return;
   if(kind==='shard'?(shards.has(book)||pending.has(book)):(shards.has(book)||overviews.has(book)||overviewPending.has(book)))return;
   const path=kind==='shard'?core.web_shards[book]:core.overview_shards?.[book]??'data/titles/'+book+'.json';
   const mismatch=raw=>manifest&&(raw?.schema_version!==2||manifestRelease(raw)!==manifest.release||(kind==='title'&&core.overview_shards&&raw.partition_version!==1));
   await versionedRead(graphAsset(base,path),mismatch,true);
 };
 return {metrics:()=>samples.map(s=>({...s})),cacheState:()=>({shards:shards.size,overviews:overviews.size,pinnedShards:pins.shards.size,pinnedOverviews:pins.overviews.size}),setPins,prefetch,loadCore,loadShard,loadScope,loadOverview,loadOverviewScope,loadOverviewBooks,loadTitleIndex,loadReceipt,snapshot,hasBook:book=>shards.has(book),hasOverview:book=>shards.has(book)||overviews.has(book)};
}
