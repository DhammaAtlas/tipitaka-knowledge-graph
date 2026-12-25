// BJT Ekakanipāta: trailing headings, not opening headings.
const numbered=/^([1-9]\d*)\. (\S[\s\S]*)$/;
const fail=()=>{throw Error('Unexpected pinned Jātaka Ekakanipāta alignment.');};
export function buildJatakaMap(book){
 if(book?.filename!=='kn-jat'||book.pages?.length!==102||book.pages[30]?.pali?.entries?.[0]?.text!=='2. දුකනිපාතො')fail();
 let group=0,closed=0,next=1,pending=null;
 const map=new Map();
 for(const [page,row] of book.pages.slice(0,30).entries()){
  const a=row.pali.entries,b=row.sinh.entries;if(a.length!==b.length)fail();
  for(const [i,x] of a.entries()){
   const y=b[i],m=numbered.exec(x.text),n=numbered.exec(y.text);
   if(x.type==='heading'&&x.level===2){
    if(pending||!m||!n||+m[1]!==group+1||m[1]!==n[1]||y.type!=='heading'||closed!==group)fail();group++;
   }else if(x.type==='gatha'&&m){
    if(!group||closed===group||pending||+m[1]!==next||!n||n[1]!==m[1]||y.type!=='paragraph')fail();
    pending={bjt_anchor:'kn-jat/'+page+'-'+i,pali:x.text,sinhala:y.text};
   }else if(x.type==='heading'&&x.level===1){
    if(!pending||!m||!n||m[1]!==n[1]||+m[1]!==(next-1)%10+1||y.type!=='heading'||group!==Math.floor((next-1)/10)+1)fail();
    const sutta_ref='jat1.'+next+'#s'+String(next).padStart(2,'0');
    map.set(sutta_ref,{...pending,sutta_ref});pending=null;next++;
   }else if(x.type==='centered'&&x.level===1&&group&&closed<group){
    if(pending||next!==group*10+1||y.type!=='centered')fail();closed++;
   }
  }
 }
 if(pending||group!==15||closed!==15||next!==151)fail();
 return map;
}

// Dukanipāta: trailing story headings, variable verse counts, one shared Sinhala paragraph.
export function buildJatakaDukaMap(book){
 const bad=()=>{throw Error('Unexpected pinned Jātaka Dukanipāta alignment.');};
 if(book?.filename!=='kn-jat'||book.pages?.length!==102||book.pages[30]?.pali?.entries?.[0]?.text!=='2. දුකනිපාතො'||book.pages[61]?.pali?.entries?.[0]?.text!=='3. තිකනිපාතො')bad();
 const map=new Map(),extra={9:4,53:6,90:3};let group=0,closed=0,next=151,story=0,pending=[],ranges=0;
 for(let page=30;page<=60;page++){
  const row=book.pages[page],a=row.pali.entries,b=row.sinh.entries;if(a.length!==b.length)bad();
  for(const [i,x] of a.entries()){
   const y=b[i];let m=numbered.exec(x.text);const n=numbered.exec(y.text);
   if(page===48&&i===11&&x.text==='10 කන්දගළකජාතකං.')m=numbered.exec('10. '+x.text.slice(3));
   if(x.type==='heading'&&x.level===2){
    if(pending.length||!m||!n||+m[1]!==group+1||m[1]!==n[1]||y.type!=='heading'||closed!==group)bad();group++;
   }else if(x.type==='gatha'&&m){
    const v=+m[1];
    if(page===45&&i===3){if(v!==250||next!==251||y.type!=='paragraph'||y.text!=='')bad();continue;}
    if(!group||closed===group||v!==next||y.type!=='paragraph')bad();
    const pair={bjt_anchor:'kn-jat/'+page+'-'+i,pali:x.text,sinhala:y.text};
    let span=1;
    if(page===45&&i===2){
     if(v!==249||!y.text.startsWith('249-250. ')||a[i+1]?.type!=='gatha'||!a[i+1].text.startsWith('250. ')||b[i+1]?.text!=='')bad();
     const coord=j=>({page_idx:page,entry_idx:j});pair.source_entries={pali:[coord(i),coord(i+1)],sinhala:[coord(i)]};
     pair.bjt_anchor_end='kn-jat/'+page+'-'+(i+1);pair.pali+='\n'+a[i+1].text;span=2;ranges++;
    }else if(!n||m[1]!==n[1])bad();
    pending.push({v,span,pair});next+=span;
   }else if(x.type==='heading'&&x.level===1){
    story++;
    if(!pending.length||!m||!n||m[1]!==n[1]||+m[1]!==((story-1)%10)+1||y.type!=='heading'||group!==Math.floor((story-1)/10)+1||pending.reduce((a,x)=>a+x.span,0)!==(extra[story]??2))bad();
    for(const {v,pair} of pending){const sutta_ref='jat2.'+story+'#s'+String(v).padStart(2,'0');map.set(sutta_ref,{...pair,sutta_ref});}
    pending=[];
   }else if(x.type==='centered'&&x.level===1&&group&&closed<group){if(pending.length||story!==group*10||y.type!=='centered')bad();closed++;}
  }
 }
 if(pending.length||group!==10||closed!==10||story!==100||next!==358||map.size!==206||ranges!==1)bad();
 return map;
}

// Tikanipāta: all 150 numbered stanzas are one-to-one bilingual pairs.
export function buildJatakaTikaMap(book){
 const bad=()=>{throw Error('Unexpected pinned Jātaka Tikanipāta alignment.');};
 if(book?.filename!=='kn-jat'||book.pages?.length!==102||book.pages[61]?.pali?.entries?.[0]?.text!=='3. තිකනිපාතො'||book.pages[80]?.pali?.entries?.[0]?.text!=='4. චතුක්කනිපාතො')bad();
 const map=new Map(),summary=new Set(['64-9','67-14','71-10','75-12','79-8','79-11']);
 let group=0,closed=0,next=358,story=0,pending=[],summaries=0;
 for(let page=61;page<=79;page++){
  const row=book.pages[page],a=row.pali.entries,b=row.sinh.entries;if(a.length!==b.length)bad();
  for(const [i,x] of a.entries()){
   const y=b[i],m=numbered.exec(x.text),n=numbered.exec(y.text);
   if(x.type==='heading'&&x.level===2){
    if(pending.length||!m||!n||+m[1]!==group+1||m[1]!==n[1]||y.type!=='heading'||closed!==group)bad();group++;
   }else if(x.type==='gatha'&&m){
    const v=+m[1];if(!group||closed===group||v!==next||!n||m[1]!==n[1]||y.type!=='paragraph')bad();
    pending.push({v,pair:{bjt_anchor:'kn-jat/'+page+'-'+i,pali:x.text,sinhala:y.text}});next++;
   }else if(x.type==='heading'&&x.level===1){
    story++;
    if(pending.length!==3||!m||!n||m[1]!==n[1]||+m[1]!==((story-1)%10)+1||y.type!=='heading'||group!==Math.floor((story-1)/10)+1)bad();
    for(const {v,pair} of pending){const sutta_ref='jat3.'+story+'#s'+String(v).padStart(2,'0');map.set(sutta_ref,{...pair,sutta_ref});}pending=[];
   }else if(x.type==='centered'&&x.level===1&&group&&closed<group){if(pending.length||story!==group*10||y.type!=='centered')bad();closed++;}
   else if(x.type==='gatha'){if(pending.length||closed!==group||!summary.has(page+'-'+i)||y.type!=='paragraph')bad();summaries++;}
  }
 }
 if(pending.length||group!==5||closed!==5||story!==50||next!==508||map.size!==150||summaries!==6)bad();return map;
}

// Catukkanipāta: all 200 numbered stanzas are one-to-one bilingual pairs.
export function buildJatakaCatukkaMap(book){
 const bad=()=>{throw Error('Unexpected pinned Jātaka Catukkanipāta alignment.');};
 if(book?.filename!=='kn-jat'||book.pages?.length!==102||book.pages[80]?.pali?.entries?.[0]?.text!=='4. චතුක්කනිපාතො')bad();
 const map=new Map(),summary=new Set(['84-12','88-14','92-12','96-12','101-9','101-12']);
 let group=0,closed=0,next=508,story=0,pending=[],summaries=0;
 for(let page=80;page<=101;page++){
  const row=book.pages[page],a=row.pali.entries,b=row.sinh.entries;if(a.length!==b.length)bad();
  for(const [i,x] of a.entries()){
   const y=b[i],n=numbered.exec(y.text);let m=numbered.exec(x.text);if(page===90&&i===3&&x.text.startsWith('601 '))m=numbered.exec('601. '+x.text.slice(4));
   if(x.type==='heading'&&x.level===2){
    if(pending.length||!m||!n||+m[1]!==group+1||m[1]!==n[1]||y.type!=='heading'||closed!==group)bad();group++;
   }else if(x.type==='gatha'&&m){
    const v=+m[1];if(!group||closed===group||v!==next||!n||m[1]!==n[1]||y.type!=='paragraph')bad();
    pending.push({v,pair:{bjt_anchor:'kn-jat/'+page+'-'+i,pali:x.text,sinhala:y.text}});next++;
   }else if(x.type==='heading'&&x.level===1){
    story++;
    if(pending.length!==4||!m||!n||m[1]!==n[1]||+m[1]!==((story-1)%10)+1||y.type!=='heading'||group!==Math.floor((story-1)/10)+1)bad();
    for(const {v,pair} of pending){const sutta_ref='jat4.'+story+'#s'+String(v).padStart(2,'0');map.set(sutta_ref,{...pair,sutta_ref});}pending=[];
   }else if(x.type==='centered'&&x.level===1&&group&&closed<group){if(pending.length||story!==group*10||y.type!=='centered')bad();closed++;}
   else if(x.type==='gatha'){if(pending.length||closed!==group||!summary.has(page+'-'+i)||y.type!=='paragraph')bad();summaries++;}
  }
 }
 if(pending.length||group!==5||closed!==5||story!==50||next!==708||map.size!==200||summaries!==6)bad();return map;
}

// Pañcakanipāta: all 140 numbered stanzas are one-to-one bilingual pairs.
export function buildJatakaPancaMap(book){
 const bad=()=>{throw Error('Unexpected pinned Jātaka Pañcakanipāta alignment.');};
 if(book?.filename!=='kn-jat-5'||book.pages?.length!==91||book.pages[0]?.pali?.entries?.[0]?.text!=='5. පඤ්චකනිපාතො'||book.pages[14]?.pali?.entries?.[0]?.text!=='6. ඡක්කනිපාතො')bad();
 const map=new Map(),summary=new Set(['5-14','13-12','13-15']);
 let group=0,closed=0,next=708,story=0,pending=[],summaries=0;
 for(let page=0;page<14;page++){
  const row=book.pages[page],a=row.pali.entries,b=row.sinh.entries;if(a.length!==b.length)bad();
  for(const [i,x] of a.entries()){
   const y=b[i],n=numbered.exec(y.text),m=numbered.exec(x.text);
   if(x.type==='heading'&&x.level===2){
    if(pending.length||!m||!n||+m[1]!==group+1||m[1]!==n[1]||y.type!=='heading'||closed!==group)bad();group++;
   }else if(x.type==='gatha'&&m){
    const v=+m[1];if(!group||closed===group||v!==next||!n||m[1]!==n[1]||y.type!=='paragraph')bad();
    pending.push({v,pair:{bjt_anchor:'kn-jat-5/'+page+'-'+i,pali:x.text,sinhala:y.text}});next++;
   }else if(x.type==='heading'&&x.level===1){
    story++;
    if(pending.length!==({2:8,4:10,8:6,21:6,22:7,24:7,25:6}[story]??5)||!m||!n||m[1]!==n[1]||+m[1]!==((story-1)%10)+1||y.type!=='heading'||group!==Math.floor((story-1)/10)+1)bad();
    for(const {v,pair} of pending){const sutta_ref='jat5.'+story+'#s'+String(v).padStart(2,'0');map.set(sutta_ref,{...pair,sutta_ref});}pending=[];
   }else if(x.type==='centered'&&x.level===1&&group&&closed<group){if(pending.length||story!==Math.min(group*10,25)||y.type!=='centered')bad();closed++;}
   else if(x.type==='gatha'){if(pending.length||closed!==group||!summary.has(page+'-'+i)||y.type!=='paragraph')bad();summaries++;}
  }
 }
 if(pending.length||group!==3||closed!==3||story!==25||next!==848||map.size!==140||summaries!==3)bad();return map;
}

