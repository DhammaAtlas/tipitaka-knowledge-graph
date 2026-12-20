// Replay the BJT native chapter boundaries and three printed merged rows.
// The source hash protects bytes; the replay protects ref-to-row identity.
const file='kn-snp-2';
const title=/^\s*(\d+)\.\s*(\d+)\.\s*$/;
const verseNo=/^(\d+)\.\s/;
const merges=new Map([['11-8',[301,302]],['12-2',[306,307]],['13-1',[316,317]]]);
const dividers=new Map([['16-7','centered'],['25-0','unindented']]);
const closeMatter=new Map([[6,['centered','centered','දුතිය','දෙවැනි']],[7,['unindented','unindented','උද්දාන','උද්දාන']],[8,['gatha','paragraph','රතනං','රතන']]]);
const fail=where=>{throw Error('Invalid pinned Cūḷavagga source at '+where+'.');};
export function buildCulaLocatorMap(book){
 if(book?.filename!==file||book?.pages?.length!==27)fail('file');
 const map=new Map();
 let current=null, pending=null, chapter=false, suttas=0, closed=0, verse=223, prose=0, ranges=0, summaries=0;
 for(const [p,body] of book.pages.entries()){
  const pali=body?.pali?.entries, sinhala=body?.sinh?.entries;
  if(!Array.isArray(pali)||!Array.isArray(sinhala)||pali.length!==sinhala.length)fail(p);
  for(const [e,L] of pali.entries()){
   const R=sinhala[e],pa=L?.text,si=R?.text,pos=p+'-'+e;
   if(typeof pa!=='string'||typeof si!=='string')fail(pos);
   if(dividers.has(pos)){
     if(pa||!si.trim()||!current||L.type!==R.type||L.type!==dividers.get(pos))fail(pos);
     continue;
   }
   if(p===26&&closeMatter.has(e)){
     const [left,right,marker,paired]=closeMatter.get(e);
     if(current||pending||closed!==14||L.type!==left||R.type!==right||!pa.includes(marker)||!si.includes(paired))fail(pos);
     summaries+=Number(e===8);continue;
   }
   if(L.type==='heading'&&L.level===3){
     if(chapter||pos!=='0-0'||R.type!=='heading'||R.level!==3||!pa.startsWith('2. ')||!si.startsWith('2. '))fail(pos);
     chapter=true;continue;
   }
   const m=L.type==='centered'&&L.level===1&&title.exec(pa);
   if(m){
     const other=title.exec(si);
     if(current||pending||!chapter||Number(m[1])!==2||Number(m[2])!==suttas+1||R.type!=='centered'||!other||m[1]!==other[1]||m[2]!==other[2])fail(pos);
     pending=Number(m[2]);continue;
   }
   if(L.type==='heading'&&L.level===1){
     if(!pending||current||R.type!=='heading'||R.level!==1||!pa.trim()||!si.trim())fail(pos);
     current={ref:'snp2.'+pending,segments:0};pending=null;suttas++;continue;
   }
   if(L.type==='centered'&&pa.includes('නිට්ඨිත')){
     if(!current||!current.segments||R.type!=='centered'||!si.includes('නිමි'))fail(pos);
     closed++;current=null;continue;
   }
   if(!current||!['gatha','paragraph'].includes(L.type)||R.type!=='paragraph'||!pa.trim())fail(pos);
   const pm=verseNo.exec(pa),before=merges.get(p+'-'+(e-1));
   if(before){
     if(current.ref!=='snp2.7'||L.type!=='gatha'||si||!pm||+pm[1]!==before[1]||+pm[1]!==verse)fail(pos);
     continue;
   }
   let number;
   if(L.type==='gatha'){verse++;if(!pm||+pm[1]!==verse)fail(pos);number=verse;}
   else prose++;
   const ref=current.ref+'#s'+String(++current.segments).padStart(2,'0');
   const row={sutta_ref:ref,bjt_anchor:file+'/'+pos,pali:pa,sinhala:si};
   if(merges.has(pos)){
     const [first,last]=merges.get(pos), next=pali[e+1];
     if(current.ref!=='snp2.7'||number!==first||!si.startsWith(first+'-'+last+'. ')||typeof next?.text!=='string')fail(pos);
     const at=entry_idx=>Object.freeze({page_idx:p,entry_idx});
     row.pali+='\n'+next.text;
     row.bjt_anchor_end=file+'/'+p+'-'+(e+1);
     row.source_entries=Object.freeze({pali:Object.freeze([at(e),at(e+1)]),sinhala:Object.freeze([at(e)])});
     verse=last;ranges++;
   }else{
     const sm=pos==='21-5'?/^(373)\.\(/.exec(si):verseNo.exec(si);
     if(!si.trim()||(number!==undefined&&(!sm||+sm[1]!==number)))fail(pos);
   }
   if(map.has(ref))fail(pos);
   map.set(ref,Object.freeze(row));
  }
 }
 if(!chapter||current||pending||suttas!==14||closed!==14||verse!==406||prose!==25||ranges!==3||summaries!==1||map.size!==205)fail('coverage');
 return map;
}
