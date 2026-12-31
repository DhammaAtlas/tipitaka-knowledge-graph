import {buildNcParayanaBatchMap,parayanaBatchReaders} from './nc-parayana-batch-source.mjs';
import {buildNcDhotakaMap} from './nc-dhotaka-source.mjs';
import {buildNcMettaguMap} from './nc-mettagu-source.mjs';
import {buildNcPunnakaMap} from './nc-punnaka-source.mjs';
import {buildNcTissametteyyaMap} from './nc-tissametteyya-source.mjs';
import {buildNcAjitaMap} from './nc-ajita-source.mjs';
import {buildNcMap} from './nc-source.mjs';
import {buildMndPasuraMap} from './mnd-pasura-source.mjs';
import {buildMndSariputtaMap} from './mnd-sariputta-source.mjs';
import {buildMndAttadandaMap} from './mnd-attadanda-source.mjs';
import {buildMndTuvatakaMap} from './mnd-tuvataka-source.mjs';
import {buildMndMahaviyuhaMap} from './mnd-mahaviyuha-source.mjs';
import {buildMndCulaviyuhaMap} from './mnd-culaviyuha-source.mjs';
import {buildMndKalahavivadaMap} from './mnd-kalahavivada-source.mjs';
import {buildMndPurabhedaMap} from './mnd-purabheda-source.mjs';
import {buildMndMagandiyaMap} from './mnd-magandiya-source.mjs';
import {buildMndTissametteyyaMap} from './mnd-tissametteyya-source.mjs';
import {buildMndJaraMap} from './mnd-jara-source.mjs';
import {buildMndParamaMap} from './mnd-parama-source.mjs';
import {buildMndSuddhaMap} from './mnd-suddha-source.mjs';
import {buildMndDutthaMap} from './mnd-duttha-source.mjs';
import {buildMndGuhaMap} from './mnd-guha-source.mjs';
import {buildMndKamaMap} from './mnd-source.mjs';
import {buildJatakaMahaVessantaraMap,buildJatakaMahaUmmaggaMap,buildJatakaMahaVidhuraMap,buildJatakaMahaMahanaradaMap,buildJatakaMahaBhuridattaMap,buildJatakaMahaKhandahalaMap,buildJatakaMahaNimiMap,buildJatakaMahaSamaMap,buildJatakaMahaMahajanakaMap,buildJatakaMahaTemiyaMap,buildJatakaMap,buildJatakaDukaMap,buildJatakaTikaMap,buildJatakaCatukkaMap,buildJatakaPancaMap,buildJatakaChakkaMap,buildJatakaSattaMap,buildJatakaAtthaMap,buildJatakaNavaMap,buildJatakaDasaMap,buildJatakaEkadasaMap,buildJatakaDvadasaMap,buildJatakaAsitiClosingMap,buildJatakaAsitiOpeningMap,buildJatakaSattatiMap,buildJatakaSatthiMap,buildJatakaPannasaMap,buildJatakaCattalisaMap,buildJatakaTimsatiMap,buildJatakaVisatiMap,buildJatakaPakinnakaMap,buildJatakaTerasaMap} from './jat-source.mjs';
import {buildCariyapitakaMap} from './cp-source.mjs';
import {buildBvClosingMap,buildBvTwentyTwoToTwentyFourMap,buildBvNineteenToTwentyOneMap,buildBvSixteenToEighteenMap,buildBvThirteenToFifteenMap,buildBvTenToTwelveMap,buildBvSevenToNineMap,buildBvOpeningMap,buildBvFourToSixMap,buildBvFirstThreeMap} from './bv-source.mjs';
import {buildPvUragaMap,buildPvUbbariMap,buildPvCulaMap,buildPvMahaMap} from './pv-source.mjs';
import {buildVvOpeningMap,buildVvCittalataMap,buildVvParicchattakaMap,buildVvManjettakaMap,buildVvMaharathaMap,buildVvPayasiMap,buildVvSunikkhittaMap} from './vv-source.mjs';
import {buildSattaLocatorMap} from './satta-source.mjs';
import {buildThagEightLocatorMap} from './thag-eight-source.mjs';
import {buildThagNineLocatorMap} from './thag-nine-source.mjs';
import {buildThagMiddleLocatorMap} from './thag-middle-source.mjs';
import {buildThagTenLocatorMap} from './thag-ten-source.mjs';
import {buildChakkaLocatorMap} from './chakka-source.mjs';
import {buildPancaLocatorMap} from './panca-source.mjs';
import {buildCatuLocatorMap} from './catu-source.mjs';
import {buildTikaLocatorMap} from './tika-source.mjs';
import {buildDukaLocatorMap} from './duka-source.mjs';
import {buildThagLocatorMap} from './thag-source.mjs';
import {buildKhpLocatorMap} from './khp-source.mjs';
import {buildParaLocatorMap} from './para-source.mjs';
import {buildAtthaLocatorMap} from './attha-source.mjs';
import {buildMahaLocatorMap} from './maha-source.mjs';
import {buildCulaLocatorMap} from './cula-source.mjs';
import {buildSnpLocatorMap} from './snp-source.mjs';
import {inferPack,nativeAnchor} from './manifest.mjs';
import {indexedSourceCache,createParsedSourceCache} from './source-cache.mjs';
// Load one exact bilingual receipt from Path Nirvana's pinned, public source.
// No receipt text is bundled in this module or saved in persistent storage.
import {buildThigOpeningMap,buildThigThreeFourMap,buildThigFiveMap,buildThigSixMap,buildThigSevenMap,buildThigEightElevenMap} from './thig-source.mjs';
export const BJT_SOURCE_COMMIT = '0e53332d94648a5a9a57c2cf54fa3dfd22556486';
export const BJT_SOURCE_URL = 'https://raw.githubusercontent.com/pathnirvana/tipitaka.lk/'+BJT_SOURCE_COMMIT+'/public/static/text/kn-dhp.json';
export const BJT_SOURCE_SHA256 = '15e297bf4fc14a4cba32cb330acd55caaa2844b1f6520162a9a352cc34ff97b2';
export const UD_SOURCE_URL='https://raw.githubusercontent.com/pathnirvana/tipitaka.lk/'+BJT_SOURCE_COMMIT+'/public/static/text/kn-ud.json';
export const UD_SOURCE_SHA256='1e08bfc811ad49575241c1b65e3b5a3638b7149f0666281c8c427a22d972edd6';
export const ITI_SOURCE_URL='https://raw.githubusercontent.com/pathnirvana/tipitaka.lk/'+BJT_SOURCE_COMMIT+'/public/static/text/kn-iti.json';
export const ITI_SOURCE_SHA256='cc9859a0074f2b6c5ec7e8308eb8e24bdaf269091a8c02eb3876bbbd6448a8b6';
const LEGACY = {
  'kn-dhp':{url:BJT_SOURCE_URL,hash:BJT_SOURCE_SHA256,reader:'dhp',file:'kn-dhp',pages:52,max:1_000_000},
  'kn-ud':{url:UD_SOURCE_URL,hash:UD_SOURCE_SHA256,reader:'ud',file:'kn-ud',pages:94,max:1_300_000},
  'kn-iti':{url:ITI_SOURCE_URL,hash:ITI_SOURCE_SHA256,reader:'iti',file:'kn-iti',pages:84,max:1_100_000},
};