// Chakkanipāta native paired verses.
export function buildJatakaChakkaMap(book){
 const bad=()=>{throw Error('Unexpected pinned Jātaka Chakkanipāta alignment.');};
 if(book?.filename!=='kn-jat-5'||book.pages?.length!==91||book.pages[14]?.pali?.entries?.[0]?.text!=='6. ඡක්කනිපාතො'||book.pages[29]?.pali?.entries?.[0]?.text!=='7. සත්තකනිපාතං')bad();
 const map=new Map(),summary=new Set(['21-12','28-9','28-12']);
 let group=0,closed=0,next=848,story=0,pending=[],summaries=0;
 for(let page=14;page<29;page++){
  const row=book.pages[page],a=row.pali.entries,b=row.sinh.entries;if(a.length!==b.length)bad();
  for(const [i,x] of a.entries()){
   const y=b[i],n=numbered.exec(y.text),m=numbered.exec(x.text);
   if(x.type==='heading'&&x.level===2){
    if(pending.length||!m||!n||+m[1]!==group+1||m[1]!==n[1]||y.type!=='heading'||closed!==group)bad();group++;
   }else if(x.type==='gatha'&&m){
    const v=+m[1];if(!group||closed===group||v!==next||!n||m[1]!==n[1]||y.type!=='paragraph')bad();
    pending.push({v,pair:{bjt_anchor:'kn-jat-5/'+page+'-'+i,pali:x.text,sinhala:y.text}});next++;
   }else if(x.type==='heading'&&x.level===1){
    story++;
    if(pending.length!==({1:7,5:8,7:18,8:7,14:8,16:7,17:7}[story]??6)||!m||!n||m[1]!==n[1]||+m[1]!==((story-1)%10)+1||y.type!=='heading'||group!==Math.floor((story-1)/10)+1)bad();
    for(const {v,pair} of pending){const sutta_ref='jat6.'+story+'#s'+String(v).padStart(2,'0');map.set(sutta_ref,{...pair,sutta_ref});}pending=[];
   }else if(x.type==='centered'&&x.level===1&&group&&closed<group){if(pending.length||story!==group*10||y.type!=='centered')bad();closed++;}
   else if(x.type==='gatha'){if(pending.length||closed!==group||!summary.has(page+'-'+i)||y.type!=='paragraph')bad();summaries++;}
  }
 }
 if(pending.length||group!==2||closed!==2||story!==20||next!==988||map.size!==140||summaries!==3)bad();return map;
}

// Sattanipāta exact native paired verses.
export function buildJatakaSattaMap(book){
 const bad=()=>{throw Error('Unexpected pinned Jātaka Sattanipāta alignment.');};
 if(book?.filename!=='kn-jat-5'||book.pages?.length!==91||book.pages[29]?.pali?.entries?.[0]?.text!=='7. සත්තකනිපාතං'||book.pages[48]?.pali?.entries?.[0]?.text!=='8. අට්ඨකනිපාතො')bad();
 const map=new Map(),summary=new Set(['37-5','47-5','47-8']);
 let group=0,closed=0,next=988,story=0,pending=[],summaries=0;
 for(let page=29;page<48;page++){
  const row=book.pages[page],a=row.pali.entries,b=row.sinh.entries;if(a.length!==b.length)bad();
  for(const [i,x] of a.entries()){
   const y=b[i],n=numbered.exec(y.text),m=numbered.exec(x.text);
   if(x.type==='heading'&&x.level===2){
    if(pending.length||!m||!n||+m[1]!==group+1||m[1]!==n[1]||y.type!=='heading'||closed!==group)bad();group++;
   }else if(x.type==='gatha'&&m){
    const v=+m[1];if(!group||closed===group||v!==next||!n||m[1]!==n[1]||y.type!=='paragraph')bad();
    pending.push({v,pair:{bjt_anchor:'kn-jat-5/'+page+'-'+i,pali:x.text,sinhala:y.text}});next++;
   }else if(x.type==='heading'&&x.level===1){
    story++;
    if(pending.length!==({5:10,10:8,13:8,15:9,20:12}[story]??7)||!m||!n||m[1]!==n[1]||+m[1]!==(story<=10?story:story-10)||y.type!=='heading'||group!==(story<=10?1:2))bad();
    for(const {v,pair} of pending){const sutta_ref='jat7.'+story+'#s'+String(v).padStart(2,'0');map.set(sutta_ref,{...pair,sutta_ref});}pending=[];
   }else if(x.type==='centered'&&x.level===1&&group&&closed<group){if(pending.length||story!==(group===1?10:21)||y.type!=='centered')bad();closed++;}
   else if(x.type==='gatha'){if(pending.length||closed!==group||!summary.has(page+'-'+i)||y.type!=='paragraph')bad();summaries++;}
  }
 }
 if(pending.length||group!==2||closed!==2||story!==21||next!==1147||map.size!==159||summaries!==3)bad();return map;
}

// Aṭṭhakanipāta: one trailing vagga heading, ten stories, 95 native pairs.
export function buildJatakaAtthaMap(book){
 const bad=()=>{throw Error('Unexpected pinned Jātaka Aṭṭhakanipāta alignment.');};
 if(book?.filename!=='kn-jat-5'||book.pages?.length!==91||book.pages[48]?.pali?.entries?.[0]?.text!=='8. අට්ඨකනිපාතො'||book.pages[59]?.pali?.entries?.[0]?.text!=='9. නවකනිපාතො')bad();
 const map=new Map();let closed=false,next=1147,story=0,pending=[],summaries=0;
 for(let page=48;page<59;page++){
  const row=book.pages[page],a=row.pali.entries,b=row.sinh.entries;if(a.length!==b.length)bad();
  for(const [i,x] of a.entries()){
   const y=b[i],n=numbered.exec(y.text),m=numbered.exec(x.text);
   if(page===48&&i===0)continue;
   if(x.type==='gatha'&&m){
    const v=+m[1];if(closed||v!==next||!n||m[1]!==n[1]||y.type!=='paragraph')bad();
    pending.push({v,pair:{bjt_anchor:'kn-jat-5/'+page+'-'+i,pali:x.text,sinhala:y.text}});next++;
   }else if(x.type==='heading'&&x.level===1){
    story++;
    if(closed||story>10||pending.length!==[9,8,9,9,9,15,9,8,11,8][story-1]||!m||!n||m[1]!==n[1]||+m[1]!==story||y.type!=='heading')bad();
    for(const {v,pair} of pending){const sutta_ref='jat8.'+story+'#s'+String(v).padStart(2,'0');map.set(sutta_ref,{...pair,sutta_ref});}pending=[];
   }else if(page===58&&i===5){if(pending.length||story!==10||x.type!=='centered'||y.type!=='centered'||x.text!=='කච්චානිවග්ගො පඨමො.'||y.text!=='පළමුවන කච්චානිවර්‍ග යි.')bad();closed=true;}
   else if(page===58&&i===7){if(!closed||x.type!=='gatha'||y.type!=='paragraph')bad();summaries++;}
   else if(page===58&&i===6&&x.type==='unindented'&&y.type==='unindented'){}
   else if(page===58&&i===8&&x.type==='centered'&&y.type==='centered'&&x.text==='අට්ඨකනිපාතං නිට්ඨිතං.'){}
   else bad();
  }
 }
 if(pending.length||!closed||story!==10||next!==1242||map.size!==95||summaries!==1)bad();return map;
}

// Navakanipāta: one trailing vagga heading, twelve stories, 113 native pairs.
export function buildJatakaNavaMap(book){
 const bad=()=>{throw Error('Unexpected pinned Jātaka Navakanipāta alignment.');};
 if(book?.filename!=='kn-jat-5'||book.pages?.length!==91||book.pages[59]?.pali?.entries?.[0]?.text!=='9. නවකනිපාතො'||book.pages[71]?.pali?.entries?.[0]?.text!=='10. දසකනිපාතො')bad();
 const map=new Map();let closed=false,next=1242,story=0,pending=[],summaries=0;
 for(let page=59;page<71;page++){
  const row=book.pages[page],a=row.pali.entries,b=row.sinh.entries;if(a.length!==b.length)bad();
  for(const [i,x] of a.entries()){
   const y=b[i],n=numbered.exec(y.text),m=numbered.exec(x.text);
   if(page===59&&i===0)continue;
   if(x.type==='gatha'&&m){
    const v=+m[1];if(closed||v!==next||!n||m[1]!==n[1]||y.type!=='paragraph')bad();
    pending.push({v,pair:{bjt_anchor:'kn-jat-5/'+page+'-'+i,pali:x.text,sinhala:y.text}});next++;
   }else if(x.type==='heading'&&x.level===1){
    story++;
    if(closed||story>12||pending.length!==[9,10,10,10,9,11,9,9,9,9,9,9][story-1]||!m||!n||m[1]!==n[1]||+m[1]!==story||y.type!=='heading')bad();
    for(const {v,pair} of pending){const sutta_ref='jat9.'+story+'#s'+String(v).padStart(2,'0');map.set(sutta_ref,{...pair,sutta_ref});}pending=[];
   }else if(page===70&&i===8){if(pending.length||story!==12||x.type!=='centered'||y.type!=='centered'||x.text!=='ගිජ්ඣවග්ගො පඨමො.'||y.text!=='පළමුවන ගිජ්ඣ වර්‍ග යි.')bad();closed=true;}
   else if(page===70&&i===10){if(!closed||x.type!=='gatha'||y.type!=='paragraph')bad();summaries++;}
   else if(page===70&&i===9&&x.type==='unindented'&&y.type==='unindented'){}
   else if(page===70&&i===11&&x.type==='centered'&&y.type==='centered'&&x.text==='නවකනිපාතං නිට්ඨිතං.'){}
   else bad();
  }
 }
 if(pending.length||!closed||story!==12||next!==1355||map.size!==113||summaries!==1)bad();return map;
}

// Dasakanipāta: native chapter heading, sixteen stories, 177 exact pairs.
export function buildJatakaDasaMap(book){
 const bad=()=>{throw Error('Unexpected pinned Jātaka Dasakanipāta alignment.');};
 if(book?.filename!=='kn-jat-5'||book.pages?.length!==91||book.pages[71]?.pali?.entries?.[0]?.text!=='10. දසකනිපාතො'||book.pages[71]?.sinh?.entries?.[0]?.text!=='10. දසක නිපාතය')bad();
 const map=new Map();let closed=false,next=1355,story=0,pending=[],summaries=0;
 for(let page=71;page<91;page++){
  const row=book.pages[page],a=row.pali.entries,b=row.sinh.entries;if(a.length!==b.length)bad();
  for(const [i,x] of a.entries()){
   const y=b[i],n=numbered.exec(y.text),m=numbered.exec(x.text);
   if(page===71&&i===0)continue;
   if(x.type==='gatha'&&m){
    const v=+m[1];if(closed||v!==next||!n||m[1]!==n[1]||y.type!=='paragraph')bad();
    pending.push({v,pair:{bjt_anchor:'kn-jat-5/'+page+'-'+i,pali:x.text,sinhala:y.text}});next++;
   }else if(x.type==='heading'&&x.level===1){
    story++;
    if(closed||story>16||pending.length!==[9, 13, 14, 10, 13, 10, 10, 10, 12, 11, 10, 10, 10, 10, 10, 15][story-1]||!m||!n||m[1]!==n[1]||+m[1]!==story||y.type!=='heading')bad();
    for(const {v,pair} of pending){const sutta_ref='jat10.'+story+'#s'+String(v).padStart(2,'0');map.set(sutta_ref,{...pair,sutta_ref});}pending=[];
   }else if(page===90&&i===11){if(pending.length||story!==16||x.type!=='centered'||y.type!=='centered'||x.text!=='දසකනිපාතං නිට්ඨිතං.'||y.text!=='දසක නිපදාතය නිමි.')bad();closed=true;}
   else if(page===90&&i===13){if(!closed||x.type!=='gatha'||y.type!=='paragraph')bad();summaries++;}
   else if(page===90&&i===12&&x.type==='unindented'&&y.type==='unindented'){}
   else bad();
  }
 }
 if(pending.length||!closed||story!==16||next!==1532||map.size!==177||summaries!==1)bad();return map;
}

