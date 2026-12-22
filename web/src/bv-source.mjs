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

// Independently resolve publisher numbering for the next three biographies.
export function buildBvFirstThreeMap(book){
 return buildBvBiographyMap(book,[[1,26,28,10,32],[2,29,32,8,41],[3,33,36,12,44]],37,4,'bv3.','28-0',116);
}

export function buildBvFourToSixMap(book){
 return buildBvBiographyMap(book,[[4,37,40,12,46],[5,41,44,5,41],[6,45,48,8,41]],49,7,'bv4.',null,128);
}

export function buildBvSevenToNineMap(book){
 return buildBvBiographyMap(book,[[7,49,52,8,41],[8,53,55,15,41],[9,56,59,12,45]],60,10,'bv7.',null,127);
}

export function buildBvTenToTwelveMap(book){
 return buildBvBiographyMap(book,[[10,60,63,9,43],[11,64,67,8,43],[12,68,71,13,48]],72,13,'bv10.',null,134);
}

function buildBvBiographyMap(book,layout,nextPage,nextChapter,prefix,shared,expected){
 if(typeof shared==='string')shared={key:shared,verse:23};
 const fail=where=>{throw Error('Unexpected Buddhavaṃsa biography layout: '+where);};
 if(book?.filename!=='kn-bv'||book.pages?.length!==123)fail('file');
 const lanes=p=>['pali','sinh'].map(l=>book.pages[p]?.[l]?.entries);
 function check(p,i,type,level,prefix){
  if(!lanes(p).every(l=>l?.[i]?.type===type&&l[i].level===level&&l[i].text?.trim()&&
    (!prefix||l[i].text.startsWith(prefix))))fail(p+'-'+i);
 }
 check(nextPage,0,'heading',2,nextChapter+'. ');
 const map=new Map();
 for(const [chapter,first,last,end,count] of layout){
  check(first,0,'heading',2,chapter+'. ');check(last,end,'centered',1);
  let verse=1;
  for(let page=first;page<=last;page++){
   const [a,b]=lanes(page);
   if(!a?.length||a.length!==b?.length||(page===last&&a.length!==end+1))fail(page);
   for(let i=Number(page===first);i<(page===last?end:a.length);i++){
    const p=a[i],s=b[i],key=page+'-'+i,merged=key===shared?.key;
    const xp=verse+'. ',yp=merged?verse+'-'+(verse+1)+'. ':xp;
    if(p?.type!=='gatha'||s?.type!=='paragraph'||!p.text?.startsWith(xp)||!s.text?.startsWith(yp)||
      !p.text.slice(xp.length).trim()||!s.text.slice(yp.length).trim())fail(key);
    const sutta_ref=prefix+chapter+'#s'+String(verse).padStart(2,'0');
    const pair={sutta_ref,bjt_anchor:'kn-bv/'+key,pali:p.text,sinhala:s.text};
    if(merged){
     const next=a[++i],blank=b[i];
     const continuation=(verse+1)+'. ';
     if(verse!==shared.verse||next?.type!=='gatha'||!next.text?.startsWith(continuation)||!next.text.slice(continuation.length).trim()||
       blank?.type!=='paragraph'||blank.text!=='')fail(key);
     const start={page_idx:page,entry_idx:i-1};
     pair.pali+='\n'+next.text;
     pair.source_entries={pali:[start,{page_idx:page,entry_idx:i}],sinhala:[start]};
     pair.bjt_anchor_end='kn-bv/'+page+'-'+i;verse++;
    }
    map.set(sutta_ref,Object.freeze(pair));verse++;
   }
  }
  if(verse!==count+1)fail(chapter);
 }
 if(map.size!==expected)fail('total');
 return map;
}

export function buildBvThirteenToFifteenMap(book){
 return buildBvBiographyMap(book,[[13,72,74,14,39],[14,75,77,14,38],[15,78,80,12,37]],81,16,'bv13.',null,114);
}

export function buildBvSixteenToEighteenMap(book){
 return buildBvBiographyMap(book,[[16,81,83,11,36],[17,84,87,5,40],[18,88,90,13,37]],91,19,'bv16.',{key:'84-1',verse:1},112);
}

export function buildBvNineteenToTwentyOneMap(book){
 return buildBvBiographyMap(book,[[19,91,94,7,41],[20,95,98,6,40],[21,99,102,10,42]],103,22,'bv19.',null,123);
}

export function buildBvTwentyTwoToTwentyFourMap(book){
 return buildBvBiographyMap(book,[[22,103,106,5,39],[23,107,110,6,41],[24,111,115,5,51]],116,25,'bv22.',null,131);
}

export function buildBvClosingMap(book){
 const fail=()=>{throw Error('Unexpected Buddhavaṃsa closing layout.');};
 if(book?.filename!=='kn-bv'||book.pages?.length!==123)fail();
 const lanes=p=>{
  const x=['pali','sinh'].map(l=>book.pages[p]?.[l]?.entries);
  if(!Array.isArray(x[0])||!Array.isArray(x[1])||x[0].length!==x[1].length)fail();
  return x;
 };
 const boundary=(p,i,kind,level,expected)=>{
  const a=lanes(p).map(x=>x[i]);
  if(!a.every(r=>r?.type===kind&&r.level===level&&r.text?.trim())||a[0].text!==expected)fail();
 };
 boundary(122,5,'centered',2,'බුද්ධවංසො නිට්ඨිතො.');
 const map=new Map();
 for(const [n,first,last,end,total,h,c] of [
  [25,116,118,3,24,'25. ගොතම බුද්ධවංසො','ගොතම බුද්ධවංසො පඤ්චවීසතිමො.'],
  [26,119,120,7,18,'බුද්ධපකිණ්ණක කණ්ඩො','බුද්ධපකිණ්ණකකණ්ඩො නිට්ඨිතො.'],
  [27,121,122,4,13,'ධාතුභාජනීය කථා','ධාතුභාජනීයකථා නිට්ඨිතා.'],
 ]){
  boundary(first,0,'heading',2,h);boundary(last,end,'centered',1,c);
  if(lanes(last)[0].length!==end+1+Number(n===27))fail();
  let v=1;
  for(let p=first;p<=last;p++){
   const [a,b]=lanes(p);
   for(let i=Number(p===first);i<(p===last?end:a.length);i++,v++){
    const x=a[i],y=b[i],prefix=v+'. ';
    if(x?.type!=='gatha'||y?.type!=='paragraph'||![x,y].every(q=>q.text?.startsWith(prefix)&&q.text.slice(prefix.length).trim()))fail();
    const sutta_ref='bv25.'+n+'#s'+String(v).padStart(2,'0');
    map.set(sutta_ref,Object.freeze({sutta_ref,bjt_anchor:'kn-bv/'+p+'-'+i,pali:x.text,sinhala:y.text}));
   }
  }
  if(v!==total+1)fail();
 }
 return map;
}
