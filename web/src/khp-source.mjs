// Independently replay the pinned nine-text book; never infer bilingual ranges.
const file='kn-khp';
const starts=['0-5','0-16','1-0','1-3','2-0','3-3','6-5','7-6','9-3'];
const closes=['0-15','0-27','1-2','1-14','3-2','6-4','7-5','9-2','10-5'];
const counts=[9,10,1,10,13,17,10,16,10], verses=[0,0,0,0,12,17,12,16,10];
const front=[['centered',3],['centered',5],['centered',3],['heading',4],['centered',1]];
const labels=new Map([['2-3',[5,'[බුදුරජුහු වදාළහ:]']],['6-0',[6,'(සක්දෙව්රජ කී ය:)']]]);
const fail=where=>{throw Error('Invalid pinned Khuddakapāṭha source at '+where+'.');};
export function buildKhpLocatorMap(book){
 if(book?.filename!==file||book?.pages?.length!==11)fail('file');
 const map=new Map();let unit=0,opened=0,finished=0,verse=0,seg=0,prose=0,ranges=0;
 for(const [p,page] of book.pages.entries()){
  const a=page?.pali?.entries,b=page?.sinh?.entries;
  if(!Array.isArray(a)||!Array.isArray(b)||a.length!==b.length)fail(p);
  for(let e=0;e<a.length;e++){
   const pos=p+'-'+e,L=a[e],R=b[e],pa=L?.text,si=R?.text;
   if(labels.has(pos)){
    const [n,label]=labels.get(pos);
    if(n!==unit||pa!==''||si!==label||L.type!=='paragraph'||R.type!=='paragraph')fail(pos);
    continue;
   }
   if(typeof pa!=='string'||typeof si!=='string'||!pa.trim()||!si.trim())fail(pos);
   if(p===0&&e<5){
    const [kind,level]=front[e];if(L.type!==kind||R.type!==kind||L.level!==level||R.level!==level)fail(pos);continue;
   }
   if(pos==='10-6'){
    if(unit||finished!==9||L.type!=='centered'||R.type!=='centered'||L.level!==2||R.level!==2)fail(pos);continue;
   }
   const n=starts.indexOf(pos)+1;
   if(n){
    if(unit||n!==opened+1||L.type!=='heading'||R.type!=='heading'||L.level!==1||R.level!==1||![pa,si].every(x=>x.startsWith(n+'. ')))fail(pos);
    unit=n;opened++;verse=0;seg=0;continue;
   }
   const close=closes.indexOf(pos)+1;
   if(close){
    if(unit!==close||L.type!=='centered'||R.type!=='centered'||L.level!==1||R.level!==1||seg!==counts[close-1]||verse!==verses[close-1])fail(pos);
    unit=0;finished++;continue;
   }
   if(!unit||R.type!=='paragraph'||!['gatha','paragraph'].includes(L.type))fail(pos);
   const ref='khp'+unit+'#s'+String(++seg).padStart(2,'0');
   const row={sutta_ref:ref,bjt_anchor:file+'/'+pos,pali:pa,sinhala:si};
   if(pos==='6-8'){
    if(unit!==7||verse!==2||L.type!=='gatha'||!si.startsWith('3-5. '))fail(pos);
    const coords=[],lines=[];
    for(let j=0;j<3;j++){
     const x=a[e+j],y=b[e+j];
     if(x?.type!=='gatha'||!x.text.startsWith((3+j)+'. ')||y?.type!=='paragraph'||(j&&y.text!==''))fail(pos);
     coords.push(Object.freeze({page_idx:p,entry_idx:e+j}));lines.push(x.text);
    }
    e+=2;verse=5;ranges++;
    row.pali=lines.join('\n');row.bjt_anchor_end=file+'/'+p+'-'+e;
    row.source_entries=Object.freeze({pali:Object.freeze(coords),sinhala:Object.freeze(coords.slice(0,1))});
   } else if(L.type==='gatha'){
    verse++;
    if(![pa,si].every(x=>x.startsWith(verse+'. ')))fail(pos);
   } else prose++;
   map.set(ref,Object.freeze(row));
  }
 }
 if(unit||opened!==9||finished!==9||prose!==31||ranges!==1||map.size!==96)fail('coverage');
 return map;
}
