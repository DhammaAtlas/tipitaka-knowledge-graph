// BJT Ekakanipāta: trailing headings, not opening headings.
const numbered=/^([1-9]\d*)\. (\S[\s\S]*)$/;
const fail=()=>{throw Error('Unexpected pinned Jātaka Ekakanipāta alignment.');};
export function buildJatakaMap(book){
 if(book?.filename!=='kn-jat'||book.pages?.length!==102||book.pages[30]?.pali?.entries?.[0]?.text!=='2. දුකනිපාතො')fail();
 let group=0,closed=0,next=1,pending=null;
 const map=new Map();
 for(const [page,row] of book.pages.slice(0,30).entries()){
  const a=row.pali.entries,b=row.sinh.entries;if(a.length!==b.length)fail();
  for(const [i,x] of a.entries()){
   const y=b[i],m=numbered.exec(x.text),n=numbered.exec(y.text);
   if(x.type==='heading'&&x.level===2){
    if(pending||!m||!n||+m[1]!==group+1||m[1]!==n[1]||y.type!=='heading'||closed!==group)fail();group++;
   }else if(x.type==='gatha'&&m){
    if(!group||closed===group||pending||+m[1]!==next||!n||n[1]!==m[1]||y.type!=='paragraph')fail();
    pending={bjt_anchor:'kn-jat/'+page+'-'+i,pali:x.text,sinhala:y.text};
   }else if(x.type==='heading'&&x.level===1){
    if(!pending||!m||!n||m[1]!==n[1]||+m[1]!==(next-1)%10+1||y.type!=='heading'||group!==Math.floor((next-1)/10)+1)fail();
    const sutta_ref='jat1.'+next+'#s'+String(next).padStart(2,'0');
    map.set(sutta_ref,{...pending,sutta_ref});pending=null;next++;
   }else if(x.type==='centered'&&x.level===1&&group&&closed<group){
    if(pending||next!==group*10+1||y.type!=='centered')fail();closed++;
   }
  }
 }
 if(pending||group!==15||closed!==15||next!==151)fail();
 return map;
}
