// Exact native Ajita exposition. No source passages in the public code.
const counts=[10,5,3,2,5,6,7,5,8,9,3,5,6,7,6,4,5,7];
const headings=['26:1','27:0','30:3','32:0','34:4','35:4','37:0','39:3'];
const repeats=new Set(['26:9','30:2','31:5','34:3','35:3','36:2','39:2','43:4']);
const markers=new Set(['26:8','30:1','31:4','34:2','35:2','36:1','39:1','43:3']);
const cited=new Set(['37:3','40:1','43:1']);
const fail=x=>{throw Error('Ajita exposition alignment: '+x)};
export async function buildNcAjitaMap(book){
 const pages=book?.pages;if(book?.filename!=='kn-nc'||pages?.length!==96)fail('edition');
 const witness=[],map=new Map();let section=0,n=0;const sizes=[];
 for(let p=26;p<44;p++){
  if(pages[p].pageNum!==2+2*p)fail('printed page');
  for(const lane of ['pali','sinh']){
   const rows=pages[p][lane].entries;if(rows.length!==counts[p-26])fail('row count');
   rows.forEach((r,i)=>witness.push([p,i,lane,r.type,r.level??null,r.text]));
  }
 }
 for(const lane of ['pali','sinh']){const r=pages[44][lane].entries[0];witness.push([44,0,lane,r.type,r.level??null,r.text]);}
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(witness))))).map(b=>b.toString(16).padStart(2,'0')).join('');
 if(hash!=='419f040bc9b728f05e99d23445604b2a2fe6efc0cdd60e5715e81a996888e66d')fail('exact boundary and row witness');
 for(let p=26;p<44;p++){
  const a=pages[p].pali.entries,b=pages[p].sinh.entries;
  for(let i=0;i<a.length;i++){
   const pos=p+':'+i,x=a[i],y=b[i],k=headings.indexOf(pos);
   if(pos==='26:0'||pos==='43:6'||repeats.has(pos)||markers.has(pos))continue;
   if(k>=0){if(section)sizes.push(n);section=k+1;n=0;if(x.type!=='heading'||y.type!=='heading'||x.text!==('1. '+section+'.')||y.text!==x.text)fail(pos);continue;}
   if(!section||x.type!==((n===0||cited.has(pos))?'gatha':'paragraph')||y.type!=='paragraph'||!x.text.trim()||!y.text.trim())fail(pos);
   const ref='nc2.'+section+'#s'+String(++n).padStart(2,'0');map.set(ref,{sutta_ref:ref,bjt_anchor:'kn-nc/'+p+'-'+i,pali:x.text,sinhala:y.text});
  }
 }
 sizes.push(n);if(map.size!==77||sizes.join(',')!=='6,10,5,13,5,5,11,22')fail('coverage');return map;
}
