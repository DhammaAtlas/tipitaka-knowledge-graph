const OPENING=[[1,0,3,4,1,1,18],[2,4,0,7,19,2,10]];
const THREE_FOUR=[[3,7,0,10,39,3,8],[4,10,0,11,63,4,1]];
export const buildThigOpeningMap=book=>buildThigMap(book,OPENING,'thig101.');
export const buildThigThreeFourMap=book=>buildThigMap(book,THREE_FOUR,'thig102.');
export const buildThigFiveMap=book=>buildThigMap(book,[[5,11,0,17,67,5,12]],"thig103.");
export const buildThigSixMap=book=>buildThigMap(book,[[6,17,0,21,127,6,8]],"thig104.");
export const buildThigSevenMap=book=>buildThigMap(book,[[7,21,0,23,175,7,3]],"thig105.");
export const buildThigEightElevenMap=book=>buildThigMap(book,[[8,23,0,24,196,8,1],[9,24,0,25,204,9,1,11],[11,25,0,26,213,11,1],[12,26,0,27,224,12,1,16],[16,27,0,29,236,16,1,20],[20,29,0,39,252,[19,20,21,25,28],5,30],[30,39,0,42,365,34,1,40],[40,42,0,47,399,48,1,null],[null,47,0,55,447,75,1,null]],"thig106.");
const sizesFor=(size,count)=>Number.isInteger(size)?Array(count).fill(size):size;
function buildThigMap(book,plan,prefix){
 if(book?.filename!=='kn-thig'||book.pages?.length!==55)throw Error('Unexpected Therīgāthā source.');
 const refs=new Map();
 let serial=0;
 for(const [n,start,skip,end,first,size,count,following=n+1] of plan){
  const sizes=sizesFor(size,count);
  const rows=book.pages.slice(start,end).flatMap((page,i)=>{
   const a=page.pali.entries,b=page.sinh.entries;
   if(a.length!==b.length)throw Error('Unaligned Therīgāthā source lanes.');
   return a.flatMap((p,j)=>i>0||j>=skip?[[start+i,j,p,b[j]]]:[]);
  });
  const great=n===null;
  if(great){
   if(end!==55||rows.length!==82||rows.at(-3)[0]!==54||rows.at(-3)[1]!==3)throw Error('Unexpected Therīgāthā book end.');
   for(const [col,ending,bookEnd] of [[2,'මහානිපාතො නිට්ඨිතො.','ථෙරීගාථා සමත්තා.'],[3,'මහානිපාතය නිමි.','ථේරීගාථා සමාප්ත යි.']]){
    const [section,tally,closing]=rows.slice(-3).map(r=>r[col]);
    if(section.text!==ending||closing.text!==bookEnd||tally.type!==(col===2?'gatha':'paragraph')||!tally.text.trim()||closing.type!=='centered'||closing.level!==2)
     throw Error('Unexpected Therīgāthā book end.');
   }
   rows.splice(-2);
  }
  for(const lane of great?[]:['pali','sinh']){
   const next=book.pages[end][lane].entries[0];
   const valid=following===null?next.text===(lane==='pali'?'මහානිපාතො.':'මහා නිපාතය'):next.text.startsWith(following+'. ');
   if(next.type!=='heading'||next.level!==2||!valid)throw Error('Unexpected Therīgāthā end boundary.');
  }
  const valid=great?rows[0][2].text==='මහානිපාතො.'&&rows[0][3].text==='මහා නිපාතය':rows[0].slice(2).every(x=>x.text.startsWith(n+'. '));
  if(!valid||rows[0].slice(2).some(x=>x.type!=='heading'||x.level!==2)||
    sizes.length!==count||rows.length!==2+sizes.reduce((sum,n)=>sum+n+3,0)||rows.at(-1).slice(2).some(x=>x.type!=='centered'||x.level!==2))throw Error('Unexpected Therīgāthā chapter extent.');
  for(let k=1;k<=count;k++){
   const size=sizes[k-1],preceding=sizes.slice(0,k-1).reduce((s,x)=>s+x,0);
   const i=1+preceding+(k-1)*3;serial++;
   if(rows[i].slice(2).some(x=>x.type!=='centered'||x.level!==1||x.text!==(great?k+'.':n+'. '+k+'.'))||
     rows[i+size+2].slice(2).some(x=>x.type!=='heading'||x.level!==1||!x.text.trim()))throw Error('Unexpected Therīgāthā poem marker.');
   const merged=prefix==='thig104.'&&n===6&&k===8;
   const paTogether=prefix==='thig106.'&&n===16&&k===1;
   const capaRange=prefix==="thig106."&&n===20&&k===3;
   for(let j=0;j<=size;j++){
    const [page,entry,p,s]=rows[i+j+1],v=first+preceding+j;
    if(capaRange&&(j===18||j===19)){
      if(j===19)continue;
      const [nextPage,nextEntry,p2,s2]=rows[i+j+2];
      if(page!==34||entry!==0||nextPage!==34||nextEntry!==1||v!==309||
        p.type!=='gatha'||p2.type!=='gatha'||!p.text.startsWith('309. ')||!p2.text.startsWith('310. ')||
        s.type!=='paragraph'||!s.text.startsWith('309-310. ')||s2.type!=='paragraph'||s2.text!=='')
        throw Error('Unexpected Therīgāthā 309–310 alignment.');
      const first={page_idx:34,entry_idx:0},second={page_idx:34,entry_idx:1},sutta_ref=prefix+serial+'#s19';
      refs.set(sutta_ref,{sutta_ref,bjt_anchor:'kn-thig/34-0',bjt_anchor_end:'kn-thig/34-1',
        pali:p.text+'\n'+p2.text,sinhala:s.text,source_entries:{pali:[first,second],sinhala:[first]}});
      continue;
    }
    if(paTogether&&(j===11||j===12)){
      if(j===12)continue;
      const [endPage,endEntry,p2,s2]=rows[i+j+2];
      if(page!==28||entry!==1||endPage!==28||endEntry!==2||v!==247||
        [[p,'gatha',247],[p2,'gatha',248],[s,'paragraph',247],[s2,'paragraph',248]].some(([x,type,num])=>x.type!==type||!x.text.startsWith(num+'. ')))
        throw Error('Unexpected Therīgāthā 247–248 alignment.');
      const coords=[{page_idx:28,entry_idx:1},{page_idx:28,entry_idx:2}],sutta_ref=prefix+serial+'#s12';
      refs.set(sutta_ref,{sutta_ref,bjt_anchor:'kn-thig/28-1',bjt_anchor_end:'kn-thig/28-2',
        pali:p.text+'\n'+p2.text,sinhala:s.text+'\n'+s2.text,source_entries:{pali:coords,sinhala:coords}});
      continue;
    }
    if(merged&&(j===1||j===2)){
      if(j===2)continue;
      const [p2page,p2entry,p2,s2]=rows[i+j+2];
      if(page!==20||entry!==11||p2page!==20||p2entry!==12||v!==170||
        p.type!=='gatha'||p2.type!=='gatha'||!p.text.startsWith('170. ')||!p2.text.startsWith('171. ')||
        s.type!=='paragraph'||!s.text.startsWith('170-171. ')||s2.type!=='paragraph'||s2.text!=='')
        throw Error('Unexpected Therīgāthā 170–171 alignment.');
      const anchor={page_idx:20,entry_idx:11},tail={page_idx:20,entry_idx:12},sutta_ref=prefix+serial+'#s02';
      refs.set(sutta_ref,{sutta_ref,bjt_anchor:'kn-thig/20-11',bjt_anchor_end:'kn-thig/20-12',
        pali:p.text+'\n'+p2.text,sinhala:s.text,source_entries:{pali:[anchor,tail],sinhala:[anchor]}});
      continue;
    }
    if(s.type!=='paragraph' ||(j<size?(p.type!=='gatha'||[p,s].some(x=>!x.text.startsWith(v+'. '))):
      (p.type!=='paragraph'||!p.text.startsWith('ඉත්ථං සුදං')||!s.text.trim())))throw Error('Unexpected Therīgāthā paired passage.');
    const sutta_ref=prefix+serial+'#s'+String(j+1-Number((merged&&j>2)||(paTogether&&j>12)||(capaRange&&j>19))).padStart(2,'0');
    refs.set(sutta_ref,{sutta_ref,bjt_anchor:'kn-thig/'+page+'-'+entry,pali:p.text,sinhala:s.text});
   }
  }
 }
 if(refs.size!==plan.reduce((sum,[,,,,,size,count])=>sum+sizesFor(size,count).reduce((s,n)=>s+n+1,0),0)-(prefix==='thig106.'?2:Number(prefix==='thig104.')))throw Error('Incomplete Therīgāthā opening coverage.');
 return refs;
}
