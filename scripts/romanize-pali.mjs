// Transliterate the written Sinhala-script label for search only. Do not
// substitute these spellings for original BJT text or use them to verify links.
const consonants=Object.fromEntries(Array.from('කඛගඝඞචඡජඣඤටඨඩඪණතථදධනපඵබභමයරලළවසහශෂෆ').map((char,index)=>[char,[
  'k','kh','g','gh','ṅ','c','ch','j','jh','ñ','ṭ','ṭh','ḍ','ḍh','ṇ','t','th','d','dh','n','p','ph','b','bh','m','y','r','l','ḷ','v','s','h','ś','ṣ','f'
][index]]));
const independent={අ:'a',ආ:'ā',ඉ:'i',ඊ:'ī',උ:'u',ඌ:'ū',එ:'e',ඒ:'e',ඔ:'o',ඕ:'o',ඇ:'æ',ඈ:'ǣ',ඓ:'ai',ඖ:'au',ඍ:'ṛ',ඎ:'ṝ',ඏ:'ḷ'};
const signs={'්':'','ා':'ā','ි':'i','ී':'ī','ු':'u','ූ':'ū','ෙ':'e','ේ':'e','ො':'o','ෝ':'o','ැ':'æ','ෑ':'ǣ','ෛ':'ai','ෞ':'au','ෘ':'ṛ','ෲ':'ṝ','ෟ':'ḷ'};
export function romanizePali(input){
  if(typeof input!=='string'||!/[\u0d80-\u0dff]/.test(input))return '';
  const chars=[...input.replace(/[\u200c\u200d]/g,'').normalize('NFC')];
  let out='';
  for(let i=0;i<chars.length;i++){
    const c=chars[i];
    if(Object.hasOwn(consonants,c)){
      const next=chars[i+1];
      const explicit=Object.hasOwn(signs,next);
      out+=consonants[c]+(explicit?signs[next]:'a');
      if(explicit)i++;
    }else if(Object.hasOwn(independent,c))out+=independent[c];
    else if(c==='ං')out+='ṃ';
    else if(c==='ඃ')out+='ḥ';
    else if(c==='ඬ')out+='ṇḍa';
    else if(c==='ඳ')out+='nda';
    else if(c==='ඹ')out+='mba';
    else if(/[\u0d80-\u0dff]/.test(c))return '';
    else out+=c;
  }
  return out.trim();
}
