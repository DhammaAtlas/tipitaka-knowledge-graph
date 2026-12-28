// Pinned tenth chapter: no source passages embedded.
const FILE='kn-mn-6',counts=[9, 9, 2, 4, 4, 2, 1, 4, 4, 7, 3, 3, 4, 7, 4, 3, 6, 2, 2, 7, 3, 7, 2, 11, 7, 8, 8, 3, 7, 6, 12],sizesExpected=[5, 6, 8, 6, 26, 8, 7, 13, 4, 5, 3, 4, 4, 6];
const headings=new Map([["61:7", 1], ["62:6", 2], ["65:0", 3], ["69:0", 4], ["70:5", 5], ["77:3", 6], ["80:4", 7], ["82:4", 8], ["85:0", 9], ["86:0", 10], ["87:0", 11], ["87:6", 12], ["89:2", 13], ["90:2", 14]]);
const roots=new Set([...headings.keys()].map(k=>{const [p,i]=k.split(':').map(Number);return p+':'+(i+1)}));
const repeats=new Set(["62:5", "64:3", "68:3", "70:4", "77:2", "80:3", "82:3", "84:10", "85:6", "86:7", "87:5", "89:1", "90:1", "91:4"]);
const transitions=new Set(["62:4", "64:2", "68:2", "70:3", "77:1", "80:2", "82:2", "84:9", "85:5", "86:6", "87:4", "89:0", "90:0", "91:3"]);
const cited=new Set(["80:0", "84:0", "84:1", "84:2", "84:3", "84:4"]);
const fail=k=>{throw Error('Purabheda alignment: '+k)};
export async function buildMndPurabhedaMap(book){
 const pages=book?.pages;if(book?.filename!==FILE||pages?.length!==152||pages.slice(61,92).some((p,i)=>p.pageNum!==284+2*i))fail('edition');
 // Authenticates all exact paired rows, speaker markers and both chapter
 // boundaries with a one-way hash; no publisher passage is embedded here.
 const witness=[];
 for(let p=61;p<92;p++){
  const a=pages[p].pali.entries,b=pages[p].sinh.entries;
  if(a.length!==counts[p-61]||b.length!==counts[p-61])fail('row count '+p);
  for(let i=0;i<a.length;i++){
   if(p===61&&i<3||p===91&&i>9)continue;
   for(const [lane,r] of [['pali',a[i]],['sinh',b[i]]])witness.push([p,i,lane,r.type,r.level??null,r.text]);
  }
 }
 const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(witness))))).map(b=>b.toString(16).padStart(2,'0')).join('');
 if(digest!=='4ffec6beafbdd426b26fccf6aed38d9939be82e59910d419562e9db92838d6b4')fail('exact boundary and row witness');
 let section=0,n=0;const map=new Map(),sizes=[];
 for(let p=61;p<92;p++){
 const a=pages[p].pali.entries,b=pages[p].sinh.entries;if(a.length!==counts[p-61]||b.length!==counts[p-61])fail('row count '+p);
 for(let i=0;i<a.length;i++){
 if(p===61&&i<7||p===91&&i>=5)continue;const k=p+':'+i,x=a[i],y=b[i];
 if(headings.has(k)){if(section)sizes.push(n);section=headings.get(k);n=0;if([x,y].some(r=>r.type!=='heading'||r.level!==1||r.text!=='10. '+section+'.'))fail('section '+k);continue}
 if(repeats.has(k)||transitions.has(k))continue;
 if(!section||!x.text.trim()||!y.text.trim()||x.type!==(roots.has(k)||cited.has(k)?'gatha':'paragraph')||y.type!=='paragraph')fail('row '+k);
 const ref='mnd10.'+section+'#s'+String(++n).padStart(2,'0');map.set(ref,{sutta_ref:ref,bjt_anchor:FILE+'/'+p+'-'+i,pali:x.text,sinhala:y.text});
 }}
 sizes.push(n);if(map.size!==105||sizes.join(',')!==sizesExpected.join(','))fail('coverage');return map;
}
