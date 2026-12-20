const file='kn-thag';
const anchor=([p,e])=>file+'/'+p+'-'+e;
export function buildChakkaLocatorMap(book){
 if(book?.filename!==file||book.pages?.length!==81)throw Error('Unexpected shared Theragāthā source.');
 for(const [p,n] of [[58,6],[66,7]])for(const lane of ['pali','sinh']){
  const h=book.pages[p]?.[lane]?.entries?.[0];
  if(h?.type!=='heading'||h.level!==3||!h.text.startsWith(n+'. '))throw Error('Unexpected Chakkanipāta boundary.');
 }
 const rows=book.pages.slice(58,66).flatMap(({pali,sinh},i)=>{
  if(!Array.isArray(pali?.entries)||!Array.isArray(sinh?.entries)||pali.entries.length!==sinh.entries.length)
   throw Error('Unaligned Chakkanipāta lanes.');
  return pali.entries.map((a,e)=>[[58+i,e],a,sinh.entries[e]]);
 });
 const map=new Map();let n=0;
 for(const [i,[,a,b]] of rows.entries()){
  const m=/^6\. 1\. ([1-9]\d*)\.$/.exec(a.text);if(!m)continue;
  if(+m[1]!==++n||a.type!=='centered'||b.type!=='centered'||a.level!==1||b.level!==1||a.text!==b.text)
   throw Error('Unexpected Chakkanipāta ordinal.');
  const passages=rows.slice(i+1,i+8),head=rows[i+8];
  if(!head?.slice(1).every(h=>h.type==='heading'&&h.level===1&&h.text.trim()))
   throw Error('Unexpected Chakkanipāta title.');
  for(const [j,[pos,p,s]] of passages.entries()){
   const v=375+(n-1)*6+j;
   if(j<6?(p.type!=='gatha'||s.type!=='paragraph'||![p,s].every(row=>row.text.startsWith(v+'. '))):
    (p.type!=='paragraph'||s.type!=='paragraph'||!p.text.startsWith('ඉත්ථං සුදං')||!s.text.trim()))
    throw Error('Unexpected Chakkanipāta receipt.');
   const sutta_ref='thag6.'+n+'#s0'+(j+1);
   map.set(sutta_ref,{sutta_ref,bjt_anchor:anchor(pos),pali:p.text,sinhala:s.text});
  }
 }
 if(n!==14||map.size!==98)throw Error('Incomplete Chakkanipāta coverage.');
 return map;
}
