// Exact native Mettagu exposition. No source passages in the public code.
const counts=[10, 5, 5, 3, 6, 3, 8, 3, 6, 5, 5, 5, 9, 7, 3, 7, 3, 7, 4, 3, 7, 9, 5, 7, 5, 2, 4, 6, 4, 5];
const headings=["66:1", "72:4", "74:3", "76:0", "79:3", "81:3", "83:3", "85:0", "86:4", "87:6", "89:4", "93:3"];
const repeats=new Set(["72:3", "74:2", "75:4", "79:2", "81:2", "83:2", "84:3", "86:3", "87:5", "89:3", "93:2", "95:2"]);
const markers=new Set(["72:2", "74:1", "75:3", "79:1", "81:1", "83:1", "84:2", "86:2", "87:4", "89:2", "93:1", "95:1"]);
const cited=new Set(["68:1", "70:1", "70:2", "70:3", "70:4", "70:5", "78:1", "78:2", "78:5", "78:6", "78:7", "88:2", "90:0", "92:1", "94:0"]);
const fail=x=>{throw Error('Mettagu exposition alignment: '+x)};
export async function buildNcMettaguMap(book){
 const pages=book?.pages;if(book?.filename!=='kn-nc'||pages?.length!==96)fail('edition');
 const witness=[],map=new Map();let section=0,n=0;const sizes=[];
 for(let p=66;p<96;p++){
  if(pages[p].pageNum!==2+2*p)fail('printed page');
  for(const lane of ['pali','sinh']){
   const rows=pages[p][lane].entries;if(rows.length!==counts[p-66])fail('row count');
   rows.forEach((r,i)=>witness.push([p,i,lane,r.type,r.level??null,r.text]));
  }
 }
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(witness))))).map(b=>b.toString(16).padStart(2,'0')).join('');
 if(hash!=='7edb9f1055df7fcaa6abc492fd0fe7083319142ae43365f4ec76aecafdcf91c6')fail('exact boundary and row witness');
 for(let p=66;p<96;p++){
  const a=pages[p].pali.entries,b=pages[p].sinh.entries;
  for(let i=0;i<a.length;i++){
   const pos=p+':'+i,x=a[i],y=b[i],k=headings.indexOf(pos);
   if(pos==='66:0'||pos==='95:4'||repeats.has(pos)||markers.has(pos))continue;
   if(k>=0){if(section)sizes.push(n);section=k+1;n=0;if(x.type!=='heading'||y.type!=='heading'||x.text!==('4. '+section+'.')||y.text!==x.text)fail(pos);continue;}
   if(!section||x.type!==(pos==='68:2'?'unindented':(n===0||cited.has(pos))?'gatha':'paragraph')||y.type!==(pos==='68:2'?'unindented':'paragraph')||!x.text.trim()||!y.text.trim())fail(pos);
   const ref='nc5.'+section+'#s'+String(++n).padStart(2,'0');const row={sutta_ref:ref,bjt_anchor:'kn-nc/'+p+'-'+i,pali:x.text,sinhala:y.text};
   map.set(ref,row);
  }
 }
 sizes.push(n);if(map.size!==123||sizes.join(',')!=='32,7,5,19,7,7,5,4,6,9,14,8')fail('coverage');return map;
}
