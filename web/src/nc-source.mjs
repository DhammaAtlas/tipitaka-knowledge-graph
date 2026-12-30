// Cūḷaniddesa opening recension; no source passages are embedded.
const file='kn-nc',counts=[14,11,9,11,11,7,10,7,6,7,7,7,8,8,5,8,8,8,9,9,8,7,8,8,7,8];
const starts=['0:5','6:0','7:0','7:5','9:0','11:0','12:3','13:5','15:2','16:0','16:6','17:4','18:3','19:0','20:0','20:6','21:4','22:3','23:3'];
const ranges=new Map([['3:2',3],['14:2',2],['24:0',2],['24:2',2],['24:4',2]]);
const expected=[54,8,3,6,12,8,8,7,4,4,4,5,4,7,4,4,4,8,16];
const fail=where=>{throw Error('Cūḷaniddesa opening alignment: '+where)};
export async function buildNcMap(book){
 const pages=book?.pages;if(book?.filename!==file||pages?.length!==96)fail('edition');
 const witness=[];
 for(let p=0;p<counts.length;p++){
  if(pages[p].pageNum!==2+2*p)fail('printed page');
  for(const lane of ['pali','sinh']){
   const rows=pages[p][lane].entries;if(rows.length!==counts[p])fail('row count');
   rows.forEach((r,i)=>witness.push([p,i,lane,r.type,r.level??null,r.text]));
  }
 }
 for(const lane of ['pali','sinh']){
  const r=pages[26][lane].entries[0];witness.push([26,0,lane,r.type,r.level??null,r.text]);
 }
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(witness))))).map(b=>b.toString(16).padStart(2,'0')).join('');
 if(hash!=='fd8fd2173a833936e417e0205602a0cdc29b1a6f6a5fddb999fb921ea01cbd3b')fail('exact boundary and row witness');
 let section=0,n=0;const map=new Map(),sizes=[];
 for(let p=0;p<counts.length;p++){
  const a=pages[p].pali.entries,b=pages[p].sinh.entries;
  for(let i=0;i<a.length;i++){
   const key=p+':'+i,x=a[i],y=b[i],k=starts.indexOf(key);
   if(k>=0){if(section)sizes.push(n);section=k+1;n=0;if(section<=17)continue;}
   if(['heading','centered'].includes(x.type)&&y.type===x.type)continue;
   if(!section||!['gatha','paragraph'].includes(x.type)||y.type!=='paragraph'||!x.text.trim()||!y.text.trim())fail(key);
   const ref='nc1.'+section+'#s'+String(++n).padStart(2,'0'),row={sutta_ref:ref,bjt_anchor:file+'/'+p+'-'+i,pali:x.text,sinhala:y.text};
   if(ranges.has(key)){
    const count=ranges.get(key),coords=Array.from({length:count},(_,j)=>({page_idx:p,entry_idx:i+j}));
    if(coords.slice(1).some(({entry_idx:j})=>a[j].type!=='gatha'||b[j].type!=='paragraph'||b[j].text!==''))fail(key);
    row.pali=coords.map(({entry_idx:j})=>a[j].text).join('\n');
    row.source_entries={pali:coords,sinhala:coords.slice(0,1)};
    row.bjt_anchor_end=file+'/'+p+'-'+(i+count-1);i+=count-1;
   }
   map.set(ref,row);
  }
 }
 sizes.push(n);if(map.size!==170||sizes.join(',')!==expected.join(','))fail('coverage');
 return map;
}
