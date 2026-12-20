import {JOURNEYS} from './journeys.mjs';

export const DEFAULT_URL_STATE=Object.freeze({
 node:'',from:'',to:'',mode:'canonical',collection:'all',language:'si',journey:'',
});
const allowed={
 mode:new Set(['canonical','contextual','full']),
 collection:new Set(['all','dhp','ud','iti']),
 language:new Set(['si','pi','en']),
 journey:new Set(JOURNEYS.map(j=>j.id)),
};
const isId=x=>typeof x==='string'&&x.length>0&&x.length<=120&&/^[\p{L}\p{N}][\p{L}\p{M}\p{N}_.#:-]*$/u.test(x);
function normalize(state){
 const out={...DEFAULT_URL_STATE};
 for(const field of ['node','from','to']){
   const value=state[field];
   if(isId(value))out[field]=value;
 }
 for(const [field,values] of Object.entries(allowed)){
   const value=typeof state[field]==='string'?state[field].toLowerCase():null;
   if(values.has(value))out[field]=value;
 }
 return out;
}

/** Parse browser location.search, a query string, or URLSearchParams. */
export function parseUrlState(search=''){
 const query=search instanceof URLSearchParams?search:new URLSearchParams(typeof search==='string'&&search.length<=4096?search:'');
 const fields=Object.keys(DEFAULT_URL_STATE);
 return normalize(Object.fromEntries(fields.map(field=>[field,query.get(field)??(field==='language'?query.get('lang'):null)])));
}
/** Canonical query string without its leading '?' (omits default fields). */
export function serializeUrlState(state={}){
 const query=new URLSearchParams();
 for(const [name,value] of Object.entries(normalize(state??{}))){
   if(value!==DEFAULT_URL_STATE[name])query.set(name,value);
 }
 return query.toString();
}
