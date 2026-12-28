// Pinned twelfth chapter: no source passages embedded.
const FILE='kn-mn-6',counts=[10, 9, 10, 11, 10, 9, 9, 9, 12, 9, 11, 11, 8, 8, 11],sizesExpected=[5, 5, 5, 5, 5, 5, 5, 5, 4, 5, 5, 5, 5, 4, 5, 4, 5];
const headings=new Map([["113:8", 1], ["114:6", 2], ["115:5", 3], ["116:3", 4], ["117:0", 5], ["117:8", 6], ["118:6", 7], ["119:5", 8], ["120:4", 9], ["121:2", 10], ["121:10", 11], ["122:6", 12], ["123:5", 13], ["124:2", 14], ["124:9", 15], ["125:6", 16], ["126:5", 17]]);
const roots=new Set([...headings.keys()].map(k=>{const [p,i]=k.split(':').map(Number);return p+':'+(i+1)}));
const repeats=new Set(["114:5", "115:4", "116:2", "116:10", "117:7", "118:5", "119:4", "120:3", "121:1", "121:9", "122:5", "123:4", "124:1", "124:8", "125:5", "126:4", "127:4"]);
const transitions=new Set(["114:4", "115:3", "116:1", "116:9", "117:6", "118:4", "119:3", "120:2", "121:0", "121:8", "122:4", "123:3", "124:0", "124:7", "125:4", "126:3", "127:3"]);
const cited=new Set([]);
const fail=k=>{throw Error('Culaviyuha alignment: '+k)};
export async function buildMndCulaviyuhaMap(book){
 const pages=book?.pages;if(book?.filename!==FILE||pages?.length!==152||pages.slice(113,128).some((p,i)=>p.pageNum!==388+2*i))fail('edition');
 // Authenticates all exact paired rows, speaker markers and both chapter
 // boundaries with a one-way hash; no publisher passage is embedded here.
 const witness=[];
 for(let p=113;p<128;p++){
  const a=pages[p].pali.entries,b=pages[p].sinh.entries;
  if(a.length!==counts[p-113]||b.length!==counts[p-113])fail('row count '+p);
  for(let i=0;i<a.length;i++){
   if(p===113&&i<4||p===127&&i>10)continue;
   for(const [lane,r] of [['pali',a[i]],['sinh',b[i]]])witness.push([p,i,lane,r.type,r.level??null,r.text]);
  }
 }
 const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(witness))))).map(b=>b.toString(16).padStart(2,'0')).join('');
 if(digest!=='a297c4ed59cd3c18fea52df97fab196f5f49fc89976def58ccd08eafa1280675')fail('exact boundary and row witness');
 let section=0,n=0;const map=new Map(),sizes=[];
 for(let p=113;p<128;p++){
 const a=pages[p].pali.entries,b=pages[p].sinh.entries;if(a.length!==counts[p-113]||b.length!==counts[p-113])fail('row count '+p);
 for(let i=0;i<a.length;i++){
 if(p===113&&i<8||p===127&&i>=5)continue;const k=p+':'+i,x=a[i],y=b[i];
 if(headings.has(k)){if(section)sizes.push(n);section=headings.get(k);n=0;if([x,y].some(r=>r.type!=='heading'||r.level!==1||r.text!=='12. '+section+'.'))fail('section '+k);continue}
 if(repeats.has(k)||transitions.has(k))continue;
 if(!section||!x.text.trim()||!y.text.trim()||x.type!==(roots.has(k)||cited.has(k)?'gatha':'paragraph')||y.type!=='paragraph')fail('row '+k);
 const ref='mnd12.'+section+'#s'+String(++n).padStart(2,'0');map.set(ref,{sutta_ref:ref,bjt_anchor:FILE+'/'+p+'-'+i,pali:x.text,sinhala:y.text});
 }}
 sizes.push(n);if(map.size!==82||sizes.join(',')!==sizesExpected.join(','))fail('coverage');return map;
}
