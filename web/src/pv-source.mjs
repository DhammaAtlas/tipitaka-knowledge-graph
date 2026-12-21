// Independent receipt locator replay over SHA-checked Petavatthu source bytes.
const omissions=new Set(['0-10','0-12','1-1','1-3','3-1','3-3','3-7','3-9','3-16','4-0','4-13',
 '5-0','5-3','5-10','5-13','6-1','6-3','6-5','6-12','7-5','7-8','8-1','8-9','8-12','9-1','9-4','9-7']);
export function buildPvUragaMap(book){
 const fail=()=>{throw Error('Unexpected Petavatthu Uragavagga source layout.');};
 if(book?.filename!=='kn-pv'||book.pages?.length!==80)fail();
 const entries=(j,l)=>book.pages[j]?.[l]?.entries;
 for(const [j,i,n] of [[0,3,1],[10,0,2]])for(const l of ['pali','sinh']){
  const h=entries(j,l)?.[i]; if(h?.type!=='heading'||h.level!==2||!h.text?.startsWith(n+'. '))fail();
 }
 for(const [i,p,s] of [[11,'centered','centered'],[12,'unindented','unindented'],[13,'gatha','paragraph']]){
  const a=entries(9,'pali')?.[i],b=entries(9,'sinh')?.[i];
  if(a?.type!==p||b?.type!==s||!a.text?.trim()||!b.text?.trim())fail();
 }
 const map=new Map();
 let poem=0,closed=0,count=0,verse=1,notes=0;
 for(let j=0;j<10;j++){
  const p=entries(j,'pali'),s=entries(j,'sinh');
  if(!Array.isArray(p)||!Array.isArray(s)||p.length!==s.length||j===9&&p.length!==14)fail();
  for(let i=j===0?4:0;i<(j===9?11:p.length);i++){
   const a=p[i],b=s[i],key=j+'-'+i;
   if(!a||!b||typeof a.text!=='string'||typeof b.text!=='string')fail();
   if(omissions.has(key)){
    if(poem!==closed+1||a.type!==(key==='5-0'?'gatha':'paragraph')||a.text||b.type!=='paragraph'||!b.text.trim().startsWith('('))fail();
    notes++;continue;
   }
   if(a.type==='centered'){
    if(poem!==closed||count||++poem>12||
        ![a,b].every(x=>x.type==='centered'&&x.level===1&&x.text==='1. '+poem+'.'))fail();
    continue;
   }
   if(poem!==closed+1)fail();
   if(a.type==='heading'){
    if(!count||![a,b].every(x=>x.type==='heading'&&x.level===1&&x.text.trim()))fail();
    count=0;closed++;continue;
   }
   const marker=verse+'. ',sinh=(key==='5-11'?verse+' ':marker);
   if(a.type!=='gatha'||b.type!=='paragraph'||!a.text.startsWith(marker)||!b.text.startsWith(sinh)||
       !a.text.slice(marker.length).trim()||!b.text.slice(sinh.length).trim()||
       [...a.text.matchAll(/^(\d+)\.\s*\S/gm)].map(x=>x[1]).join()!==String(verse))fail();
   const sutta_ref='pv1.'+poem+'#s'+String(++count).padStart(2,'0');
   map.set(sutta_ref,Object.freeze({sutta_ref,bjt_anchor:'kn-pv/'+key,pali:a.text,sinhala:b.text}));
   verse++;
  }
 }
 if(closed!==12||map.size!==94||verse!==95||notes!==omissions.size)fail();
 return map;
}

// The printed ranges are source-specific: one Sinhala row translates up to
// four separately numbered Pāli rows. Keep each range as one exact receipt.
const ubbariRanges=new Map([[117,119],[174,175],[176,177],[231,232],[234,235],
 [300,301],[317,318],[324,325],[340,341],[355,358],[359,360],[375,376]]);
