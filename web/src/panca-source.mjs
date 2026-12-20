const file='kn-thag';
const anchor=([p,e])=>file+'/'+p+'-'+e;
export function buildPancaLocatorMap(book){
 if(book?.filename!==file||book.pages?.length!==81)throw Error('Unexpected shared Theragāthā source.');
 for(const [p,n] of [[51,5],[58,6]])for(const lane of ['pali','sinh']){
  const h=book.pages[p]?.[lane]?.entries?.[0];
  if(h?.type!=='heading'||h.level!==3||!h.text.startsWith(n+'. '))throw Error('Unexpected Pañcakanipāta boundary.');
 }
 const rows=book.pages.slice(51,58).flatMap(({pali,sinh},i)=>{
  if(!Array.isArray(pali?.entries)||!Array.isArray(sinh?.entries)||pali.entries.length!==sinh.entries.length)
   throw Error('Unaligned Pañcakanipāta lanes.');
  return pali.entries.map((a,e)=>[[51+i,e],a,sinh.entries[e]]);
 });
 const map=new Map();let n=0;
 for(const [i,[,a,b]] of rows.entries()){
  const m=/^5\. 1\. ([1-9]\d*)\.$/.exec(a.text);if(!m)continue;
  if(+m[1]!==++n||a.type!=='centered'||b.type!=='centered'||a.level!==1||b.level!==1||a.text!==b.text)
   throw Error('Unexpected Pañcakanipāta ordinal.');
  const passages=rows.slice(i+1,i+7),head=rows[i+7];
  if(!head?.slice(1).every(h=>h.type==='heading'&&h.level===1&&h.text.trim()))
   throw Error('Unexpected Pañcakanipāta title.');
  for(const [j,[pos,p,s]] of passages.entries()){
   const v=315+(n-1)*5+j;
   if(j<5?(p.type!=='gatha'||s.type!=='paragraph'||!p.text.startsWith(v+'. ')||!s.text.startsWith(v+(v===370?' ':'. '))):
    (p.type!==(n===3&&anchor(pos)==='kn-thag/52-6'?'gatha':'paragraph')||s.type!=='paragraph'||!p.text.startsWith('ඉත්ථං සුදං')||!s.text.trim()))
    throw Error('Unexpected Pañcakanipāta receipt.');
   const sutta_ref='thag5.'+n+'#s0'+(j+1);
   map.set(sutta_ref,{sutta_ref,bjt_anchor:anchor(pos),pali:p.text,sinhala:s.text});
  }
 }
 if(n!==12||map.size!==72)throw Error('Incomplete Pañcakanipāta coverage.');
 return map;
}
