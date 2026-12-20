const file='kn-thag';
const anchor=([p,e])=>file+'/'+p+'-'+e;
export function buildThagNineLocatorMap(book){
 if(book?.filename!==file||book.pages?.length!==81)throw Error('Unexpected shared Theragāthā source.');
 for(const [p,n] of [[73,9],[75,10]])for(const lane of ['pali','sinh']){
  const h=book.pages[p]?.[lane]?.entries?.[0];
  if(h?.type!=='heading'||h.level!==3||!h.text.startsWith(n+'. '))throw Error('Unexpected Navakanipāta boundary.');
 }
 const rows=book.pages.slice(73,75).flatMap(({pali,sinh},i)=>{
  if(!Array.isArray(pali?.entries)||!Array.isArray(sinh?.entries)||pali.entries.length!==sinh.entries.length)
   throw Error('Unaligned Navakanipāta lanes.');
  return pali.entries.map((a,e)=>[[73+i,e],a,sinh.entries[e]]);
 });
 const map=new Map();let n=0;
 for(const [i,[,a,b]] of rows.entries()){
  const m=/^9\. 1\. ([1-9]\d*)\.$/.exec(a.text);if(!m)continue;
  if(+m[1]!==++n||a.type!=='centered'||b.type!=='centered'||a.level!==1||b.level!==1||a.text!==b.text)
   throw Error('Unexpected Navakanipāta ordinal.');
  const passages=rows.slice(i+1,i+11),head=rows[i+11];
  if(!head?.slice(1).every(h=>h.type==='heading'&&h.level===1&&h.text.trim()))
   throw Error('Unexpected Navakanipāta title.');
  for(const [j,[pos,p,s]] of passages.entries()){
   const v=518+j;
   if(j<9?(p.type!=='gatha'||s.type!=='paragraph'||![p,s].every(row=>row.text.startsWith(v+'. '))):
    (p.type!=='paragraph'||s.type!=='paragraph'||!p.text.startsWith('ඉත්ථං සුදං')||!s.text.trim()))
    throw Error('Unexpected Navakanipāta receipt.');
   const sutta_ref='thag9.'+n+'#s'+String(j+1).padStart(2,'0');
   map.set(sutta_ref,{sutta_ref,bjt_anchor:anchor(pos),pali:p.text,sinhala:s.text});
  }
 }
 if(n!==1||map.size!==10)throw Error('Incomplete Navakanipāta coverage.');
 return map;
}
