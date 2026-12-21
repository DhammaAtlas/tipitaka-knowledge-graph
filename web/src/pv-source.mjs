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
