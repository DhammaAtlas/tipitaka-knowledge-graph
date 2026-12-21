// Native BJT Pīṭhavagga locator replay. The caller verifies the pinned bytes.
const closes=['0-12','1-6','2-4','3-2','4-3','5-3','6-3','7-5','8-5','9-3','10-2','10-11','11-9','12-6','13-9','15-2','16-1'];
const both=(p,s,fn)=>[p,s].every(fn);
const numbered=(row,v)=>row.text.startsWith(v+'.')&&Boolean(row.text.slice(String(v).length+1).trim());
export function buildVvOpeningMap(book){
 if(book?.filename!=='kn-vv'||book.pages?.length!==109)throw Error('Unexpected Vimānavatthu source.');
 const rows=[];const entries=(i,l)=>book.pages[i][l].entries;
 if(!both(entries(17,'pali')[0],entries(17,'sinh')[0],x=>x?.type==='heading'&&x.level===2&&x.text.startsWith('2. ')))
  throw Error('Unexpected Pīṭhavagga end boundary.');
 for(let i=0;i<17;i++){
  const p=entries(i,'pali'),s=entries(i,'sinh');
  if(p.length!==s.length)throw Error('Unexpected Vimānavatthu lane lengths.');
  for(let j=i===0?3:0;j<p.length;j++)rows.push([i,j,p[j],s[j]]);
 }
 const [[a,b,p,s]]=rows;
 if(a!==0||b!==3||!both(p,s,x=>x.type==='heading'&&x.level===2&&x.text.startsWith('1. '))||
   rows.slice(-3).some(([i,j],k)=>i!==16||j!==k+2))throw Error('Unexpected Pīṭhavagga extent.');
 for(const lane of [2,3]){
  const [close,label,summary]=rows.slice(-3).map(r=>r[lane]);
  if(close.type!=='centered'||close.level!==2||label.type!=='unindented'||!summary.text.trim())throw Error('Unexpected Pīṭhavagga colophon.');
 }
 let verse=1,poem=0,complete=0,segment=0,skip=false;
 const map=new Map();
 for(const [i,j,p,s] of rows.slice(1,-3)){
  const key=i+'-'+j;
  if(skip){if(key!=='13-2')throw Error('Unexpected second source row.');skip=false;continue;}
  if(closes.includes(key)){
   if(poem!==closes.indexOf(key)+1||!segment||!both(p,s,x=>x.type==='heading'&&x.level===1&&x.text.trim()))
    throw Error('Unexpected Vimānavatthu poem ending.');
   complete++;segment=0;continue;
  }
  if(both(p,s,x=>x.type==='centered'&&x.level===1&&x.text==='1. '+(poem+1)+'.')){
   if(segment||poem!==complete)throw Error('Unexpected Vimānavatthu poem marker.');
   poem++;continue;
  }
  if(poem!==complete+1||s.type!=='paragraph'||!p.text.trim()||!s.text.trim())throw Error('Unpaired Vimānavatthu passage.');
  const sutta_ref='vv1.'+poem+'#s'+String(++segment).padStart(2,'0');
  const r={sutta_ref,bjt_anchor:'kn-vv/'+key,pali:p.text,sinhala:s.text};
  if(key==='3-4'){
   if(verse!==31||p.type!=='gatha'||!p.text.startsWith('31. ')||!/^32\. /m.test(p.text)||!s.text.startsWith('31-32. '))
    throw Error('Unexpected native 31–32 paired row.');
   verse+=2;
  }else if(key==='13-1'){
   const [other,blank]=[entries(13,'pali')[2],entries(13,'sinh')[2]];
   if(verse!==129||p.type!=='gatha'||!p.text.startsWith('129. ')||!s.text.startsWith('129-130. ')||
      other.type!=='gatha'||!other.text.startsWith('130. ')||blank.type!=='paragraph'||blank.text!=='')
    throw Error('Unexpected native 129–130 alignment.');
   const first={page_idx:13,entry_idx:1};
   Object.assign(r,{pali:p.text+'\n'+other.text,bjt_anchor_end:'kn-vv/13-2',
    source_entries:{pali:[first,{page_idx:13,entry_idx:2}],sinhala:[first]}});
   skip=true;verse+=2;
  }else if(p.type==='gatha'){
   if(!both(p,s,x=>numbered(x,verse)))throw Error('Unexpected Vimānavatthu verse numbering.');
   verse++;
  }else if(key!=='13-8'||p.type!=='paragraph')throw Error('Unexpected Vimānavatthu paragraph.');
  map.set(sutta_ref,r);
 }
 if(segment||skip||verse!==156||complete!==17||map.size!==154)throw Error('Unexpected Pīṭhavagga extent.');
 return map;
}

