import {inferPack,nativeAnchor} from './manifest.mjs';
const nativeBooks={dhp:'kn-dhp',ud:'kn-ud',iti:'kn-iti'};
export function receiptLinks(ref,anchor,manifest,record){
  const book=manifest?inferPack(ref,manifest.collections):typeof ref==='string'?ref.match(/^(dhp|ud|iti)[1-9]/)?.[1]:null;
  const books=manifest?.collections??Object.fromEntries(Object.entries(nativeBooks).map(([id,filename])=>[id,{filename}]));
  const locator=nativeAnchor(anchor,books,book);
  if(!locator)return null;
  const row=(key)=>{
    const first=record?.source_entries?.[key]?.[0];
    if(!first)return anchor;
    const candidate=locator.file+'/'+first.page_idx+'-'+first.entry_idx;
    return nativeAnchor(candidate,books,book)?candidate:anchor;
  };
  return {pali:'https://tipitaka.lk/'+row('pali')+'/pali',sinhala:'https://tipitaka.lk/'+row('sinhala')+'/sinh'};
}