function parseLegacyLocator(locator) {
  const {sutta_ref, bjt_anchor} = locator ?? {};
  const ref = typeof sutta_ref === 'string' && /^dhp([1-9]\d{0,2})$/.exec(sutta_ref);
  const ud = typeof sutta_ref === 'string' && /^ud[1-8]\.(?:[1-9]|10)#s(?:0[1-9]|[1-9]\d{1,2})$/.test(sutta_ref);
  const iti = typeof sutta_ref==='string' && /^iti(?:[1-9]|[1-9][0-9]|10[0-9]|11[0-2])#s(?:0[1-9]|[1-9][0-9]{1,2})$/.test(sutta_ref);
  const anchor = typeof bjt_anchor === 'string' && /^(kn-dhp|kn-ud|kn-iti)\/(0|[1-9]\d?)-(0|[1-9]\d{0,2})$/.exec(bjt_anchor);
  if (!anchor || +anchor[2]>=LEGACY[anchor[1]].pages ||
      !((ref&&+ref[1]<=423&&anchor[1]==='kn-dhp')||(ud&&anchor[1]==='kn-ud')||(iti&&anchor[1]==='kn-iti'))) {
    throw new Error('Invalid citation receipt locator.');
  }
  return {sutta_ref, bjt_anchor, file:anchor[1],n:ref?+ref[1]:null,page:+anchor[2],entry:+anchor[3],meta:LEGACY[anchor[1]],record:locator.record};
}

