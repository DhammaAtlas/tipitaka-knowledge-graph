// Pinned eleventh chapter: no source passages embedded.
const FILE='kn-mn-6',counts=[12, 4, 6, 4, 6, 8, 4, 9, 8, 6, 3, 3, 5, 8, 8, 9, 4, 5, 9, 8, 8, 7, 10],sizesExpected=[8, 6, 5, 8, 5, 6, 8, 5, 5, 5, 7, 5, 5, 5, 3, 5];
const headings=new Map([["91:9", 1], ["93:4", 2], ["95:3", 3], ["96:5", 4], ["98:4", 5], ["99:3", 6], ["100:4", 7], ["103:3", 8], ["104:6", 9], ["105:6", 10], ["106:6", 11], ["108:3", 12], ["109:6", 13], ["110:5", 14], ["111:5", 15], ["112:3", 16]]);
const roots=new Set([...headings.keys()].map(k=>{const [p,i]=k.split(':').map(Number);return p+':'+(i+1)}));
const repeats=new Set(["93:3", "95:2", "96:4", "98:3", "99:2", "100:3", "103:2", "104:5", "105:5", "106:5", "108:2", "109:5", "110:4", "111:4", "112:2", "113:3"]);
const transitions=new Set(["93:2", "95:1", "96:3", "98:2", "99:1", "100:2", "103:1", "104:4", "105:4", "106:4", "108:1", "109:4", "110:3", "111:3", "112:1", "113:2"]);
const cited=new Set(["97:3"]);
const fail=k=>{throw Error('Kalahavivada alignment: '+k)};
export async function buildMndKalahavivadaMap(book){
 const pages=book?.pages;if(book?.filename!==FILE||pages?.length!==152||pages.slice(91,114).some((p,i)=>p.pageNum!==344+2*i))fail('edition');
 // Authenticates all exact paired rows, speaker markers and both chapter
 // boundaries with a one-way hash; no publisher passage is embedded here.
 const witness=[];
 for(let p=91;p<114;p++){
  const a=pages[p].pali.entries,b=pages[p].sinh.entries;
  if(a.length!==counts[p-91]||b.length!==counts[p-91])fail('row count '+p);
  for(let i=0;i<a.length;i++){
   if(p===91&&i<5||p===113&&i>8)continue;
   for(const [lane,r] of [['pali',a[i]],['sinh',b[i]]])witness.push([p,i,lane,r.type,r.level??null,r.text]);
  }
 }
 const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(witness))))).map(b=>b.toString(16).padStart(2,'0')).join('');
 if(digest!=='6e40db277383f1f001e4461799163080c033051c0050c218866a6847c8acbfe3')fail('exact boundary and row witness');
 let section=0,n=0;const map=new Map(),sizes=[];
 for(let p=91;p<114;p++){
 const a=pages[p].pali.entries,b=pages[p].sinh.entries;if(a.length!==counts[p-91]||b.length!==counts[p-91])fail('row count '+p);
 for(let i=0;i<a.length;i++){
 if(p===91&&i<9||p===113&&i>=4)continue;const k=p+':'+i,x=a[i],y=b[i];
 if(headings.has(k)){if(section)sizes.push(n);section=headings.get(k);n=0;if([x,y].some(r=>r.type!=='heading'||r.level!==1||r.text!=='11. '+section+'.'))fail('section '+k);continue}
 if(repeats.has(k)||transitions.has(k))continue;
 if(!section||!x.text.trim()||!y.text.trim()||x.type!==(roots.has(k)||cited.has(k)?'gatha':'paragraph')||y.type!=='paragraph')fail('row '+k);
 const ref='mnd11.'+section+'#s'+String(++n).padStart(2,'0');map.set(ref,{sutta_ref:ref,bjt_anchor:FILE+'/'+p+'-'+i,pali:x.text,sinhala:y.text});
 }}
 sizes.push(n);if(map.size!==91||sizes.join(',')!==sizesExpected.join(','))fail('coverage');return map;
}
