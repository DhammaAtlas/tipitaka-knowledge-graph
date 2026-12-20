// Independently replay authenticated Mahāvagga native row membership.
// A valid digest alone is not permission to pair an arbitrary receipt ref with a row.
const file='kn-snp-3';
const marker=/^\s*(\d+)\.\s*(\d+)\.\s*$/;
const digits=/^(\d+)\.\s/;
const dividers=new Map([
 ['48-2',['centered','centered','වත්ථුගාථා','ගාථා']],
 ['59-6',['unindented','unindented','ද්දාන','උද්දාන']],
 ['59-7',['gatha','paragraph','','']],
 ['59-8',['centered','centered','මහාවග්ගො','තුන්වැනි']],
 ['59-9',['unindented','unindented','ද්දාන','උද්දාන']],
 ['59-10',['gatha','paragraph','','']],
]);
const fail=where=>{throw Error('Invalid pinned Mahāvagga source at '+where+'.');};
export function buildMahaLocatorMap(book){
 if(book?.filename!==file||book?.pages?.length!==60)fail('file');
 const pairs=new Map();let chapter=false,pending=null,current=null,closed=0,suttas=0,verse=406,prose=0,summaries=0;
 for(const [p,body] of book.pages.entries()){
  const pali=body?.pali?.entries, sinhala=body?.sinh?.entries;
  if(!Array.isArray(pali)||!Array.isArray(sinhala)||pali.length!==sinhala.length)fail(p);
  for(const [e,L] of pali.entries()){
   const R=sinhala[e],pa=L?.text,si=R?.text,pos=p+'-'+e;
   if(typeof pa!=='string'||typeof si!=='string'||!pa.trim()||!si.trim())fail(pos);
   if(dividers.has(pos)){
    const [a,b,x,y]=dividers.get(pos);
    if(L.type!==a||R.type!==b||!pa.includes(x)||!si.includes(y)||
      (p===48&&current?.ref!=='snp3.11')||(p===59&&(current||pending||closed!==12)))fail(pos);
    if(a==='gatha'){if(digits.test(pa)||digits.test(si))fail(pos);summaries++;}
    continue;
   }
   if(L.type==='heading'&&L.level===3){
    if(chapter||pos!=='0-0'||R.type!==L.type||R.level!==3||!pa.startsWith('3. ')||!si.startsWith('3. '))fail(pos);
    chapter=true;continue;
   }
   const m=L.type==='centered'&&L.level===1&&marker.exec(pa);
   if(m){
    const peer=marker.exec(si);
    if(!chapter||pending||current||!peer||m[1]!=='3'||m[1]!==peer[1]||m[2]!==peer[2]||+m[2]!==suttas+1||R.type!=='centered'||R.level!==1)fail(pos);
    pending=+m[2];continue;
   }
   if(L.type==='heading'&&L.level===1){
    if(!pending||current||R.type!==L.type||R.level!==1)fail(pos);
    current={ref:'snp3.'+pending,n:0};pending=null;suttas++;continue;
   }
   if(L.type==='centered'&&pa.includes('නිට්ඨිත')){
    if(!current?.n||R.type!==L.type||!si.includes('නිමි'))fail(pos);
    current=null;closed++;continue;
   }
   if(!current||!['gatha','paragraph'].includes(L.type)||R.type!=='paragraph')fail(pos);
   if(L.type==='gatha'){
    const a=digits.exec(pa),b=pos==='1-1'?/^(417)\./.exec(si):digits.exec(si);
    if(!a||!b||+a[1]!==++verse||+b[1]!==verse)fail(pos);
   }else{if(digits.test(pa)||digits.test(si))fail(pos);prose++;}
   const ref=current.ref+'#s'+String(++current.n).padStart(2,'0');
   if(pairs.has(ref))fail(pos);
   pairs.set(ref,Object.freeze({sutta_ref:ref,bjt_anchor:file+'/'+pos,pali:pa,sinhala:si}));
  }
 }
 if(!chapter||current||pending||suttas!==12||closed!==12||verse!==769||prose!==96||summaries!==2||pairs.size!==459)fail('coverage');
 return pairs;
}
