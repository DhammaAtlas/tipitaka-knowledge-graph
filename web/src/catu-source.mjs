const file='kn-thag';
const anchor=([p,e])=>file+'/'+p+'-'+e;
export function buildCatuLocatorMap(book){
 if(book?.filename!==file||book.pages?.length!==81)throw Error('Unexpected shared Theragāthā source.');
 for(const [p,n] of [[46,4],[51,5]])for(const lane of ['pali','sinh']){
  const h=book.pages[p]?.[lane]?.entries?.[0];
  if(h?.type!=='heading'||h.level!==3||!h.text.startsWith(n+'. '))throw Error('Unexpected Catukkanipāta boundary.');
 }
 const rows=book.pages.slice(46,51).flatMap(({pali,sinh},i)=>{
  if(!Array.isArray(pali?.entries)||!Array.isArray(sinh?.entries)||pali.entries.length!==sinh.entries.length)
   throw Error('Unaligned Catukkanipāta lanes.');
  return pali.entries.map((a,e)=>[[46+i,e],a,sinh.entries[e]]);
 });
 const map=new Map();let n=0;
 for(const [i,[,a,b]] of rows.entries()){
  const m=/^4\. 1\. ([1-9]\d*)\.$/.exec(a.text);if(!m)continue;
  if(+m[1]!==++n||a.type!=='centered'||b.type!=='centered'||a.level!==1||b.level!==1||a.text!==b.text)
   throw Error('Unexpected Catukkanipāta ordinal.');
  const passages=rows.slice(i+1,i+6),head=rows[i+6];
  if(!head?.slice(1).every(h=>h.type==='heading'&&h.level===1&&h.text.trim()))
   throw Error('Unexpected Catukkanipāta title.');
  let ordinal=0;
  for(const [j,[pos,p,s]] of passages.entries()){
   const v=267+(n-1)*4+j;
   if(j<4?(p.type!=='gatha'||s.type!=='paragraph'||!p.text.startsWith(v+'. ')):
    (p.type!=='paragraph'||s.type!=='paragraph'||!p.text.startsWith('ඉත්ථං සුදං')||!s.text.trim()))
    throw Error('Unexpected Catukkanipāta receipt.');
   if(v===296&&j<4)continue;
   const sutta_ref='thag4.'+n+'#s0'+(++ordinal);
   let pali=p.text;
   const extra={};
   if(v===295&&j<4){
    const [next,np,ns]=passages[j+1];
    if(anchor(pos)!=='kn-thag/48-8'||anchor(next)!=='kn-thag/48-9'||np.type!=='gatha'||!np.text.startsWith('296. ')||ns.type!=='paragraph'||ns.text!==''||!s.text.startsWith('295-296. '))
     throw Error('Unexpected Rāhula range alignment.');
    const locator=([page_idx,entry_idx])=>({page_idx,entry_idx});
    pali+='\n'+np.text;
    extra.source_entries={pali:[locator(pos),locator(next)],sinhala:[locator(pos)]};
    extra.bjt_anchor_end=anchor(next);
   }else if(j<4&&!s.text.startsWith(v+'.'+([270,289].includes(v)?'':' '))){
    throw Error('Unexpected Catukkanipāta Sinhala passage.');
   }
   map.set(sutta_ref,{sutta_ref,bjt_anchor:anchor(pos),pali,sinhala:s.text,...extra});
  }
 }
 if(n!==12||map.size!==59)throw Error('Incomplete Catukkanipāta coverage.');
 return map;
}
