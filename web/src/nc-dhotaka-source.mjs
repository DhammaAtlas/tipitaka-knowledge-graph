// Exact native Dhotaka exposition. No source passages in the public code.
const counts=[7, 6, 6, 4, 6, 6, 8, 8, 3, 7, 6, 8, 10];
const headings=["0:1", "1:3", "3:0", "5:3", "7:5", "9:2", "11:0", "12:0"];
const repeats=new Set(["1:2", "2:5", "5:2", "7:4", "9:1", "10:5", "11:7", "12:7"]);
const markers=new Set(["1:1", "2:4", "5:1", "7:3", "9:0", "10:4", "11:6", "12:6"]);
const cited=new Set(["4:0", "4:3", "6:3"]);
const fail=x=>{throw Error('Dhotaka exposition alignment: '+x)};
export async function buildNcDhotakaMap(book){
 const pages=book?.pages;if(book?.filename!=='kn-nc-5'||pages?.length!==144)fail('edition');
 const witness=[],map=new Map();let section=0,n=0;const sizes=[];
 for(let p=0;p<13;p++){
  if(pages[p].pageNum!==194+2*p)fail('printed page');
  for(const lane of ['pali','sinh']){
   const rows=pages[p][lane].entries;if(rows.length!==counts[p])fail('row count');
   rows.forEach((r,i)=>witness.push([p,i,lane,r.type,r.level??null,r.text]));
  }
 }
 for(const lane of ['pali','sinh']){ const r=pages[13][lane].entries[0];witness.push([13,0,lane,r.type,r.level??null,r.text]); }
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(witness))))).map(b=>b.toString(16).padStart(2,'0')).join('');
 if(hash!=='4dc3e8a797d7ce2c965c83f9efe2759dfa9fff596c0d4986556de36663ee62df')fail('exact boundary and row witness');
 for(let p=0;p<13;p++){
  const a=pages[p].pali.entries,b=pages[p].sinh.entries;
  for(let i=0;i<a.length;i++){
   const pos=p+':'+i,x=a[i],y=b[i],k=headings.indexOf(pos);
   if(pos==='0:0'||pos==='12:9'||repeats.has(pos)||markers.has(pos))continue;
   if(k>=0){if(section)sizes.push(n);section=k+1;n=0;if(x.type!=='heading'||y.type!=='heading'||x.text!==('5. '+section+'.')||y.text!==x.text)fail(pos);continue;}
   if(!section||x.type!==(pos==='10:0'?'unindented':(n===0||cited.has(pos))?'gatha':'paragraph')||y.type!==(pos==='10:0'?'unindented':'paragraph')||!x.text.trim()||!y.text.trim())fail(pos);
   const ref='nc6.'+section+'#s'+String(++n).padStart(2,'0');const row={sutta_ref:ref,bjt_anchor:'kn-nc-5/'+p+'-'+i,pali:x.text,sinhala:y.text};
   map.set(ref,row);
  }
 }
 sizes.push(n);if(map.size!==59||sizes.join(',')!=='6,6,10,13,5,8,5,6')fail('coverage');return map;
}
