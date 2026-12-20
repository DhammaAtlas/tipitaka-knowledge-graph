// Load one exact bilingual receipt from Path Nirvana's pinned, public source.
// No receipt text is bundled in this module or saved in persistent storage.
export const BJT_SOURCE_COMMIT = '0e53332d94648a5a9a57c2cf54fa3dfd22556486';
export const BJT_SOURCE_URL = 'https://raw.githubusercontent.com/pathnirvana/tipitaka.lk/'+BJT_SOURCE_COMMIT+'/public/static/text/kn-dhp.json';
export const BJT_SOURCE_SHA256 = '15e297bf4fc14a4cba32cb330acd55caaa2844b1f6520162a9a352cc34ff97b2';
const MAX_BYTES = 1_000_000;

function parseLocator(locator) {
  const {sutta_ref, bjt_anchor} = locator ?? {};
  const ref = typeof sutta_ref === 'string' && /^dhp([1-9]\d{0,2})$/.exec(sutta_ref);
  const anchor = typeof bjt_anchor === 'string' && /^kn-dhp\/(0|[1-9]\d?)-(0|[1-9]\d?)$/.exec(bjt_anchor);
  if (!ref || +ref[1] > 423 || !anchor || +anchor[1] > 51) {
    throw new Error('Invalid Dhammapada receipt locator.');
  }
  return {sutta_ref, bjt_anchor, n:+ref[1], page:+anchor[1], entry:+anchor[2]};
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
  let pending;
  async function getVerifiedSource() {
    const ctrl = new AbortController();
    const timer = setTimeout(()=>ctrl.abort(),timeoutMs);
    try {
      let response;
      try {
        response=await fetchSource(BJT_SOURCE_URL,{
          method:'GET',mode:'cors',credentials:'omit',redirect:'error',
          cache:'no-store',referrerPolicy:'no-referrer',signal:ctrl.signal,
        });
      } catch {
        throw new Error(ctrl.signal.aborted?
          'Source request timed out. Try again or open the original verse link.' :
          'Source request was blocked or unavailable. Open the original verse link.');
      }
      if (!response.ok) throw new Error('Source server is unavailable. Open the original verse link.');
      if (Number(response.headers?.get('content-length'))>MAX_BYTES) {
        throw new Error('Source size check failed. No quotation shown.');
      }
      const bytes=await response.arrayBuffer();
      if (bytes.byteLength>MAX_BYTES) throw new Error('Source size check failed. No quotation shown.');
      const checksum=await digest(bytes);
      if (!checksum || lowerHex(checksum)!==BJT_SOURCE_SHA256) {
        throw new Error('Source integrity check failed. No quotation shown.');
      }
      const book=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
      if (book?.filename!=='kn-dhp' || !Array.isArray(book.pages) || book.pages.length!==52) {
        throw new Error('Unexpected Dhammapada source structure. No quotation shown.');
      }
      return book;
    } finally {
      clearTimeout(timer);
    }
  }
  return async function loadInlineReceipt(locator) {
    const target=parseLocator(locator);
    if (!pending) {
      pending=getVerifiedSource().catch(error=>{
        pending=undefined;
        throw error;
      });
    }
    return getPair(await pending,target);
  };
}

export const loadInlineReceipt=createInlineReceiptLoader();
