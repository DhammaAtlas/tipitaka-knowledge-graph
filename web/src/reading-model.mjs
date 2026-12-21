import {inferPack,nativeAnchor} from './manifest.mjs';
import {backfillConditionsSi,culavaggaScopesSi} from './reviewed-conditions-si.mjs';
// Presentation only: canonical references and paired source strings are immutable.
export function readingOrder(language='sinhala'){
  return language==='si'||language==='sinhala'?['sinhala','pali']:['pali','sinhala'];
}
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
// Translations of the reviewed editorial conditions, not of the sutta text.
const conditionsSi=Object.freeze({
  ...backfillConditionsSi,
  "The contrast is about whom to associate with, not an assertion that people belong to fixed classes.":"මෙහි වෙනස කවුරුන් ඇසුරු කළ යුතුද යන්න ගැනයි. මිනිසුන් ස්ථිර වර්ගවලට වෙන් කිරීමක් නොවේ.",
  "This link reflects the final clause on birth as an origin of suffering, not a claim that birth is the only condition.":"දුකට ජාතිය මූලයක් බව දැක්වෙන අවසාන පදය මෙම සම්බන්ධයට අදාළයි. ජාතිය එකම ප්‍රත්‍යය බව මෙයින් නොකියයි.",
  "The answer identifies pleasant and unpleasant feeling as dependent on contact.":"මේ පිළිතුරේ සුඛ හා දුක්ඛ වේදනා ස්පර්ශය මත රඳා පවතින බව දැක්වේ.",
  "The stanza concerns grief that has not been let go while lamenting someone who has died.":"මියගිය කෙනෙකු ගැන වැලපෙමින්, ශෝකය අත් නොහළ අවස්ථාවක් මේ ගාථාවේ විස්තර කරයි.",
  'The underlying tendency to craving remains uncut.':'තණ්හාවට යටින් ඇති නැඹුරුව තවමත් මුලිනුපුටා දමා නැත.',
  'The verse contrasts non-hostility with answering hostility through hostility.':'මෙහි අවෛරය, වෛරයට වෛරයෙන් පිළිතුරු දීම සමඟ සසඳා දක්වයි.',
  'The mind is tamed; the reading does not assert that any mental state brings happiness.':'මෙහි කියවෙන්නේ දමනය කළ සිත ගැනයි. ඕනෑම මානසික තත්ත්වයක් සැපයට හේතු වන බව මෙයින් නොකියයි.',
  'Mindfulness and ardour are both specified.':'සිහිය හා වීර්යය යන දෙකම මෙහි සඳහන් වේ.',
  'All clinging has ended.':'සියලු උපාදානය අවසන් වී ඇත.',
  'The person would have to die in that state, as framed in the passage.':'පාඨයේ දක්වන පරිදි, එම පුද්ගලයා මිය යන්නේ එම මානසික තත්ත්වයේ සිටියදීය යන කොන්දේසිය යෙදේ.',
  'Heedfulness is practised repeatedly in wholesome qualities.':'කුසල ධර්මයන්හි අප්‍රමාදය නැවත නැවත පුරුදු කරයි.',
  'This is an instruction on how to see pleasant feeling; it does not deny that it is experienced as pleasant.':'මෙය සැප වේදනාව දැකිය යුතු අයුරු පිළිබඳ උපදෙසකි. එය සැපක් ලෙස දැනෙන බව මෙයින් ප්‍රතික්ෂේප නොකරයි.',
  'This contrast concerns who one keeps company with in the Maṅgala Sutta.':'මෙම වෙනස මංගල සූත්‍රයේ ඇසුරු කළ යුත්තේ කවුරුන්ද යන්න පිළිබඳවයි.',
  'This characterization applies to the boundless loving-kindness mind cultivated across all directions in this stanza.':'මෙම විස්තරය අදාළ වන්නේ මේ ගාථාවේ සියලු දිශාවන්ට වඩන අප්‍රමාණ මෙත් සිතටයි.',
  'The passage names lust, aversion and delusion together as unabandoned.':'මෙහි රාගය, ද්වේෂය සහ මෝහය යන තුනම දුරු කර නැති බව එකට සඳහන් වේ.',
});
const scopesSi=Object.freeze({
  ...culavaggaScopesSi,
  "The Blessings discourse contrasts avoiding the company of fools with associating with the wise.":"මංගල සූත්‍රය බාලයන් ඇසුරු නොකිරීම හා පණ්ඩිතයන් ඇසුරු කිරීම එකිනෙකට වෙනස් කොට දක්වයි.",
  "In Mettagū’s answer, the final clause presents birth as the origin of suffering.":"මෙත්තගූට දුන් පිළිතුරේ අවසාන පදය දුකට ජාතිය මූලයක් බව දක්වයි.",
  "In this answer on quarrels and disputes, contact conditions pleasant and unpleasant feeling.":"කලහවිවාද පිළිබඳ මේ පිළිතුරේ ස්පර්ශය සුඛ හා දුක්ඛ වේදනාවන්ට ප්‍රත්‍ය වේ.",
  "In this stanza, a person who does not let go of grief after a death experiences greater suffering; this is a verse-scoped reading, not a claim about every experience of bereavement.":"මේ ගාථාව අනුව මරණයකින් පසු ශෝකය අත් නොහරින කෙනෙක් වැඩි දුකකට පැමිණෙයි. මෙය ගාථාවට සීමා වූ කියවීමකි; සෑම වියෝ අත්දැකීමක් ගැනම කරන ප්‍රකාශයක් නොවේ.",
 'This blessing contrasts the conduct of not keeping company with fools and keeping company with the wise; it does not imply that either label is permanent.':'මේ මංගල කරුණ බාලයන් ඇසුරු නොකිරීමත් පණ්ඩිතයන් ඇසුරු කිරීමත් අතර වෙනස දක්වයි. මේ හැඳින්වීම් ස්ථිර බව ඉන් නොකියවේ.',
 'In this stanza, the boundless mind of loving-kindness is characterized as non-hostile; this describes the cultivated mind, not an identity between concepts.':'මේ ගාථාවෙහි අප්‍රමාණ මෙත් සිත අවෛරී ලෙස විස්තර කරයි. මෙය වැඩූ සිතෙහි ගුණයක් පිළිබඳ විස්තරයකි; ධර්ම සංකල්ප දෙක එකක් යැයි කීමක් නොවේ.',
});
export function editorialDisplay(edge,language='sinhala'){
  const scope=typeof edge?.editorial_scope==='string'?edge.editorial_scope:'';
  const raw=Array.isArray(edge?.editorial_conditions)?edge.editorial_conditions.filter(x=>typeof x==='string'&&x.trim()):[];
  const english=language==='en';
  return {
    visibleScope:english?scope:scopesSi[scope]??'',
    visibleConditions:english?raw:raw.map(x=>conditionsSi[x]).filter(Boolean),
    originalScope:english||scopesSi[scope]?'':scope,
    originalConditions:english?[]:raw.filter(x=>!conditionsSi[x]),
  };
}
