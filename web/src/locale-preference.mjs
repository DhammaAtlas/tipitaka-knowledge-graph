const STORE='tipitaka-ui-language';
const codes={en:'en',si:'sinhala',pi:'pali',sinhala:'sinhala',pali:'pali'};
const internal=x=>typeof x==='string'&&Object.hasOwn(codes,x.toLowerCase())?codes[x.toLowerCase()]:null;

export function initialLanguage(search='',storage){
 const params=new URLSearchParams(search);
 const explicit=internal(params.get('lang'))??internal(params.get('language'));
 if(explicit)return explicit;
 try {return internal((storage??globalThis.localStorage)?.getItem(STORE))??'sinhala';}
 catch{return 'sinhala';}
}

export function persistLanguage(language,storage){
 const value=internal(language);
 if(!value)return;
 try{(storage??globalThis.localStorage)?.setItem(STORE,value==='pali'?'pi':value==='sinhala'?'si':'en');}catch{}
}
