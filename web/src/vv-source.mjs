// Native BJT Pīṭhavagga locator replay. The caller verifies the pinned bytes.
const closes=['0-12','1-6','2-4','3-2','4-3','5-3','6-3','7-5','8-5','9-3','10-2','10-11','11-9','12-6','13-9','15-2','16-1'];
const both=(p,s,fn)=>[p,s].every(fn);
const numbered=(row,v)=>row.text.startsWith(v+'.')&&Boolean(row.text.slice(String(v).length+1).trim());
export function buildVvOpeningMap(book){
 if(book?.filename!=='kn-vv'||book.pages?.length!==109)throw Error('Unexpected Vimānavatthu source.');
 const rows=[];const entries=(i,l)=>book.pages[i][l].entries;
 if(!both(entries(17,'pali')[0],entries(17,'sinh')[0],x=>x?.type==='heading'&&x.level===2&&x.text.startsWith('2. ')))
  throw Error('Unexpected Pīṭhavagga end boundary.');
 for(let i=0;i<17;i++){
  const p=entries(i,'pali'),s=entries(i,'sinh');
  if(p.length!==s.length)throw Error('Unexpected Vimānavatthu lane lengths.');
  for(let j=i===0?3:0;j<p.length;j++)rows.push([i,j,p[j],s[j]]);
 }
 const [[a,b,p,s]]=rows;
 if(a!==0||b!==3||!both(p,s,x=>x.type==='heading'&&x.level===2&&x.text.startsWith('1. '))||
   rows.slice(-3).some(([i,j],k)=>i!==16||j!==k+2))throw Error('Unexpected Pīṭhavagga extent.');
 for(const lane of [2,3]){
  const [close,label,summary]=rows.slice(-3).map(r=>r[lane]);
  if(close.type!=='centered'||close.level!==2||label.type!=='unindented'||!summary.text.trim())throw Error('Unexpected Pīṭhavagga colophon.');
 }
 let verse=1,poem=0,complete=0,segment=0,skip=false;
 const map=new Map();
 for(const [i,j,p,s] of rows.slice(1,-3)){
  const key=i+'-'+j;
  if(skip){if(key!=='13-2')throw Error('Unexpected second source row.');skip=false;continue;}
  if(closes.includes(key)){
   if(poem!==closes.indexOf(key)+1||!segment||!both(p,s,x=>x.type==='heading'&&x.level===1&&x.text.trim()))
    throw Error('Unexpected Vimānavatthu poem ending.');
   complete++;segment=0;continue;
  }
  if(both(p,s,x=>x.type==='centered'&&x.level===1&&x.text==='1. '+(poem+1)+'.')){
   if(segment||poem!==complete)throw Error('Unexpected Vimānavatthu poem marker.');
   poem++;continue;
  }
  if(poem!==complete+1||s.type!=='paragraph'||!p.text.trim()||!s.text.trim())throw Error('Unpaired Vimānavatthu passage.');
  const sutta_ref='vv1.'+poem+'#s'+String(++segment).padStart(2,'0');
  const r={sutta_ref,bjt_anchor:'kn-vv/'+key,pali:p.text,sinhala:s.text};
  if(key==='3-4'){
   if(verse!==31||p.type!=='gatha'||!p.text.startsWith('31. ')||!/^32\. /m.test(p.text)||!s.text.startsWith('31-32. '))
    throw Error('Unexpected native 31–32 paired row.');
   verse+=2;
  }else if(key==='13-1'){
   const [other,blank]=[entries(13,'pali')[2],entries(13,'sinh')[2]];
   if(verse!==129||p.type!=='gatha'||!p.text.startsWith('129. ')||!s.text.startsWith('129-130. ')||
      other.type!=='gatha'||!other.text.startsWith('130. ')||blank.type!=='paragraph'||blank.text!=='')
    throw Error('Unexpected native 129–130 alignment.');
   const first={page_idx:13,entry_idx:1};
   Object.assign(r,{pali:p.text+'\n'+other.text,bjt_anchor_end:'kn-vv/13-2',
    source_entries:{pali:[first,{page_idx:13,entry_idx:2}],sinhala:[first]}});
   skip=true;verse+=2;
  }else if(p.type==='gatha'){
   if(!both(p,s,x=>numbered(x,verse)))throw Error('Unexpected Vimānavatthu verse numbering.');
   verse++;
  }else if(key!=='13-8'||p.type!=='paragraph')throw Error('Unexpected Vimānavatthu paragraph.');
  map.set(sutta_ref,r);
 }
 if(segment||skip||verse!==156||complete!==17||map.size!==154)throw Error('Unexpected Pīṭhavagga extent.');
 return map;
}