// Ekādasakanipāta: nine stories, 118 exact pairs; two native Sinhala delimiter exceptions.
export function buildJatakaEkadasaMap(book){
 const bad=()=>{throw Error('Unexpected pinned Jātaka Ekādasakanipāta alignment.');};
 if(book?.filename!=='kn-jat-11'||book.pages?.length!==74||book.pages[0]?.pali?.entries?.[0]?.text!=='11. එකාදසකනිපාතො'||book.pages[0]?.sinh?.entries?.[0]?.text!=='11. ඒකාදසක නිපාතය'||book.pages[12]?.pali?.entries?.[0]?.text!=='12. ද්වාදසකනිපාතො')bad();
 const map=new Map();let closed=false,next=1532,story=0,pending=[],summaries=0;
 for(let page=0;page<12;page++){
  const row=book.pages[page],a=row.pali.entries,b=row.sinh.entries;if(a.length!==b.length)bad();
  for(const [i,x] of a.entries()){
   const y=b[i],m=numbered.exec(x.text);let n=numbered.exec(y.text);
   if(page===8&&i===3&&y.text.startsWith('1612 '))n=numbered.exec('1612. '+y.text.slice(5));
   if(page===10&&i===5&&y.text.startsWith('1637.')&&!y.text.startsWith('1637. '))n=numbered.exec('1637. '+y.text.slice(5));
   if(page===0&&i===0)continue;
   if(x.type==='gatha'&&m){
    const v=+m[1];if(closed||v!==next||!n||m[1]!==n[1]||y.type!=='paragraph')bad();
    pending.push({v,pair:{bjt_anchor:'kn-jat-11/'+page+'-'+i,pali:x.text,sinhala:y.text}});next++;
   }else if(x.type==='heading'&&x.level===1){
    story++;
    if(closed||story>9||pending.length!==[12, 13, 11, 22, 12, 11, 13, 11, 13][story-1]||!m||!n||m[1]!==n[1]||+m[1]!==story||y.type!=='heading')bad();
    for(const {v,pair} of pending){const sutta_ref='jat11.'+story+'#s'+String(v).padStart(2,'0');map.set(sutta_ref,{...pair,sutta_ref});}pending=[];
   }else if(page===11&&i===6){if(pending.length||story!==9||x.type!=='centered'||y.type!=='centered'||x.text!=='එකාදසකනිපාතං නිට්ඨිතං.'||y.text!=='එකොළොස් වැනි නිපාතය නිමි.')bad();closed=true;}
   else if(page===11&&i===8){if(!closed||x.type!=='gatha'||y.type!=='paragraph')bad();summaries++;}
   else if(page===11&&i===7&&x.type==='unindented'&&y.type==='unindented'){}
   else bad();
  }
 }
 if(pending.length||!closed||story!==9||next!==1650||map.size!==118||summaries!==1)bad();return map;
}

// Dvādasakanipāta: ten stories, 132 exact pairs; one native delimiter exception.
export function buildJatakaDvadasaMap(book){
 const bad=()=>{throw Error('Unexpected pinned Jātaka Dvādasakanipāta alignment.');};
 if(book?.filename!=='kn-jat-11'||book.pages?.length!==74||book.pages[12]?.pali?.entries?.[0]?.text!=='12. ද්වාදසකනිපාතො'||book.pages[12]?.sinh?.entries?.[0]?.text!=='12. ද්වාදසක නිපාතය'||book.pages[27]?.pali?.entries?.[0]?.text!=='13. තෙරසකනිපාතො'||book.pages[27]?.sinh?.entries?.[0]?.text!=='13. තේරසක නිපාතය')bad();
 const map=new Map();let closed=false,next=1650,story=0,pending=[],summaries=0;
 for(let page=12;page<27;page++){
  const row=book.pages[page],a=row.pali.entries,b=row.sinh.entries;if(a.length!==b.length)bad();
  for(const [i,x] of a.entries()){
   const y=b[i],m=numbered.exec(x.text);let n=numbered.exec(y.text);
   if(page===17&&i===12&&y.text.startsWith('1703.')&&!y.text.startsWith('1703. '))n=numbered.exec('1703. '+y.text.slice(5));
   if(page===12&&i===0)continue;
   if(x.type==='gatha'&&m){
    const v=+m[1];if(closed||v!==next||!n||m[1]!==n[1]||y.type!=='paragraph')bad();
    pending.push({v,pair:{bjt_anchor:'kn-jat-11/'+page+'-'+i,pali:x.text,sinhala:y.text}});next++;
   }else if(x.type==='heading'&&x.level===1){
    story++;
    if(closed||story>10||pending.length!==[12, 12, 12, 12, 12, 12, 21, 12, 15, 12][story-1]||!m||!n||m[1]!==n[1]||+m[1]!==story||y.type!=='heading')bad();
    for(const {v,pair} of pending){const sutta_ref='jat12.'+story+'#s'+String(v).padStart(2,'0');map.set(sutta_ref,{...pair,sutta_ref});}pending=[];
   }else if(page===26&&i===3){if(pending.length||story!==10||x.type!=='centered'||y.type!=='centered'||x.text!=='ද්වාදසකනිපාතො නිට්ඨිතො'||y.text!=='දොළොස්වැනි නිපාතය නිමි.')bad();closed=true;}
   else if(page===26&&i===5){if(!closed||x.type!=='gatha'||y.type!=='paragraph')bad();summaries++;}
   else if(page===26&&i===4&&x.type==='unindented'&&y.type==='unindented'){}
   else bad();
  }
 }
 if(pending.length||!closed||story!==10||next!==1782||map.size!==132||summaries!==1)bad();return map;
}

// Terasakanipāta: ten stories, 151 exact native pairs.
export function buildJatakaTerasaMap(book){
 const bad=()=>{throw Error('Unexpected pinned Jātaka Terasakanipāta alignment.');};
 if(book?.filename!=='kn-jat-11'||book.pages?.length!==74||book.pages[27]?.pali?.entries?.[0]?.text!=='13. තෙරසකනිපාතො'||book.pages[27]?.sinh?.entries?.[0]?.text!=='13. තේරසක නිපාතය'||book.pages[44]?.pali?.entries?.[0]?.text!=='14. පකිණ්ණකනිපාතො'||book.pages[44]?.sinh?.entries?.[0]?.text!=='14. පකිණ්ණක නිපාතය')bad();
 const map=new Map();let closed=false,next=1782,story=0,pending=[],summaries=0;
 for(let page=27;page<44;page++){
  const row=book.pages[page],a=row.pali.entries,b=row.sinh.entries;if(a.length!==b.length)bad();
  for(const [i,x] of a.entries()){
   const y=b[i],m=numbered.exec(x.text);let n=numbered.exec(y.text);
   if(page===27&&i===0)continue;
   if(x.type==='gatha'&&m){
    const v=+m[1];if(closed||v!==next||!n||m[1]!==n[1]||y.type!=='paragraph')bad();
    pending.push({v,pair:{bjt_anchor:'kn-jat-11/'+page+'-'+i,pali:x.text,sinhala:y.text}});next++;
   }else if(x.type==='heading'&&x.level===1){
    story++;
    if(closed||story>10||pending.length!==[13, 13, 13, 14, 13, 16, 21, 13, 17, 18][story-1]||!m||!n||m[1]!==n[1]||+m[1]!==story||y.type!=='heading')bad();
    for(const {v,pair} of pending){const sutta_ref='jat13.'+story+'#s'+String(v).padStart(2,'0');map.set(sutta_ref,{...pair,sutta_ref});}pending=[];
   }else if(page===43&&i===7){if(pending.length||story!==10||x.type!=='centered'||y.type!=='centered'||x.text!=='තෙරසකනිපාතං නිට්ඨිතං.'||y.text!=='තේරසක නිපාතය නිමියේ ය.')bad();closed=true;}
   else if(page===43&&i===9){if(!closed||x.type!=='gatha'||y.type!=='paragraph')bad();summaries++;}
   else if(page===43&&i===8&&x.type==='unindented'&&y.type==='unindented'){}
   else bad();
  }
 }
 if(pending.length||!closed||story!==10||next!==1933||map.size!==151||summaries!==1)bad();return map;
}

// Pakiṇṇakanipāta: thirteen stories, 285 exact receipts.
export function buildJatakaPakinnakaMap(book){
 const bad=()=>{throw Error('Unexpected pinned Jātaka Pakiṇṇakanipāta alignment.');};
 if(book?.filename!=='kn-jat-11'||book.pages?.length!==74||book.pages[44]?.pali?.entries?.[0]?.text!=='14. පකිණ්ණකනිපාතො'||book.pages[44]?.sinh?.entries?.[0]?.text!=='14. පකිණ්ණක නිපාතය')bad();
 const map=new Map();let closed=false,next=1933,story=0,pending=[],summaries=0;
 for(let page=44;page<74;page++){
  const row=book.pages[page],a=row.pali.entries,b=row.sinh.entries;if(a.length!==b.length)bad();
  for(const [i,x] of a.entries()){
   const y=b[i],m=numbered.exec(x.text);let n=numbered.exec(y.text);
   if(page===44&&i===0)continue;
   if(x.type==='gatha'&&m){
    const v=+m[1];if(page===68&&i===1){if(v!==2156||next!==2157||y.type!=='paragraph'||y.text!=='')bad();continue;}
    if(closed||v!==next||y.type!=='paragraph')bad();
    const pair={bjt_anchor:'kn-jat-11/'+page+'-'+i,pali:x.text,sinhala:y.text};let span=1;
    if(page===68&&i===0){
      if(v!==2155||!y.text.startsWith('2155-2156. ')||a[i+1]?.type!=='gatha'||!a[i+1].text.startsWith('2156. ')||b[i+1]?.text!=='')bad();
      const coord=j=>({page_idx:page,entry_idx:j});pair.source_entries={pali:[coord(i),coord(i+1)],sinhala:[coord(i)]};
      pair.bjt_anchor_end='kn-jat-11/'+page+'-'+(i+1);pair.pali+='\n'+a[i+1].text;span=2;
    }else{
      if(page===61&&i===0&&y.text.startsWith('2082 '))n=numbered.exec('2082. '+y.text.slice(5));
      if(!n||m[1]!==n[1])bad();
    }
    pending.push({v,pair});next+=span;
   }else if(x.type==='heading'&&x.level===1){
    story++;
    if(closed||story>13||pending.reduce((n,r)=>n+(r.pair.source_entries?2:1),0)!==[17,26,18,16,24,25,16,17,20,23,20,44,20][story-1]||!m||!n||m[1]!==n[1]||+m[1]!==story||y.type!=='heading')bad();
    for(const {v,pair} of pending){const sutta_ref='jat14.'+story+'#s'+String(v).padStart(2,'0');map.set(sutta_ref,{...pair,sutta_ref});}pending=[];
   }else if(page===73&&i===10){if(pending.length||story!==13||x.type!=='centered'||y.type!=='centered'||x.text!=='පකිණ්ණකනිපාතං නිට්ඨිතං'||y.text!=='පකිණ්ණක නිපාතය නිමි.')bad();closed=true;}
   else if(page===73&&i===12){if(!closed||x.type!=='gatha'||y.type!=='paragraph'||m||n)bad();summaries++;}
   else if(page===73&&i===11&&x.type==='unindented'&&y.type==='unindented'){}
   else bad();
  }
 }
 if(pending.length||!closed||story!==13||next!==2219||map.size!==285||summaries!==1)bad();return map;
}

