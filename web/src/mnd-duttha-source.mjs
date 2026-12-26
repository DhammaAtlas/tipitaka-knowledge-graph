// Pinned third Mahāniddesa chapter, native BJT pairs; no expansion of reprises.
const FILE='kn-mn', counts=[11,6,2,7,3,7,5,7,2,7,6,2,1,6,6];
const headings=new Map([['42:7',1],['43:4',2],['45:4',3],['47:4',4],['49:3',5],['51:2',6],['52:3',7],['55:3',8]]);
const roots=new Set(['42:8','43:5','45:5','47:5','49:4','51:3','52:4','55:4']);
const repeats=new Set(['43:3','45:3','47:3','49:2','51:1','52:2','55:2','56:4']);
const transitions=new Set(['43:2','45:2','47:2','49:1','51:0','52:1','55:1','56:3']);
const fail=k=>{throw Error('Duṭṭhaṭṭhaka alignment: '+k);},clean=s=>s.replace(/[\u200c\u200d]/g,'');
export function buildMndDutthaMap(book){
 const pages=book?.pages;if(book?.filename!==FILE||pages?.length!==80||pages.slice(42,57).some((p,i)=>p.pageNum!==86+2*i))fail('edition');
 for(const [p,i,pa,si,t,l] of [[42,5,'දුට්ඨට්ඨකසුත්තනිද්දෙසො.','දුට්ඨට්ඨකසූත්‍රනිර්දේශය','heading',2],[56,5,'දුට්ඨට්ඨකසුත්තනිද්දෙසො තතියො.','තුන්වැනි දුට්ඨට්ඨක සූත්‍රනිර්දේශය යි.','centered',1],[57,1,'සුද්ධට්ඨකසුත්තනිද්දෙසො','සුද්ධට්ඨකසූත්‍රනිර්දේශය','heading',2]])for(const [lane,v] of [['pali',pa],['sinh',si]]){const r=pages[p][lane].entries[i];if(r.type!==t||r.level!==l||clean(r.text)!==clean(v))fail('boundary '+p+':'+i);}
 for(const [p,i,v] of [[42,4,'3.'],[57,0,'4.']])for(const lane of ['pali','sinh']){const r=pages[p][lane].entries[i];if(r.type!=='centered'||r.text!==v)fail('chapter number');}
 for(const lane of ['pali','sinh']){const r=pages[42][lane].entries[6];if(r.type!=='unindented'||!r.text.trim())fail('opening attribution');}
 let section=0,n=0;const map=new Map(),sizes=[];
 for(let p=42;p<=56;p++){
  const a=pages[p].pali.entries,b=pages[p].sinh.entries;if(a.length!==counts[p-42]||b.length!==counts[p-42])fail('row count '+p);
  for(let i=0;i<a.length;i++){
   if(p===42&&i<7||p===56&&i>=5)continue;const k=p+':'+i,x=a[i],y=b[i];
   if(headings.has(k)){if(section)sizes.push(n);section=headings.get(k);n=0;if([x,y].some(r=>r.type!=='heading'||r.level!==1||r.text!=='3. '+section+'.'))fail('section '+k);continue;}
   if(repeats.has(k)){if(x.type!=='gatha'||y.type!=='paragraph'||!/-\s*පෙ\s*-/.test(y.text))fail('reprise '+k);continue;}
   if(transitions.has(k)||k==='48:1'){if(x.type!=='unindented'||y.type!=='unindented'||x.text!==(k==='48:1'?'සන්තො ච භික්ඛු.':'තෙනාහ භගවා:')||!y.text.trim())fail('marker '+k);continue;}
   if(!section||!x.text.trim()||!y.text.trim()||y.type!=='paragraph'||!['paragraph','gatha'].includes(x.type))fail('row '+k);
   if(roots.has(k)&&x.type!=='gatha')fail('root '+k);
   const ref='mnd3.'+section+'#s'+String(++n).padStart(2,'0');map.set(ref,{sutta_ref:ref,bjt_anchor:FILE+'/'+p+'-'+i,pali:x.text,sinhala:y.text});
  }
 }
 sizes.push(n);if(map.size!==45||sizes.join(',')!=='5,5,7,7,5,5,6,5')fail('coverage');return map;
}
