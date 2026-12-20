// Exact reader for the one pinned Uragavagga BJT file, not the other Sn chapters.
// Replay native sutta headings and numbered verses before exposing any receipt.
const file='kn-snp';
const titleMarker=/^\s*(\d+)\.\s*(\d+)\.\s*$/;
const verseMarker=/^\s*(\d+)\.\s/;

export function buildSnpLocatorMap(book){
 if(book?.filename!==file||!Array.isArray(book.pages)||book.pages.length!==33)throw Error('Invalid Sutta Nipāta Uragavagga source.');
 const receipts=new Map();
 let chapter=false,suttas=0,closed=0,verse=0,prose=0,summaries=0,current=null,pending=null,summary=false;
 for(const [page,body] of book.pages.entries()){
   const pali=body?.pali?.entries,sinhala=body?.sinh?.entries;
   if(!Array.isArray(pali)||!Array.isArray(sinhala)||pali.length!==sinhala.length)throw Error('Uragavagga source row counts differ.');
   for(const [entry,left] of pali.entries()){
     const right=sinhala[entry],pa=left?.text,si=right?.text;
     if(typeof pa!=='string'||typeof si!=='string')throw Error('Uragavagga source has a non-text row.');
     if(left.type==='heading'&&left.level===3){
       if(chapter||page!==0||entry!==3||!pa.startsWith('1. ')||!si.startsWith('1. '))throw Error('Unexpected Uragavagga chapter heading.');
       chapter=true;continue;
     }
     const marker=left.type==='centered'&&left.level===1&&titleMarker.exec(pa);
     if(marker){
       const paired=titleMarker.exec(si);
       if(current||pending||!chapter||summary||Number(marker[1])!==1||Number(marker[2])!==suttas+1||
         !paired||paired[1]!==marker[1]||paired[2]!==marker[2])throw Error('Uragavagga sutta markers disagree.');
       pending=Number(marker[2]);continue;
     }
     if(left.type==='heading'&&left.level===1){
       if(!pending||current||right.type!=='heading'||!pa.trim()||!si.trim())throw Error('Invalid Uragavagga sutta title.');
       current={sutta_id:'snp1.'+pending,segments:0};pending=null;suttas++;continue;
     }
     if(left.type==='centered'&&pa.includes('නිට්ඨිත')){
       if(!current||!current.segments||!si.includes('නිමි'))throw Error('Invalid Uragavagga close marker.');
       closed++;current=null;continue;
     }
     if(left.type==='unindented'){
       if(current||pending||summary||!pa.includes('ද්දාන')||!si.includes('උද්දාන'))throw Error('Invalid Uragavagga summary header.');
       summary=true;continue;
     }
     if(left.type!=='paragraph'&&left.type!=='gatha')continue;
     if(summary){
       if(current||left.type!=='gatha'||/^\s*\d/.test(pa)||summaries)throw Error('Unexpected text after Uragavagga closing summary.');
       summaries++;continue;
     }
     if(!current||right.type!=='paragraph'||!pa.trim()||!si.trim())throw Error('Unpaired Uragavagga source content.');
     if(left.type==='gatha'){
       // The pinned Sinhala row for verse 82 omits the dot. Do not
       // normalize it or relax the rule for other coordinates.
       const pm=verseMarker.exec(pa),sm=page===12&&entry===1?/^\s*(82)\s/.exec(si):verseMarker.exec(si);
       verse++;
       if(!pm||!sm||+pm[1]!==verse||+sm[1]!==verse)throw Error('Uragavagga verse numbers disagree.');
     }else prose++;
     const sutta_ref=current.sutta_id+'#s'+String(++current.segments).padStart(2,'0');
     if(receipts.has(sutta_ref))throw Error('Duplicate Uragavagga receipt.');
     receipts.set(sutta_ref,Object.freeze({sutta_ref,bjt_anchor:file+'/'+page+'-'+entry,pali:pa,sinhala:si}));
   }
 }
 if(!chapter||suttas!==12||closed!==12||verse!==223||prose!==39||summaries!==1||receipts.size!==262||current||pending)
   throw Error('Incomplete pinned Uragavagga source coverage.');
 return receipts;
}
