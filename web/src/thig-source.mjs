export function buildThigOpeningMap(book){
 if(book?.filename!=='kn-thig'||book.pages?.length!==55)throw Error('Unexpected Therīgāthā source.');
 const refs=new Map();
 let serial=0;
 for(const [n,start,skip,end,first,size,count] of [[1,0,3,4,1,1,18],[2,4,0,7,19,2,10]]){
  const rows=book.pages.slice(start,end).flatMap((page,i)=>{
   const a=page.pali.entries,b=page.sinh.entries;
   if(a.length!==b.length)throw Error('Unaligned Therīgāthā source lanes.');
   return a.flatMap((p,j)=>i>0||j>=skip?[[start+i,j,p,b[j]]]:[]);
  });
  for(const lane of ['pali','sinh']){
   const next=book.pages[end][lane].entries[0];
   if(next.type!=='heading'||next.level!==2||!next.text.startsWith((n+1)+'. '))throw Error('Unexpected Therīgāthā end boundary.');
  }
  if(rows[0].slice(2).some(x=>x.type!=='heading'||x.level!==2||!x.text.startsWith(n+'. '))||
    rows.length!==2+count*(size+3)||rows.at(-1).slice(2).some(x=>x.type!=='centered'||x.level!==2))throw Error('Unexpected Therīgāthā chapter extent.');
  for(let k=1;k<=count;k++){
   const i=1+(k-1)*(size+3);serial++;
   if(rows[i].slice(2).some(x=>x.type!=='centered'||x.level!==1||x.text!==n+'. '+k+'.')||
     rows[i+size+2].slice(2).some(x=>x.type!=='heading'||x.level!==1||!x.text.trim()))throw Error('Unexpected Therīgāthā poem marker.');
   for(let j=0;j<=size;j++){
    const [page,entry,p,s]=rows[i+j+1],v=first+(k-1)*size+j;
    if(s.type!=='paragraph'||(j<size?(p.type!=='gatha'||[p,s].some(x=>!x.text.startsWith(v+'. '))):
      (p.type!=='paragraph'||!p.text.startsWith('ඉත්ථං සුදං')||!s.text.trim())))throw Error('Unexpected Therīgāthā paired passage.');
    const sutta_ref='thig101.'+serial+'#s'+String(j+1).padStart(2,'0');
    refs.set(sutta_ref,{sutta_ref,bjt_anchor:'kn-thig/'+page+'-'+entry,pali:p.text,sinhala:s.text});
   }
  }
 }
 if(refs.size!==66)throw Error('Incomplete Therīgāthā opening coverage.');
 return refs;
}