// Vīsatinipāta: opening headings and matching printed closure coordinates.
export function buildJatakaVisatiMap(book){
 const bad=()=>{throw Error('Unexpected pinned Jātaka Vīsatinipāta alignment.');};
 if(book?.filename!=='kn-jat-15'||book.pages?.length!==108||book.pages[0]?.pali?.entries?.[4]?.text!=='15. වීසතිනිපාතො'||book.pages[0]?.sinh?.entries?.[4]?.text!=='15. වීසති නිපාතය'||book.pages[43]?.pali?.entries?.[0]?.text!=='16. තිංසතිනිපාතො'||book.pages[43]?.sinh?.entries?.[0]?.text!=='16. තිංසති නිපාතය')bad();
 const counts=[23,28,32,21,29,26,27,25,29,44,30,22,25,24],ends=['3-1','6-3','9-3','12-3','15-2','17-7','20-3','23-3','26-6','31-6','34-4','36-8','39-8','42-8'];
 const map=new Map();let closed=false,next=2328,story=0,pending=[],heading=false,summaries=0;
 for(let page=0;page<43;page++){
  const row=book.pages[page],a=row.pali.entries,b=row.sinh.entries;if(a.length!==b.length)bad();
  for(const [i,x] of a.entries()){
   const y=b[i],m=numbered.exec(x.text),n=numbered.exec(y.text),pos=page+'-'+i;
   if(page===0&&i<5){if(i<4&&!(x.type===y.type&&x.type==='centered'))bad();continue;}
   if(x.type==='heading'&&x.level===1){
    story++;if(closed||pending.length||heading||story>14||!m||!n||m[1]!==n[1]||+m[1]!==story||y.type!=='heading')bad();heading=true;
   }else if(x.type==='gatha'&&m){
    const v=+m[1];if(pos==='27-9'){if(v!==2579||next!==2580||y.type!=='paragraph'||y.text!=='')bad();continue;}
    if(closed||!heading||v!==next||y.type!=='paragraph')bad();
    const pair={bjt_anchor:'kn-jat-15/'+pos,pali:x.text,sinhala:y.text};let span=1;
    if(pos==='27-8'){
      if(v!==2578||!y.text.startsWith('2578-2579. ')||a[i+1]?.type!=='gatha'||!a[i+1].text.startsWith('2579. ')||b[i+1]?.text!=='')bad();
      const coord=j=>({page_idx:page,entry_idx:j});pair.source_entries={pali:[coord(i),coord(i+1)],sinhala:[coord(i)]};
      pair.bjt_anchor_end='kn-jat-15/'+page+'-'+(i+1);pair.pali+='\n'+a[i+1].text;span=2;
    }else if(!n||m[1]!==n[1])bad();
    pending.push({v,pair});next+=span;
   }else if(ends.includes(pos)){
    if(!heading||story!==ends.indexOf(pos)+1||x.type!==y.type||x.type!=='centered'||x.level!==1||pending.reduce((n,r)=>n+(r.pair.source_entries?2:1),0)!==counts[story-1])bad();
    for(const {v,pair} of pending){const sutta_ref='jat15.'+story+'#s'+String(v).padStart(2,'0');map.set(sutta_ref,{...pair,sutta_ref});}pending=[];heading=false;
   }else if(pos==='42-9'){
    if(heading||pending.length||story!==14||x.type!==y.type||x.type!=='centered'||x.text!=='වීසතිනිපාතො නිට්ඨිතො.'||y.text!=='විසිවැනි නිපාතය නිමියේ ය.')bad();closed=true;
   }else if(pos==='42-10'&&closed&&x.type===y.type&&x.type==='unindented'){}
   else if(pos==='42-11'&&closed&&x.type==='gatha'&&y.type==='paragraph'&&!m&&!n)summaries++;
   else bad();
  }
 }
 if(heading||pending.length||!closed||story!==14||next!==2713||map.size!==384||summaries!==1)bad();return map;
}

export function buildJatakaTimsatiMap(book){
 const bad=()=>{throw Error('Unexpected pinned Jātaka Tiṃsatinipāta alignment.');};
 if(book?.filename!=='kn-jat-15'||book.pages?.length!==108||book.pages[43]?.pali?.entries?.[0]?.text!=='16. තිංසතිනිපාතො'||book.pages[43]?.sinh?.entries?.[0]?.text!=='16. තිංසති නිපාතය'||book.pages[82]?.pali?.entries?.[0]?.text!=='17. චත්තාළීසනිපාතො'||book.pages[82]?.sinh?.entries?.[0]?.text!=='17. චත්තාළීස නිපාතය')bad();
 const counts=[32,31,33,41,40,45,34,39,35,38],ends=['45-9','49-6','53-8','58-6','62-7','66-7','69-8','73-9','77-6','81-7'];
 const map=new Map();let closed=false,next=2713,story=0,pending=[],heading=false,summaries=0;
 for(let page=43;page<82;page++){
  const row=book.pages[page],a=row.pali.entries,b=row.sinh.entries;if(a.length!==b.length)bad();
  for(const [i,x] of a.entries()){
   const y=b[i],m=numbered.exec(x.text),n=numbered.exec(y.text),pos=page+'-'+i;
   if(pos==='43-0')continue;
   if(x.type==='heading'&&x.level===1){
    story++;if(closed||pending.length||heading||story>10||!m||!n||m[1]!==n[1]||+m[1]!==story||y.type!=='heading')bad();heading=true;
   }else if(x.type==='gatha'&&m){
    const v=+m[1];
    if(closed||!heading||v!==next||y.type!=='paragraph')bad();
    const pair={bjt_anchor:'kn-jat-15/'+pos,pali:x.text,sinhala:y.text};if(!n||m[1]!==n[1])bad();
    pending.push({v,pair});next++;
   }else if(ends.includes(pos)){
    if(!heading||story!==ends.indexOf(pos)+1||x.type!==y.type||x.type!=='centered'||x.level!==1||pending.reduce((n,r)=>n+(r.pair.source_entries?2:1),0)!==counts[story-1])bad();
    for(const {v,pair} of pending){const sutta_ref='jat16.'+story+'#s'+String(v).padStart(2,'0');map.set(sutta_ref,{...pair,sutta_ref});}pending=[];heading=false;
   }else if(pos==='81-8'){
    if(heading||pending.length||story!==10||x.type!==y.type||x.type!=='centered'||x.text!=='තිංසති නිපාතො නිට්ඨිතො.'||y.text!=='තිංසති නිපාතය නිමි.')bad();closed=true;
   }else if(pos==='81-9'&&closed&&x.type===y.type&&x.type==='unindented'){}
   else if(pos==='81-10'&&closed&&x.type==='gatha'&&y.type==='paragraph'&&!m&&!n)summaries++;
   else bad();
  }
 }
 if(heading||pending.length||!closed||story!==10||next!==3081||map.size!==368||summaries!==1)bad();return map;
}

export function buildJatakaCattalisaMap(book){
 const bad=()=>{throw Error('Unexpected pinned Jātaka Cattāḷīsanipāta alignment.');};
 if(book?.filename!=='kn-jat-15'||book.pages?.length!==108||book.pages[82]?.pali?.entries?.[0]?.text!=='17. චත්තාළීසනිපාතො'||book.pages[82]?.sinh?.entries?.[0]?.text!=='17. චත්තාළීස නිපාතය'||book.pages[107]?.pali?.entries?.[9]?.text!=='චත්තාළීසනිපාතො නිට්ඨිතො.'||book.pages[107]?.sinh?.entries?.[9]?.text!=='චත්තාළීස නිපාතය නිමියේ යි.')bad();
 const counts=[49,45,48,52,51],ends=['86-4','91-9','95-12','102-1','107-8'];
 const closures=[["තෙසකුණජාතකං.","තෙසකුණ ජාතක යි."],["සරභඞ්ගජාතකං.","සරභඞ්ග ජාතකය"],["අලම්බුසාජාතකං.","අලම්බුසා ජාතක යි."],["සඞ්ඛපාල ජාතකං.","සංඛපාල ජාතක යි."],["චුල්ලසුතසොමජාතකං.","චුල්ලසුතසෝම ජාතක යි."]];
 const map=new Map();let closed=false,next=3081,story=0,pending=[],heading=false,summaries=0;
 for(let page=82;page<108;page++){
  const row=book.pages[page],a=row.pali.entries,b=row.sinh.entries;if(a.length!==b.length)bad();
  for(const [i,x] of a.entries()){
   const y=b[i],m=numbered.exec(x.text),n=numbered.exec(y.text),pos=page+'-'+i;
   if(pos==='82-0'){if(x.type!==y.type||x.type!=='heading'||x.level!==3||y.level!==3)bad();continue;}
   if(x.type==='heading'&&x.level===1){
    story++;if(closed||pending.length||heading||story>5||!m||!n||m[1]!==n[1]||+m[1]!==story||y.type!=='heading')bad();heading=true;
   }else if(x.type==='gatha'&&m){
    const v=+m[1];
    if(closed||!heading||v!==next||y.type!=='paragraph')bad();
    const pair={bjt_anchor:'kn-jat-15/'+pos,pali:x.text,sinhala:y.text};if(!n||m[1]!==n[1])bad();
    pending.push({v,pair});next++;
   }else if(ends.includes(pos)){
    if(!heading||story!==ends.indexOf(pos)+1||x.type!==y.type||x.type!=='centered'||x.level!==1||x.text!==closures[story-1][0]||y.text!==closures[story-1][1]||pending.reduce((n,r)=>n+(r.pair.source_entries?2:1),0)!==counts[story-1])bad();
    for(const {v,pair} of pending){const sutta_ref='jat17.'+story+'#s'+String(v).padStart(2,'0');map.set(sutta_ref,{...pair,sutta_ref});}pending=[];heading=false;
   }else if(pos==='107-9'){
    if(heading||pending.length||story!==5||x.type!==y.type||x.type!=='centered'||x.text!=='චත්තාළීසනිපාතො නිට්ඨිතො.'||y.text!=='චත්තාළීස නිපාතය නිමියේ යි.')bad();closed=true;
   }else if(pos==='107-10'&&closed&&x.type===y.type&&x.type==='unindented'){}
   else if(pos==='107-11'&&closed&&x.type==='gatha'&&y.type==='paragraph'&&!m&&!n)summaries++;
   else bad();
  }
 }
 if(heading||pending.length||!closed||story!==5||next!==3326||map.size!==245||summaries!==1)bad();return map;
}


export function buildJatakaPannasaMap(book){
 const bad=()=>{throw Error('Unexpected pinned Jātaka Paññāsanipāta alignment.');};
 if(book?.filename!=='kn-jat-18'||book.pages?.length!==112||book.pages[0]?.pali?.entries?.[0]?.text!=='18. පඤ්ඤාසනිපාතො'||book.pages[0]?.sinh?.entries?.[0]?.text!=='18. පඤ්ඤාස නිපාතය'||book.pages[20]?.pali?.entries?.[7]?.text!=='පඤ්ඤාසනිපාතො නිට්ඨිතො.'||book.pages[20]?.sinh?.entries?.[7]?.text!=='පඤ්ඤාස නිපාතය නිමි.')bad();
 const counts=[56,67,59],ends=['6-5','14-3','20-6'];
 const closures=[["නලිනිකාජාතකං.","නලිනිකා ජාතක යි."],["උම්මාදන්තී ජාතකං.","උම්මාදන්තී ජාතක යි."],["මහාබොධිජාතකං","මහාබෝධි ජාතක යි."]];
 const openings=[["1. නලිනිකාජාතකං.","1. නලිනිකා ජාතකය"],["2. උම්මාදන්තීජාතකං","2. උම්මාදන්තී ජාතකය"],["3. මහාබොධිජාතකං.","3. මහාබෝධි ජාතකය"]];
 if(book.pages[21]?.pali?.entries?.[0]?.text!=='19. සට්ඨිනිපාතො'||book.pages[21]?.sinh?.entries?.[0]?.text!=='19. සට්ඨි නිපාතය'||['pali','sinh'].some(l=>book.pages[21]?.[l]?.entries?.[0]?.type!=='heading'||book.pages[21]?.[l]?.entries?.[0]?.level!==3))bad();
 const map=new Map();let closed=false,next=3326,story=0,pending=[],heading=false,summaries=0;
 for(let page=0;page<21;page++){
  const row=book.pages[page],a=row.pali.entries,b=row.sinh.entries;if(a.length!==b.length)bad();
  for(const [i,x] of a.entries()){
   const y=b[i],m=numbered.exec(x.text),n=numbered.exec(y.text),pos=page+'-'+i;
   if(pos==='0-0'){if(x.type!==y.type||x.type!=='heading'||x.level!==3||y.level!==3)bad();continue;}
   if(x.type==='heading'&&x.level===1){
    story++;if(closed||pending.length||heading||story>3||!m||!n||m[1]!==n[1]||+m[1]!==story||y.type!=='heading'||y.level!==1||x.text!==openings[story-1][0]||y.text!==openings[story-1][1])bad();heading=true;
   }else if(x.type==='gatha'&&m){
    const v=+m[1];
    if(closed||!heading||v!==next||x.level!==1||y.type!=='paragraph')bad();
    const pair={bjt_anchor:'kn-jat-18/'+pos,pali:x.text,sinhala:y.text};if(!n||m[1]!==n[1])bad();
    pending.push({v,pair});next++;
   }else if(ends.includes(pos)){
    if(!heading||story!==ends.indexOf(pos)+1||x.type!==y.type||x.type!=='centered'||x.level!==1||y.level!==1||x.text!==closures[story-1][0]||y.text!==closures[story-1][1]||pending.reduce((n,r)=>n+(r.pair.source_entries?2:1),0)!==counts[story-1])bad();
    for(const {v,pair} of pending){const sutta_ref='jat18.'+story+'#s'+String(v).padStart(2,'0');map.set(sutta_ref,{...pair,sutta_ref});}pending=[];heading=false;
   }else if(pos==='20-7'){
    if(heading||pending.length||story!==3||x.type!==y.type||x.type!=='centered'||x.level!==2||y.level!==2||x.text!=='පඤ්ඤාසනිපාතො නිට්ඨිතො.'||y.text!=='පඤ්ඤාස නිපාතය නිමි.')bad();closed=true;
   }else if(pos==='20-8'&&closed&&x.type===y.type&&x.type==='unindented'){}
   else if(pos==='20-9'&&closed&&x.type==='gatha'&&y.type==='paragraph'&&!m&&!n)summaries++;
   else bad();
  }
 }
 if(heading||pending.length||!closed||story!==3||next!==3508||map.size!==182||summaries!==1)bad();return map;
}


