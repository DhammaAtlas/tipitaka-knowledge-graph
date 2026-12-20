// Independently replay authenticated Aṭṭhakavagga native row membership.
// A valid digest alone is not permission to pair an arbitrary receipt ref with a row.
const file='kn-snp-4';
const marker=/^\s*(\d+)\.\s*(\d+)\.\s*$/;
const digits=/^(\d+)\.\s/;
const labels=new Map([["13-7", ["paragraph", "(නිර්මිත බුද්ධ:)", 10]], ["15-6", ["gatha", "පෘච්ඡා:", 11]], ["15-8", ["gatha", "විසර්‍ජන:", 11]], ["15-10", ["gatha", "පෘච්ඡා:", 11]], ["16-0", ["paragraph", "විසර්‍ජන:", 11]], ["16-2", ["paragraph", "පෘච්ඡා:", 11]], ["16-4", ["paragraph", "විසර්‍ජන:", 11]], ["16-7", ["paragraph", "පෘච්ඡා:", 11]], ["16-9", ["paragraph", "විසර්‍ජන:", 11]], ["17-0", ["paragraph", "පෘච්ඡා:", 11]], ["17-2", ["paragraph", "විසර්‍ජන:", 11]], ["17-4", ["paragraph", "පෘච්ඡා:", 11]], ["17-6", ["paragraph", "විසර්‍ජන:", 11]], ["17-8", ["paragraph", "පෘච්ඡා:", 11]], ["17-10", ["paragraph", "විසර්‍ජන:", 11]]]);
const dividers=new Map([
 ['31-8',['centered','centered','අට්ඨකවග්ගො','සතර වැනි']],
 ['31-9',['unindented','unindented','ද්දාන','උද්දාන']],
 ['31-10',['gatha','paragraph','','']],
]);
const fail=where=>{throw Error('Invalid pinned Aṭṭhakavagga source at '+where+'.');};
export function buildAtthaLocatorMap(book){
 if(book?.filename!==file||book?.pages?.length!==32)fail('file');
 const pairs=new Map();let chapter=false,pending=null,current=null,closed=0,suttas=0,verse=769,prose=0,summaries=0;
 for(const [p,body] of book.pages.entries()){
  const pali=body?.pali?.entries, sinhala=body?.sinh?.entries;
  if(!Array.isArray(pali)||!Array.isArray(sinhala)||pali.length!==sinhala.length)fail(p);
  for(const [e,L] of pali.entries()){
   const R=sinhala[e],pa=L?.text,si=R?.text,pos=p+'-'+e;
   if(labels.has(pos)){const [kind,label,unit]=labels.get(pos);if(pa!==''||si!==label||L.type!==kind||R.type!=='paragraph'||current?.ref!=='snp4.'+unit)fail(pos);continue;}
   if(typeof pa!=='string'||typeof si!=='string'||!pa.trim()||!si.trim())fail(pos);
   if(dividers.has(pos)){
    const [a,b,x,y]=dividers.get(pos);
    if(L.type!==a||R.type!==b||!pa.includes(x)||!si.includes(y)||
      current||pending||closed!==16)fail(pos);
    if(a==='gatha'){if(digits.test(pa)||digits.test(si))fail(pos);summaries++;}
    continue;
   }
   if(L.type==='heading'&&L.level===3){
    if(chapter||pos!=='0-0'||R.type!==L.type||R.level!==3||!pa.startsWith('4. ')||!si.startsWith('4. '))fail(pos);
    chapter=true;continue;
   }
   const m=L.type==='centered'&&L.level===1&&marker.exec(pa);
   if(m){
    const peer=marker.exec(si);
    if(!chapter||pending||current||!peer||m[1]!=='4'||m[1]!==peer[1]||m[2]!==peer[2]||+m[2]!==suttas+1||R.type!=='centered'||R.level!==1)fail(pos);
    pending=+m[2];continue;
   }
   if(L.type==='heading'&&L.level===1){
    if(!pending||current||R.type!==L.type||R.level!==1)fail(pos);
    current={ref:'snp4.'+pending,n:0};pending=null;suttas++;continue;
   }
   if(L.type==='centered'&&pa.includes('නිට්ඨිත')){
    if(!current?.n||R.type!==L.type||!si.includes('නිමි'))fail(pos);
    current=null;closed++;continue;
   }
   if(!current||!['gatha','paragraph'].includes(L.type)||R.type!=='paragraph')fail(pos);
   if(L.type==='gatha'){
    const a=digits.exec(pa),b=digits.exec(si);
    if(!a||!b||+a[1]!==++verse||+b[1]!==verse)fail(pos);
   }else{if(digits.test(pa)||digits.test(si))fail(pos);prose++;}
   const ref=current.ref+'#s'+String(++current.n).padStart(2,'0');
   if(pairs.has(ref))fail(pos);
   pairs.set(ref,Object.freeze({sutta_ref:ref,bjt_anchor:file+'/'+pos,pali:pa,sinhala:si}));
  }
 }
 if(!chapter||current||pending||suttas!==16||closed!==16||verse!==979||prose!==0||summaries!==1||pairs.size!==210)fail('coverage');
 return pairs;
}