export function buildUdLocatorMap(source){
  const out=new Map();let sutta=null,segment=0;
  for(const [page,row] of source.pages.entries()){
    const pa=row?.pali?.entries,si=row?.sinh?.entries;
    if(!Array.isArray(pa)||!Array.isArray(si)||pa.length!==si.length)throw new Error('Unexpected Udāna source alignment.');
    for(const [entry,p] of pa.entries()){
      const q=si[entry];
      if((p.type==='heading'&&p.level===2)||p.type==='unindented'){sutta=null;continue;}
      const m=p.type==='centered'&&p.level===1&&/^\s*(\d+)\.\s*(\d+)\.\s*$/.exec(p.text);
      if(m){
        const same=/^\s*(\d+)\.\s*(\d+)\.\s*$/.exec(q?.text);
        if(!same||same[1]!==m[1]||same[2]!==m[2])throw Error('Udāna source headings disagree.');
        sutta='ud'+m[1]+'.'+m[2];segment=0;continue;
      }
      if(!sutta||!['paragraph','gatha'].includes(p.type))continue;
      if(!p.text?.trim() && ((page===34&&entry===1)||(page===65&&entry===6))) continue;
      if(q?.type!=='paragraph'||!p.text?.trim()||!q.text?.trim())throw Error('Udāna source row is not bilingual.');
      const ref=sutta+'#s'+String(++segment).padStart(2,'0');
      if(out.has(ref))throw Error('Duplicate Udāna source ID.');
      out.set(ref,{sutta_ref:ref,bjt_anchor:'kn-ud/'+page+'-'+entry,pali:p.text,sinhala:q.text});
    }
  }
  return out;
}
// Check the triple native section markers in both Pāli and Sinhala and
// assign the canonical, global sutta ordinal in source order. A locator from
// the topology cannot redirect to a different row within the same sutta.
export function buildItiLocatorMap(source){
  const out=new Map(), missing=new Set(['12-14','12-16','13-13','14-9','15-14','16-6','16-15']);
  const marker=/^\s*[0-9]+\.\s*[0-9]+\.\s*[0-9]+\.\s*$/;
  let sutta=0,active=false,segment=0;
  for(const [page,row] of source.pages.entries()){
    const pa=row?.pali?.entries,si=row?.sinh?.entries;
    if(!Array.isArray(pa)||!Array.isArray(si)||pa.length!==si.length)throw Error('Unexpected Itivuttaka source alignment.');
    for(const [entry,a] of pa.entries()){
      const b=si[entry];
      if(a.type==='unindented'||(a.type==='heading'&&a.level>=2)){active=false;continue;}
      if(a.type==='centered'&&a.level===1&&marker.test(a.text)){
        if(b?.type!=='centered'||b.level!==1||b.text!==a.text)throw Error('Itivuttaka source headings disagree.');
        sutta++;active=true;segment=0;continue;
      }
      if(!active||!['paragraph','gatha'].includes(a.type))continue;
      if(missing.has(page+'-'+entry)&&!b?.text?.trim()&&a.text?.trim())continue;
      if(b?.type!=='paragraph'||!a.text?.trim()||!b.text?.trim())throw Error('Itivuttaka source row is not bilingual.');
      const sutta_ref='iti'+sutta+'#s'+String(++segment).padStart(2,'0');
      out.set(sutta_ref,{sutta_ref,bjt_anchor:'kn-iti/'+page+'-'+entry,pali:a.text,sinhala:b.text});
    }
  }
  return out;
}
function getPair(book, locator) {
  const {n,page,entry,sutta_ref,bjt_anchor} = locator;
  const source = book.pages[page];
  const pa = source?.pali?.entries;
  const si = source?.sinh?.entries;
  if (!Array.isArray(pa) || !Array.isArray(si) || pa.length!==si.length) {
    throw new Error('Aligned source page is not available.');
  }
  const pe=pa[entry], se=si[entry];
  const pali=pe?.text, sinhala=se?.text;
  const pn=typeof pali==='string' && /^\s*\d+\s*\.\s*\((\d+)\)/.exec(pali);
  const sn=typeof sinhala==='string' && /^\s*(\d+)\s*\.\s*(?:\((\d+)\))?/.exec(sinhala);
  if (pe?.type!=='gatha' || !pn || +pn[1]!==n || !sn ||
      +(sn[2] ?? sn[1])!==n || (!sn[2] && n>20)) {
    throw new Error('The source row does not match this verse in both languages.');
  }
  return Object.freeze({sutta_ref,bjt_anchor,pali,sinhala});
}