export function buildJatakaSatthiMap(book){
 const bad=()=>{throw Error('Unexpected pinned Jātaka Saṭṭhinipāta alignment.');};
 if(book?.filename!=='kn-jat-18'||book.pages?.length!==112||book.pages[21]?.pali?.entries?.[0]?.text!=='19. සට්ඨිනිපාතො'||book.pages[21]?.sinh?.entries?.[0]?.text!=='19. සට්ඨි නිපාතය'||book.pages[33]?.pali?.entries?.[8]?.text!=='සට්ඨිනිපාතං නිට්ඨිතං.'||book.pages[33]?.sinh?.entries?.[8]?.text!=='සැට වැනි නිපාතය නිමි.')bad();
 const counts=[67,66],ends=['27-3','33-7'];
 const closures=[['සොණකජාතකං.','සෝණක ජාතක යි.'],['සඞ්කිච්ච ජාතකං.','සංකිච්ච ජාතක යි.']];
 const openings=[['1. සොණකජාතකං','1. සෝණක ජාතකය'],['2. සඞ්කිච්චජාතකං','2. සඞ්කිච්ච ජාතකය']];
 if(book.pages[34]?.pali?.entries?.[0]?.text!=='20. සත්තතිනිපාතො'||book.pages[34]?.sinh?.entries?.[0]?.text!=='20. සත්තති නිපාතය'||['pali','sinh'].some(l=>book.pages[34]?.[l]?.entries?.[0]?.type!=='heading'||book.pages[34]?.[l]?.entries?.[0]?.level!==3))bad();
 const map=new Map();let closed=false,next=3508,story=0,pending=[],heading=false,summaries=0;
 for(let page=21;page<34;page++){
  const row=book.pages[page],a=row.pali.entries,b=row.sinh.entries;if(a.length!==b.length)bad();
  for(const [i,x] of a.entries()){
   const y=b[i],m=numbered.exec(x.text),n=numbered.exec(y.text),pos=page+'-'+i;
   if(pos==='21-0'){if(x.type!==y.type||x.type!=='heading'||x.level!==3||y.level!==3)bad();continue;}
   if(x.type==='heading'&&x.level===1){
    story++;if(closed||pending.length||heading||story>2||!m||!n||m[1]!==n[1]||+m[1]!==story||y.type!=='heading'||y.level!==1||x.text!==openings[story-1][0]||y.text!==openings[story-1][1])bad();heading=true;
   }else if(x.type==='gatha'&&m){
    const v=+m[1];
    if(closed||!heading||v!==next||x.level!==1||y.type!=='paragraph')bad();
    const pair={bjt_anchor:'kn-jat-18/'+pos,pali:x.text,sinhala:y.text};if(!n||m[1]!==n[1])bad();
    pending.push({v,pair});next++;
   }else if(ends.includes(pos)){
    if(!heading||story!==ends.indexOf(pos)+1||x.type!==y.type||x.type!=='centered'||x.level!==1||y.level!==1||x.text!==closures[story-1][0]||y.text!==closures[story-1][1]||pending.reduce((n,r)=>n+(r.pair.source_entries?2:1),0)!==counts[story-1])bad();
    for(const {v,pair} of pending){const sutta_ref='jat19.'+story+'#s'+String(v).padStart(2,'0');map.set(sutta_ref,{...pair,sutta_ref});}pending=[];heading=false;
   }else if(pos==='33-8'){
    if(heading||pending.length||story!==2||x.type!==y.type||x.type!=='centered'||x.level!==2||y.level!==2||x.text!=='සට්ඨිනිපාතං නිට්ඨිතං.'||y.text!=='සැට වැනි නිපාතය නිමි.')bad();closed=true;
   }else if(pos==='33-9'&&closed&&x.type===y.type&&x.type==='unindented'){}
   else if(pos==='33-10'&&closed&&x.type==='gatha'&&y.type==='paragraph'&&!m&&!n)summaries++;
   else bad();
  }
 }
 if(heading||pending.length||!closed||story!==2||next!==3641||map.size!==133||summaries!==1)bad();return map;
}

export function buildJatakaSattatiMap(book){
 const bad=()=>{throw Error('Unexpected pinned Jātaka Sattatinipāta alignment.');};
 if(book?.filename!=='kn-jat-18'||book.pages?.length!==112||book.pages[34]?.pali?.entries?.[0]?.text!=='20. සත්තතිනිපාතො'||book.pages[34]?.sinh?.entries?.[0]?.text!=='20. සත්තති නිපාතය'||book.pages[51]?.pali?.entries?.[8]?.text!=='සත්තතිනිපාතො නිට්ඨිතො.'||book.pages[51]?.sinh?.entries?.[8]?.text!=='සත්තති නිපාතය නිමියේ ය.')bad();
 const counts=[92,92],ends=['42-9','51-7'];
 const closures=[['කුසජාතකං.','කුස ජාතක යි.'],['සොණනන්දජාතකං.','සෝණනන්‍ද ජාතක යි.']];
 const openings=[['1. කුසජාතකං.','1. කුස ජාතකය'],['2. සොණනන්දජාතකං.','2. සෝණනන්‍ද ජාතකය']];
 if(book.pages[52]?.pali?.entries?.[0]?.text!=='21. අසීතිනිපාතො'||book.pages[52]?.sinh?.entries?.[0]?.text!=='21. අසීති නිපාතය'||['pali','sinh'].some(l=>book.pages[52]?.[l]?.entries?.[0]?.type!=='heading'||book.pages[52]?.[l]?.entries?.[0]?.level!==3))bad();
 const map=new Map();let closed=false,next=3641,story=0,pending=[],heading=false,summaries=0;
 for(let page=34;page<52;page++){
  const row=book.pages[page],a=row.pali.entries,b=row.sinh.entries;if(a.length!==b.length)bad();
  for(const [i,x] of a.entries()){
   const y=b[i],m=numbered.exec(x.text),n=numbered.exec(y.text),pos=page+'-'+i;
   if(pos==='34-0'){if(x.type!==y.type||x.type!=='heading'||x.level!==3||y.level!==3)bad();continue;}
   if(x.type==='heading'&&x.level===1){
    story++;if(closed||pending.length||heading||story>2||!m||!n||m[1]!==n[1]||+m[1]!==story||y.type!=='heading'||y.level!==1||x.text!==openings[story-1][0]||y.text!==openings[story-1][1])bad();heading=true;
   }else if(x.type==='gatha'&&m){
    const v=+m[1];
    if(closed||!heading||v!==next||x.level!==1||y.type!=='paragraph')bad();
    const pair={bjt_anchor:'kn-jat-18/'+pos,pali:x.text,sinhala:y.text};if(!n||m[1]!==n[1])bad();
    pending.push({v,pair});next++;
   }else if(ends.includes(pos)){
    if(!heading||story!==ends.indexOf(pos)+1||x.type!==y.type||x.type!=='centered'||x.level!==1||y.level!==1||x.text!==closures[story-1][0]||y.text!==closures[story-1][1]||pending.reduce((n,r)=>n+(r.pair.source_entries?2:1),0)!==counts[story-1])bad();
    for(const {v,pair} of pending){const sutta_ref='jat20.'+story+'#s'+String(v).padStart(2,'0');map.set(sutta_ref,{...pair,sutta_ref});}pending=[];heading=false;
   }else if(pos==='51-8'){
    if(heading||pending.length||story!==2||x.type!==y.type||x.type!=='centered'||x.level!==2||y.level!==2||x.text!=='සත්තතිනිපාතො නිට්ඨිතො.'||y.text!=='සත්තති නිපාතය නිමියේ ය.')bad();closed=true;
   }else if(pos==='51-9'&&closed&&x.type===y.type&&x.type==='unindented'){}
   else if(pos==='51-10'&&closed&&x.type==='gatha'&&y.type==='paragraph'&&!m&&!n)summaries++;
   else bad();
  }
 }
 if(heading||pending.length||!closed||story!==2||next!==3825||map.size!==184||summaries!==1)bad();return map;
}


export function buildJatakaAsitiOpeningMap(book){
 const bad=()=>{throw Error('Unexpected pinned Jātaka Asītinipāta opening alignment.');};
 const pair=(p,i)=>['pali','sinh'].map(l=>book.pages[p]?.[l]?.entries?.[i]);
 const exact=(p,i,type,level,texts)=>pair(p,i).every((x,i)=>x?.type===type&&x?.level===level&&x?.text===texts[i]);
 if(book?.filename!=='kn-jat-18'||book.pages?.length!==112||!exact(52,0,'heading',3,['21. අසීතිනිපාතො','21. අසීති නිපාතය'])||!exact(80,6,'heading',1,['4. කුණාලජාතකං.','4. කුණාල ජාතකය']))bad();
 const openings=[['1. චුල්ලහංසජාතකං.','1. චුල්ලහංස ජාතකය'],['2. මහාහංසජාතකං.','2. මහාහංස ජාතකය'],['3. සුධාභොජනජාතකං.','3. සුධාභෝජන ජාතකය']];
 const closures=[['චුල්ලහංසජාතකං.','චූලහංස ජාතක යි.'],['මහාහංසජාතක යි.','මහාහංස ජාතක යි.'],['සුධාභොජනජාතකං.','සුධාභෝජන ජාතක යි.']];
 const starts=['52-1','59-3','68-10'],ends=['59-2','68-9','80-5'],counts=[88,103,98];
 const map=new Map();let story=0,next=3825,heading=false,pending=[];
 for(let p=52;p<=80;p++){
  const a=book.pages[p].pali.entries,b=book.pages[p].sinh.entries;if(a.length!==b.length)bad();
  for(const [i,x] of a.entries()){
   const y=b[i],pos=p+'-'+i;if(pos==='52-0')continue;if(p===80&&i>=6)break;
   const m=numbered.exec(x.text),n=numbered.exec(y.text)||(pos==='61-8'?/^(3941) (\S[\s\S]*)$/.exec(y.text):null);
   if(starts.includes(pos)){
    story++;if(heading||pending.length||story!==starts.indexOf(pos)+1||!m||!n||!exact(p,i,'heading',1,openings[story-1]))bad();heading=true;
   }else if(ends.includes(pos)){
    if(!heading||story!==ends.indexOf(pos)+1||pending.length!==counts[story-1]||!exact(p,i,'centered',1,closures[story-1]))bad();
    for(const {v,pair} of pending){const sutta_ref='jat21.'+story+'#s'+v;map.set(sutta_ref,{...pair,sutta_ref});}pending=[];heading=false;
   }else{
    if(!heading||x.type!=='gatha'||x.level!==1||y.type!=='paragraph'||!m||!n||m[1]!==n[1]||+m[1]!==next)bad();
    pending.push({v:next,pair:{bjt_anchor:'kn-jat-18/'+pos,pali:x.text,sinhala:y.text}});next++;
   }
  }
 }
 if(heading||pending.length||story!==3||next!==4114||map.size!==289)bad();return map;
}


