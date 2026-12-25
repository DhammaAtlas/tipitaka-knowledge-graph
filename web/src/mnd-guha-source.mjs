// Pinned second Mahāniddesa chapter: exact native rows, no expansion of reprises.
const FILE='kn-mn',counts=[9,6,4,4,4,8,5,10,2,6,3,8,3,4,11,7,6,1,5,6,7,4,3,2,8,8,3,11];
const headings=new Map([['15:3',1],['20:5',2],['24:3',3],['26:5',4],['31:3',5],['34:0',6],['35:5',7],['39:2',8]]);
const roots=new Set(['15:4','20:6','24:4','26:6','31:4','34:1','35:6','39:3']);
const repeats=new Set(['20:4','24:2','26:4','31:2','33:4','35:4','39:1','42:2']);
const transitions=new Set(['15:7','16:2','16:4','17:0','20:3','22:0','22:2','22:5','22:8','24:1','26:3','31:1','33:3','35:3','39:0','42:1']);
const fail=loc=>{throw Error('Guhaṭṭhaka alignment: '+loc);},clean=s=>s.replace(/[\u200c\u200d]/g,'');
export function buildMndGuhaMap(book){
 const pages=book?.pages;if(book?.filename!==FILE||pages?.length!==80||pages.slice(15,43).some((p,i)=>p.pageNum!==32+2*i))fail('edition');
 for(const [p,i,pa,si,type,level] of [[15,1,'ගුහට්ඨකසුත්තනිද්දෙසො','ගුහට්ඨකසූත්‍රනිර්දේශය','heading',2],[42,3,'ගුහට්ඨකසුත්තනිද්දෙසො දුතියො.','දෙවැනි වූ ගුහට්ඨකසූත්‍රනිර්දෙශය යි.','centered',1],[42,5,'දුට්ඨට්ඨකසුත්තනිද්දෙසො.','දුට්ඨට්ඨකසූත්‍රනිර්දේශය','heading',2]])for(const [lane,expected] of [['pali',pa],['sinh',si]]){const r=pages[p][lane].entries[i];if(r.type!==type||r.level!==level||clean(r.text)!==clean(expected))fail('boundary '+p+':'+i);}
 for(const [p,i,s] of [[15,0,'2.'],[42,4,'3.']])for(const lane of ['pali','sinh']){const r=pages[p][lane].entries[i];if(r.type!=='centered'||r.text!==s)fail('chapter number');}
 let section=0,n=0;const map=new Map(),anchor=(p,i)=>FILE+'/'+p+'-'+i;
 for(let p=15;p<=42;p++){
  const a=pages[p].pali.entries,b=pages[p].sinh.entries;if(a.length!==counts[p-15]||b.length!==counts[p-15])fail('row count '+p);
  for(let i=0;i<a.length;i++){
   if(p===15&&i<3||p===42&&i>=3)continue;
   const k=p+':'+i,x=a[i],y=b[i];
   if(headings.has(k)){section=headings.get(k);n=0;if([x,y].some(r=>r.type!=='heading'||r.level!==1||r.text!=='2. '+section+'.'))fail('section '+k);continue;}
   if(repeats.has(k)){if(x.type!=='gatha'||y.type!=='paragraph'||!y.text.includes('-පෙ-'))fail('reprise '+k);continue;}
   if(transitions.has(k)){if(!['තෙනාහ භගවා:','වුත්තං හෙතං භගවතා:','වුත්තම්පි හෙතං භගවතා:'].includes(x.text)||x.type!==y.type||!['paragraph','unindented'].includes(y.type)||!y.text.trim())fail('marker '+k);continue;}
   if(k==='40:7'){if(x.type!=='gatha'||y.type!=='paragraph'||y.text!=='')fail('range tail');continue;}
   if(!section||!x.text.trim()||!y.text.trim()||y.type!=='paragraph'||!['paragraph','gatha'].includes(x.type))fail('row '+k);
   if(roots.has(k)&&x.type!=='gatha')fail('root '+k);
   const ref='mnd2.'+section+'#s'+String(++n).padStart(2,'0'),row={sutta_ref:ref,bjt_anchor:anchor(p,i),pali:x.text,sinhala:y.text};
   if(k==='40:6'){if(!x.text.startsWith('3. ')||!a[i+1].text.startsWith('4. ')||!y.text.startsWith('3-4. ')||b[i+1].text!=='')fail('range');const coord=j=>({page_idx:p,entry_idx:j});row.pali+='\n'+a[i+1].text;row.source_entries={pali:[coord(i),coord(i+1)],sinhala:[coord(i)]};row.bjt_anchor_end=anchor(p,i+1);}
   map.set(ref,row);
  }
 }
 if(section!==8||map.size!==114||[...map.values()].filter(r=>r.source_entries).length!==1)fail('coverage');
 return map;
}
