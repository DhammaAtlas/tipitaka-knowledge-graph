import {inferPack,nativeAnchor} from './manifest.mjs';
import {canonicalGroups,canonicalId} from './canonical-books.mjs';
/** Curated tours of already verified graph edges; a tour is not a proof. */
const step=(title,source_id,relation_type,target_id,sutta_ref)=>Object.freeze({title,source_id,relation_type,target_id,sutta_ref});
const condition=(title,source,target)=>step(title,source,'conditions',target,'ud1.1#s02');
const journey=(id,title,kind,description,steps)=>Object.freeze({id,title,kind,description,steps:Object.freeze(steps)});
export const JOURNEYS=Object.freeze([
  journey('dependent-origination','Dependent Origination · Udāna 1.1','sequence',
    'Follow the forward conditional formula in one passage. Its closing steps branch from birth; ageing is not presented here as an intermediate link to death.',[
    condition('Ignorance conditions formations','ignorance','sankhara'),
    condition('Formations condition consciousness','sankhara','consciousness'),
    condition('Consciousness conditions name-and-form','consciousness','name_form'),
    condition('Name-and-form conditions the six sense bases','name_form','sense_bases'),
    condition('The six sense bases condition contact','sense_bases','contact'),
    condition('Contact conditions feeling','contact','feeling'),
    condition('Feeling conditions craving','feeling','tanha'),
    condition('Craving conditions clinging','tanha','clinging'),
    condition('Clinging conditions becoming','clinging','becoming'),
    condition('Becoming conditions birth','becoming','jati'),
    condition('Branch: birth conditions ageing','jati','jara'),
    condition('Branch: birth conditions death','jati','marana'),
  ]),
  journey('craving-suffering-liberation','Craving → Suffering → Liberation','exploration',
    'Three readings on suffering, the ending of craving, and the path. The arrows in the title mark topics in reading order, not a claim that suffering directly causes liberation.',[
    step('Suffering recurs while the underlying tendency to craving remains uncut','tanha','causes','dukkha','dhp338'),
    step('Ending craving overcomes suffering','tanha_ending','quells','dukkha','dhp354'),
    step('Cultivating the path of peace leads to Nibbāna','practising_path','leads_to','nibbana','dhp285'),
  ]),
  journey('antidotes','Antidotes: Anger, Lust, Delusion','exploration',
    'Compare practices prescribed against distinct unwholesome states. Aversion in Itivuttaka 93 and anger in Dhammapada 223 are shown as separate citations, not as interchangeable labels.',[
    step('Non-anger overcomes anger','kodha','quelled_by','akkodha','dhp223'),
    step('Loving-kindness extinguishes aversion','metta','quells','dosa','iti93#s08'),
    step('Continual contemplation of unattractiveness extinguishes lust','unattractiveness_meditation','quells','lust','iti93#s07'),
    step('Penetrative wisdom extinguishes delusion','panna','quells','moha','iti93#s08'),
  ]),
  journey('nibbana-across-texts','Nibbāna Across All Books','exploration',
    'Compare verified readings on Nibbāna. These are not successive stages.',[
    step('Dhammapada: Nibbāna is described as supreme happiness','nibbana','described_as','sukha','dhp204'),
    step('Udāna: the passage describes the unconditioned','nibbana','described_as','unconditioned','ud8.3#s03'),
    step('Itivuttaka: two Nibbāna elements are distinguished','nibbana_with_residue','contrasts_with','nibbana_without_residue','iti44#s02'),
  ]),
  journey('tamed-mind','The Tamed Mind','exploration',
    'Compare taming, restraint and mindful effort in their own verses. Do not silently equate the practices or remove the stated conditions.',[
    step('A tamed mind brings happiness','mind_tamed','leads_to','sukha','dhp35'),
    step('Restraint of the mind releases one from Māra’s bonds','mind_restraint','releases_from','mara_bondage','dhp37'),
    step('The mindful and ardent attend to and restrain thoughts','sati_with_effort','guards','mental_thoughts','ud4.1#s19'),
  ]),
]);

