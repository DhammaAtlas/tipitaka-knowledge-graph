// Pinned eighth chapter: no source passages embedded.
const FILE='kn-mn-6',counts=[9, 6, 10, 6, 5, 8, 11, 10, 9, 7, 9, 3, 2, 3, 13],sizesExpected=[5, 5, 5, 5, 5, 5, 5, 5, 4, 6, 10];
const headings=new Map([["29:7", 1], ["31:0", 2], ["31:8", 3], ["33:0", 4], ["34:3", 5], ["35:3", 6], ["36:0", 7], ["36:8", 8], ["37:6", 9], ["38:4", 10], ["39:7", 11]]);
const roots=new Set([...headings.keys()].map(k=>{const [p,i]=k.split(':').map(Number);return p+':'+(i+1)}));
const repeats=new Set(["30:5", "31:7", "32:5", "34:2", "35:2", "35:10", "36:7", "37:5", "38:3", "39:6", "43:2"]);
const transitions=new Set([...repeats].map(k=>{const [p,i]=k.split(':').map(Number);return p+':'+(i-1)}));
const fail=k=>{throw Error('Pasura alignment: '+k)},clean=s=>s.replace(/[\u200c\u200d]/g,'');
export function buildMndPasuraMap(book){
 const pages=book?.pages;if(book?.filename!==FILE||pages?.length!==152||pages.slice(29,44).some((p,i)=>p.pageNum!==220+2*i))fail('edition');
 for(const [p,i,l,t,n,v] of [[29,5,'pali','heading',2,'පසූරසුත්තනිද්දෙසො'],[29,5,'sinh','heading',2,'පසූරසූත්‍රනිර්දේශය'],[43,3,'pali','centered',1,'පසූරසුත්තනිද්දෙසො අට්ඨමො.'],[43,3,'sinh','centered',1,'අටවැනි ‘පසූර’ සූත්‍ර නිර්දෙශය යි.'],[43,5,'pali','heading',2,'මාගන්දියසුත්තනිද්දෙසො'],[43,5,'sinh','heading',2,'මාගණ්දියසූත්‍රනිර්දේශය']]){const r=pages[p][l].entries[i];if(r.type!==t||r.level!==n||clean(r.text)!==clean(v))fail('boundary '+p+':'+i)}
 for(const lane of ['pali','sinh']){for(const [p,i,num] of [[29,4,'8.'],[43,4,'9.']]){const r=pages[p][lane].entries[i];if(r.type!=='centered'||r.text!==num)fail('chapter marker')}}
 for(const [l,v] of [['pali','අථ පසූරසුත්තනිද්දෙසො වුච්චති:'],['sinh','ඉක්බිති පසූරසූත්‍රනිර්දෙශය කියනු ලැබේ.']]){const r=pages[29][l].entries[6];if(r.type!=='unindented'||clean(r.text)!==clean(v))fail('opening attribution')}
 let section=0,n=0;const map=new Map(),sizes=[];
 for(let p=29;p<44;p++){
 const a=pages[p].pali.entries,b=pages[p].sinh.entries;if(a.length!==counts[p-29]||b.length!==counts[p-29])fail('row count '+p);
 for(let i=0;i<a.length;i++){
 if(p===29&&i<7||p===43&&i>=3)continue;const k=p+':'+i,x=a[i],y=b[i];
 if(headings.has(k)){if(section)sizes.push(n);section=headings.get(k);n=0;if([x,y].some(r=>r.type!=='heading'||r.level!==1||r.text!=='8. '+section+'.'))fail('section '+k);continue}
 if(k==='39:0'){if(x.type!=='gatha'||x.level!==1||y.type!=='paragraph'||!/-\s*පෙ\s*-/.test(x.text)||!y.text.includes('(4. 6.'))fail('abbreviated cross-reference');continue}
 if(repeats.has(k)){if(x.type!=='gatha'||y.type!=='paragraph'||!/-\s*පෙ\s*-/.test(y.text))fail('reprise '+k);continue}
 if(transitions.has(k)){if(x.type!=='unindented'||y.type!=='unindented'||x.text!=='තෙනාහ භගවා:'||!y.text.trim())fail('marker '+k);continue}
 if(!section||!x.text.trim()||!y.text.trim()||x.type!==(roots.has(k)?'gatha':'paragraph')||y.type!=='paragraph')fail('row '+k);
 const ref='mnd8.'+section+'#s'+String(++n).padStart(2,'0');map.set(ref,{sutta_ref:ref,bjt_anchor:FILE+'/'+p+'-'+i,pali:x.text,sinhala:y.text});
 }}
 sizes.push(n);if(map.size!==60||sizes.join(',')!==sizesExpected.join(','))fail('coverage');return map;
}