export function buildJatakaAsitiClosingMap(book){
 const bad=()=>{throw Error('Unexpected pinned Jātaka Asītinipāta closing alignment.');};
 const pair=(p,i)=>['pali','sinh'].map(l=>book.pages[p]?.[l]?.entries?.[i]);
 const exact=(p,i,type,level,texts)=>pair(p,i).every((x,i)=>x?.type===type&&x?.level===level&&x?.text===texts[i]);
 const starts={'80-6':[4,'4. කුණාලජාතකං.','4. කුණාල ජාතකය'],'97-0':[5,'5. මහාසුතසොමජාතකං','5. මහාසුතසෝම ජාතකය']};
 const ends={'96-8':[4,'කුණාලජාතකං.','කුණාල ජාතක යි.'],'111-2':[5,'මහාසුතසොමජාතකං.','මහාසුතසෝම ජාතක යි.']};
 const prose=new Set(['80-7','81-0','82-0','82-1','83-0','83-1','84-0','84-1','84-3','85-0','85-4','86-3','86-5','86-7','87-1','87-4','88-0','88-1','91-5','93-1','94-3']);
 if(book?.filename!=='kn-jat-18'||book.pages?.length!==112||!exact(52,0,'heading',3,['21. අසීතිනිපාතො','21. අසීති නිපාතය'])||!exact(111,3,'centered',2,['අසීතිනිපාතො නිට්ඨිතො.','අසීති නිපාතය නිමියේ යි.'])||!exact(111,4,'unindented',undefined,['**තස්සුද්දානං: **','**එහි උද්දානය:**'])||pair(111,5)[0]?.type!=='gatha'||pair(111,5)[1]?.type!=='paragraph')bad();
 const map=new Map();let active=0,n=0,next=4114,proseCount=0;
 for(let p=80;p<=111;p++){
  const a=book.pages[p].pali.entries,b=book.pages[p].sinh.entries;if(a.length!==b.length)bad();
  for(const [i,x] of a.entries()){
   if((p===80&&i<6)||(p===111&&i>2))continue;
   const y=b[i],pos=p+'-'+i;
   if(starts[pos]){const [story,pa,si]=starts[pos];if(active||n||!exact(p,i,'heading',1,[pa,si]))bad();active=story;continue;}
   if(ends[pos]){const [story,pa,si]=ends[pos];if(active!==story||n!==({4:103,5:124})[story]||!exact(p,i,'centered',1,[pa,si]))bad();active=0;n=0;continue;}
   if(!active||y.type!=='paragraph'||!x.text.trim()||!y.text.trim())bad();
   const m=numbered.exec(x.text),v=numbered.exec(y.text);let number;
   if(prose.has(pos)){if(x.type!=='paragraph'||m||v)bad();number=10000+p*100+i;proseCount++;}
   else{if(x.type!=='gatha'||x.level!==1||!m||!v||m[1]!==v[1]||+m[1]!==next)bad();number=next++;}
   const sutta_ref='jat210.'+active+'#s'+number;map.set(sutta_ref,{sutta_ref,bjt_anchor:'kn-jat-18/'+pos,pali:x.text,sinhala:y.text});n++;
  }
 }
 if(active||n||next!==4320||proseCount!==21||map.size!==227)bad();return map;
}


export function buildJatakaMahaTemiyaMap(book){
 const bad=()=>{throw Error('Unexpected pinned Jātaka Mahānipāta Mūgapakkha alignment.');};
 const pair=(p,i)=>['pali','sinh'].map(l=>book.pages[p]?.[l]?.entries?.[i]);
 const exact=(p,i,type,level,texts)=>pair(p,i).every((x,i)=>x?.type===type&&x?.level===level&&x?.text===texts[i]);
 if(book?.filename!=='kn-jat-22'||book.pages?.length!==73||!exact(0,5,'heading',3,['මහානිපාතො','මහා නිපාතය'])||!exact(0,6,'heading',2,['1. මූගපක්ඛජාතකං','1. මූගපක්ඛ ජාතකය'])||!exact(10,11,'centered',1,['මූගපක්ඛජාතකං පඨමං.','පළමුවන මූගපක්ඛ ජාතක යි.'])||!exact(11,0,'heading',2,['2. මහාජනකජාතකං','2. මහාජනක ජාතකය']))bad();
 const map=new Map();let next=4320;
 for(let p=0;p<=10;p++){
  const a=book.pages[p].pali.entries,b=book.pages[p].sinh.entries;if(a.length!==b.length)bad();
  for(const [i,x] of a.entries()){
   if((p===0&&i<7)||(p===10&&i>10))continue;
   const y=b[i],m=numbered.exec(x.text),n=numbered.exec(y.text);
   if(x.type!=='gatha'||x.level!==1||y.type!=='paragraph'||!m||!n||m[1]!==n[1]||+m[1]!==next)bad();
   const sutta_ref='jat22.1#s'+next++;map.set(sutta_ref,{sutta_ref,bjt_anchor:'kn-jat-22/'+p+'-'+i,pali:x.text,sinhala:y.text});
  }
 }
 if(next!==4442||map.size!==122)bad();return map;
}


export function buildJatakaMahaMahajanakaMap(book){
 const bad=()=>{throw Error('Unexpected pinned Jātaka Mahānipāta Mahājanaka alignment.');};
 const pair=(p,i)=>['pali','sinh'].map(l=>book.pages[p]?.[l]?.entries?.[i]);
 const exact=(p,i,type,level,texts)=>pair(p,i).every((x,i)=>x?.type===type&&x?.level===level&&x?.text===texts[i]);
 if(book?.filename!=='kn-jat-22'||book.pages?.length!==73||!exact(0,5,'heading',3,['මහානිපාතො','මහා නිපාතය'])||!exact(11,0,'heading',2,['2. මහාජනකජාතකං','2. මහාජනක ජාතකය'])||!exact(26,8,'centered',1,['මහාජනකජාතකං දුතියං.','දෙවන මහාජනක ජාතක යි.'])||!exact(27,0,'heading',2,['3. සාමජාතකං','3. සාම ජාතකය']))bad();
 const ranges=new Map([['15-4',4490],['15-6',4492],['15-8',4494],['15-10',4496],['15-12',4498],['16-0',4500],['16-2',4502],['16-4',4504],['16-6',4506],['16-8',4508],['16-10',4510],['18-0',4523],['18-2',4525],['18-4',4527],['18-6',4529],['18-8',4531],['18-10',4533],['18-12',4535],['19-0',4537],['19-2',4539],['19-4',4541],['19-6',4543],['24-0',4590],['25-8',4608],['26-6',4616]]);
 const continuations=new Map([...ranges].map(([pos,v])=>{const [p,i]=pos.split('-').map(Number);return [p+'-'+(i+1),v+1];}));
 const map=new Map();let next=4442,rangeCount=0;
 for(let p=11;p<=26;p++){
  const a=book.pages[p].pali.entries,b=book.pages[p].sinh.entries;if(a.length!==b.length)bad();
  for(const [i,x] of a.entries()){
   if((p===11&&i<1)||(p===26&&i>7))continue;
   const y=b[i],m=numbered.exec(x.text),pos=p+'-'+i;
   if(x.type!=='gatha'||x.level!==1||y.type!=='paragraph'||!m)bad();
   const v=+m[1];
   if(continuations.has(pos)){if(v!==continuations.get(pos)||next!==v+1||y.text!=='')bad();continue;}
   if(v!==next)bad();
   const sutta_ref='jat220.2#s'+v,row={sutta_ref,bjt_anchor:'kn-jat-22/'+pos,pali:x.text,sinhala:y.text};
   if(ranges.has(pos)){
    if(ranges.get(pos)!==v||!y.text.startsWith(v+'-'+(v+1)+'. ')||a[i+1]?.type!=='gatha'||a[i+1]?.level!==1||!a[i+1].text.startsWith((v+1)+'. ')||b[i+1]?.type!=='paragraph'||b[i+1].text!=='')bad();
    const coord=j=>({page_idx:p,entry_idx:j});row.source_entries={pali:[coord(i),coord(i+1)],sinhala:[coord(i)]};row.bjt_anchor_end='kn-jat-22/'+p+'-'+(i+1);row.pali+='\n'+a[i+1].text;next+=2;rangeCount++;
   }else{
    const n=numbered.exec(y.text)||(pos==='11-8'?/^(4449)\.(\S[\s\S]*)$/.exec(y.text):null);
    if(!n||+n[1]!==v)bad();next++;
   }
   map.set(sutta_ref,row);
  }
 }
 if(next!==4618||map.size!==151||rangeCount!==25)bad();return map;
}

// Sāma is the third physical slice of the pinned Mahānipāta file. The
// source has 125 exact one-to-one pairs, not translated range receipts.
export function buildJatakaMahaSamaMap(book){
 const bad=()=>{throw Error('Unexpected pinned Jātaka Mahānipāta Sāma alignment.');};
 const pair=(p,i)=>['pali','sinh'].map(l=>book.pages[p]?.[l]?.entries?.[i]);
 const exact=(p,i,type,level,texts)=>pair(p,i).every((x,i)=>x?.type===type&&x?.level===level&&x?.text===texts[i]);
 if(book?.filename!=='kn-jat-22'||book.pages?.length!==73||!exact(0,5,'heading',3,['මහානිපාතො','මහා නිපාතය'])||!exact(26,8,'centered',1,['මහාජනකජාතකං දුතියං.','දෙවන මහාජනක ජාතක යි.'])||!exact(27,0,'heading',2,['3. සාමජාතකං','3. සාම ජාතකය'])||!exact(38,6,'centered',1,['සාමජාතකං තතියං.','තෙවන සාම ජාතක යි.'])||!exact(38,7,'heading',2,['4. නිමිජාතකං','4. නිමි ජාතකය']))bad();
 const map=new Map();let next=4618;
 for(let p=27;p<=38;p++){
  const a=book.pages[p]?.pali?.entries,b=book.pages[p]?.sinh?.entries;if(!Array.isArray(a)||!Array.isArray(b)||a.length!==b.length)bad();
  for(const [i,x] of a.entries()){
   if((p===27&&i===0)||(p===38&&i>=6))continue;
   const y=b[i],m=numbered.exec(x.text),n=numbered.exec(y.text)||(p===28&&i===5?/^(4632) (\S[\s\S]*)$/.exec(y.text):null);
   if(x?.type!=='gatha'||x?.level!==1||y?.type!=='paragraph'||!m||!n||m[1]!==n[1]||+m[1]!==next)bad();
   const sutta_ref='jat221.3#s'+next++;map.set(sutta_ref,{sutta_ref,bjt_anchor:'kn-jat-22/'+p+'-'+i,pali:x.text,sinhala:y.text});
  }
 }
 if(next!==4743||map.size!==125)bad();return map;
}


export function buildJatakaMahaNimiMap(book){
 const bad=()=>{throw Error('Unexpected pinned Jātaka Mahānipāta Nimi alignment.');};
 const pair=(p,i)=>['pali','sinh'].map(l=>book.pages[p]?.[l]?.entries?.[i]);
 const exact=(p,i,type,level,texts)=>pair(p,i).every((x,i)=>x?.type===type&&x?.level===level&&x?.text===texts[i]);
 if(book?.filename!=='kn-jat-22'||book.pages?.length!==73||!exact(0,5,'heading',3,['මහානිපාතො','මහා නිපාතය'])||!exact(38,6,'centered',1,['සාමජාතකං තතියං.','තෙවන සාම ජාතක යි.'])||!exact(38,7,'heading',2,['4. නිමිජාතකං','4. නිමි ජාතකය'])||!exact(56,7,'centered',1,['නිමිජාතකං චතුත්ථං.','සතරවන නිමි ජාතකය නිමි.'])||!exact(57,0,'heading',2,['5. ඛණ්ඩහාලජාතකං.','5. ඛණ්ඩහාල ජාතකය']))bad();
 const ranges=new Map([['40-0',4757],['51-1',4850],['51-9',4858],['52-5',4867],['53-3',4876],['53-10',4883]]);
 const markers=new Map([['48-7',['නිරයකණ්ඩං නිට්ඨිතං.','නිරය කාණ්ඩය.']],['54-4',['විමානකණ්ඩං නිට්ඨිතං.','විමාන කාණ්ඩය.']]]);
 const continuations=new Map([...ranges].map(([pos,v])=>{const [p,i]=pos.split('-').map(Number);return [p+'-'+(i+1),v+1];}));
 const map=new Map();let next=4743,rangeCount=0,markerCount=0;
 for(let p=38;p<=56;p++){
  const a=book.pages[p].pali.entries,b=book.pages[p].sinh.entries;if(a.length!==b.length)bad();
  for(const [i,x] of a.entries()){
   if((p===38&&i<8)||(p===56&&i>6))continue;
   const y=b[i],m=numbered.exec(x.text),pos=p+'-'+i;
   if(markers.has(pos)){if(!exact(p,i,'heading',1,markers.get(pos)))bad();markerCount++;continue;}
   if(x.type!=='gatha'||x.level!==1||y.type!=='paragraph'||!m)bad();
   const v=+m[1];
   if(continuations.has(pos)){if(v!==continuations.get(pos)||next!==v+1||y.text!=='')bad();continue;}
   if(v!==next)bad();
   const sutta_ref='jat222.4#s'+v,row={sutta_ref,bjt_anchor:'kn-jat-22/'+pos,pali:x.text,sinhala:y.text};
   if(ranges.has(pos)){
    if(ranges.get(pos)!==v||!y.text.startsWith(v+'-'+(v+1)+'. ')||a[i+1]?.type!=='gatha'||a[i+1]?.level!==1||!a[i+1].text.startsWith((v+1)+'. ')||b[i+1]?.type!=='paragraph'||b[i+1].text!=='')bad();
    const coord=j=>({page_idx:p,entry_idx:j});row.source_entries={pali:[coord(i),coord(i+1)],sinhala:[coord(i)]};row.bjt_anchor_end='kn-jat-22/'+p+'-'+(i+1);row.pali+='\n'+a[i+1].text;next+=2;rangeCount++;
   }else{
    const n=numbered.exec(y.text);
    if(!n||+n[1]!==v)bad();next++;
   }
   map.set(sutta_ref,row);
  }
 }
 if(next!==4914||map.size!==165||rangeCount!==6||markerCount!==2)bad();return map;
}


