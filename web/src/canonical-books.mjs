const names={
 dhp:['Dhammapada','ධම්මපදය','ධම්මපදං'], ud:['Udāna','උදානය','උදානං'],
 iti:['Itivuttaka','ඉතිවුත්තකය','ඉතිවුත්තකං'], snp:['Sutta Nipāta','සුත්ත නිපාතය','සුත්තනිපාතො'],
 vv:['Vimānavatthu','විමානවස්තුව','විමානවත්ථු'], khp:['Khuddakapāṭha','ඛුද්දකපාඨය','ඛුද්දකපාඨො'], thag:['Theragāthā','ථේරගාථා','ථෙරගාථා'], thig:['Therīgāthā','ථේරීගාථා','ථෙරීගාථා'],
};
export const canonicalId=(books,id)=>books[id]?.canonical_book??id;
export const canonicalName=(group,language)=>group.names[({si:'sinhala',pi:'pali'})[language]??language]??group.id;
export function canonicalGroups(books){
 const groups=new Map();
 for(const [pack,metadata] of Object.entries(books??{})){
  const id=canonicalId(books,pack), raw=books[id]??metadata;
  const parentTitle=label=>(label??id).split(' · ')[0];
  const [en,sinhala,pali]=names[id]??[raw.titles?.en??raw.label,raw.titles?.si,raw.titles?.pi].map(parentTitle);
  if(!groups.has(id))groups.set(id,{id,names:{en,sinhala,pali},color:raw.color,packs:[]});
  groups.get(id).packs.push(pack);
 }
 for(const g of groups.values())g.packs.sort((a,b)=>a.localeCompare(b,'en',{numeric:true}));
 return [...groups.values()].sort((a,b)=>{
  const keys=Object.keys(names),rank=id=>keys.includes(id)?keys.indexOf(id):keys.length;
  return rank(a.id)-rank(b.id)||a.id.localeCompare(b.id);
 });
}
export const bookScope=id=>'book-'+id;
export function scopePacks(scope,books){
 if(scope==='all')return Object.keys(books);
 if(scope?.startsWith('book-'))return canonicalGroups(books).find(g=>bookScope(g.id)===scope)?.packs??[];
 return Object.hasOwn(books,scope)?[scope]:[];
}