const get=(collection,id)=>collection instanceof Map?collection.get(id):collection?.[id];
const validAnchor=/^kn-(dhp|ud|iti)\/[0-9]{1,3}-[0-9]{1,3}$/;
const tipitaka='https://tipitaka.lk/';

export function resolveJourney(graph,id){
  const def=(graph?.manifest?.journeys??JOURNEYS).find(j=>j.id===id);
  if(!def)return null;
  const books=graph?.manifest?.collections;
  const dynamic=def.id==='nibbana-across-texts'&&books;
  const catalog=dynamic?canonicalGroups(books):[];
  const groups=new Map(catalog.map(g=>[g.id,g]));
  const additions=[];
  if(dynamic){
    const taken=new Set(def.steps.map(s=>canonicalId(books,inferPack(s.sutta_ref,books))));
    const concepts=new Set(['nibbana','nibbana_with_residue','nibbana_without_residue']);
    // Add one source-anchored semantic reading per additional canonical book.
    // A lexical attestation alone cannot supply a doctrinal reading.
    const candidates=graph.edges.filter(e=>e.status==='verified'&&!['mentions','part_of','attests_in'].includes(e.relation_type)&&
      (concepts.has(e.source_id)||concepts.has(e.target_id))).slice().sort((a,b)=>
      a.sutta_ref.localeCompare(b.sutta_ref,'en',{numeric:true})||
      [a.source_id,a.relation_type,a.target_id].join(':').localeCompare([b.source_id,b.relation_type,b.target_id].join(':')));
    for(const e of candidates){
      const physical=inferPack(e.sutta_ref,books),canonical=canonicalId(books,physical);
      if(taken.has(canonical)||!groups.has(canonical)||!nativeAnchor(get(graph.anchors,e.sutta_ref),books,physical))continue;
      // A conflicting duplicate must not hide a later, valid reading in the same book.
      if(candidates.filter(c=>c.sutta_ref===e.sutta_ref&&c.source_id===e.source_id&&c.target_id===e.target_id&&c.relation_type===e.relation_type).length!==1)continue;
      taken.add(canonical);
      additions.push({...step(groups.get(canonical).names.en+' · '+e.sutta_ref,e.source_id,e.relation_type,e.target_id,e.sutta_ref),
        bookNames:groups.get(canonical).names});
    }
    additions.sort((a,b)=>catalog.findIndex(g=>g.packs.includes(inferPack(a.sutta_ref,books)))-catalog.findIndex(g=>g.packs.includes(inferPack(b.sutta_ref,books))));
  }
  const steps=[...def.steps,...additions].map(step=>{
    const {source_id,target_id,relation_type,sutta_ref}=step;
    const candidates=graph?.edges?.filter(e=>e.status==='verified'&&
      e.source_id===source_id&&e.target_id===target_id&&e.relation_type===relation_type&&e.sutta_ref===sutta_ref)??[];
    const edge=candidates.length===1?candidates[0]:null;
    const anchor=get(graph?.anchors,sutta_ref);
    const matched=typeof anchor==='string'?validAnchor.exec(anchor):null;
    const book=graph?.manifest?inferPack(sutta_ref,graph.manifest.collections):sutta_ref.match(/^[a-z]+/)?.[0];
    const available=Boolean(edge&&(graph?.manifest?nativeAnchor(anchor,graph.manifest.collections,book):matched&&matched[1]===book));
    const receipt=available?{
      ref:sutta_ref,anchor,book,pali:edge.evidence_quote_pali??null,sinhala:edge.evidence_quote_sinhala??null,
      source_pali:tipitaka+anchor+'/pali',source_sinhala:tipitaka+anchor+'/sinh',
    }:null;
    return {...step,available,edge:available?edge:null,receipt};
  });
  const coverage=dynamic?{total:catalog.length,verified:new Set(steps.filter(s=>s.available).map(s=>canonicalId(books,s.receipt.book))).size}:null;
  return {...def,complete:steps.every(s=>s.available),steps,...(coverage?{coverage}:{})};
}