export function buildPvUbbariMap(book){
 const fail=(where)=>{throw Error('Unexpected Petavatthu Ubbarīvagga source layout: '+where);};
 if(book?.filename!=='kn-pv'||book.pages?.length!==80)fail('book');
 const rows=(p,l)=>book.pages[p]?.[l]?.entries;
 for(const [p,n] of [[10,2],[37,3]])for(const l of ['pali','sinh']){
  const h=rows(p,l)?.[0];
  if(h?.type!=='heading'||h.level!==2||!h.text?.startsWith(n+'. '))fail(p+'-0');
 }
 for(const [i,p,s] of [[11,'centered','centered'],[12,'unindented','unindented'],[13,'gatha','paragraph']]){
  const a=rows(36,'pali')?.[i],b=rows(36,'sinh')?.[i];
  if(a?.type!==p||b?.type!==s||!a.text?.trim()||!b.text?.trim())fail('36-'+i);
 }
 let poem=0,closed=0,count=0,verse=95,notes=0,ranges=0;
 const map=new Map();
 for(let p=10;p<=36;p++){
  const left=rows(p,'pali'),right=rows(p,'sinh');
  if(!Array.isArray(left)||!Array.isArray(right)||left.length!==right.length||p===36&&left.length!==14)fail(p);
  for(let i=p===10?1:0;i<(p===36?11:left.length);i++){
   const a=left[i],b=right[i],key=p+'-'+i;
   if(typeof a?.text!=='string'||typeof b?.text!=='string')fail(key);
   if(key==='25-8'){
    if(poem!==8||closed!==8||count||![a,b].every(x=>x.type==='centered'&&x.level===1&&x.text.trim()))fail(key);
    continue;
   }
   if(a.type==='centered'){
    if(poem!==closed||count||++poem>13||
        ![a,b].every(x=>x.type==='centered'&&x.level===1&&x.text==='2. '+poem+'.'))fail(key);
    continue;
   }
   if(poem!==closed+1)fail(key);
   if(a.type==='heading'){
    if(!count||![a,b].every(x=>x.type==='heading'&&x.level===1&&x.text.trim()))fail(key);
    count=0;closed++;continue;
   }
   if(!a.text&&b.type==='paragraph'&&b.text.trim().startsWith('(')){
    if(a.type!==(['16-0','17-1'].includes(key)?'gatha':'paragraph'))fail(key);
    notes++;continue;
   }
   const end=ubbariRanges.get(verse)??verse;
   const paliMarker=verse+(key==='17-2'?' ':'. ');
   const sinhMarker=(verse===355?'355-356-357-358':end>verse?verse+'-'+end:verse)+(['12-14','22-15','32-1'].includes(key)?'.':'. ');
   if(a.type!==([158,168,178].includes(verse)?'paragraph':'gatha')||b.type!=='paragraph'||
      !a.text.startsWith(paliMarker)||!b.text.startsWith(sinhMarker)||
      !a.text.slice(paliMarker.length).trim()||!b.text.slice(sinhMarker.length).trim())fail(key);
   const sutta_ref='pv2.'+poem+'#s'+String(++count).padStart(2,'0');
   const pair={sutta_ref,bjt_anchor:'kn-pv/'+key,pali:a.text,sinhala:b.text};
   if(end>verse){
    const first={page_idx:p,entry_idx:i},pali=[first];
    for(let n=verse+1;n<=end;n++){
     i++;const x=left[i],y=right[i];
     if(x?.type!=='gatha'||!x.text?.startsWith(n+'. ')||!x.text.slice(String(n).length+2).trim()||y?.type!=='paragraph'||y.text!=='')fail(key);
     pali.push({page_idx:p,entry_idx:i});pair.pali+='\n'+x.text;
    }
    pair.source_entries={pali,sinhala:[first]};
    pair.bjt_anchor_end='kn-pv/'+p+'-'+i;
    ranges++;
   }
   map.set(sutta_ref,Object.freeze(pair));verse=end+1;
  }
 }
 if(closed!==13||verse!==392||notes!==80||ranges!==ubbariRanges.size||map.size!==282)fail('totals '+[closed,verse,notes,ranges,map.size]);
 return map;
}

// Four adjacent Pāli pairs share one Sinhala row in this chapter.
const culaRanges=new Set([424,428,464,477]);
export function buildPvCulaMap(book){
 const fail=(where)=>{throw Error('Unexpected Petavatthu Cūḷavagga source layout: '+where);};
 if(book?.filename!=='kn-pv'||book.pages?.length!==80)fail('book');
 const rows=(p,l)=>book.pages[p]?.[l]?.entries;
 for(const [p,n] of [[37,3],[49,4]])for(const l of ['pali','sinh']){
  const h=rows(p,l)?.[0];
  if(h?.type!=='heading'||h.level!==2||!h.text?.startsWith(n+'. '))fail(p+'-0');
 }
 for(const [i,p,s] of [[15,'centered','centered'],[16,'unindented','unindented'],[17,'gatha','paragraph']]){
  const a=rows(48,'pali')?.[i],b=rows(48,'sinh')?.[i];
  if(a?.type!==p||b?.type!==s||!a.text?.trim()||!b.text?.trim())fail('48-'+i);
 }
 let poem=0,closed=0,count=0,verse=392,notes=0,ranges=0;
 const map=new Map();
 for(let p=37;p<=48;p++){
  const left=rows(p,'pali'),right=rows(p,'sinh');
  if(!Array.isArray(left)||!Array.isArray(right)||left.length!==right.length||p===48&&left.length!==18)fail(p);
  for(let i=p===37?1:0;i<(p===48?15:left.length);i++){
   const a=left[i],b=right[i],key=p+'-'+i;
   if(typeof a?.text!=='string'||typeof b?.text!=='string')fail(key);
   if(key==='42-4'){
    if(poem!==3||closed!==3||count||![a,b].every(x=>x.type==='centered'&&x.level===1&&x.text.trim()))fail(key);
    continue;
   }
   if(a.type==='centered'){
    if(poem!==closed||count||++poem>10||
        ![a,b].every(x=>x.type==='centered'&&x.level===1&&x.text==='3. '+poem+'.'))fail(key);
    continue;
   }
   if(poem!==closed+1)fail(key);
   if(a.type==='heading'){
    if(!count||![a,b].every(x=>x.type==='heading'&&x.level===1&&x.text.trim()))fail(key);
    count=0;closed++;continue;
   }
   if(key==='37-2'||key==='40-13'){
    if(a.type!=='paragraph'||a.text||b.type!=='paragraph'||!b.text.trim().startsWith('('))fail(key);
    notes++;continue;
   }
   const range=culaRanges.has(verse);
   const pm=verse+'. ',sm=(range?verse+'-'+(verse+1):verse)+'. ';
   if(a.type!=='gatha'||b.type!=='paragraph'||!a.text.startsWith(pm)||!b.text.startsWith(sm)||
      !a.text.slice(pm.length).trim()||!b.text.slice(sm.length).trim())fail(key);
   const sutta_ref='pv3.'+poem+'#s'+String(++count).padStart(2,'0');
   const pair={sutta_ref,bjt_anchor:'kn-pv/'+key,pali:a.text,sinhala:b.text};
   if(range){
    const first={page_idx:p,entry_idx:i},next=(verse+1)+'. ';
    i++;const x=left[i],y=right[i];
    if(x?.type!=='gatha'||!x.text?.startsWith(next)||!x.text.slice(next.length).trim()||y?.type!=='paragraph'||y.text!=='')fail(key);
    pair.pali+='\n'+x.text;
    pair.source_entries={pali:[first,{page_idx:p,entry_idx:i}],sinhala:[first]};
    pair.bjt_anchor_end='kn-pv/'+p+'-'+i;
    ranges++;
   }
   map.set(sutta_ref,Object.freeze(pair));verse+=range?2:1;
  }
 }
 if(closed!==10||verse!==526||notes!==2||ranges!==culaRanges.size||map.size!==130)fail('totals '+[closed,verse,notes,ranges,map.size]);
 return map;
}