export function buildJatakaMahaKhandahalaMap(book){
 const bad=()=>{throw Error('Unexpected pinned Jātaka Mahānipāta Khaṇḍahāla alignment.');};
 const pair=(p,i)=>['pali','sinh'].map(l=>book.pages[p]?.[l]?.entries?.[i]);
 const exact=(p,i,type,level,texts)=>pair(p,i).every((x,i)=>x?.type===type&&x?.level===level&&x?.text===texts[i]);
 if(book?.filename!=='kn-jat-22'||book.pages?.length!==73||!exact(0,5,'heading',3,['මහානිපාතො','මහා නිපාතය'])||!exact(56,7,'centered',1,['නිමිජාතකං චතුත්ථං.','සතරවන නිමි ජාතකය නිමි.'])||!exact(57,0,'heading',2,['5. ඛණ්ඩහාලජාතකං.','5. ඛණ්ඩහාල ජාතකය'])||!exact(72,10,'centered',1,['ඛණ්ඩහාලජාතකං පඤ්චමං.','පස්වැනි ඛණ්ඩහාල ජාතක යි.']))bad();
 const map=new Map();let next=4914;
 for(let p=57;p<=72;p++){
  const a=book.pages[p]?.pali?.entries,b=book.pages[p]?.sinh?.entries;if(!Array.isArray(a)||!Array.isArray(b)||a.length!==b.length)bad();
  for(const [i,x] of a.entries()){
   if((p===57&&i===0)||(p===72&&i>=10))continue;
   const y=b[i],m=numbered.exec(x.text),n=numbered.exec(y.text);
   if(x.type!=='gatha'||x.level!==1||y.type!=='paragraph'||!m||!n||m[1]!==n[1]||+m[1]!==next)bad();
   const sutta_ref='jat223.5#s'+next++;map.set(sutta_ref,{sutta_ref,bjt_anchor:'kn-jat-22/'+p+'-'+i,pali:x.text,sinhala:y.text});
  }
 }
 if(next!==5084||map.size!==170)bad();return map;
}

// Only the sixth Mahānipāta story in the second pinned source volume.
// The Sinhala-only speaker cues are structural editorial labels, not receipts.
export function buildJatakaMahaBhuridattaMap(book){
 const bad=()=>{throw Error('Unexpected pinned Jātaka Mahānipāta Bhūridatta alignment.');};
 const pair=(p,i)=>['pali','sinh'].map(l=>book.pages[p]?.[l]?.entries?.[i]);
 const exact=(p,i,type,level,texts)=>pair(p,i).every((x,i)=>x?.type===type&&x?.level===level&&x?.text===texts[i]);
 if(book?.filename!=='kn-jat-22-6'||book.pages?.length!==103||
 !exact(0,0,'heading',2,['6. භූරිදත්තජාතකං','6. භූරිදත්ත ජාතකය'])||
 !exact(20,6,'centered',1,['භූරිදත්තජාතකං ඡට්ඨමං.','භූරිදත්ත ජාතකය නිමි.'])||
 !exact(20,7,'heading',2,['7. මහානාරදකස්සපජාතකං','7. මහානාරදකස්සප ජාතකය']))bad();
 const headings=new Map([['1-2',['නගරඛණ්ඩො.','නගර කාණ්ඩය යි.']],['3-5',['වනප්පවෙසකණ්ඩො.','වන ප්‍රවේශ කාණ්ඩය යි.']],['5-9',['කීළනඛණ්ඩො.','ක්‍රීඩා කාණ්ඩය යි.']],['9-10',['නගරප්පවෙසනකණ්ඩං නිට්ඨිතං.','නගර ප්‍රවේශ කාණ්ඩය යි.']],['11-2',['සුභගඛණ්ඩො.','සුහග කාණ්ඩය යි.']],['19-2',['යඤ්ඤභෙදවාදකණ්ඩො.','යඤ්ඤහෙදවාද කාණ්ඩය යි']]]);
 const cues=new Map([['11-4','(වැලිදු හේ කියයි)'],['13-1','(ඒ අසා භූරිදත්ත මෙසේ කියයි:)']]);
 const map=new Map();let next=5084,nh=0,nc=0;
 for(let p=0;p<=20;p++){
  const a=book.pages[p]?.pali?.entries,b=book.pages[p]?.sinh?.entries;
  if(!Array.isArray(a)||!Array.isArray(b)||a.length!==b.length)bad();
  for(const [i,x] of a.entries()){
   if((p===0&&i===0)||(p===20&&i>=6))continue;
   const y=b[i],pos=p+'-'+i;
   if(headings.has(pos)){if(!exact(p,i,'heading',1,headings.get(pos)))bad();nh++;continue;}
   if(cues.has(pos)){if(!exact(p,i,'paragraph',undefined,['',cues.get(pos)])||x.noAudio!==true)bad();nc++;continue;}
   const m=numbered.exec(x.text),n=numbered.exec(y.text);
   if(x.type!=='gatha'||x.level!==1||y.type!=='paragraph'||!m||!n||m[1]!==n[1]||+m[1]!==next)bad();
   const sutta_ref='jat224.6#s'+next++;map.set(sutta_ref,{sutta_ref,bjt_anchor:'kn-jat-22-6/'+pos,pali:x.text,sinhala:y.text});
  }
 }
 if(next!==5283||map.size!==199||nh!==6||nc!==2)bad();return map;
}


export function buildJatakaMahaMahanaradaMap(book){
 const bad=()=>{throw Error('Unexpected pinned Jātaka Mahānipāta Mahānāradakassapa alignment.');};
 const pair=(p,i)=>['pali','sinh'].map(l=>book.pages[p]?.[l]?.entries?.[i]);
 const exact=(p,i,type,level,texts)=>pair(p,i).every((x,i)=>x?.type===type&&x?.level===level&&x?.text===texts[i]);
 if(book?.filename!=='kn-jat-22-6'||book.pages?.length!==103||!exact(20,6,'centered',1,['භූරිදත්තජාතකං ඡට්ඨමං.','භූරිදත්ත ජාතකය නිමි.'])||!exact(20,7,'heading',2,['7. මහානාරදකස්සපජාතකං','7. මහානාරදකස්සප ජාතකය'])||!exact(38,8,'centered',1,['මහානාරදකස්සපජාතකං සත්තමං.','සත්වැනි මහා නාරද කාශ්\u200dයප ජාතක යි'])||!exact(39,0,'heading',2,['8. විධුරජාතකං','8. විධුර ජාතකය']))bad();
 const ranges=new Map([['20-10',5285],['35-7',5448]]);
 const continuations=new Map([...ranges].map(([pos,v])=>{const [p,i]=pos.split('-').map(Number);return [p+'-'+(i+1),v+1];}));
 const map=new Map();let next=5283,rangeCount=0;
 for(let p=20;p<=38;p++){
  const a=book.pages[p].pali.entries,b=book.pages[p].sinh.entries;if(a.length!==b.length)bad();
  for(const [i,x] of a.entries()){
   if((p===20&&i<8)||(p===38&&i>7))continue;
   const y=b[i],m=numbered.exec(x.text),pos=p+'-'+i;
   if(x.type!=='gatha'||x.level!==1||y.type!=='paragraph'||!m)bad();
   const v=+m[1];
   if(continuations.has(pos)){if(v!==continuations.get(pos)||next!==v+1||y.text!=='')bad();continue;}
   if(v!==next)bad();
   const sutta_ref='jat225.7#s'+v,row={sutta_ref,bjt_anchor:'kn-jat-22-6/'+pos,pali:x.text,sinhala:y.text};
   if(ranges.has(pos)){
    if(ranges.get(pos)!==v||!y.text.startsWith(v+'-'+(v+1)+'. ')||a[i+1]?.type!=='gatha'||a[i+1]?.level!==1||!a[i+1].text.startsWith((v+1)+'. ')||b[i+1]?.type!=='paragraph'||b[i+1].text!=='')bad();
    const coord=j=>({page_idx:p,entry_idx:j});row.source_entries={pali:[coord(i),coord(i+1)],sinhala:[coord(i)]};row.bjt_anchor_end='kn-jat-22-6/'+p+'-'+(i+1);row.pali+='\n'+a[i+1].text;next+=2;rangeCount++;
   }else{
    const n=numbered.exec(y.text);
    if(!n||+n[1]!==v)bad();next++;
   }
   map.set(sutta_ref,row);
  }
 }
 if(next!==5476||map.size!==191||rangeCount!==2)bad();return map;
}


export function buildJatakaMahaVidhuraMap(book){
 const bad=()=>{throw Error('Unexpected pinned Jātaka Mahānipāta Vidhura alignment.');};
 const exact=(p,i,type,level,values)=>['pali','sinh'].every((lang,k)=>{const row=book.pages[p]?.[lang]?.entries[i];return row?.type===type&&row?.level===level&&row?.text===values[k];});
 if(book?.filename!=='kn-jat-22-6'||book.pages?.length!==103||
 !exact(38,8,'centered',1,['මහානාරදකස්සපජාතකං සත්තමං.','සත්වැනි මහා නාරද කාශ්\u200dයප ජාතක යි'])||
 !exact(39,0,'heading',2,['8. විධුරජාතකං','8. විධුර ජාතකය'])||
 !exact(72,8,'centered',1,['විධුරපණ්ඩිතජාතකං අට්ඨමං.','අටවන විධුරපණ්ඩිත ජාතක යි.'])||
 !exact(73,0,'heading',2,['9. උම්මග්ගජාතකං','9. උම්මග්ග ජාතකය']))bad();
 const ranges=new Map([['43-5',5516],['46-8',5543]]),continuations=new Map([['43-6',5517],['46-9',5544]]);
 const headings=new Map([["46-1", ["දොහළකණ්ඩො.", "දෝහළ කාණ්ඩ යි."]], ["49-6", ["මණිකණ්ඩො.", "මණිකාණ්ඩ යි."]], ["51-3", ["අක්ඛකණ්ඩො.", "ද්‍යුතකාණ්ඩ යි."]], ["51-13", ["ඝරාවාසපඤ්හො.", "ගෘහවාස ප්‍රශ්න යි."]], ["53-4", ["පෙක්ඛනකණ්ඩො.", "පෙක්ඛන කාණ්ඩ යි."]], ["57-8", ["රාජවසතිකණ්ඩං.", "රාජවසතිකාණ්ඩ යි."]], ["60-6", ["අන්තරපෙය්යාලො.", "අන්තරපෙය්‍යාලය."]], ["63-4", ["සාධුනරධම්මකණ්ඩං.", "සාධුනරධම්ම කාණ්ඩ යි."]], ["64-8", ["කාළාගිරිකණ්ඩං.", "කාළාගිරි කාණ්ඩය යි."]]]);
 const map=new Map();let next=5476,rangeCount=0,headingCount=0;
 for(let p=39;p<=72;p++){
  const a=book.pages[p].pali.entries,b=book.pages[p].sinh.entries;if(a.length!==b.length)bad();
  for(const [i,x] of a.entries()){
   if((p===39&&i<1)||(p===72&&i>7))continue;
   const y=b[i],m=numbered.exec(x.text),pos=p+'-'+i;
   if(headings.has(pos)){if(!exact(p,i,'heading',1,headings.get(pos)))bad();headingCount++;continue;}
   if(x.type!=='gatha'||x.level!==1||y.type!=='paragraph'||!m)bad();
   const v=+m[1];
   if(continuations.has(pos)){if(v!==continuations.get(pos)||next!==v+1||y.text!=='')bad();continue;}
   if(v!==next)bad();
   const sutta_ref='jat226.8#s'+v,row={sutta_ref,bjt_anchor:'kn-jat-22-6/'+pos,pali:x.text,sinhala:y.text};
   if(ranges.has(pos)){
    if(ranges.get(pos)!==v||!y.text.startsWith(v+'-'+(v+1)+'. ')||a[i+1]?.type!=='gatha'||a[i+1]?.level!==1||!a[i+1].text.startsWith((v+1)+'. ')||b[i+1]?.type!=='paragraph'||b[i+1].text!=='')bad();
    const coord=j=>({page_idx:p,entry_idx:j});row.source_entries={pali:[coord(i),coord(i+1)],sinhala:[coord(i)]};row.bjt_anchor_end='kn-jat-22-6/'+p+'-'+(i+1);row.pali+='\n'+a[i+1].text;next+=2;rangeCount++;
   }else{
    const n=numbered.exec(y.text);
    if(!n||+n[1]!==v)bad();next++;
   }
   map.set(sutta_ref,row);
  }
 }
 if(next!==5799||map.size!==321||rangeCount!==2||headingCount!==9)bad();return map;
}

