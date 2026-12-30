// Exact native Tissametteyya exposition. No source passages in the public code.
const counts=[9,7,3,7,3,6];
const headings=['44:1','45:3','47:4'];
const repeats=new Set(['45:2','47:3','49:3']);
const markers=new Set(['45:1','47:2','49:2']);
const cited=new Set();
const fail=x=>{throw Error('Tissametteyya exposition alignment: '+x)};
export async function buildNcTissametteyyaMap(book){
 const pages=book?.pages;if(book?.filename!=='kn-nc'||pages?.length!==96)fail('edition');
 const witness=[],map=new Map();let section=0,n=0;const sizes=[];
 for(let p=44;p<50;p++){
  if(pages[p].pageNum!==2+2*p)fail('printed page');
  for(const lane of ['pali','sinh']){
   const rows=pages[p][lane].entries;if(rows.length!==counts[p-44])fail('row count');
   rows.forEach((r,i)=>witness.push([p,i,lane,r.type,r.level??null,r.text]));
  }
 }
 for(const lane of ['pali','sinh']){const r=pages[50][lane].entries[0];witness.push([50,0,lane,r.type,r.level??null,r.text]);}
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(witness))))).map(b=>b.toString(16).padStart(2,'0')).join('');
 if(hash!=='5916e690725308f82d7746ba369f555a1cf6ce42776e3e7816bd0a86ff75bc4a')fail('exact boundary and row witness');
 for(let p=44;p<50;p++){
  const a=pages[p].pali.entries,b=pages[p].sinh.entries;
  for(let i=0;i<a.length;i++){
   const pos=p+':'+i,x=a[i],y=b[i],k=headings.indexOf(pos);
   if(pos==='44:0'||pos==='49:5'||pos==='49:0'||repeats.has(pos)||markers.has(pos))continue;
   if(k>=0){if(section)sizes.push(n);section=k+1;n=0;if(x.type!=='heading'||y.type!=='heading'||x.text!==('2. '+section+'.')||y.text!==x.text)fail(pos);continue;}
   if(!section||x.type!==((n===0||cited.has(pos))?'gatha':'paragraph')||y.type!=='paragraph'||!x.text.trim()||!y.text.trim())fail(pos);
   const ref='nc3.'+section+'#s'+String(++n).padStart(2,'0');const row={sutta_ref:ref,bjt_anchor:'kn-nc/'+p+'-'+i,pali:x.text,sinhala:y.text};
   if(pos==='48:2'){const coords=[{page_idx:48,entry_idx:2},{page_idx:49,entry_idx:0}];row.pali+='\n'+pages[49].pali.entries[0].text;row.sinhala+='\n'+pages[49].sinh.entries[0].text;row.source_entries={pali:coords,sinhala:coords};row.bjt_anchor_end='kn-nc/49-0';}map.set(ref,row);
  }
 }
 sizes.push(n);if(map.size!==23||sizes.join(',')!=='8,8,7')fail('coverage');return map;
}
