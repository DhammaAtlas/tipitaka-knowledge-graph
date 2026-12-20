// Independently replay the pinned layout and printed Pāli-to-Sinhala ranges.
const file='kn-snp-5';
const starts=['0-1','5-1','6-1','6-7','7-6','9-6','11-1','12-4','14-1','14-8','15-4','16-1','16-9','17-5','18-5','19-1','19-8','20-3','21-4'];
const closes=new Set(['4-10','5-10','6-5','7-4','9-4','10-6','12-2','13-5','14-6','15-2','15-9','16-7','17-3','18-3','18-10','19-6','20-2','23-4','23-5']);
const ranges=new Map([['2-8',[1010,1012]],['22-0',[1141,1142]],['22-2',[1143,1144]],['22-4',[1145,1146]]]);
const fail=where=>{throw Error('Invalid pinned Pārāyanavagga source at '+where+'.');};
export function buildParaLocatorMap(book){
 if(book?.filename!==file||book?.pages?.length!==24)fail('file');
 const map=new Map();
 let current=0,opened=0,segment=0,verse=979,merged=0,prose=0;
 for(const [p,page] of book.pages.entries()){
  const a=page?.pali?.entries,b=page?.sinh?.entries;
  if(!Array.isArray(a)||!Array.isArray(b)||a.length!==b.length)fail(p);
  for(let e=0;e<a.length;e++){
   const pos=p+'-'+e,L=a[e],R=b[e],pa=L?.text,si=R?.text;
   if(typeof pa!=='string'||typeof si!=='string'||!pa.trim()||!si.trim())fail(pos);
   if(pos==='0-0'){
    if(L.type!=='heading'||R.type!=='heading'||L.level!==3||R.level!==3||!pa.startsWith('5. ')||!si.startsWith('5. '))fail(pos);
    continue;
   }
   if(closes.has(pos)){
    if(L.type!=='centered'||R.type!=='centered'||(pos!=='23-5'&&(!current||!segment||!si.includes('නිමි'))))fail(pos);
    current=0;continue;
   }
   const marker=L.type==='centered'&&/^5\.\s*(\d+)\.$/.exec(pa);
   if(marker){
    if(current||R.type!=='centered'||si!==pa||+marker[1]!==opened||starts[opened]!==p+'-'+(e+1))fail(pos);
    continue;
   }
   const unit=starts.indexOf(pos)+1;
   if(unit){
    if(unit!==opened+1||(unit===19?current!==18:current!==0)||L.type!==R.type||L.type!==(unit===18?'paragraph':'heading'))fail(pos);
    current=unit;opened++;segment=0;
    if(unit!==18)continue;
   }
   if(!current||R.type!=='paragraph'||!['gatha','paragraph'].includes(L.type)||(L.type==='paragraph'&&pos!=='20-3'))fail(pos);
   const ref='snp5.'+current+'#s'+String(++segment).padStart(2,'0');
   const row={sutta_ref:ref,bjt_anchor:file+'/'+pos,pali:pa,sinhala:si};
   if(L.type==='paragraph')prose++;
   else if(ranges.has(pos)){
    const [lo,hi]=ranges.get(pos),m=/^(\d+)-(\d+)\.?\s/.exec(si),coords=[],lines=[];
    if(lo!==verse+1||!m||+m[1]!==lo||+m[2]!==hi)fail(pos);
    for(let i=0;i<=hi-lo;i++){
     const x=a[e+i],y=b[e+i];
     if(x?.type!=='gatha'||!x.text.startsWith((lo+i)+'. ')||y?.type!=='paragraph'||(i&&y.text!==''))fail(pos);
     coords.push(Object.freeze({page_idx:p,entry_idx:e+i}));lines.push(x.text);
    }
    e+=hi-lo;verse=hi;merged++;
    row.pali=lines.join('\n');row.bjt_anchor_end=file+'/'+p+'-'+e;
    row.source_entries=Object.freeze({pali:Object.freeze(coords),sinhala:Object.freeze(coords.slice(0,1))});
   }else{
    verse++;
    const digits=pos==='0-2'||pos==='4-6'?new RegExp('^'+verse+'\\s'):new RegExp('^'+verse+'\\.\\s');
    if(!pa.startsWith(verse+'. ')||!digits.test(si))fail(pos);
   }
   map.set(ref,Object.freeze(row));
  }
 }
 if(current||opened!==19||verse!==1154||merged!==4||prose!==1||map.size!==171)fail('coverage');
 return map;
}
