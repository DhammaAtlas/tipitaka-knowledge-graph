// Pinned thirteenth chapter: no source passages embedded.
const FILE='kn-mn-6',counts=[11, 9, 8, 8, 8, 4, 7, 9, 8, 8, 11, 10, 9, 8, 7, 8, 8, 6, 5, 8, 5, 8, 7, 6, 4],sizesExpected=[5, 5, 5, 6, 5, 5, 6, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 22];
const headings=new Map([["127:9", 1], ["128:6", 2], ["129:5", 3], ["130:5", 4], ["131:6", 5], ["133:2", 6], ["134:3", 7], ["135:3", 8], ["136:3", 9], ["137:3", 10], ["138:0", 11], ["138:8", 12], ["139:6", 13], ["140:5", 14], ["141:5", 15], ["142:6", 16], ["143:6", 17], ["145:0", 18], ["146:3", 19], ["147:3", 20]]);
const roots=new Set([...headings.keys()].map(k=>{const [p,i]=k.split(':').map(Number);return p+':'+(i+1)}));
const repeats=new Set(["128:5", "129:4", "130:4", "131:5", "133:1", "134:2", "135:2", "136:2", "137:2", "137:10", "138:7", "139:5", "140:4", "141:4", "142:5", "143:5", "144:5", "146:2", "147:2", "151:2"]);
const transitions=new Set(["128:4", "129:3", "130:3", "131:4", "133:0", "134:1", "135:1", "136:1", "137:1", "137:9", "138:6", "139:4", "140:3", "141:3", "142:4", "143:4", "144:4", "146:1", "147:1", "148:1", "151:1"]);
const cited=new Set(["148:2", "148:3", "148:4", "148:5", "149:4", "149:5", "150:1", "150:2", "150:3"]);
const fail=k=>{throw Error('Mahaviyuha alignment: '+k)};
export async function buildMndMahaviyuhaMap(book){
 const pages=book?.pages;if(book?.filename!==FILE||pages?.length!==152||pages.slice(127,152).some((p,i)=>p.pageNum!==416+2*i))fail('edition');
 // Authenticates all exact paired rows, speaker markers and both chapter
 // boundaries with a one-way hash; no publisher passage is embedded here.
 const witness=[];
 for(let p=127;p<152;p++){
  const a=pages[p].pali.entries,b=pages[p].sinh.entries;
  if(a.length!==counts[p-127]||b.length!==counts[p-127])fail('row count '+p);
  for(let i=0;i<a.length;i++){
   if(p===127&&i<5)continue;
   for(const [lane,r] of [['pali',a[i]],['sinh',b[i]]])witness.push([p,i,lane,r.type,r.level??null,r.text]);
  }
 }
 const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(witness))))).map(b=>b.toString(16).padStart(2,'0')).join('');
 if(digest!=='92a69eb2b905f890228388c912c4a7a4f45330a78338cde30ac55fbbf8d27b30')fail('exact boundary and row witness');
 let section=0,n=0;const map=new Map(),sizes=[];
 for(let p=127;p<152;p++){
 const a=pages[p].pali.entries,b=pages[p].sinh.entries;if(a.length!==counts[p-127]||b.length!==counts[p-127])fail('row count '+p);
 for(let i=0;i<a.length;i++){
 if(p===127&&i<9||p===151&&i>=3)continue;const k=p+':'+i,x=a[i],y=b[i];
 if(headings.has(k)){if(section)sizes.push(n);section=headings.get(k);n=0;if([x,y].some(r=>r.type!=='heading'||r.level!==1||r.text!=='13. '+section+'.'))fail('section '+k);continue}
 if(repeats.has(k)||transitions.has(k))continue;
 if(!section||!x.text.trim()||!y.text.trim()||x.type!==(roots.has(k)||cited.has(k)?'gatha':'paragraph')||y.type!=='paragraph')fail('row '+k);
 const ref='mnd13.'+section+'#s'+String(++n).padStart(2,'0');map.set(ref,{sutta_ref:ref,bjt_anchor:FILE+'/'+p+'-'+i,pali:x.text,sinhala:y.text});
 }}
 sizes.push(n);if(map.size!==119||sizes.join(',')!==sizesExpected.join(','))fail('coverage');return map;
}