function lowerHex(buffer) {
  return Array.from(new Uint8Array(buffer),b=>b.toString(16).padStart(2,'0')).join('');
}
function parseLocator(locator){
  if(!locator?.manifest)return parseLegacyLocator(locator);
  const books=locator.manifest.collections,book=inferPack(locator.sutta_ref,books);
  const loc=nativeAnchor(locator.bjt_anchor,books,book);
  if(!loc||(locator.record?.collection&&locator.record.collection!==book))throw Error('Invalid citation receipt locator.');
  const meta=books[book].source;
  let n=null;
  if(meta.reader==='dhp'){
    const verse=/^dhp([1-9]\d{0,2})$/.exec(locator.sutta_ref);
    if(!verse||+verse[1]>423)throw Error('Invalid Dhammapada citation.');
    n=+verse[1];
  }else if(meta.reader==='ud'&&!/^ud[1-8]\.(?:[1-9]|10)#s(?:0[1-9]|[1-9]\d{1,2})$/.test(locator.sutta_ref)||
          meta.reader==='iti'&&!/^iti(?:[1-9]|[1-9][0-9]|10[0-9]|11[0-2])#s(?:0[1-9]|[1-9]\d{1,2})$/.test(locator.sutta_ref)){
    throw Error('Invalid collection citation.');
  }
  if(parayanaBatchReaders.includes(meta.reader)&&(!new RegExp('^nc'+(Number(meta.reader.slice(3))+1)+'\\.[1-8]#s(?:0[1-9]|[1-9][0-9]+)$').test(locator.sutta_ref)))throw Error('Invalid citation: outside pinned Cūḷaniddesa exposition.');
  if(meta.reader==='nc-5'&&!/^nc6\.[1-8]#s(?:0[1-9]|1[0-9]|2[0-9])$/.test(locator.sutta_ref))throw Error('Invalid citation: outside Dhotaka exposition.');
  if(meta.reader==='nc-4'&&!/^nc5\.(?:[1-9]|1[0-2])#s(?:0[1-9]|[12][0-9]|3[0-2])$/.test(locator.sutta_ref))throw Error('Invalid citation: outside Mettagu exposition.');
  if(meta.reader==='nc-3'&&!/^nc4\.[1-6]#s(?:0[1-9]|1[0-6])$/.test(locator.sutta_ref))throw Error('Invalid citation: outside Punnaka exposition.');
  if(meta.reader==='nc-2'&&!/^nc3\.[1-3]#s0[1-8]$/.test(locator.sutta_ref))throw Error('Invalid citation: outside Tissametteyya exposition.');
  if(meta.reader==='nc-1'&&!/^nc2\.[1-8]#s(?:0[1-9]|[1-9]\d*)$/.test(locator.sutta_ref))throw Error('Invalid citation: outside the Ajita exposition.');
  if(meta.reader==='nc'&&!/^nc1\.(?:[1-9]|1[0-9])#s(?:0[1-9]|[1-9]\d*)$/.test(locator.sutta_ref))throw Error('Invalid citation: outside the Cūḷaniddesa opening recension.');
  if(meta.reader==='mnd-8'&&!/^mnd8\.(?:[1-9]|10|11)#s(?:0[1-9]|[1-9]\d*)$/.test(locator.sutta_ref))throw Error('Invalid citation: outside the eighth Mahāniddesa chapter.');
  if(meta.reader==='mnd-9'&&!/^mnd9\.(?:[1-9]|1[0-3])#s(?:0[1-9]|[1-9]\d*)$/.test(locator.sutta_ref))throw Error('Invalid citation: outside the ninth Mahāniddesa chapter.');
  if(meta.reader==='mnd-16'&&!/^mnd16\.(?:[1-9]|1[0-9]|2[01])#s(?:0[1-9]|[1-9]\d*)$/.test(locator.sutta_ref))throw Error('Invalid citation: outside the sixteenth Mahāniddesa chapter.');
  if(meta.reader==='mnd-15'&&!/^mnd15\.(?:[1-9]|1[0-9]|20)#s(?:0[1-9]|[1-9]\d*)$/.test(locator.sutta_ref))throw Error('Invalid citation: outside the fifteenth Mahāniddesa chapter.');
  if(meta.reader==='mnd-14'&&!/^mnd14\.(?:[1-9]|1[0-9]|20)#s(?:0[1-9]|[1-9]\d*)$/.test(locator.sutta_ref))throw Error('Invalid citation: outside the fourteenth Mahāniddesa chapter.');
  if(meta.reader==='mnd-13'&&!/^mnd13\.(?:[1-9]|1[0-9]|20)#s(?:0[1-9]|[1-9]\d*)$/.test(locator.sutta_ref))throw Error('Invalid citation: outside the thirteenth Mahāniddesa chapter.');
  if(meta.reader==='mnd-12'&&!/^mnd12\.(?:[1-9]|1[0-7])#s(?:0[1-9]|[1-9]\d*)$/.test(locator.sutta_ref))throw Error('Invalid citation: outside the twelfth Mahāniddesa chapter.');
  if(meta.reader==='mnd-11'&&!/^mnd11\.(?:[1-9]|1[0-6])#s(?:0[1-9]|[1-9]\d*)$/.test(locator.sutta_ref))throw Error('Invalid citation: outside the eleventh Mahāniddesa chapter.');
  if(meta.reader==='mnd-10'&&!/^mnd10\.(?:[1-9]|1[0-4])#s(?:0[1-9]|[1-9]\d*)$/.test(locator.sutta_ref))throw Error('Invalid citation: outside the tenth Mahāniddesa chapter.');
  if(meta.reader==='mnd-7'&&!/^mnd7\.(?:[1-9]|10)#s(?:0[1-9]|[1-9]\d*)$/.test(locator.sutta_ref))throw Error('Invalid citation: outside the seventh Mahāniddesa chapter.');
  if(meta.reader==='mnd-6'&&!/^mnd6\.(?:[1-9]|10)#s(?:0[1-9]|[1-9]\d*)$/.test(locator.sutta_ref))throw Error('Invalid citation: outside the sixth Mahāniddesa chapter.');
  if(meta.reader==='mnd-5'&&!/^mnd5\.[1-8]#s(?:0[1-9]|[1-9]\d*)$/.test(locator.sutta_ref))throw Error('Invalid citation: outside the fifth Mahāniddesa chapter.');
  if(meta.reader==='mnd-4'&&!/^mnd4\.[1-8]#s(?:0[1-9]|[1-9]\d*)$/.test(locator.sutta_ref))throw Error('Invalid citation: outside the fourth Mahāniddesa chapter.');
  if(meta.reader==='mnd-3'&&!/^mnd3\.[1-8]#s(?:0[1-9]|[1-9]\d*)$/.test(locator.sutta_ref))throw Error('Invalid citation: outside the third Mahāniddesa chapter.');
  if(meta.reader==='mnd-2'&&!/^mnd2\.[1-8]#s(?:0[1-9]|[1-9]\d*)$/.test(locator.sutta_ref))throw Error('Invalid citation: outside the second Mahāniddesa chapter.');
  if(meta.reader==='mnd'&&!/^mnd1\.[1-6]#s(?:0[1-9]|[1-9]\d*)$/.test(locator.sutta_ref))throw Error('Invalid citation: outside the Mahāniddesa chapter.');
  if(meta.reader==='snp'&&(book!=='snp'||meta.file!=='kn-snp'||!/^snp1\.(?:[1-9]|1[012])#s(?:0[1-9]|[1-9]\d{1,2})$/.test(locator.sutta_ref)))
    throw Error('Invalid Uragavagga citation.');
  if(meta.reader==='snp-2'&&!/^snp2\.(?:[1-9]|1[0-4])#s(?:0[1-9]|[1-9]\d{1,2})$/.test(locator.sutta_ref))throw Error('Invalid Cūḷavagga citation.');
  if(meta.reader==='snp-3'&&(!/^snp3\.(?:[1-9]|1[0-2])#s(?:0[1-9]|[1-9]\d{1,2})$/.test(locator.sutta_ref)||locator.record?.source_entries!==undefined||locator.record?.bjt_anchor_end!==undefined))throw Error('Invalid Mahāvagga citation.');
  if(meta.reader==='snp-4'&&(!/^snp4\.(?:[1-9]|1[0-6])#s(?:0[1-9]|[1-9]\d{1,2})$/.test(locator.sutta_ref)||locator.record?.source_entries!==undefined||locator.record?.bjt_anchor_end!==undefined))throw Error('Invalid Aṭṭhakavagga citation.');
  return {...loc,n,book,books,meta,sutta_ref:locator.sutta_ref,bjt_anchor:locator.bjt_anchor,record:locator.record};
}
export function resolveRangeReceipt(source,locator){
  const {record,bjt_anchor,sutta_ref,meta}=locator, entries=record?.source_entries;
  if(!entries||!['pali','sinhala'].every(lang=>Array.isArray(entries[lang])&&entries[lang].length>0&&entries[lang].length<=512))
    throw Error('Missing precise bilingual receipt range.');
  if(record.bjt_anchor&&record.bjt_anchor!==bjt_anchor)throw Error('The receipt range does not start at its verified anchor.');
  const readRows=(coords,lang)=>{
    let previous=null;
    return coords.map(({page_idx:page,entry_idx:entry}={})=>{
      if(!Number.isSafeInteger(page)||page<0||page>=source.pages.length||!Number.isSafeInteger(entry)||entry<0||
        (previous&&(page<previous.page||(page===previous.page&&entry<=previous.entry))))throw Error('Invalid or repeated receipt coordinates.');
      previous={page,entry};
      const row=source.pages[page]?.[lang]?.entries?.[entry];
      if(!row||typeof row.text!=='string'||!row.text.trim())throw Error('Receipt range includes an empty or missing source row.');
      return row.text;
    }).join('\n');
  };
  const coordinateAnchor=({page_idx,entry_idx}={})=>meta.file+'/'+page_idx+'-'+entry_idx;
  const pali=readRows(entries.pali,'pali'),sinhala=readRows(entries.sinhala,'sinh');
  const ends=[...entries.pali,...entries.sinhala].sort((a,b)=>a.page_idx-b.page_idx||a.entry_idx-b.entry_idx);
  if(coordinateAnchor(ends[0])!==bjt_anchor||typeof record.bjt_anchor_end!=='string'||
    coordinateAnchor(ends.at(-1))!==record.bjt_anchor_end)throw Error('Receipt endpoint disagrees with its source coordinates.');
  return Object.freeze({sutta_ref,bjt_anchor,bjt_anchor_end:record.bjt_anchor_end,pali,sinhala});

}

// Download only on an explicit receipt open. Keep verified bytes in IndexedDB
// under the configured SHA-256, and rehash before each persistent-cache use.
export function createInlineReceiptLoader({
  fetchSource=(url,options)=>globalThis.fetch(url,options),
  digest=bytes=>globalThis.crypto?.subtle?.digest('SHA-256',bytes),
  timeoutMs=12000,
  storage=null,
  parsedCacheLimit=4,parsedSourceBytes=12*1024*1024,
}={}) {
  const parsed=createParsedSourceCache({limit:parsedCacheLimit,maxSourceBytes:parsedSourceBytes});
  const check=async(bytes,meta)=>{
    if(!(bytes instanceof ArrayBuffer)||bytes.byteLength>meta.max||bytes.byteLength===0)throw Error('Source size check failed. No quotation shown.');
    const sum=await digest(bytes);
    if(!sum||lowerHex(sum)!==meta.hash)throw Error('Source integrity check failed. No quotation shown.');
    const book=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
    if(book?.filename!==meta.file||!Array.isArray(book.pages)||book.pages.length!==meta.pages)throw Error('Unexpected source structure. No quotation shown.');
    return {book,sourceBytes:bytes.byteLength};
  };
  async function getVerifiedSource(meta) {
    let cached;
    try{cached=await storage?.get(meta.hash);}catch{}
    if(cached)try{return await check(cached,meta);}catch{try{await storage?.delete(meta.hash);}catch{}}
    const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),timeoutMs);
    try{
      let response;
      try{response=await fetchSource(meta.url,{method:'GET',mode:'cors',credentials:'omit',redirect:'error',
        cache:'no-store',referrerPolicy:'no-referrer',signal:ctrl.signal});}
      catch{throw Error(ctrl.signal.aborted?'Source request timed out. Try again or open the original verse link.':'Source request was blocked or unavailable. Open the original verse link.');}
      if(!response.ok)throw Error('Source server is unavailable. Open the original verse link.');
      if(Number(response.headers?.get('content-length'))>meta.max)throw Error('Source size check failed. No quotation shown.');
      const bytes=await response.arrayBuffer(),checked=await check(bytes,meta);
      try{await storage?.put(meta.hash,bytes);}catch{}
      return checked;
    }finally{clearTimeout(timer);}
  }
  return async function loadInlineReceipt(locator) {
    const target=parseLocator(locator),meta=target.meta,key=JSON.stringify([meta.hash,meta.reader,meta.file,meta.pages,meta.max,meta.url]);
    const {book,map}=await parsed.get(key,()=>getVerifiedSource(meta).then(async ({book,sourceBytes})=>({sourceBytes,value:{book,map:parayanaBatchReaders.includes(meta.reader)?await buildNcParayanaBatchMap(book,meta.reader):meta.reader==='nc-5'?await buildNcDhotakaMap(book):meta.reader==='nc-4'?await buildNcMettaguMap(book):meta.reader==='nc-3'?await buildNcPunnakaMap(book):meta.reader==='nc-2'?await buildNcTissametteyyaMap(book):meta.reader==='nc-1'?await buildNcAjitaMap(book):meta.reader==='nc'?await buildNcMap(book):meta.reader==='mnd-16'?await buildMndSariputtaMap(book):meta.reader==='mnd-15'?await buildMndAttadandaMap(book):meta.reader==='mnd-14'?await buildMndTuvatakaMap(book):meta.reader==='mnd-13'?await buildMndMahaviyuhaMap(book):meta.reader==='mnd-12'?await buildMndCulaviyuhaMap(book):meta.reader==='mnd-11'?await buildMndKalahavivadaMap(book):meta.reader==='mnd-10'?await buildMndPurabhedaMap(book):meta.reader==='mnd-9'?await buildMndMagandiyaMap(book):meta.reader==='mnd-8'?buildMndPasuraMap(book):meta.reader==='mnd-7'?buildMndTissametteyyaMap(book):meta.reader==='mnd-6'?buildMndJaraMap(book):meta.reader==='mnd-5'?buildMndParamaMap(book):meta.reader==='mnd-4'?buildMndSuddhaMap(book):meta.reader==='mnd-3'?buildMndDutthaMap(book):meta.reader==='mnd-2'?buildMndGuhaMap(book):meta.reader==='mnd'?buildMndKamaMap(book):meta.reader==='jat-22-10'?buildJatakaMahaVessantaraMap(book):meta.reader==='jat-22-9'?buildJatakaMahaUmmaggaMap(book):meta.reader==='jat-22-8'?buildJatakaMahaVidhuraMap(book):meta.reader==='jat-22-7'?buildJatakaMahaMahanaradaMap(book):meta.reader==='jat-22-6'?buildJatakaMahaBhuridattaMap(book):meta.reader==='jat-22-5'?buildJatakaMahaKhandahalaMap(book):meta.reader==='jat-22-4'?buildJatakaMahaNimiMap(book):meta.reader==='jat-22-3'?buildJatakaMahaSamaMap(book):meta.reader==='jat-22-2'?buildJatakaMahaMahajanakaMap(book):meta.reader==='jat-22'?buildJatakaMahaTemiyaMap(book):meta.reader==='jat-21-closing'?buildJatakaAsitiClosingMap(book):meta.reader==='jat-21'?buildJatakaAsitiOpeningMap(book):meta.reader==='jat-20'?buildJatakaSattatiMap(book):meta.reader==='jat-19'?buildJatakaSatthiMap(book):meta.reader==='jat-18'?buildJatakaPannasaMap(book):meta.reader==='jat-17'?buildJatakaCattalisaMap(book):meta.reader==='jat-16'?buildJatakaTimsatiMap(book):meta.reader==='jat-15'?buildJatakaVisatiMap(book):meta.reader==='jat-14'?buildJatakaPakinnakaMap(book):meta.reader==='jat-13'?buildJatakaTerasaMap(book):meta.reader==='jat-12'?buildJatakaDvadasaMap(book):meta.reader==='jat-11'?buildJatakaEkadasaMap(book):meta.reader==='jat-10'?buildJatakaDasaMap(book):meta.reader==='jat-9'?buildJatakaNavaMap(book):meta.reader==='jat-8'?buildJatakaAtthaMap(book):meta.reader==='jat-7'?buildJatakaSattaMap(book):meta.reader==='jat-6'?buildJatakaChakkaMap(book):meta.reader==='jat-5'?buildJatakaPancaMap(book):meta.reader==='jat-4'?buildJatakaCatukkaMap(book):meta.reader==='jat-3'?buildJatakaTikaMap(book):meta.reader==='jat-2'?buildJatakaDukaMap(book):meta.reader==='jat'?buildJatakaMap(book):meta.reader==='cp'?buildCariyapitakaMap(book):meta.reader==='bv-closing'?buildBvClosingMap(book):meta.reader==='bv-22-24'?buildBvTwentyTwoToTwentyFourMap(book):meta.reader==='bv-19-21'?buildBvNineteenToTwentyOneMap(book):meta.reader==='bv-16-18'?buildBvSixteenToEighteenMap(book):meta.reader==='bv-13-15'?buildBvThirteenToFifteenMap(book):meta.reader==='bv-10-12'?buildBvTenToTwelveMap(book):meta.reader==='bv-7-9'?buildBvSevenToNineMap(book):meta.reader==='bv-4-6'?buildBvFourToSixMap(book):meta.reader==='bv-1-3'?buildBvFirstThreeMap(book):meta.reader==='bv'?buildBvOpeningMap(book):meta.reader==='pv-4'?buildPvMahaMap(book):meta.reader==='pv-3'?buildPvCulaMap(book):meta.reader==='pv-2'?buildPvUbbariMap(book):meta.reader==='pv'?buildPvUragaMap(book):meta.reader==='vv-7'?buildVvSunikkhittaMap(book):meta.reader==='vv-6'?buildVvPayasiMap(book):meta.reader==='vv-5'?buildVvMaharathaMap(book):meta.reader==='vv-4'?buildVvManjettakaMap(book):meta.reader==='vv-3'?buildVvParicchattakaMap(book):meta.reader==='vv-2'?buildVvCittalataMap(book):meta.reader==='vv'?buildVvOpeningMap(book):meta.reader==='thig-8-11'?buildThigEightElevenMap(book):meta.reader==='thig-7'?buildThigSevenMap(book):meta.reader==='thig-6'?buildThigSixMap(book):meta.reader==='thig-5'?buildThigFiveMap(book):meta.reader==='thig-3-4'?buildThigThreeFourMap(book):meta.reader==='thig'?buildThigOpeningMap(book):meta.reader==='ud'?buildUdLocatorMap(book):meta.reader==='iti'?buildItiLocatorMap(book):meta.reader==='snp'?buildSnpLocatorMap(book):meta.reader==='snp-2'?buildCulaLocatorMap(book):meta.reader==='snp-3'?buildMahaLocatorMap(book):meta.reader==='snp-4'?buildAtthaLocatorMap(book):meta.reader==='snp-5'?buildParaLocatorMap(book):meta.reader==='khp'?buildKhpLocatorMap(book):meta.reader==='thag'?buildThagLocatorMap(book):meta.reader==='thag-2'?buildDukaLocatorMap(book):/^thag-(11|12|13|14|16|20|30|40|50|60|70)$/.test(meta.reader)?buildThagMiddleLocatorMap(book,Number(meta.reader.slice(5))):meta.reader==='thag-10'?buildThagTenLocatorMap(book):meta.reader==='thag-9'?buildThagNineLocatorMap(book):meta.reader==='thag-8'?buildThagEightLocatorMap(book):meta.reader==='thag-7'?buildSattaLocatorMap(book):meta.reader==='thag-6'?buildChakkaLocatorMap(book):meta.reader==='thag-5'?buildPancaLocatorMap(book):meta.reader==='thag-4'?buildCatuLocatorMap(book):meta.reader==='thag-3'?buildTikaLocatorMap(book):null}})));
    if(['nc-6','nc-7','nc-8','nc-9','nc-10','nc-11','nc-12','nc-13','nc-16','nc-15','nc-14','nc-2','nc-1','nc','mnd-16','mnd-15','mnd-14','mnd-13','mnd-12','mnd-11','mnd-10','mnd-9','mnd-8','mnd-7','mnd-6','mnd-5','mnd-4','mnd-3','mnd-2','mnd','jat-22-10','jat-22-9','jat-22-8','jat-22-7','jat-22-6','jat-22-5','jat-22-4','jat-22-3','jat-22-2','jat-22','jat-21-closing','jat-21','jat-20','jat-19','jat-18','jat-17','jat-16','jat-15','jat-14','jat-13','jat-12','jat-11','jat-10','jat-9','jat-8','jat-7','jat-6','jat-5','jat-4','jat-3','jat-2','jat','cp','bv-closing','bv-22-24','bv-19-21','bv-16-18','bv-13-15','bv-10-12','bv-7-9','bv-4-6','bv-1-3','bv','pv','pv-2','pv-3','pv-4','vv','vv-2','vv-3','vv-4','vv-5','vv-6','vv-7','snp-2','snp-5','khp','thag','thag-2','thag-3','thag-4','thag-5','thag-6','thag-7','thag-8','thag-9','thag-10','thag-11','thag-12','thag-13','thag-14','thag-16','thag-20','thag-30','thag-40','thag-50','thag-60','thag-70','thig','thig-3-4','thig-5','thig-6','thig-7','thig-8-11'].includes(meta.reader)){
      const pair=map.get(target.sutta_ref), actual=target.record?.source_entries;
      const same=(a,b)=>['pali','sinhala'].every(l=>Array.isArray(a?.[l])&&a[l].length===b[l].length&&
        a[l].every((coord,i)=>coord?.page_idx===b[l][i].page_idx&&coord?.entry_idx===b[l][i].entry_idx));
      if(!pair||pair.bjt_anchor!==target.bjt_anchor||pair.bjt_anchor_end!==target.record?.bjt_anchor_end||
        (pair.source_entries?!same(actual,pair.source_entries):actual!==undefined))
        throw Error('The source row does not match this pinned passage.');
      const {source_entries,...result}=pair;return Object.freeze(result);
    }
    if(target.record?.source_entries||['range','nikaya'].includes(meta.reader)){
      const firstPali=target.record?.source_entries?.pali?.[0];
      const paliAnchor=firstPali?meta.file+'/'+firstPali.page_idx+'-'+firstPali.entry_idx:target.bjt_anchor;
      if(map&&map.get(target.sutta_ref)?.bjt_anchor!==paliAnchor)throw Error('The source row does not match this sutta passage.');
      if(meta.reader==='dhp')getPair(book,{...target,page:firstPali?.page_idx??target.page,entry:firstPali?.entry_idx??target.entry});
      return resolveRangeReceipt(book,target);
    }
    if(map){const pair=map.get(target.sutta_ref);if(pair?.bjt_anchor!==target.bjt_anchor)throw Error('The source row does not match this sutta passage.');return Object.freeze(pair);}
    return getPair(book,target);
  };
}

export const loadInlineReceipt=createInlineReceiptLoader({storage:indexedSourceCache()});
