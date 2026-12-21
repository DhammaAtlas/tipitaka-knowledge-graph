// Replay native verse numbers independently of the graph and source receipt metadata.
export function buildBvOpeningMap(book){
 const fail=where=>{throw Error('Unexpected Buddhavaṃsa opening layout: '+where);};
 if(book?.filename!=='kn-bv'||book.pages?.length!==123)fail('file');
 const read=(page,lang)=>book.pages[page]?.[lang]?.entries;
 for(const [p,i,kind,level] of [[0,3,'heading',2],[8,5,'centered',1],[9,0,'heading',2],[25,6,'centered',1],[26,0,'heading',2]]){
   for(const l of ['pali','sinh']){
     const row=read(p,l)?.[i];
     if(row?.type!==kind||row.level!==level||!row.text?.trim()||(p===26&&!row.text.startsWith('1. ')))fail(p+'-'+i);
   }
 }
 const result=new Map();
 for(const [chapter,first,last,count] of [[1,0,8,81],[2,9,25,187]]){
  let verse=1;
  for(let page=first;page<=last;page++){
   const left=read(page,'pali'),right=read(page,'sinh');
   if(!left?.length||left.length!==right?.length)fail(page);
   const end=left.length-(page===last?1:0);
   for(let i=page===0?4:page===9?1:0;i<end;i++){
    const p=left[i],s=right[i],key=page+'-'+i;
    if(key==='1-1'){
     if(p?.type!=='paragraph'||p.text!==''||s?.type!=='paragraph'||!s.text?.startsWith('('))fail(key);
     continue;
    }
    const range=key==='9-4', pPrefix=verse+'. ';
    const sPrefix=range?'4-5. ':verse+(key==='1-5'?' ':'. ');
    if(p?.type!=='gatha'||s?.type!=='paragraph'||!p.text?.startsWith(pPrefix)||!s.text?.startsWith(sPrefix)||
       !p.text.slice(pPrefix.length).trim()||!s.text.slice(sPrefix.length).trim())fail(key);
    const sutta_ref='bv'+chapter+'#s'+String(verse).padStart(2,'0');
    const pair={sutta_ref,bjt_anchor:'kn-bv/'+key,pali:p.text,sinhala:s.text};
    if(range){
     const next=left[++i],blank=right[i];
     if(verse!==4||next?.type!=='gatha'||!next.text?.startsWith('5. ')||!next.text.slice(3).trim()||
         blank?.type!=='paragraph'||blank.text!=='')fail(key);
     const start={page_idx:page,entry_idx:i-1};
     pair.pali+='\n'+next.text;
     pair.source_entries={pali:[start,{page_idx:page,entry_idx:i}],sinhala:[start]};
     pair.bjt_anchor_end='kn-bv/9-5';
     verse++;
    }
    result.set(sutta_ref,Object.freeze(pair));verse++;
   }
  }
  if(verse!==count+1)fail('chapter '+chapter+' count');
 }
 if(result.size!==267)fail('total');
 return result;
}