export function buildJatakaMahaUmmaggaMap(book){
 const bad=()=>{throw Error('Unexpected pinned Jātaka Mahānipāta Ummagga alignment.');};
 const exact=(p,i,type,level,values)=>['pali','sinh'].every((lang,k)=>{const row=book.pages[p]?.[lang]?.entries[i];return row?.type===type&&row?.level===level&&row?.text===values[k];});
 if(book?.filename!=='kn-jat-22-6'||book.pages?.length!==103||
 !exact(72,8,'centered',1,['විධුරපණ්ඩිතජාතකං අට්ඨමං.','අටවන විධුරපණ්ඩිත ජාතක යි.'])||
 !exact(73,0,'heading',2,['9. උම්මග්ගජාතකං','9. උම්මග්ග ජාතකය'])||
 !exact(102,11,'centered',1,['මහාඋම්මග්ගජාතකං නවමං.','නවවැනි මහාඋම්මග්ග ජාතක යි.']))bad();
 const ranges=new Map([['76-4',5826],['100-2',6082],['101-0',6091]]),continuations=new Map([['76-5',5827],['100-3',6083],['101-1',6092]]);
 const headings=new Map([["73-2", ["heading", "සත්තදාරකපඤ්හා.", "සත්දරු පැනය."]], ["73-4", ["heading", "ගද්රභපඤ්හො.", "ගද්‍රභ පැනය."]], ["73-5", ["centered", "එකූනවීසතිපඤ්හා නිට්ඨිතා.", "එකුන්විසි පැන නිමි."]], ["73-8", ["heading", "කකණ්ටක පඤ්හො.", "කකණ්ටක පැනය."]], ["73-11", ["heading", "සිරිකාලකණ්ණි පඤ්හො.", "සිරිකාලකණ්ණි පැනය."]], ["75-2", ["heading", "(ද්වාදසනිපාතෙ) මෙණ්ඩකපඤ්හං.", "(ද්වාදශ නිපාතයෙහි) මෙණ්ඩක ප්‍රශ්නය යි."]], ["78-3", ["heading", "වීසතිනිපාතෙ සිරිමන්ද පඤ්හො.", "විංශති නිපාතයෙහි සිරිමන්‍ද ප්‍රශ්නය යි."]], ["78-5", ["heading", "ඡන්නපථපඤ්හො", "ඡන්නපථ ප්‍රශ්නය යි."]], ["79-2", ["heading", "ඛජ්ජොපණක පඤ්හො.", "ඛජ්ජොපණක ප්‍රශ්නය යි."]], ["80-4", ["heading", "භූරිපඤ්හො.", "භූරි ප්‍රශ්නය යි."]], ["80-9", ["heading", "දෙවතාපුච්ඡිත පඤ්හා.", "දේවතා පුච්ඡිත ප්‍රශ්නයෝ යි."]], ["83-5", ["heading", "වීසතිනිපාතෙ පඤ්චපණ්ඩිතපඤ්හො.", "පඤ්චපණ්ඩිත ප්‍රශ්නය යි."]], ["99-6", ["heading", "මහාඋම්මග්ගකණ්ඩං.", "මහාඋම්මග්ග කාණ්ඩය යි."]], ["102-8", ["heading", "දකරක්ඛසපඤ්හො.", "උදකරාක්‍ෂස ප්‍රශ්නය යි."]]]);
 const map=new Map();let next=5799,rangeCount=0,headingCount=0;
 for(let p=73;p<=102;p++){
  const a=book.pages[p].pali.entries,b=book.pages[p].sinh.entries;if(a.length!==b.length)bad();
  for(const [i,x] of a.entries()){
   if((p===73&&i<1)||(p===102&&i>10))continue;
   const y=b[i],m=numbered.exec(x.text),pos=p+'-'+i;
   if(headings.has(pos)){const [type,px,sy]=headings.get(pos);if(!exact(p,i,type,1,[px,sy]))bad();headingCount++;continue;}
   if(x.type!=='gatha'||x.level!==1||y.type!=='paragraph'||!m)bad();
   const v=+m[1];
   if(continuations.has(pos)){if(v!==continuations.get(pos)||next!==v+1||y.text!=='')bad();continue;}
   if(v!==next)bad();
   const sutta_ref='jat227.9#s'+v,row={sutta_ref,bjt_anchor:'kn-jat-22-6/'+pos,pali:x.text,sinhala:y.text};
   if(ranges.has(pos)){
    if(ranges.get(pos)!==v||!y.text.startsWith(v+'-'+(v+1)+'. ')||a[i+1]?.type!=='gatha'||a[i+1]?.level!==1||!a[i+1].text.startsWith((v+1)+'. ')||b[i+1]?.type!=='paragraph'||b[i+1].text!=='')bad();
    const coord=j=>({page_idx:p,entry_idx:j});row.source_entries={pali:[coord(i),coord(i+1)],sinhala:[coord(i)]};row.bjt_anchor_end='kn-jat-22-6/'+p+'-'+(i+1);row.pali+='\n'+a[i+1].text;next+=2;rangeCount++;
   }else{
    const n=pos==='79-6'?/^(5848)\.(\S[\s\S]*)$/.exec(y.text):numbered.exec(y.text);
    if(!n||+n[1]!==v)bad();next++;
   }
   map.set(sutta_ref,row);
  }
 }
 if(next!==6112||map.size!==310||rangeCount!==3||headingCount!==14)bad();return map;
}

export function buildJatakaMahaVessantaraMap(book){
 const bad=()=>{throw Error('Unexpected pinned Jātaka Mahānipāta Vessantara alignment.');};
 const exact=(p,i,type,level,values)=>['pali','sinh'].every((lang,k)=>{const row=book.pages[p]?.[lang]?.entries[i];return row?.type===type&&row?.level===level&&row?.text===values[k];});
 if(book?.filename!=='kn-jat-22-10'||book.pages?.length!==67||
 !exact(0,0,'heading',2,['10. මහාවෙස්සන්තරජාතකං','10. මහාවෙස්සන්තර ජාතකය'])||
 !exact(66,7,'centered',1,['මහාවෙස්සන්තරජාතකං.','මහාවෙස්සන්තර ජාතක යි.'])||
 !exact(66,8,'centered',2,['මහානිපාතවණ්ණනා නිට්ඨිතා.','මහානිපාත වර්‍ණනා නිමි.'])||
 !exact(66,9,'centered',3,['ජාතකපාළි සමත්තා.','ජාතක පෙළ සමාප්ත යි.']))bad();
 const ranges=new Map([["12-5", [6261, "6261-62. "]], ["12-7", [6263, "6263-6264. "]], ["12-9", [6265, "6265-6266. "]], ["12-11", [6267, "6267-6268. "]], ["15-4", [6299, "6299-6300. "]], ["18-9", [6338, "6338-6339. "]], ["21-5", [6369, "6369-6370. "]], ["22-1", [6376, "6376-6377. "]], ["55-1", [6770, "6770-6771. "]], ["58-7", [6813, "6813-6814. "]], ["58-9", [6815, "6815-6816. "]], ["60-7", [6835, "6835-6836. "]]]),continuations=new Map([["12-6", 6262], ["12-8", 6264], ["12-10", 6266], ["12-12", 6268], ["15-5", 6300], ["18-10", 6339], ["21-6", 6370], ["22-2", 6377], ["55-2", 6771], ["58-8", 6814], ["58-10", 6816], ["60-8", 6836]]),spacing=new Map([["8-1", 6211], ["16-6", 6312], ["24-9", 6407], ["32-3", 6494], ["39-10", 6585]]);
 const headings=new Map([["1-3", ["heading", "දසවරගාථා.", "දසවර ගාථා යි."]], ["7-13", ["heading", "හිමවන්තවණ්ණනා.", "හිමවත් වැනුම යි."]], ["18-4", ["heading", "දානකණ්ඩං නිට්ඨිතං.", "දාන කාණ්ඩය යි."]], ["22-4", ["centered", "වනප්පවෙසනඛණ්ඩං නිට්ඨිතං.", "වනප්‍රවේශ කාණ්ඩය නිමි."]], ["27-8", ["heading", "ජූජකපබ්බං නිට්ඨිතං.", "ජූජක පර්‍වය යි."]], ["30-5", ["heading", "චූළවනවණ්ණනා නිට්ඨිතා.", "සුළුවන වැනුම යි."]], ["36-12", ["heading", "මහාවනවණ්ණනා නිට්ඨිතා.", "මහවන වැනුම යි."]], ["44-7", ["heading", "කුමාරපබ්බං.", "කුමාර පර්‍වය යි."]], ["51-5", ["heading", "මද්දිපබ්බං නිට්ඨිතං.", "මද්‍රී පර්‍වය යි."]], ["54-9", ["heading", "සක්කපබ්බං නිට්ඨිතං.", "ශක්‍ර පර්‍වය යි."]], ["60-4", ["heading", "මහාරාජපබ්බං නිට්ඨිතං.", "මහාරාජ පර්‍වය යි."]], ["62-13", ["heading", "ඡක්ඛත්තියපබ්බං.", "ෂට්ක්‍ෂත්‍රිය කාණ්ඩය යි."]], ["66-6", ["centered", "නගරඛණ්ඩො", "නගර කාණ්ඩ යි."]]]);
 const map=new Map();let next=6112,rangeCount=0,headingCount=0,gapCount=0;
 for(let p=0;p<=66;p++){
  const a=book.pages[p].pali.entries,b=book.pages[p].sinh.entries;if(a.length!==b.length)bad();
  for(const [i,x] of a.entries()){
   if((p===0&&i<1)||(p===66&&i>6))continue;
   const y=b[i],m=numbered.exec(x.text),pos=p+'-'+i;
   if(headings.has(pos)){const [type,px,sy]=headings.get(pos);if(!exact(p,i,type,1,[px,sy]))bad();headingCount++;continue;}
   if(x.type!=='gatha'||x.level!==1||y.type!=='paragraph'||!m)bad();
   const v=+m[1];
   if(continuations.has(pos)){if(v!==continuations.get(pos)||next!==v+1||y.text!=='')bad();continue;}
   if(pos==='57-0'){if(next!==6792||v!==6793)bad();next++;gapCount++;}
   if(v!==next)bad();
   const sutta_ref='jat228.10#s'+v,row={sutta_ref,bjt_anchor:'kn-jat-22-10/'+pos,pali:x.text,sinhala:y.text};
   if(ranges.has(pos)){
    if(ranges.get(pos)[0]!==v||!y.text.startsWith(ranges.get(pos)[1])||a[i+1]?.type!=='gatha'||a[i+1]?.level!==1||!a[i+1].text.startsWith((v+1)+'. ')||b[i+1]?.type!=='paragraph'||b[i+1].text!=='')bad();
    const coord=j=>({page_idx:p,entry_idx:j});row.source_entries={pali:[coord(i),coord(i+1)],sinhala:[coord(i)]};row.bjt_anchor_end='kn-jat-22-10/'+p+'-'+(i+1);row.pali+='\n'+a[i+1].text;next+=2;rangeCount++;
   }else{
    const n=spacing.has(pos)?/^([1-9]\d*)\.(\S[\s\S]*)$/.exec(y.text):numbered.exec(y.text);
    if(!n||+n[1]!==v||(spacing.has(pos)&&spacing.get(pos)!==v))bad();next++;
   }
   map.set(sutta_ref,row);
  }
 }
 if(next!==6906||map.size!==781||rangeCount!==12||headingCount!==13||gapCount!==1)bad();return map;
}
