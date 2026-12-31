// Pinned chapter windows; SHA-256 fingerprints protect every native row
// and the following chapter boundary. No quotation embedded here.
const configs={
 'nc-6': {start:13,end:23,chapter:6,prefix:'nc7.',counts:[6,9,4,8,7,6,7,5,8,7,6],headings:['13:1','14:6','16:3','17:4','19:0','20:0','21:3','22:3'],markers:['14:4','16:1','17:2','18:4','19:5','21:1','22:1','23:2'],repeats:['14:5','16:2','17:3','18:5','19:6','21:2','22:2','23:3'],cited:['14:1'],unindented:['15:0'],closing:'23:5',sizes:[8,7,6,6,4,5,5,6],witness:'d2ba31bc022eedd6aaf9c44bc5fb9c18ec63e40e49160809f8fb26a6ddeeed78'},
 'nc-7': {start:24,end:35,chapter:7,prefix:'nc8.',counts:[9,8,5,6,8,7,8,5,6,7,6,8],headings:['24:1','25:0','27:0','28:5','30:0','32:0','34:0'],markers:['24:7','26:3','28:3','29:5','31:3','33:5','35:5','25:5'],repeats:['24:8','26:4','28:4','29:6','31:4','33:6','35:6'],cited:['25:6','25:7','26:0','26:1'],unindented:[],closing:'35:7',sizes:[5,9,8,7,9,10,10],witness:'ff6e12f3cfa8a2372c2571cfcd9a815514299edad59606c1fc6706ba70746041'},
 'nc-8': {start:36,end:41,chapter:8,prefix:'nc9.',counts:[7,8,7,6,5,5],headings:['36:1','37:3','38:3','40:0'],markers:['37:1','38:1','39:4','41:1'],repeats:['37:2','38:2','39:5','41:2'],cited:[],unindented:['39:0'],closing:'41:4',sizes:[6,5,7,6],witness:'9c856a840605e68b92381829403d15786c11e48abd7d589bdcbd2abc174ffe6c'},
 'nc-9': {start:42,end:46,chapter:9,prefix:'nc10.',counts:[12,8,5,6,5],headings:['42:1','42:9','43:5','45:0'],markers:['42:7','43:3','44:3','46:1'],repeats:['42:8','43:4','44:4','46:2'],cited:[],unindented:[],closing:'46:4',sizes:[5,5,5,7],witness:'c529b36d551376e13076f5b4a3a607fc8b0570d015dd2153eea24d511e7c5399'}
, "nc-10": {"start":47,"end":53,"chapter":10,"prefix":"nc11.","counts":[5,3,4,7,8,8,7],"headings":["47:1","50:4","51:5","52:5"],"markers":["48:1","50:2","51:3","52:3","53:3"],"repeats":["50:3","51:4","52:4","53:4"],"cited":[],"quotedProse":["48:2"],"unindented":[],"closing":"53:6","sizes":[11,5,5,6],"witness":"b300a896a302529139ae5511744e390a49cdc1cfa72c0da13156298b73a33beb"},
 "nc-11": {"start":54,"end":60,"chapter":11,"prefix":"nc12.","counts":[7,7,5,7,8,5,9],"headings":["54:1","56:0","57:4","58:5","60:0"],"markers":["55:2","55:5","57:2","58:3","59:3","60:5"],"repeats":["55:6","57:3","58:4","59:4","60:6"],"cited":["54:4"],"quotedProse":["55:3"],"unindented":[],"closing":"60:8","sizes":[9,6,5,5,5],"witness":"616940c7e771732305eada396c73a0e0da44d4be01419bc62eccecee4aa6d4f2"},
 "nc-12": {"start":61,"end":66,"chapter":12,"prefix":"nc13.","counts":[4,5,7,7,7,7],"headings":["61:1","63:0","64:3","65:4"],"markers":["62:3","64:1","65:2","66:3"],"repeats":["62:4","64:2","65:3","66:4"],"cited":["63:4"],"quotedProse":[],"unindented":[],"closing":"66:6","sizes":[5,7,5,6],"witness":"3d99b7e586aa3d85b74372970a8bd32f37cf9035b4144b73478b422041667a0c"},
 "nc-13": {"start":67,"end":76,"chapter":13,"prefix":"nc14.","counts":[6,9,6,6,4,8,10,9,7,8],"headings":["67:1","70:0","72:0","73:0","73:7","74:4","75:3"],"markers":["69:4","71:2","72:6","73:5","74:2","75:1","76:4"],"repeats":["69:5","71:3","72:7","73:6","74:3","75:2","76:5"],"cited":["67:4","67:5","68:0","68:3","68:6"],"quotedProse":[],"unindented":["69:0","76:0"],"closing":"76:7","sizes":[17,7,5,4,4,5,8],"witness":"77cf3797a395354aa9fb94ab8fa24e7006873455c76c253c6d0d82785f55cdcf"}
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
