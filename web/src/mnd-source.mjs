// Exact native first Mahāniddesa chapter. No reconstructed abbreviated source.
const FILE='kn-mn',counts=[9,6,7,10,4,3,6,11,3,5,15,8,3,3,7];
const headings=new Map([['0:5',1],['2:2',2],['3:6',3],['6:4',4],['7:9',5],['11:6',6]]);
const roots=new Set(['0:6','2:3','3:7','6:5','7:10','11:7']);
const repeats=new Set(['2:1','3:5','6:3','7:8','11:5','14:5']);
const transitions=new Set(['3:4','6:2','7:7','9:3','10:0','10:9','10:13','11:4','13:1','14:4']);
const ranges=new Map([['10:2',1],['10:4',3],['10:6',5]]),tails=new Set(['10:3','10:5','10:7']);
const unindented=new Set(['10:8','10:12','11:0','14:3']);
const fail=loc=>{throw Error('Mahāniddesa alignment: '+loc);};
const clean=s=>s.replace(/[\u200c\u200d]/g,'');
export function buildMndKamaMap(book){
 const pages=book?.pages;if(book?.filename!==FILE||pages?.length!==80||pages.slice(0,16).some((p,i)=>p.pageNum!==2*(i+1)))fail('edition');
 for(const [p,i,pa,si,type,level] of [[0,4,'කාමසුත්තනිද්දෙසො','කාමසූත්‍රනිර්දේශය','heading',2],[14,6,'කාමසුත්තනිද්දෙසො පඨමො සමත්තො.','පළමුවැනි කාමසූත්‍ර නිර්දෙශය සමාප්ත යි.','centered',1],[15,1,'ගුහට්ඨකසුත්තනිද්දෙසො','ගුහට්ඨකසූත්‍රනිර්දේශය','heading',2]]){
  for(const [lane,expected] of [['pali',pa],['sinh',si]]){const r=pages[p][lane].entries[i];if(r.type!==type||r.level!==level||clean(r.text)!==clean(expected))fail('boundary '+p+':'+i);}
 }
 if(pages[15].pali.entries[0].text!=='2.'||pages[15].sinh.entries[0].text!=='2.')fail('next chapter');
 let section=0,n=0;const map=new Map(),anchor=(p,i)=>FILE+'/'+p+'-'+i;
 for(let p=0;p<counts.length;p++){
  const a=pages[p].pali.entries,b=pages[p].sinh.entries;if(a.length!==counts[p]||b.length!==counts[p])fail('row count '+p);
  for(let i=0;i<a.length;i++){
   if(p===0&&i<5||p===14&&i===6)continue;
   const k=p+':'+i,x=a[i],y=b[i];
   if(headings.has(k)){section=headings.get(k);n=0;if([x,y].some(r=>r.type!=='heading'||r.level!==1||r.text!=='1. '+section+'.'))fail('section '+k);continue;}
   if(repeats.has(k)){if(x.type!=='gatha'||y.type!=='paragraph'||!y.text.includes('-පෙ-'))fail('reprise '+k);continue;}
   if(transitions.has(k)){if(!['තෙනාහ භගවා:','වුත්තං හෙතං භගවතා:'].includes(x.text)||x.type!==y.type||!['paragraph','unindented'].includes(y.type)||!y.text.trim())fail('marker '+k);continue;}
   if(tails.has(k)){if(x.type!=='gatha'||y.type!=='paragraph'||y.text!=='')fail('shared tail '+k);continue;}
   if(!section||!x.text.trim()||!y.text.trim()||!(y.type==='paragraph'&&['paragraph','gatha'].includes(x.type)||unindented.has(k)&&x.type==='unindented'&&y.type==='unindented'))fail('row '+k);
   if(roots.has(k)&&x.type!==(k==='11:7'?'paragraph':'gatha'))fail('root '+k);
   const ref='mnd1.'+section+'#s'+String(++n).padStart(2,'0'),row={sutta_ref:ref,bjt_anchor:anchor(p,i),pali:x.text,sinhala:y.text};
   if(ranges.has(k)){
    const v=ranges.get(k);if(!y.text.startsWith(v+' – '+(v+1)+'.')||!x.text.startsWith(v+'. ')||!a[i+1].text.startsWith((v+1)+'. ')||b[i+1].text!=='')fail('range '+k);
    const coord=j=>({page_idx:p,entry_idx:j});row.pali+='\n'+a[i+1].text;row.source_entries={pali:[coord(i),coord(i+1)],sinhala:[coord(i)]};row.bjt_anchor_end=anchor(p,i+1);
   }
   map.set(ref,row);
  }
 }
 if(section!==6||map.size!==69||[...map.values()].filter(r=>r.source_entries).length!==3)fail('coverage');
 return map;
}
