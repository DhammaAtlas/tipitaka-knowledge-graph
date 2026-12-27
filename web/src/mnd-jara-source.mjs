// Pinned native chapter 6. No transcript text retained in this module.
const FILE='kn-mn-6', counts=[13,8,8,11,8,7,13,8,6,3,8,5,11,2,11], sizesExpected=[27,6,10,4,5,4,7,7,4,6];
const headings=new Map([["0:3",1],["3:5",2],["4:4",3],["6:3",4],["6:10",5],["7:5",6],["8:4",7],["10:5",8],["12:2",9],["12:9",10]]);
const roots=new Set(["0:4","3:6","4:5","6:4","6:11","7:6","8:5","10:6","12:3","12:10"]),repeats=new Set(["3:4","4:3","6:2","6:9","7:4","8:3","10:4","12:1","12:8","14:4"]),transitions=new Set(["3:3","3:9","4:2","6:1","6:8","7:3","8:2","10:3","12:0","12:7","14:3"]),restatements=new Set(["3:2","5:1"]),conclusions=new Set(["1:2","1:5"]);
const fail=k=>{throw Error('Jarā alignment: '+k);},clean=s=>s.replace(/[\u200c\u200d]/g,'');
export function buildMndJaraMap(book){
 const pages=book?.pages;if(book?.filename!==FILE||pages?.length!==152||pages.slice(0,15).some((p,i)=>p.pageNum!==162+2*i))fail('edition');
 for(const [p,i,l,t,n,v] of [[0,1,"pali","heading",2,"ජරාසුත්තනිද්දෙසො"],[0,1,"sinh","heading",2,"ජරාසූත්‍රනිර්දේශය"],[14,5,"pali","centered",1,"ජරාසුත්තනිද්දෙසො ඡට්ඨො."],[14,5,"sinh","centered",1,"සවැනි වූ ජරාසූත්‍රනිර්‍දෙශය යි."],[14,7,"pali","heading",2,"තිස්සමෙත්තෙය්යසුත්තනිද්දෙසො"],[14,7,"sinh","heading",2,"තිස්‌සමෙත්‌තෙය්‍යසූත්‍රනිර්දේශය"]]){const r=pages[p][l].entries[i];if(r.type!==t||r.level!==n||clean(r.text)!==clean(v))fail('boundary '+p+':'+i);}
 for(const lane of ['pali','sinh']){for(const [p,i,num] of [[0,0,'6.'],[14,6,'7.']]){const r=pages[p][lane].entries[i];if(r.type!=='centered'||r.text!==num)fail('chapter marker');}if(pages[0][lane].entries[2].type!=='unindented'||!pages[0][lane].entries[2].text.trim())fail('opening attribution');}
 let section=0,n=0;const map=new Map(),sizes=[];
 for(let p=0;p<15;p++){
  const a=pages[p].pali.entries,b=pages[p].sinh.entries;if(a.length!==counts[p]||b.length!==counts[p])fail('row count '+p);
  for(let i=0;i<a.length;i++){
   if(p===0&&i<3||p===14&&i>=5)continue;const k=p+':'+i,x=a[i],y=b[i];
   if(headings.has(k)){if(section)sizes.push(n);section=headings.get(k);n=0;if([x,y].some(r=>r.type!=='heading'||r.level!==1||r.text!=='6. '+section+'.'))fail('section '+k);continue;}
   if(repeats.has(k)){if(x.type!=='gatha'||y.type!=='paragraph'||!/-\s*පෙ\s*-/.test(y.text))fail('reprise '+k);continue;}
   if(transitions.has(k)){if(x.type!=='unindented'||y.type!=='unindented'||x.text!==(k==='3:9'?'වුත්තං හෙතං භගවතා:':'තෙනාහ භගවා:')||!y.text.trim())fail('marker '+k);continue;}
   if(restatements.has(k)){if(x.type!=='unindented'||y.type!=='unindented'||!x.text.trim()||(k==='5:1'?y.text.trim():!y.text.trim()))fail('restatement '+k);continue;}
   if(!section||!x.text.trim()||!y.text.trim()||(conclusions.has(k)?x.type!=='unindented'||y.type!=='unindented':y.type!=='paragraph'||!['paragraph','gatha'].includes(x.type)))fail('row '+k);
   if(roots.has(k)&&x.type!=='gatha')fail('root '+k);
   const ref='mnd6.'+section+'#s'+String(++n).padStart(2,'0');map.set(ref,{sutta_ref:ref,bjt_anchor:FILE+'/'+p+'-'+i,pali:x.text,sinhala:y.text});
  }
 }
 sizes.push(n);if(map.size!==80||sizes.join(',')!==sizesExpected.join(','))fail('coverage');return map;
}
