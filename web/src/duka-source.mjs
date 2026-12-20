const file='kn-thag';
const anchor=([p,e])=>file+'/'+p+'-'+e;
const pos=([page_idx,entry_idx])=>({page_idx,entry_idx});
export function buildDukaLocatorMap(book){
 if(book?.filename!==file||book.pages?.length!==81)throw Error('Unexpected shared Theragāthā source.');
 for(const [p,n] of [[25,2],[40,3]])for(const lane of ['pali','sinh']){
  const h=book.pages[p]?.[lane]?.entries?.[0];
  if(h?.type!=='heading'||h.level!==3||!h.text?.startsWith(n+'. '))throw Error('Unexpected Dukanipāta boundary.');
 }
 const rows=book.pages.slice(25,40).flatMap(({pali,sinh},i)=>{
  if(!Array.isArray(pali?.entries)||!Array.isArray(sinh?.entries)||pali.entries.length!==sinh.entries.length)
   throw Error('Unaligned Dukanipāta lanes.');
  return pali.entries.map((a,e)=>[[25+i,e],a,sinh.entries[e]]);
 });
 const map=new Map();
 let n=0;
 for(const [i,[,a,b]] of rows.entries()){
  const m=/^2\. ([1-9]\d*)\. ([1-9]\d*)\.$/.exec(a.text);
  if(!m)continue;
  n++;
  if(+m[1]!==Math.ceil(n/10)||+m[2]!==((n-1)%10)+1||a.type!=='centered'||b.type!=='centered'||a.level!==1||b.level!==1||b.text!==a.text)
   throw Error('Unexpected Dukanipāta ordinal.');
  const [left,right,attr,head]=rows.slice(i+1,i+5), v1=119+2*n, v2=v1+1, sid='thag2.'+n;
  for(const [[,x,y],v] of [[left,v1],[right,v2]]){
   if(x.type!=='gatha'||y.type!=='paragraph'||!x.text.startsWith(v+'. '))throw Error('Unexpected Dukanipāta Pāli passage.');
  }
  const add=(j,p,pa,si,extra={})=>{
   const sutta_ref=sid+'#s0'+j;
   map.set(sutta_ref,{sutta_ref,bjt_anchor:anchor(p),pali:pa,sinhala:si,...extra});
  };
  const range=n===15;
  if(range){
   if(anchor(left[0])!=='kn-thag/29-1'||anchor(right[0])!=='kn-thag/29-2'||!left[2].text.startsWith('149-150. ')||right[2].text!=='')
    throw Error('Unexpected Sabbamitta range alignment.');
   add(1,left[0],left[1].text+'\n'+right[1].text,left[2].text,
       {bjt_anchor_end:anchor(right[0]),source_entries:{pali:[pos(left[0]),pos(right[0])],sinhala:[pos(left[0])]}});
  }else{
   for(const [[p,x,y],v,j] of [[left,v1,1],[right,v2,2]]){
    if(!y.text.startsWith(v+'. '))throw Error('Unexpected Dukanipāta Sinhala passage.');
    add(j,p,x.text,y.text);
   }
  }
  if(attr[1].type!=='paragraph'||attr[2].type!=='paragraph'||!attr[1].text.startsWith('ඉත්ථං සුදං')||!attr[2].text.trim()||
    !head.slice(1).every(h=>h.type==='heading'&&h.level===1&&h.text.trim()))
   throw Error('Unexpected Dukanipāta attribution or title.');
  add(range?2:3,attr[0],attr[1].text,attr[2].text);
 }
 if(n!==49||map.size!==146)throw Error('Incomplete Dukanipāta source.');
 return map;
}
