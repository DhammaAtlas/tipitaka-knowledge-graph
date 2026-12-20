import {canonicalGroups,bookScope} from './canonical-books.mjs';
import {validPackId} from './manifest.mjs';
import {JOURNEYS} from './journeys.mjs';

export const DEFAULT_URL_STATE=Object.freeze({
 node:'',from:'',to:'',mode:'galaxy',collection:'all',language:'en',journey:'',
});
const allowed={
 mode:new Set(['galaxy','canonical','contextual','full']),
 collection:new Set(['all','dhp','ud','iti']),
 language:new Set(['si','pi','en']),
 journey:new Set(JOURNEYS.map(j=>j.id)),
};
const isId=x=>typeof x==='string'&&x.length>0&&x.length<=120&&/^[\p{L}\p{N}][\p{L}\p{M}\p{N}_.#:-]*$/u.test(x);
function normalize(state,{manifest=null,defer=false}={}){
 const out={...DEFAULT_URL_STATE};
 for(const field of ['node','from','to']){
   const value=state[field];
   if(isId(value))out[field]=value;
 }
 for(const [field,values] of Object.entries(allowed)){
   const value=typeof state[field]==='string'?state[field].toLowerCase():null;
   const group=field==='collection'&&manifest?new Set(['all',...Object.keys(manifest.collections),...canonicalGroups(manifest.collections).map(g=>bookScope(g.id))]):
      field==='journey'&&manifest?new Set(manifest.journeys.map(j=>j.id)):values;
   const provisional=defer&&(field==='collection'&&(validPackId(value)||typeof value==='string'&&/^book-[a-z0-9-]+$/.test(value))||field==='journey'&&typeof value==='string'&&/^[a-z0-9-]{1,76}$/.test(value));
   if(group.has(value)||provisional)out[field]=value;
 }
 return out;
}

/** Parse browser location.search, a query string, or URLSearchParams. */
export function parseUrlState(search='',options){
 const query=search instanceof URLSearchParams?search:new URLSearchParams(typeof search==='string'&&search.length<=4096?search:'');
 const fields=Object.keys(DEFAULT_URL_STATE);
 return normalize(Object.fromEntries(fields.map(field=>[field,field==='language'?(allowed.language.has(query.get('lang')?.toLowerCase())?query.get('lang'):query.get('language')):query.get(field)])),options);
}
/** Canonical query string without its leading '?' (omits default fields). */
export function serializeUrlState(state={},options){
 const query=new URLSearchParams();
 for(const [name,value] of Object.entries(normalize(state??{},options))){
   if(value!==DEFAULT_URL_STATE[name]||(name==='language'&&options?.includeLanguage))query.set(name==='language'?'lang':name,value);
 }
 return query.toString();
}
