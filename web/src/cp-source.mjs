// Reconstruct the numbered conduct passages of the pinned BJT Cariyāpiṭaka.
// Unnumbered recitations/colophons and the unmatched Sinhala v.372 are outside this map.
const shared=new Set([21,25,128,185,262]);
const gaps=new Set([163,164,165,166,268,269,270]);
const number=/^([1-9]\d*)(?:-([1-9]\d*))?\. (\S[\s\S]*)$/u;
const file='kn-cp';
export function buildCariyapitakaMap(book){
 const fail=()=>{throw Error('Unexpected pinned Cariyāpiṭaka narrative layout.');};
 if(book?.filename!==file||book.pages?.length!==39)fail();
 const result=new Map(), seen=new Set(), ranges=new Set(), counts=[0,0,0], bound=[];
 let active=null,last=0;
 for(const [p,page] of book.pages.entries()){
  const a=page?.pali?.entries,b=page?.sinh?.entries;
  if(!Array.isArray(a)||!Array.isArray(b)||a.length!==b.length)fail();
  const g=p<14?1:p<24?2:3;
  if([0,14,24].includes(p))bound.push(page.pageNum);
  for(const [i,x] of a.entries()){
   const y=b[i],m=number.exec(x.text),s=number.exec(y.text),n=Number(m?.[1]);
   if(x.type==='heading'&&x.level===1){
    if(active||!m||!s||s[2]||y.type!=='heading'||y.level!==1||n!==++counts[g-1]||n!==Number(s[1]))fail();
    active='cp'+g+'.'+n;continue;
   }
   if(active&&x.type==='centered'&&x.level===1){
    if(y.type!=='centered'||!x.text.trim()||!y.text.trim())fail();
    active=null;continue;
   }
   if(!active)continue;
   if(m&&n===last&&shared.has(n-1)&&y.text==='')continue;
   if(x.type!=='gatha'||!m||m[2]||n<=last||n>362||gaps.has(n)||y.type!=='paragraph'||!s||n!==Number(s[1]))fail();
   const ref=active+'#s'+String(n).padStart(2,'0'), bjt_anchor=file+'/'+p+'-'+i;
   const pair={sutta_ref:ref,bjt_anchor,pali:x.text,sinhala:y.text};
   if(shared.has(n)){
    if(Number(s[2])!==n+1||a[i+1]?.type!=='gatha'||!a[i+1].text.startsWith((n+1)+'. ')||b[i+1]?.text!=='')fail();
    pair.pali+='\n'+a[i+1].text;pair.bjt_anchor_end=file+'/'+p+'-'+(i+1);
    const coord=j=>({page_idx:p,entry_idx:j});
    pair.source_entries={pali:[coord(i),coord(i+1)],sinhala:[coord(i)]};
    seen.add(n+1);ranges.add(n);last=n+1;
   }else {
    if(s[2])fail();last=n;
   }
   seen.add(n);result.set(ref,Object.freeze(pair));
  }
 }
 if(active||counts.join(',')!=='10,10,15'||bound.join(',')!=='250,278,298'||
    result.size!==350||ranges.size!==5||seen.size!==355)fail();
 return result;
}
