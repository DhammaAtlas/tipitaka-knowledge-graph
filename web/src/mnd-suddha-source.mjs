// Pinned fourth Mahāniddesa chapter, native BJT pairs; no expansion of reprises.
const FILE='kn-mn', counts=[11,8,9,7,8,8,4,2,10,6,3,6,11];
const headings=new Map([['57:3',1],['58:0',2],['59:0',3],['61:6',4],['62:6',5],['65:2',6],['66:4',7],['68:3',8]]);
const roots=new Set(['57:4','58:1','59:1','61:7','62:7','65:3','66:5','68:4']);
const repeats=new Set(['57:10','58:7','61:5','62:5','65:1','66:3','68:2','69:3']);
const transitions=new Set(['57:9','58:6','61:4','62:4','65:0','66:2','68:1','69:2']);
const fail=k=>{throw Error('Suddhaṭṭhaka alignment: '+k);},clean=s=>s.replace(/[\u200c\u200d]/g,'');
export function buildMndSuddhaMap(book){
 const pages=book?.pages;if(book?.filename!==FILE||pages?.length!==80||pages.slice(57,70).some((p,i)=>p.pageNum!==116+2*i))fail('edition');
 for(const [p,i,pa,si,t,l] of [[57,1,'සුද්ධට්ඨකසුත්තනිද්දෙසො','සුද්ධට්ඨකසූත්‍රනිර්දේශය','heading',2],[69,4,'සුද්ධට්ඨකසුත්තනිද්දෙසො චතුත්ථො.','සතරවැනි සුද්ධට්ඨක සූත්‍රනිර්දේශය යි.','centered',1],[69,6,'පරමට්ඨකසුත්තනිද්දෙසො','පරමට්ඨකසූත්‍රනිර්දේශය','heading',2]])for(const [lane,v] of [['pali',pa],['sinh',si]]){const r=pages[p][lane].entries[i];if(r.type!==t||r.level!==l||clean(r.text)!==clean(v))fail('boundary '+p+':'+i);}
 for(const [p,i,v] of [[57,0,'4.'],[69,5,'5.']])for(const lane of ['pali','sinh']){const r=pages[p][lane].entries[i];if(r.type!=='centered'||r.text!==v)fail('chapter number');}
 for(const lane of ['pali','sinh']){const r=pages[57][lane].entries[2];if(r.type!=='paragraph'||!r.text.trim())fail('opening attribution');}
 let section=0,n=0;const map=new Map(),sizes=[];
 for(let p=57;p<=69;p++){
  const a=pages[p].pali.entries,b=pages[p].sinh.entries;if(a.length!==counts[p-57]||b.length!==counts[p-57])fail('row count '+p);
  for(let i=0;i<a.length;i++){
   if(p===57&&i<3||p===69&&i>=4)continue;const k=p+':'+i,x=a[i],y=b[i];
   if(headings.has(k)){if(section)sizes.push(n);section=headings.get(k);n=0;if([x,y].some(r=>r.type!=='heading'||r.level!==1||r.text!=='4. '+section+'.'))fail('section '+k);continue;}
   if(repeats.has(k)){if(x.type!=='gatha'||y.type!=='paragraph'||!/-\s*පෙ\s*-/.test(y.text))fail('reprise '+k);continue;}
   if(transitions.has(k)){if(x.type!=='unindented'||y.type!=='unindented'||x.text!==(k==='68:1'?'නතෙනාහ භගවා:':'තෙනාහ භගවා:')||!y.text.trim())fail('marker '+k);continue;}
   if(!section||!x.text.trim()||!y.text.trim()||y.type!=='paragraph'||!['paragraph','gatha'].includes(x.type))fail('row '+k);
   if(roots.has(k)&&x.type!=='gatha')fail('root '+k);
   const ref='mnd4.'+section+'#s'+String(++n).padStart(2,'0');map.set(ref,{sutta_ref:ref,bjt_anchor:FILE+'/'+p+'-'+i,pali:x.text,sinhala:y.text});
  }
 }
 sizes.push(n);if(map.size!==59||sizes.join(',')!=='5,5,19,5,7,9,5,4')fail('coverage');return map;
}