// Mahāvagga has 298 numbered one-to-one rows. Recitations, headings,
// the tally and the book colophon are not passage receipts.
export function buildPvMahaMap(book){
 const fail=where=>{throw Error('Unexpected Petavatthu Mahāvagga source layout: '+where);};
 if(book?.filename!=='kn-pv'||book.pages?.length!==80)fail('book');
 const rows=(page,lang)=>book.pages[page]?.[lang]?.entries;
 for(const lang of ['pali','sinh']){
  const h=rows(49,lang)?.[0];
  if(h?.type!=='heading'||h.level!==2||!h.text?.startsWith('4. '))fail('49-0');
 }
 for(const [i,p,s] of [[14,'centered','centered'],[15,'unindented','unindented'],[16,'gatha','paragraph'],[17,'centered','centered']]){
  const a=rows(79,'pali')?.[i],b=rows(79,'sinh')?.[i];
  if(a?.type!==p||b?.type!==s||!a.text?.trim()||!b.text?.trim())fail('79-'+i);
 }
 const map=new Map();
 let poem=0,closed=0,count=0,verse=526;
 for(let p=49;p<=79;p++){
  const left=rows(p,'pali'),right=rows(p,'sinh');
  if(!Array.isArray(left)||!Array.isArray(right)||left.length!==right.length||p===79&&left.length!==18)fail(p);
  for(let i=p===49?1:0;i<(p===79?14:left.length);i++){
   const key=p+'-'+i, a=left[i], b=right[i];
   if(typeof a?.text!=='string'||typeof b?.text!=='string')fail(key);
   if(key==='65-9'){
    if(poem!==2||closed!==2||count||![a,b].every(x=>x.type==='centered'&&x.level===1)||a.text!=='භාණවාරං තතියං.'||b.text!=='')fail(key);
    continue;
   }
   if(a.type==='centered'){
    if(poem!==closed||count||++poem>16||
      ![a,b].every(x=>x.type==='centered'&&x.level===1&&x.text==='4. '+poem+'.'))fail(key);
    continue;
   }
   if(poem!==closed+1)fail(key);
   if(a.type==='heading'){
    if(!count||![a,b].every(x=>x.type==='heading'&&x.level===1&&x.text.trim()))fail(key);
    count=0;closed++;continue;
   }
   const marker=verse+'. ';
   if(a.type!=='gatha'||b.type!=='paragraph'||![a,b].every(x=>x.text.startsWith(marker)&&x.text.slice(marker.length).trim())||
      [...a.text.matchAll(/^(\d+)\.\s*\S/gm)].map(x=>x[1]).join()!==String(verse))fail(key);
   const sutta_ref='pv4.'+poem+'#s'+String(++count).padStart(2,'0');
   map.set(sutta_ref,Object.freeze({sutta_ref,bjt_anchor:'kn-pv/'+key,pali:a.text,sinhala:b.text}));
   verse++;
  }
 }
 if(closed!==16||map.size!==298||verse!==824)fail('totals '+[closed,map.size,verse]);
 return map;
}
