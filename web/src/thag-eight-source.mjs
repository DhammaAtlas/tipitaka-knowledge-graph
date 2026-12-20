const file='kn-thag';
const anchor=([p,e])=>file+'/'+p+'-'+e;
export function buildThagEightLocatorMap(book){
 if(book?.filename!==file||book.pages?.length!==81)throw Error('Unexpected shared Theragāthā source.');
 for(const [p,n] of [[70,8],[73,9]])for(const lane of ['pali','sinh']){
  const h=book.pages[p]?.[lane]?.entries?.[0];
  if(h?.type!=='heading'||h.level!==3||!h.text.startsWith(n+'. '))throw Error('Unexpected Aṭṭhakanipāta boundary.');
 }
 const rows=book.pages.slice(70,73).flatMap(({pali,sinh},i)=>{
  if(!Array.isArray(pali?.entries)||!Array.isArray(sinh?.entries)||pali.entries.length!==sinh.entries.length)
   throw Error('Unaligned Aṭṭhakanipāta lanes.');
  return pali.entries.map((a,e)=>[[70+i,e],a,sinh.entries[e]]);
 });
 const map=new Map();let n=0;
 for(const [i,[,a,b]] of rows.entries()){
  const m=/^8\. 1\. ([1-9]\d*)\.$/.exec(a.text);if(!m)continue;
  if(+m[1]!==++n||a.type!=='centered'||b.type!=='centered'||a.level!==1||b.level!==1||a.text!==b.text)
   throw Error('Unexpected Aṭṭhakanipāta ordinal.');
  const passages=rows.slice(i+1,i+10),head=rows[i+10];
  if(!head?.slice(1).every(h=>h.type==='heading'&&h.level===1&&h.text.trim()))
   throw Error('Unexpected Aṭṭhakanipāta title.');
  for(const [j,[pos,p,s]] of passages.entries()){
   const v=494+(n-1)*8+j;
   if(j<8?(p.type!=='gatha'||s.type!=='paragraph'||![p,s].every(row=>row.text.startsWith(v+'. '))):
    (p.type!=='paragraph'||s.type!=='paragraph'||!p.text.startsWith('ඉත්ථං සුදං')||!s.text.trim()))
    throw Error('Unexpected Aṭṭhakanipāta receipt.');
   const sutta_ref='thag8.'+n+'#s0'+(j+1);
   map.set(sutta_ref,{sutta_ref,bjt_anchor:anchor(pos),pali:p.text,sinhala:s.text});
  }
 }
 if(n!==3||map.size!==27)throw Error('Incomplete Aṭṭhakanipāta coverage.');
 return map;
}