export function buildVvCittalataMap(book){
 return buildVvContinuationMap(book,{chapter:2,name:'Cittalatāvagga',firstPage:17,lastPage:28,stop:5,firstVerse:156,
  lastVerse:282,proseKey:'19-4',poems:11,receipts:115,rangeCount:11,internalCount:1,
  colophon:[['centered','centered'],['unindented','unindented'],['gatha','paragraph'],['centered','centered']]});
}
export function buildVvParicchattakaMap(book){
 return buildVvContinuationMap(book,{chapter:3,name:'Pāricchattakavagga',firstPage:29,lastPage:43,stop:15,firstVerse:283,
  lastVerse:689,proseKey:'35-0',poems:10,receipts:144,rangeCount:3,internalCount:0,
  colophon:[['centered','centered'],['unindented','unindented'],['gatha','paragraph']],
  abbreviations:['338-341','344-349','350-373','374-381','382-389','390-397','398-405','406-413','414-421','422-609']});
}
export function buildVvManjettakaMap(book){
 return buildVvContinuationMap(book,{chapter:4,name:'Mañjeṭṭhakavagga',firstPage:44,lastPage:59,stop:11,firstVerse:690,
  lastVerse:857,recitationKey:'50-7',poems:12,receipts:168,rangeCount:0,internalCount:0,
  colophon:[['centered','centered'],['unindented','unindented'],['gatha','paragraph'],['centered','centered']]});
}
export function buildVvMaharathaMap(book){
 return buildVvContinuationMap(book,{chapter:5,name:'Mahārathavagga',firstPage:60,lastPage:80,stop:5,firstVerse:858,
  lastVerse:1048,poems:14,receipts:190,rangeCount:1,internalCount:0,
  colophon:[['centered','centered'],['unindented','unindented'],['gatha','paragraph'],['centered','centered']]});
}
export function buildVvPayasiMap(book){
 return buildVvContinuationMap(book,{chapter:6,name:'Pāyāsivagga',firstPage:81,lastPage:88,stop:8,firstVerse:1049,
  lastVerse:1114,poems:10,receipts:66,rangeCount:0,internalCount:0,
  colophon:[['centered','centered'],['unindented','unindented'],['gatha','paragraph']]});
}
export function buildVvSunikkhittaMap(book){
 return buildVvContinuationMap(book,{chapter:7,name:'Sunikkhittavagga',firstPage:89,lastPage:108,stop:5,firstVerse:1115,
  lastVerse:1291,poems:11,receipts:173,rangeCount:4,internalCount:0,terminal:true,
  colophon:[['centered','centered'],['unindented','unindented'],['gatha','paragraph'],['centered','centered'],['centered','centered']]});
}
function buildVvContinuationMap(book,{chapter,name,firstPage,lastPage,stop,firstVerse,lastVerse,proseKey,
                                      poems,receipts,rangeCount,internalCount,colophon,abbreviations=[],recitationKey,terminal=false}){
 const fail=(where)=>{throw Error('Unexpected '+name+' '+where);};
 if(book?.filename!=='kn-vv'||book.pages?.length!==109)fail('source');
 const entries=(i,l)=>book.pages[i][l].entries;
 const pair=(i,j)=>[entries(i,'pali')[j],entries(i,'sinh')[j]];
 const boundaries=terminal?[[firstPage,chapter]]:[[firstPage,chapter],[lastPage+1,chapter+1]];
 for(const [i,n] of boundaries)if(!pair(i,0).every(x=>x?.type==='heading'&&x.level===2&&x.text.startsWith(n+'. ')))fail('boundary');
 if(terminal&&(lastPage!==book.pages.length-1||!pair(lastPage,stop+colophon.length-1).every((r,k)=>r?.type==='centered'&&r.level===2&&r.text.trim()===['විමානවත්ථු නිට්ඨිතං','විමාන වස්තු නිමියේ යි.'][k])))fail('end of book');
 for(const [offset,kinds] of colophon.entries())
  if(!pair(lastPage,stop+offset).every((x,k)=>x?.type===kinds[k]&&x.text.trim()))fail('colophon');
 const rows=[];
 for(let i=firstPage;i<=lastPage;i++){
  const p=entries(i,'pali'),s=entries(i,'sinh');
  if(p.length!==s.length||(i===lastPage&&p.length!==stop+colophon.length))fail('lane extent');
  for(let j=i===firstPage?1:0;j<(i===lastPage?stop:p.length);j++)rows.push([i,j,p[j],s[j]]);
 }
 const map=new Map(),position=(i,j)=>({page_idx:i,entry_idx:j});
 let verse=firstVerse,poem=0,completed=0,segment=0,ranges=0,internal=0,prose=0,abbreviated=0,excluded=0,recitations=0;
 for(let i=0;i<rows.length;i++){
  const [page,entry,p,s]=rows[i],key=page+'-'+entry;
  if(key===recitationKey){
   if(poem!==6||completed!==6||segment||!both(p,s,x=>x.type==='centered'&&x.level===1&&x.text.trim()&&!/^\s*\d/.test(x.text)))fail('recitation marker '+key);
   recitations++;continue;
  }
  if(p.type==='centered'){
   poem++;
   if(segment||poem!==completed+1||!both(p,s,x=>x.type==='centered'&&x.level===1&&x.text===chapter+'. '+poem+'.'))fail('poem marker '+key);
   continue;
  }
  if(poem!==completed+1||poem<1||poem>poems||!p.text.trim()||!s.text.trim())fail('paired row '+key);
  if(p.type==='heading'){
   if(!segment||!both(p,s,x=>x.type==='heading'&&x.level===1))fail('poem title '+key);
   completed++;segment=0;continue;
  }
  if(chapter===3&&p.type==='paragraph'&&s.type==='paragraph'&&key===proseKey){
   if(!both(p,s,x=>x.text.startsWith('(')&&x.text.endsWith(')')))fail('editorial expansion note '+key);
   excluded++;continue;
  }
  const sutta_ref='vv'+chapter+'.'+poem+'#s'+String(++segment).padStart(2,'0');
  const row={sutta_ref,bjt_anchor:'kn-vv/'+key,pali:p.text,sinhala:s.text};
  if(s.type!=='paragraph')fail('translation type '+key);
  if(p.type==='paragraph'&&key===proseKey)prose++;
  else if(p.type==='gatha'){
   const m=(chapter===3?/^(\d+)(?:-(\d+))?\.?\s+\S/:/^(\d+)(?:-(\d+))?\.\s+\S/).exec(s.text);
   if(!m||+m[1]!==verse)fail('Sinhala numbering '+key);
   const end=m[2]?Number(String(verse).slice(0,-m[2].length)+m[2]):verse;
   if(end<verse||end>lastVerse)fail('range '+key);
   const n=[...p.text.matchAll(/^(\d+)\.\s*\S/gm)].map(x=>+x[1]);
   if(abbreviations.includes(verse+'-'+end)){
    if(!p.text.startsWith(verse+'-'+end+'. ')||!p.text.includes('-පෙ-')||n.length)fail('abbreviated range '+key);
    abbreviated++;
   }else if(end>verse+2)fail('non-abbreviated range '+key);
   else if(n.length===end-verse+1&&n.every((v,j)=>v===verse+j))internal+=Number(end>verse);
   else if(n.length===1&&n[0]===verse&&end>verse){
    const first=position(page,entry), positions=[first];
    for(let v=verse+1;v<=end;v++){
     if(++i>=rows.length)fail('truncated range');
     const [k,j,other,blank]=rows[i];
     if(other.type!=='gatha'||!numbered(other,v)||blank.type!=='paragraph'||blank.text!=='')fail('continuation '+k+'-'+j);
     positions.push(position(k,j));row.pali+='\n'+other.text;row.bjt_anchor_end='kn-vv/'+k+'-'+j;
    }
    row.source_entries={pali:positions,sinhala:[first]};ranges++;
   }else fail('Pāli numbering '+key);
   verse=end+1;
  }else fail('text type '+key);
  map.set(sutta_ref,row);
 }
 if(segment||verse!==lastVerse+1||completed!==poems||map.size!==receipts||ranges!==rangeCount||internal!==internalCount||prose!==(chapter===2?1:0)||recitations!==(recitationKey?1:0)||excluded!==(chapter===3?1:0)||abbreviated!==abbreviations.length)fail('coverage');
 return map;
}
