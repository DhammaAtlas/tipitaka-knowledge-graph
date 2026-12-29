// Pinned sixteenth chapter: no source passages embedded.
const FILE='kn-mn-14',counts=[11, 2, 7, 5, 3, 3, 2, 8, 8, 8, 3, 5, 3, 4, 3, 7, 5, 11, 6, 7, 13, 10, 4, 5, 4, 4, 9, 6, 2, 6, 2, 7, 7, 7, 3, 7, 6, 8, 4, 9, 2, 5, 4, 4, 3, 6, 8, 10, 7, 4, 6, 1, 5],sizesExpected=[6, 32, 23, 5, 5, 24, 18, 6, 6, 6, 3, 5, 5, 4, 6, 7, 8, 11, 9, 8, 14];
const headings=new Map([["80:7", 1], ["82:3", 2], ["89:6", 3], ["96:0", 4], ["97:3", 5], ["98:0", 6], ["101:7", 7], ["106:3", 8], ["107:3", 9], ["109:4", 10], ["111:5", 11], ["112:4", 12], ["113:5", 13], ["115:3", 14], ["116:3", 15], ["117:6", 16], ["119:5", 17], ["122:0", 18], ["125:3", 19], ["127:3", 20], ["128:4", 21]]);
const roots=new Set([...headings.keys()].map(k=>{const [p,i]=k.split(':').map(Number);return p+':'+(i+1)}));
const repeats=new Set(["82:2", "89:5", "95:6", "97:2", "97:10", "101:6", "106:2", "107:2", "109:3", "111:4", "112:3", "113:4", "115:2", "116:2", "117:5", "119:4", "121:4", "125:2", "127:2", "128:3", "132:2"]);
const transitions=new Set(["80:6", "82:1", "87:2", "87:5", "88:5", "89:1", "89:4", "92:2", "95:5", "97:1", "97:9", "99:1", "99:4", "100:5", "100:6", "100:9", "100:10", "101:5", "103:2", "104:1", "106:1", "107:1", "109:2", "111:3", "112:2", "113:3", "115:1", "116:1", "117:4", "119:2", "119:3", "121:3", "125:1", "126:2", "126:6", "127:1", "128:2", "132:1"]);
const cited=new Set(["83:0", "83:2", "87:1", "87:4", "88:3", "88:4", "89:0", "92:1", "99:6", "100:0", "100:1", "100:2", "100:3", "100:4", "100:8", "100:11", "101:1", "105:0", "119:0", "119:1", "126:0", "126:1", "126:5", "127:6", "127:7", "127:8", "129:2", "129:3", "130:0", "130:1", "130:2", "130:3"]);
const fail=k=>{throw Error('Sariputta alignment: '+k)};
export async function buildMndSariputtaMap(book){
 const pages=book?.pages;if(book?.filename!==FILE||pages?.length!==133||pages.slice(80,133).some((p,i)=>p.pageNum!==626+2*i))fail('edition');
 // Authenticates all exact paired rows, speaker markers and both chapter
 // boundaries with a one-way hash; no publisher passage is embedded here.
 const witness=[];
 for(let p=80;p<133;p++){
  const a=pages[p].pali.entries,b=pages[p].sinh.entries;
  if(a.length!==counts[p-80]||b.length!==counts[p-80])fail('row count '+p);
  for(let i=0;i<a.length;i++){
   for(const [lane,r] of [['pali',a[i]],['sinh',b[i]]])witness.push([p,i,lane,r.type,r.level??null,r.text]);
  }
 }
 const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(witness))))).map(b=>b.toString(16).padStart(2,'0')).join('');
 if(digest!=='d03f547397414002c1d1b73d5093cabb7b99599812c3b32af5202af4f3cd876f')fail('exact boundary and row witness');
 let section=0,n=0;const map=new Map(),sizes=[];
 for(let p=80;p<133;p++){
 const a=pages[p].pali.entries,b=pages[p].sinh.entries;if(a.length!==counts[p-80]||b.length!==counts[p-80])fail('row count '+p);
 for(let i=0;i<a.length;i++){
 if(p===80&&i<7||p===132&&i>=3)continue;const k=p+':'+i,x=a[i],y=b[i];
 if(headings.has(k)){if(section)sizes.push(n);section=headings.get(k);n=0;if([x,y].some(r=>r.type!=='heading'||r.level!==1||r.text!=='16. '+section+'.'))fail('section '+k);continue}
 if(repeats.has(k)||transitions.has(k))continue;
 if(!section||!x.text.trim()||!y.text.trim()||x.type!==(roots.has(k)||cited.has(k)?'gatha':'paragraph')||y.type!=='paragraph')fail('row '+k);
 const ref='mnd16.'+section+'#s'+String(++n).padStart(2,'0');map.set(ref,{sutta_ref:ref,bjt_anchor:FILE+'/'+p+'-'+i,pali:x.text,sinhala:y.text});
 }}
 sizes.push(n);if(map.size!==211||sizes.join(',')!==sizesExpected.join(','))fail('coverage');return map;
}
