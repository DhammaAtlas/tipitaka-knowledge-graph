// Pinned chapter windows; SHA-256 fingerprints protect every native row
// and the following chapter boundary. No quotation embedded here.
const configs={
 'nc-6': {start:13,end:23,chapter:6,prefix:'nc7.',counts:[6,9,4,8,7,6,7,5,8,7,6],headings:['13:1','14:6','16:3','17:4','19:0','20:0','21:3','22:3'],markers:['14:4','16:1','17:2','18:4','19:5','21:1','22:1','23:2'],repeats:['14:5','16:2','17:3','18:5','19:6','21:2','22:2','23:3'],cited:['14:1'],unindented:['15:0'],closing:'23:5',sizes:[8,7,6,6,4,5,5,6],witness:'d2ba31bc022eedd6aaf9c44bc5fb9c18ec63e40e49160809f8fb26a6ddeeed78'},
 'nc-7': {start:24,end:35,chapter:7,prefix:'nc8.',counts:[9,8,5,6,8,7,8,5,6,7,6,8],headings:['24:1','25:0','27:0','28:5','30:0','32:0','34:0'],markers:['24:7','26:3','28:3','29:5','31:3','33:5','35:5','25:5'],repeats:['24:8','26:4','28:4','29:6','31:4','33:6','35:6'],cited:['25:6','25:7','26:0','26:1'],unindented:[],closing:'35:7',sizes:[5,9,8,7,9,10,10],witness:'ff6e12f3cfa8a2372c2571cfcd9a815514299edad59606c1fc6706ba70746041'},
 'nc-8': {start:36,end:41,chapter:8,prefix:'nc9.',counts:[7,8,7,6,5,5],headings:['36:1','37:3','38:3','40:0'],markers:['37:1','38:1','39:4','41:1'],repeats:['37:2','38:2','39:5','41:2'],cited:[],unindented:['39:0'],closing:'41:4',sizes:[6,5,7,6],witness:'9c856a840605e68b92381829403d15786c11e48abd7d589bdcbd2abc174ffe6c'},
 'nc-9': {start:42,end:46,chapter:9,prefix:'nc10.',counts:[12,8,5,6,5],headings:['42:1','42:9','43:5','45:0'],markers:['42:7','43:3','44:3','46:1'],repeats:['42:8','43:4','44:4','46:2'],cited:[],unindented:[],closing:'46:4',sizes:[5,5,5,7],witness:'c529b36d551376e13076f5b4a3a607fc8b0570d015dd2153eea24d511e7c5399'}
};
export const parayanaBatchReaders=Object.freeze(Object.keys(configs));
export async function buildNcParayanaBatchMap(book,reader){
 const c=configs[reader],fail=x=>{throw Error('Pinned Pārāyana exposition alignment: '+reader+' '+x);};
 const pages=book?.pages;if(!c||book?.filename!=='kn-nc-5'||pages?.length!==144)fail('edition');
 const witness=[],map=new Map();let section=0,n=0;const sizes=[];
 for(let p=c.start;p<=c.end;p++){
  if(pages[p].pageNum!==194+2*p)fail('printed page');
  for(const lane of ['pali','sinh']){const rows=pages[p][lane].entries;if(rows.length!==c.counts[p-c.start])fail('row count');rows.forEach((r,i)=>witness.push([p,i,lane,r.type,r.level??null,r.text]));}
 }
 for(const lane of ['pali','sinh']){const r=pages[c.end+1][lane].entries[0];witness.push([c.end+1,0,lane,r.type,r.level??null,r.text]);}
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(witness))))).map(b=>b.toString(16).padStart(2,'0')).join('');
 if(hash!==c.witness)fail('exact boundary and row witness');
 for(let p=c.start;p<=c.end;p++){
  const a=pages[p].pali.entries,b=pages[p].sinh.entries;
  for(let i=0;i<a.length;i++){
   const pos=p+':'+i,x=a[i],y=b[i],k=c.headings.indexOf(pos);
   if(pos===c.start+':0'||pos===c.closing||c.repeats.includes(pos)||c.markers.includes(pos)||(reader==='nc-7'&&pos==='30:2'))continue;
   if(k>=0){if(section)sizes.push(n);section=k+1;n=0;if(x.type!=='heading'||y.type!=='heading')fail(pos);if(reader==='nc-7'&&pos==='30:0'){if(x.text!=='7-5, 6'||y.text!=='7-5, 6.')fail('combined native section');}else{let printSection=reader==='nc-7'&&section>=6?section+1:section;if(x.text!==c.chapter+'. '+printSection+'.'||y.text!==x.text)fail(pos);}continue;}
   if(!section||!x.text.trim()||!y.text.trim())fail(pos);
   const isContinuation=c.unindented.includes(pos),range=reader==='nc-7'&&pos==='30:1';
   if(!range&&(x.type!==(isContinuation?'unindented':(n===0||c.cited.includes(pos))?'gatha':'paragraph')||y.type!==(isContinuation?'unindented':'paragraph')))fail('row type '+pos);
   const ref=c.prefix+section+'#s'+String(++n).padStart(2,'0'),row={sutta_ref:ref,bjt_anchor:'kn-nc-5/'+p+'-'+i,pali:x.text,sinhala:y.text};
   if(range){if(x.type!=='gatha'||a[i+1].type!=='gatha'||y.type!=='paragraph')fail('range types');row.pali+='\n'+a[i+1].text;row.source_entries={pali:[{page_idx:30,entry_idx:1},{page_idx:30,entry_idx:2}],sinhala:[{page_idx:30,entry_idx:1}]};row.bjt_anchor_end='kn-nc-5/30-2';}
   map.set(ref,row);
  }
 }
 sizes.push(n);if(sizes.join(',')!==c.sizes.join(',')||map.size!==c.sizes.reduce((a,b)=>a+b,0))fail('coverage');return map;
}
