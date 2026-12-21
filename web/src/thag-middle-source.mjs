const file='kn-thag-11';
const plans={11:[0,1,597,1],12:[1,3,608,2],13:[3,5,632,1],14:[5,8,645,2],16:[8,11,673,2],20:[11,30,705,10],30:[30,39,949,3],40:[39,43,1056,1],50:[43,49,1096,1],60:[49,55,1151,1],70:[55,62,1220,1]};
const anchor=([p,e])=>file+'/'+p+'-'+e;
export function buildThagMiddleLocatorMap(book,n){
 if(book?.filename!==file||book.pages?.length!==62||!Object.hasOwn(plans,n))throw Error('Unexpected second Theragāthā source.');
 const [begin,end,first,count]=plans[n];
 for(const [p,k] of (n===70?[[begin,n]]:[[begin,n],[end,n===70?73:n===60?70:n===50?60:n===40?50:n===30?40:n===20?30:n===16?20:n===14?16:n+1]]))for(const lang of ['pali','sinh']){
  const h=book.pages[p]?.[lang]?.entries?.[0];
  if(h?.type!=='heading'||h.level!==3||!h.text.startsWith(k+'. '))throw Error('Unexpected middle Theragāthā boundary.');
 }
 const lengths=n===30?[32,36,39]:[21,21,22,25,24,24,24,26,28,29];
 const speaker=n===20?new Map([['20-7','බුදුහු:-'],['20-9','සෙල බ්‍රාහ්මණ:-'],['20-12','බුදුහු:-'],['21-5','බුදුහු:-']]):new Map();
 const rows=book.pages.slice(begin,end).flatMap(({pali,sinh},i)=>{
  if(!Array.isArray(pali?.entries)||!Array.isArray(sinh?.entries)||pali.entries.length!==sinh.entries.length)throw Error('Unaligned Theragāthā lanes.');
  return pali.entries.flatMap((a,e)=>{
   const b=sinh.entries[e],key=(begin+i)+'-'+e;
   if(!speaker.has(key))return [[[begin+i,e],a,b]];
   if(a.text||a.type!=='paragraph'||b.type!=='paragraph'||b.text!==speaker.get(key))throw Error('Unexpected Sela speaker cue.');
   speaker.delete(key);return [];
  });
 });
 if(speaker.size)throw Error('Missing Sela speaker cue.');
 const map=new Map();let k=0;
 for(const [i,[,p,s]] of rows.entries()){
  const marker=new RegExp('^'+n+'\\. 1\\. ([1-9]\\d*)\\.$').exec(p.text);
  if(!marker)continue;
  if(+marker[1]!==++k||[p,s].some(r=>r.type!=='centered'||r.level!==1||r.text!==p.text))throw Error('Unexpected poem marker.');
  const variable=n===20||n===30;
  const size=variable?lengths[k-1]:n===70?72:n===60?69:n===50?55:n, start=first+(variable?lengths.slice(0,k-1).reduce((a,b)=>a+b,0):(k-1)*n);
  const passages=rows.slice(i+1,i+size+2),head=rows[i+size+2];
  if(n===30&&anchor(passages[0][0])!==['kn-thag-11/30-2','kn-thag-11/32-7','kn-thag-11/35-5'][k-1])throw Error('Unexpected native poem anchor.');
  if(n===40&&anchor(passages[0][0])!=='kn-thag-11/39-2')throw Error('Unexpected native poem anchor.');
  if(n===70&&anchor(passages[0][0])!=='kn-thag-11/55-2')throw Error('Unexpected native poem anchor.');
  if(n===60&&anchor(passages[0][0])!=='kn-thag-11/49-2')throw Error('Unexpected native poem anchor.');
  if(n===50&&anchor(passages[0][0])!=='kn-thag-11/43-2')throw Error('Unexpected native poem anchor.');
  if(passages.length!==size+1||!head?.slice(1).every(h=>h.type==='heading'&&h.level===1&&h.text.trim()))throw Error('Unexpected poem boundary.');
  for(const [j,[pos,a,b]] of passages.entries()){
   const v=start+j;
   if(j<size?(a.type!=='gatha'||b.type!=='paragraph'||!a.text.startsWith(v+'. ')||!b.text.startsWith(n===14&&v===661?'661.මිනිස්සු ':n===50&&v===1111&&anchor(pos)==='kn-thag-11/44-5'?'1111 කවරදා':v+'. ')):
     (a.type!==(n===11?'gatha':'paragraph')||b.type!=='paragraph'||!a.text.startsWith('ඉත්ථං සුදං')||!b.text.trim()))throw Error('Unexpected Theragāthā receipt.');
  }
  const groups=passages.map(r=>[r]);
  if(n===12&&k===2){
   if(passages.slice(7,10).map(x=>anchor(x[0])).join()!=='kn-thag-11/2-8,kn-thag-11/2-9,kn-thag-11/2-10'||!passages[7][2].text.includes('__check translation here__'))throw Error('Sunīta range differs from reviewed alignment.');
   groups.splice(7,3,passages.slice(7,10));
  }
  if(n===40){
   if(passages.slice(16,18).map(x=>anchor(x[0])).join()!=='kn-thag-11/40-5,kn-thag-11/40-6'||!passages[17][1].text.includes('උම්මාපුප්ඵෙන')||!passages[16][2].text.includes('උමාකුසුම්')||!passages[17][2].text.includes('යෝග'))throw Error('Unexpected Mahākassapa transposition.');
   groups.splice(16,2,passages.slice(16,18));
  }
  for(const [j,rows] of groups.entries()){
   const sutta_ref='thag'+n+'.'+k+'#s'+String(j+1).padStart(2,'0');
   const rec={sutta_ref,bjt_anchor:anchor(rows[0][0]),pali:rows.map(r=>r[1].text).join('\n'),sinhala:rows.map(r=>r[2].text).join('\n')};
   if(rows.length>1){
    const loc=rows.map(([[page_idx,entry_idx]])=>({page_idx,entry_idx}));
    rec.bjt_anchor_end=anchor(rows.at(-1)[0]); rec.source_entries={pali:loc,sinhala:loc};
   }
   map.set(sutta_ref,rec);
  }
 }
 if(k!==count||map.size!==(n===70?73:n===60?70:n===50?56:n===40?40:n===30?110:n===20?254:n*count+count-(n===12?2:0)))throw Error('Incomplete middle Theragāthā coverage.');
 return map;
}
