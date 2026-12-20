const file='kn-thag';
const marker=/^1\. ([1-9]\d*)\. ([1-9]\d*)\.$/;
const anchor=([page,entry])=>file+'/'+page+'-'+entry;
const coord=([page_idx,entry_idx])=>({page_idx,entry_idx});

export function buildThagLocatorMap(source){
 if(source?.filename!==file||source.pages?.length!==81||
   source.pages[25]?.pali?.entries?.[0]?.text?.slice(0,3)!=='2. '||
   source.pages[25]?.sinh?.entries?.[0]?.text?.slice(0,3)!=='2. ')
   throw Error('Unexpected Theragāthā source or section boundary.');
 const table=source.pages.slice(0,25).flatMap(({pali,sinh},p)=>{
  if(!Array.isArray(pali?.entries)||!Array.isArray(sinh?.entries)||pali.entries.length!==sinh.entries.length)
   throw Error('Unexpected Theragāthā lane lengths.');
  return pali.entries.map((pa,e)=>[[p,e],pa,sinh.entries[e]]);
 });
 const out=new Map();
 let n=0;
 for(const [i,[,pa,si]] of table.entries()){
  const m=marker.exec(pa.text);
  if(!m)continue;
  n++;
  if(+m[1]!==Math.ceil(n/10)||+m[2]!==((n-1)%10)+1||pa.type!=='centered'||si.type!=='centered'||pa.level!==1||si.level!==1||si.text!==pa.text)
   throw Error('Theragāthā native section marker does not match.');
  const [v,vp,vs]=table[i+1];
  const extra=Number(n===1);
  const [apos,ap,as]=table[i+2+extra];
  const [,hp,hs]=table[i+3+extra];
  if(vp.type!=='gatha'||vs.type!=='paragraph'||![vp,vs].every(r=>r.text.startsWith(n+'. '))||
    ap.type!=='paragraph'||as.type!=='paragraph'||!ap.text.startsWith('ඉත්ථං සුදං')||!as.text.startsWith('මෙසේ')||
    hp.type!=='heading'||hs.type!=='heading'||hp.level!==1||hs.level!==1||!hp.text.trim()||!hs.text.trim())
   throw Error('Theragāthā verse, attribution or name does not match.');
  const sid='thag1.'+n, sutta_ref=sid+'#s01';
  const pair={sutta_ref,bjt_anchor:anchor(v),pali:vp.text,sinhala:vs.text};
  if(extra){
   const [alt,empty,rendering]=table[i+2];
   if(anchor(v)!=='kn-thag/0-10'||anchor(alt)!=='kn-thag/0-11'||empty.type!=='paragraph'||empty.text!==''||
     rendering.type!=='paragraph'||!rendering.text.startsWith('නොහොත් '))
     throw Error('Theragāthā alternative translation does not match.');
   pair.sinhala+='\n'+rendering.text;
   pair.source_entries={pali:[coord(v)],sinhala:[coord(v),coord(alt)]};
   pair.bjt_anchor_end=anchor(alt);
  }
  out.set(sutta_ref,pair);
  out.set(sid+'#s02',{sutta_ref:sid+'#s02',bjt_anchor:anchor(apos),pali:ap.text,sinhala:as.text});
 }
 if(n!==120)throw Error('Unexpected Ekakanipāta coverage.');
 return out;
}
