// Load one exact bilingual receipt from Path Nirvana's pinned, public source.
// No receipt text is bundled in this module or saved in persistent storage.
export const BJT_SOURCE_COMMIT = '0e53332d94648a5a9a57c2cf54fa3dfd22556486';
export const BJT_SOURCE_URL = 'https://raw.githubusercontent.com/pathnirvana/tipitaka.lk/'+BJT_SOURCE_COMMIT+'/public/static/text/kn-dhp.json';
export const BJT_SOURCE_SHA256 = '15e297bf4fc14a4cba32cb330acd55caaa2844b1f6520162a9a352cc34ff97b2';
export const UD_SOURCE_URL='https://raw.githubusercontent.com/pathnirvana/tipitaka.lk/'+BJT_SOURCE_COMMIT+'/public/static/text/kn-ud.json';
export const UD_SOURCE_SHA256='1e08bfc811ad49575241c1b65e3b5a3638b7149f0666281c8c427a22d972edd6';
export const ITI_SOURCE_URL='https://raw.githubusercontent.com/pathnirvana/tipitaka.lk/'+BJT_SOURCE_COMMIT+'/public/static/text/kn-iti.json';
export const ITI_SOURCE_SHA256='cc9859a0074f2b6c5ec7e8308eb8e24bdaf269091a8c02eb3876bbbd6448a8b6';
const BOOKS = {
  'kn-dhp':{url:BJT_SOURCE_URL,hash:BJT_SOURCE_SHA256,pages:52,max:1_000_000},
  'kn-ud':{url:UD_SOURCE_URL,hash:UD_SOURCE_SHA256,pages:94,max:1_300_000},
  'kn-iti':{url:ITI_SOURCE_URL,hash:ITI_SOURCE_SHA256,pages:84,max:1_100_000},
};

function parseLocator(locator) {
  const {sutta_ref, bjt_anchor} = locator ?? {};
  const ref = typeof sutta_ref === 'string' && /^dhp([1-9]\d{0,2})$/.exec(sutta_ref);
  const ud = typeof sutta_ref === 'string' && /^ud[1-8]\.(?:[1-9]|10)#s(?:0[1-9]|[1-9]\d{1,2})$/.test(sutta_ref);
  const iti = typeof sutta_ref==='string' && /^iti(?:[1-9]|[1-9][0-9]|10[0-9]|11[0-2])#s(?:0[1-9]|[1-9][0-9]{1,2})$/.test(sutta_ref);
  const anchor = typeof bjt_anchor === 'string' && /^(kn-dhp|kn-ud|kn-iti)\/(0|[1-9]\d?)-(0|[1-9]\d{0,2})$/.exec(bjt_anchor);
  if (!anchor || +anchor[2]>=BOOKS[anchor[1]].pages ||
      !((ref&&+ref[1]<=423&&anchor[1]==='kn-dhp')||(ud&&anchor[1]==='kn-ud')||(iti&&anchor[1]==='kn-iti'))) {
    throw new Error('Invalid citation receipt locator.');
  }
  return {sutta_ref, bjt_anchor, file:anchor[1],n:ref?+ref[1]:null,page:+anchor[2],entry:+anchor[3]};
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

// Constructing the default loader does not make a request. Injectable fetch and
// digest keep network and failure-path tests independent from browser services.
export function createInlineReceiptLoader({
  fetchSource=(url,options)=>globalThis.fetch(url,options),
  digest=bytes=>globalThis.crypto?.subtle?.digest('SHA-256',bytes),
  timeoutMs=12000,
}={}) {
  const pending=new Map();
  async function getVerifiedSource(file) {
    const meta=BOOKS[file];
    const ctrl = new AbortController();
    const timer = setTimeout(()=>ctrl.abort(),timeoutMs);
    try {
      let response;
      try {
        response=await fetchSource(meta.url,{
          method:'GET',mode:'cors',credentials:'omit',redirect:'error',
          cache:'no-store',referrerPolicy:'no-referrer',signal:ctrl.signal,
        });
      } catch {
        throw new Error(ctrl.signal.aborted?
          'Source request timed out. Try again or open the original verse link.' :
          'Source request was blocked or unavailable. Open the original verse link.');
      }
      if (!response.ok) throw new Error('Source server is unavailable. Open the original verse link.');
      if (Number(response.headers?.get('content-length'))>meta.max) {
        throw new Error('Source size check failed. No quotation shown.');
      }
      const bytes=await response.arrayBuffer();
      if (bytes.byteLength>meta.max) throw new Error('Source size check failed. No quotation shown.');
      const checksum=await digest(bytes);
      if (!checksum || lowerHex(checksum)!==meta.hash) {
        throw new Error('Source integrity check failed. No quotation shown.');
      }
      const book=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
      if (book?.filename!==file || !Array.isArray(book.pages) || book.pages.length!==meta.pages) {
        throw new Error('Unexpected source structure. No quotation shown.');
      }
      return file==='kn-ud'?buildUdLocatorMap(book):file==='kn-iti'?buildItiLocatorMap(book):book;
    } finally {
      clearTimeout(timer);
    }
  }
  return async function loadInlineReceipt(locator) {
    const target=parseLocator(locator);
    if(!pending.has(target.file))pending.set(target.file,getVerifiedSource(target.file).catch(error=>{pending.delete(target.file);throw error;}));
    const source=await pending.get(target.file);
    if(target.file!=='kn-dhp'){
      const pair=source.get(target.sutta_ref);
      if(pair?.bjt_anchor!==target.bjt_anchor)throw Error('The source row does not match this sutta passage.');
      return Object.freeze(pair);
    }
    return getPair(source,target);
  };
}

export const loadInlineReceipt=createInlineReceiptLoader();
