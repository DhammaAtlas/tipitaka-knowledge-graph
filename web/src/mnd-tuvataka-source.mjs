// Pinned fourteenth chapter: no source passages embedded.
const FILE='kn-mn-14',counts=[12, 5, 4, 7, 3, 3, 7, 8, 11, 8, 7, 2, 1, 2, 7, 4, 6, 14, 7, 4, 4, 6, 5, 4, 7, 3, 3, 8, 2, 6, 7, 6, 5, 6, 2, 2, 6, 4, 6, 4, 8, 4, 7, 8, 7, 7],sizesExpected=[20, 12, 5, 5, 5, 4, 32, 11, 5, 4, 12, 8, 10, 5, 7, 19, 7, 5, 6, 5];
const headings=new Map([["0:3", 1], ["3:5", 2], ["7:0", 3], ["8:0", 4], ["8:8", 5], ["9:5", 6], ["10:4", 7], ["18:4", 8], ["21:3", 9], ["23:0", 10], ["24:3", 11], ["27:5", 12], ["30:0", 13], ["32:0", 14], ["33:3", 15], ["36:3", 16], ["40:5", 17], ["42:3", 18], ["43:4", 19], ["44:5", 20]]);
const roots=new Set([...headings.keys()].map(k=>{const [p,i]=k.split(':').map(Number);return p+':'+(i+1)}));
const repeats=new Set(["3:4", "6:6", "7:7", "8:7", "9:4", "10:3", "18:3", "21:2", "22:4", "24:2", "27:4", "29:5", "31:5", "33:2", "36:2", "40:4", "42:2", "43:3", "44:4", "45:5"]);
const transitions=new Set(["0:2", "3:3", "6:5", "7:6", "8:6", "9:3", "10:2", "14:2", "16:1", "16:3", "17:5", "17:6", "17:9", "17:10", "17:12", "18:2", "21:1", "22:3", "24:1", "27:3", "29:4", "31:4", "33:1", "36:1", "40:3", "42:1", "43:2", "44:3", "45:4"]);
const cited=new Set(["14:1", "14:4", "16:5", "17:0", "17:1", "17:2", "17:3", "17:4", "17:8", "17:11", "31:1", "31:2"]);
const fail=k=>{throw Error('Tuvataka alignment: '+k)};
export async function buildMndTuvatakaMap(book){
 const pages=book?.pages;if(book?.filename!==FILE||pages?.length!==133||pages.slice(0,47).some((p,i)=>p.pageNum!==466+2*i))fail('edition');
 // Authenticates all exact paired rows, speaker markers and both chapter
 // boundaries with a one-way hash; no publisher passage is embedded here.
 const witness=[];
 for(let p=0;p<46;p++){
  const a=pages[p].pali.entries,b=pages[p].sinh.entries;
  if(a.length!==counts[p]||b.length!==counts[p])fail('row count '+p);
  for(let i=0;i<a.length;i++){
   for(const [lane,r] of [['pali',a[i]],['sinh',b[i]]])witness.push([p,i,lane,r.type,r.level??null,r.text]);
  }
 }
 for(let i=0;i<3;i++)for(const lane of ['pali','sinh']){const r=pages[46][lane].entries[i];witness.push([46,i,lane,r.type,r.level??null,r.text])}
 const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(witness))))).map(b=>b.toString(16).padStart(2,'0')).join('');
 if(digest!=='1f4b49045bcb58ff3d490ff27910cc13f0572b6587c102a75a1f2205c6164150')fail('exact boundary and row witness');
 let section=0,n=0;const map=new Map(),sizes=[];
 for(let p=0;p<46;p++){
 const a=pages[p].pali.entries,b=pages[p].sinh.entries;if(a.length!==counts[p]||b.length!==counts[p])fail('row count '+p);
 for(let i=0;i<a.length;i++){
 if(p===0&&i<3||p===45&&i>=6)continue;const k=p+':'+i,x=a[i],y=b[i];
 if(headings.has(k)){if(section)sizes.push(n);section=headings.get(k);n=0;if([x,y].some(r=>r.type!=='heading'||r.level!==1||r.text!=='14. '+section+'.'))fail('section '+k);continue}
 if(repeats.has(k)||transitions.has(k))continue;
 if(!section||!x.text.trim()||!y.text.trim()||x.type!==(roots.has(k)||cited.has(k)?'gatha':'paragraph')||y.type!=='paragraph')fail('row '+k);
 const ref='mnd14.'+section+'#s'+String(++n).padStart(2,'0');map.set(ref,{sutta_ref:ref,bjt_anchor:FILE+'/'+p+'-'+i,pali:x.text,sinhala:y.text});
 }}
 sizes.push(n);if(map.size!==187||sizes.join(',')!==sizesExpected.join(','))fail('coverage');return map;
}
