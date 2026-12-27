// Pinned ninth chapter: no source passages embedded.
const FILE='kn-mn-6',counts=[13,8,1,7,7,2,5,7,8,8,8,6,6,10,5,4,7,8,9],sizesExpected=[3,2,5,4,6,6,5,3,5,17,9,8,4];
const headings=new Map([["43:7",1],["44:0",2],["44:4",3],["46:3",4],["47:3",5],["49:3",6],["51:0",7],["52:0",8],["52:6",9],["53:6",10],["56:7",11],["59:0",12],["60:4",13]]);
const roots=new Set([...headings.keys()].map(k=>{const [p,i]=k.split(':').map(Number);return p+':'+(i+1)}));
const repeats=new Set(["43:12","44:3","46:2","47:2","49:2","50:6","51:7","52:5","53:5","56:3","56:6","58:3","60:3","61:2"]);
const transitions=new Set(["43:11","46:1","47:1","49:1","50:5","51:6","52:4","53:4","56:5","58:2","60:2","61:1"]);
const cited=new Set(["54:1","57:1","59:3"]);
const fail=k=>{throw Error('Magandiya alignment: '+k)};
export async function buildMndMagandiyaMap(book){
 const pages=book?.pages;if(book?.filename!==FILE||pages?.length!==152||pages.slice(43,62).some((p,i)=>p.pageNum!==248+2*i))fail('edition');
 // Authenticates all exact paired rows, speaker markers and both chapter
 // boundaries with a one-way hash; no publisher passage is embedded here.
 const witness=[];
 for(let p=43;p<62;p++){
  const a=pages[p].pali.entries,b=pages[p].sinh.entries;
  if(a.length!==counts[p-43]||b.length!==counts[p-43])fail('row count '+p);
  for(let i=0;i<a.length;i++){
   if(p===43&&i<3||p===61&&i>5)continue;
   for(const [lane,r] of [['pali',a[i]],['sinh',b[i]]])witness.push([p,i,lane,r.type,r.level??null,r.text]);
  }
 }
 const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(witness))))).map(b=>b.toString(16).padStart(2,'0')).join('');
 if(digest!=='0b7e7550c72c9d33e9ab6b7d735bab3d89b7831214951771cbe1583c16b51133')fail('exact boundary and row witness');
 let section=0,n=0;const map=new Map(),sizes=[];
 for(let p=43;p<62;p++){
 const a=pages[p].pali.entries,b=pages[p].sinh.entries;if(a.length!==counts[p-43]||b.length!==counts[p-43])fail('row count '+p);
 for(let i=0;i<a.length;i++){
 if(p===43&&i<7||p===61&&i>=3)continue;const k=p+':'+i,x=a[i],y=b[i];
 if(headings.has(k)){if(section)sizes.push(n);section=headings.get(k);n=0;if([x,y].some(r=>r.type!=='heading'||r.level!==1||r.text!=='9. '+section+'.'))fail('section '+k);continue}
 if(repeats.has(k)||transitions.has(k))continue;
 if(!section||!x.text.trim()||!y.text.trim()||x.type!==(roots.has(k)||cited.has(k)?'gatha':'paragraph')||y.type!=='paragraph')fail('row '+k);
 const ref='mnd9.'+section+'#s'+String(++n).padStart(2,'0');map.set(ref,{sutta_ref:ref,bjt_anchor:FILE+'/'+p+'-'+i,pali:x.text,sinhala:y.text});
 }}
 sizes.push(n);if(map.size!==77||sizes.join(',')!==sizesExpected.join(','))fail('coverage');return map;
}
