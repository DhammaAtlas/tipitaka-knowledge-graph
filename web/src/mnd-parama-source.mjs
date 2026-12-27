// Pinned fifth Mahāniddesa chapter, native BJT pairs; no expansion of reprises.
const FILE='kn-mn', counts=[11,7,5,9,8,7,6,7,6,3,4];
const headings=new Map([['69:8',1],['70:5',2],['72:0',3],['72:7',4],['73:5',5],['74:5',6],['76:0',7],['77:0',8]]);
const roots=new Set(['69:9','70:6','72:1','72:8','73:6','74:6','76:1','77:1']);
const repeats=new Set(['70:4','71:4','72:6','73:4','74:4','75:5','76:6','79:2']);
const transitions=new Set(['70:3','71:3','72:5','73:3','74:3','75:4','76:5','79:1']);
const fail=k=>{throw Error('Paramaṭṭhaka alignment: '+k);},clean=s=>s.replace(/[\u200c\u200d]/g,'');
export function buildMndParamaMap(book){
 const pages=book?.pages;if(book?.filename!==FILE||pages?.length!==80||pages.slice(69,80).some((p,i)=>p.pageNum!==140+2*i))fail('edition');
 for(const [p,i,pa,si,t,l] of [[69,6,'පරමට්ඨකසුත්තනිද්දෙසො','පරමට්ඨකසූත්‍රනිර්දේශය','heading',2],[79,3,'පරමට්ඨකසුත්තනිද්දෙසො පඤ්චමො.','පස්වැනි පරමට්ඨකසූත්‍රනිර්දෙශය යි.','centered',1]])for(const [lane,v] of [['pali',pa],['sinh',si]]){const r=pages[p][lane].entries[i];if(r.type!==t||r.level!==l||clean(r.text)!==clean(v))fail('boundary '+p+':'+i);}
 for(const lane of ['pali','sinh']){const r=pages[69][lane].entries[5];if(r.type!=='centered'||r.text!=='5.')fail('chapter number');const a=pages[69][lane].entries[7];if(a.type!=='unindented'||clean(a.text)!==clean(lane==='pali'?'අථ පරමට්ඨකසුත්තනිද්දෙසො වුච්චති.{2}':'ඉක්බිති පරමට්ඨකසූත්‍රනිර්දෙශය කියනු ලැබේ.'))fail('opening attribution');}
 let section=0,n=0;const map=new Map(),sizes=[];
 for(let p=69;p<=79;p++){
  const a=pages[p].pali.entries,b=pages[p].sinh.entries;if(a.length!==counts[p-69]||b.length!==counts[p-69])fail('row count '+p);
  for(let i=0;i<a.length;i++){
   if(p===69&&i<8||p===79&&i>=3)continue;const k=p+':'+i,x=a[i],y=b[i];
   if(headings.has(k)){if(section)sizes.push(n);section=headings.get(k);n=0;if([x,y].some(r=>r.type!=='heading'||r.level!==1||r.text!=='5. '+section+'.'))fail('section '+k);continue;}
   if(repeats.has(k)){if(x.type!=='gatha'||y.type!=='paragraph'||!/-\s*පෙ\s*-/.test(y.text))fail('reprise '+k);continue;}
   if(transitions.has(k)){if(x.type!=='unindented'||y.type!=='unindented'||x.text!=='තෙනාහ භගවා:'||!y.text.trim())fail('marker '+k);continue;}
   if(!section||!x.text.trim()||!y.text.trim()||y.type!=='paragraph'||!['paragraph','gatha'].includes(x.type))fail('row '+k);
   if(roots.has(k)&&x.type!=='gatha')fail('root '+k);
   const ref='mnd5.'+section+'#s'+String(++n).padStart(2,'0');map.set(ref,{sutta_ref:ref,bjt_anchor:FILE+'/'+p+'-'+i,pali:x.text,sinhala:y.text});
  }
 }
 sizes.push(n);if(map.size!==40||sizes.join(',')!=='5,4,4,4,5,5,4,9')fail('coverage');return map;
}
