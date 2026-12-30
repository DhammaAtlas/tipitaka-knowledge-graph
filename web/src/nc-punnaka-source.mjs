// Exact native Punnaka exposition. No source passages in the public code.
const counts=[4, 4, 4, 3, 5, 6, 4, 4, 7, 5, 7, 6, 5, 4, 2, 5];
const headings=["50:1","55:0","57:0","58:3","60:4","62:0"];
const repeats=new Set(["54:4","56:3","58:2","60:3","61:5","65:2"]);
const markers=new Set(["54:3","56:2","58:1","60:2","61:4","65:1"]);
const cited=new Set(['63:2']);
const fail=x=>{throw Error('Punnaka exposition alignment: '+x)};
export async function buildNcPunnakaMap(book){
 const pages=book?.pages;if(book?.filename!=='kn-nc'||pages?.length!==96)fail('edition');
 const witness=[],map=new Map();let section=0,n=0;const sizes=[];
 for(let p=50;p<66;p++){
  if(pages[p].pageNum!==2+2*p)fail('printed page');
  for(const lane of ['pali','sinh']){
   const rows=pages[p][lane].entries;if(rows.length!==counts[p-50])fail('row count');
   rows.forEach((r,i)=>witness.push([p,i,lane,r.type,r.level??null,r.text]));
  }
 }
 for(const lane of ['pali','sinh']){const r=pages[66][lane].entries[0];witness.push([66,0,lane,r.type,r.level??null,r.text]);}
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(witness))))).map(b=>b.toString(16).padStart(2,'0')).join('');
 if(hash!=='673426bd77cc283996d7ace0703f3fc91ea0b71fe50302fcac8c53d07765c95c')fail('exact boundary and row witness');
 for(let p=50;p<66;p++){
  const a=pages[p].pali.entries,b=pages[p].sinh.entries;
  for(let i=0;i<a.length;i++){
   const pos=p+':'+i,x=a[i],y=b[i],k=headings.indexOf(pos);
   if(pos==='50:0'||pos==='65:4'||repeats.has(pos)||markers.has(pos))continue;
   if(k>=0){if(section)sizes.push(n);section=k+1;n=0;if(x.type!=='heading'||y.type!=='heading'||x.text!==('3. '+section+'.')||y.text!==x.text)fail(pos);continue;}
   if(!section||x.type!==((n===0||cited.has(pos))?'gatha':'paragraph')||y.type!=='paragraph'||!x.text.trim()||!y.text.trim())fail(pos);
   const ref='nc4.'+section+'#s'+String(++n).padStart(2,'0');const row={sutta_ref:ref,bjt_anchor:'kn-nc/'+p+'-'+i,pali:x.text,sinhala:y.text};
   map.set(ref,row);
  }
 }
 sizes.push(n);if(map.size!==55||sizes.join(',')!=='16,7,4,10,6,12')fail('coverage');return map;
}
