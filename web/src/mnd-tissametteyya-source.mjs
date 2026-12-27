// Pinned seventh chapter: no source passages embedded.
const FILE='kn-mn-6',counts=[11,4,7,5,6,5,7,3,6,7,7,3,6,7,9,9],sizesExpected=[11,8,6,6,3,5,6,4,5,4];
const headings=new Map([['14:9',1],['17:0',2],['19:0',3],['20:4',4],['22:3',5],['23:3',6],['24:4',7],['26:3',8],['27:4',9],['28:5',10]]);
const roots=new Set([...headings.keys()].map(k=>{const [p,i]=k.split(':').map(Number);return p+':'+(i+1)}));
const repeats=new Set(['16:6','18:5','20:3','22:2','23:2','24:3','26:2','27:3','28:4','29:2']);
const transitions=new Set([...repeats].filter(k=>k!=='16:6').map(k=>{const [p,i]=k.split(':').map(Number);return p+':'+(i-1)}));
const fail=k=>{throw Error('Tissametteyya alignment: '+k)},clean=s=>s.replace(/[\u200c\u200d]/g,'');
export function buildMndTissametteyyaMap(book){
 const pages=book?.pages;if(book?.filename!==FILE||pages?.length!==152||pages.slice(14,30).some((p,i)=>p.pageNum!==190+2*i))fail('edition');
 for(const [p,i,l,t,n,v] of [[14,7,'pali','heading',2,'තිස්සමෙත්තෙය්යසුත්තනිද්දෙසො'],[14,7,'sinh','heading',2,'තිස්‌සමෙත්‌තෙය්‍යසූත්‍රනිර්දේශය'],[29,3,'pali','centered',1,'තිස්සමෙත්තෙය්යසුත්තනිද්දෙසො සත්තමො.'],[29,3,'sinh','centered',1,'සත්වැනි තිස්සමෙත්තෙය්‍ය සූත්‍රනිර්දේශය යි.'],[29,5,'pali','heading',2,'පසූරසුත්තනිද්දෙසො'],[29,5,'sinh','heading',2,'පසූරසූත්‍රනිර්දේශය']]){const r=pages[p][l].entries[i];if(r.type!==t||r.level!==n||clean(r.text)!==clean(v))fail('boundary '+p+':'+i)}
 for(const lane of ['pali','sinh']){for(const [p,i,num] of [[14,6,'7.'],[29,4,'8.']]){const r=pages[p][lane].entries[i];if(r.type!=='centered'||r.text!==num)fail('chapter marker')}}
 for(const [l,v] of [['pali','අථ තිස්සමෙත්තෙය්යසුත්තනිද්දෙසො වුච්චති:{2}'],['sinh','ඉක්බිති තිස්සමෙත්තෙය්‍යසූත්‍රනිර්‍දෙශය කියනු ලැබේ.']]){const r=pages[14][l].entries[8];if(r.type!=='unindented'||clean(r.text)!==clean(v))fail('opening attribution')}
 let section=0,n=0;const map=new Map(),sizes=[];
 for(let p=14;p<30;p++){
 const a=pages[p].pali.entries,b=pages[p].sinh.entries;if(a.length!==counts[p-14]||b.length!==counts[p-14])fail('row count '+p);
 for(let i=0;i<a.length;i++){
 if(p===14&&i<9||p===29&&i>=3)continue;const k=p+':'+i,x=a[i],y=b[i];
 if(headings.has(k)){if(section)sizes.push(n);section=headings.get(k);n=0;if([x,y].some(r=>r.type!=='heading'||r.level!==1||r.text!=='7. '+section+'.'))fail('section '+k);continue}
 if(repeats.has(k)){if(x.type!=='gatha'||y.type!=='paragraph'||!/-\s*පෙ\s*-/.test(y.text))fail('reprise '+k);continue}
 if(transitions.has(k)){if(x.type!=='unindented'||y.type!=='unindented'||x.text!=='තෙනාහ භගවා:'||!y.text.trim())fail('marker '+k);continue}
 if(!section||!x.text.trim()||!y.text.trim()||x.type!==(roots.has(k)?'gatha':'paragraph')||y.type!=='paragraph')fail('row '+k);
 const ref='mnd7.'+section+'#s'+String(++n).padStart(2,'0');map.set(ref,{sutta_ref:ref,bjt_anchor:FILE+'/'+p+'-'+i,pali:x.text,sinhala:y.text});
 }}
 sizes.push(n);if(map.size!==58||sizes.join(',')!==sizesExpected.join(','))fail('coverage');return map;
}
