// Pinned fifteenth chapter: no source passages embedded.
const FILE='kn-mn-14',counts=[6, 2, 15, 9, 3, 7, 7, 9, 10, 4, 2, 3, 2, 4, 6, 7, 6, 3, 9, 4, 8, 8, 10, 8, 7, 7, 8, 5, 8, 9, 6, 4, 7, 8, 11],sizesExpected=[23, 7, 10, 5, 17, 6, 4, 8, 9, 6, 5, 5, 5, 4, 5, 9, 13, 4, 5, 4];
const headings=new Map([["46:3", 1], ["49:6", 2], ["51:4", 3], ["53:6", 4], ["54:5", 5], ["60:0", 6], ["61:3", 7], ["62:3", 8], ["64:6", 9], ["66:5", 10], ["67:6", 11], ["68:6", 12], ["69:4", 13], ["70:4", 14], ["71:4", 15], ["72:5", 16], ["74:5", 17], ["77:0", 18], ["78:3", 19], ["79:4", 20]]);
const roots=new Set([...headings.keys()].map(k=>{const [p,i]=k.split(':').map(Number);return p+':'+(i+1)}));
const repeats=new Set(["49:5", "51:3", "53:5", "54:4", "59:3", "61:2", "62:2", "64:5", "66:4", "67:5", "68:5", "69:3", "70:3", "71:3", "72:4", "74:4", "76:5", "78:2", "79:3", "80:2"]);
const transitions=new Set(["49:4", "51:2", "52:2", "52:6", "53:3", "53:4", "54:3", "59:2", "61:1", "62:1", "64:3", "64:4", "66:3", "67:4", "68:4", "69:2", "70:2", "71:2", "72:3", "74:2", "74:3", "75:0", "75:3", "76:4", "78:1", "79:2", "80:1"]);
const cited=new Set(["48:0", "48:1", "48:2", "48:3", "48:4", "48:5", "48:6", "48:7", "48:8", "48:9", "48:10", "48:11", "48:12", "48:13", "48:14", "52:3", "52:4", "52:5", "53:2", "64:0", "64:1", "64:2", "73:2", "73:3", "73:4", "74:1", "75:1", "75:4", "75:5", "75:7", "75:8", "76:0"]);
const fail=k=>{throw Error('Attadanda alignment: '+k)};
export async function buildMndAttadandaMap(book){
 const pages=book?.pages;if(book?.filename!==FILE||pages?.length!==133||pages.slice(46,81).some((p,i)=>p.pageNum!==558+2*i))fail('edition');
 // Authenticates all exact paired rows, speaker markers and both chapter
 // boundaries with a one-way hash; no publisher passage is embedded here.
 const witness=[];
 for(let p=46;p<81;p++){
  const a=pages[p].pali.entries,b=pages[p].sinh.entries;
  if(a.length!==counts[p-46]||b.length!==counts[p-46])fail('row count '+p);
  for(let i=0;i<(p<80?a.length:6);i++){
   for(const [lane,r] of [['pali',a[i]],['sinh',b[i]]])witness.push([p,i,lane,r.type,r.level??null,r.text]);
  }
 }
 const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(witness))))).map(b=>b.toString(16).padStart(2,'0')).join('');
 if(digest!=='92f8432b12eeb90553026547699cfb2af2dbaf6015f80b74106439b600c64092')fail('exact boundary and row witness');
 let section=0,n=0;const map=new Map(),sizes=[];
 for(let p=46;p<81;p++){
 const a=pages[p].pali.entries,b=pages[p].sinh.entries;if(a.length!==counts[p-46]||b.length!==counts[p-46])fail('row count '+p);
 for(let i=0;i<a.length;i++){
 if(p===46&&i<3||p===80&&i>=3)continue;const k=p+':'+i,x=a[i],y=b[i];
 if(headings.has(k)){if(section)sizes.push(n);section=headings.get(k);n=0;if([x,y].some(r=>r.type!=='heading'||r.level!==1||r.text!=='15. '+section+'.'))fail('section '+k);continue}
 if(repeats.has(k)||transitions.has(k))continue;
 if(!section||!x.text.trim()||!y.text.trim()||x.type!==(roots.has(k)||cited.has(k)?'gatha':'paragraph')||y.type!=='paragraph')fail('row '+k);
 const ref='mnd15.'+section+'#s'+String(++n).padStart(2,'0');map.set(ref,{sutta_ref:ref,bjt_anchor:FILE+'/'+p+'-'+i,pali:x.text,sinhala:y.text});
 }}
 sizes.push(n);if(map.size!==154||sizes.join(',')!==sizesExpected.join(','))fail('coverage');return map;
}
