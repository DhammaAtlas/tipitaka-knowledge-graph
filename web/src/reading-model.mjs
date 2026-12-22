import {tanhaScopesSi} from './tanha-editorial-si.mjs';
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
  "Only within Saṅkha’s reasoning, on seeing a recipient worthy of offerings.": "මෙය දක්ෂිණාර්හයකු දැක සංඛ කළ විමසීමට අදාළයි.",
  "The narrator’s prospective conduct under provocation; not a claim that everyone with precepts is free of anger.": "මෙය හිංසාව හමුවේ කථකයා අනුගමනය කරන බව කියන පිළිවෙතයි. සිල් රකින සියල්ලන් කෝපයෙන් තොර බවක් නොවේ.",
  "Only when he lets his mind govern him in the context of the trial.": "මෙය අදාළ පරීක්ෂාවට මුහුණ දුන් විට සිතට වසඟ වීම ගැනයි.",
  "An already-arisen episode of anger, checked through recollection.": "දැනටමත් උපන් කෝපය සිහි කිරීමෙන් මැඩූ අවස්ථාවකි.",
  "The comparison is between retained wisdom and public appearance, not a change in Temiya’s understanding.": "සසඳන්නේ රැකගත් නැණ සහ අන් අයට පෙනෙන ස්වභාවයයි. තේමියගේ අවබෝධය වෙනස් වූ බවක් නොවේ.",
  "Narrative attribution concerning Maṇḍavya; not a general inference about a sufferer’s past actions.": "මෙය මාණ්ඩව්‍ය ගැන කතාවෙහි දැක්වෙන හේතුවයි. දුක් විඳින ඕනෑම කෙනෙකුගේ පෙර කර්ම ගැන නිගමනයක් නොවේ.",
  "Only in Sāma’s forest account; not an assurance of physical safety.": "සාමගේ වනවාස කතාවට අදාළය. ශාරීරික ආරක්ෂාව පිළිබඳ සහතිකයක් නොවේ.",
  "Opposite experiences treated with equanimity; neither is asserted to cause the other.": "උපේක්ෂාවෙන් සලකන විරුද්ධ අත්දැකීම් දෙකකි; එකක් අනෙකට හේතු වන බව නොකියයි.",

  "Vipass\u012b is said to break through all ignorance on attaining awakening.": "විපස්සී බුදුරජාණන් වහන්සේ සම්බෝධිය ලබන විට සියලු අවිද්‍යාව බිඳ දැමූ බව මෙහි කියයි.",
  "Vipass\u012b makes truth known; the Sinhala translation spells this out as the four truths.": "විපස්සී බුදුරජාණන් වහන්සේ සත්‍යය පැහැදිලි කළහ. සිංහල පරිවර්තනය එය සිව්සස් ලෙස දක්වයි.",
  "The account of Sikh\u012b depicts him overcoming M\u0101ra\u2019s army before awakening; the object is the army, not an assertion that M\u0101ra is destroyed.": "සිඛී බුදුරජාණන් වහන්සේ සම්බෝධියට පෙර මාර සේනාව මැඩූ බව කියයි. මෙහි කියන්නේ සේනාව ගැන මිස මාරයා විනාශ කළ බව නොවේ.",
  "The arahants attending Sikh\u012b\u2019s assemblies are described as having peaceful minds.": "සිඛී බුදුරජාණන් වහන්සේගේ සන්නිපාතවලට එක්වූ රහතන් වහන්සේලා සන්සුන් සිත් ඇති අය ලෙස විස්තර වෙති.",
  "Sikh\u012b\u2019s third monastic assembly is compared to a lotus unstained by water, not equated with a literal lotus.": "සිඛී බුදුරජාණන් වහන්සේගේ තුන්වැනි භික්ෂු සන්නිපාතය දියෙන් නොකිලිටි වූ නෙළුමකට උපමා කරයි.",
  "The Dhamma is pictured as rain in Sikh\u012b\u2019s account of leading beings to safety, identified as Nibb\u0101na in BJT Sinhala.": "සිඛී බුදුරජාණන් වහන්සේ සත්ත්වයන් ක්ෂේමයට පමුණුවන දහම වැස්සකට උපමා කරයි. සිංහල පරිවර්තනය එය නිවන ලෙස හඳුන්වයි.",
  "The narrator, as Sudassana, offers food, drink and clothing to Vessabh\u016b together with the Sa\u1e45gha.": "සුදස්සන ලෙස කථකයා වෙස්සභූ බුදුරජාණන් වහන්සේට සහ සංඝයාට ආහාරපාන හා වස්ත්‍ර පූජා කරයි.",
  "The disappearance of Vessabh\u016b\u2019s visible company and ways of dwelling illustrates the transience of conditioned things, not the transience of Nibb\u0101na.": "වෙස්සභූ බුදුරජාණන් වහන්සේගේ ශ්‍රාවක පිරිස සහ විහරණය අතුරුදහන් වීමෙන් සංස්කාරවල අනිත්‍යතාව පෙන්වයි. එය නිවන ගැන කියමනක් නොවේ.",
  "Kakusandha’s awakening is described as breaking out of all becoming, like a lion breaking out of a cage.": "කකුසඳ බුදුරජාණන් වහන්සේ සියලු භවය නසා සම්බෝධියට පැමිණීම කූඩුවක් බිඳන සිංහයකුට උපමා කරයි.",
  "Kakusandha explains the Four Noble Truths to Naradeva the yakkha; the stanza refers to that teaching occasion.": "කකුසඳ බුදුරජාණන් වහන්සේ නරදේව යක්ෂයාට සිව්සස් දේශනා කළ අවස්ථාව මෙහි දැක්වේ.",
  "The arahants assembled with Kakusandha are described as being at peace in mind.": "කකුසඳ බුදුරජාණන් වහන්සේගේ සන්නිපාතයට එක් වූ රහතන් වහන්සේලා සන්සුන් සිත් ඇති අය ලෙස විස්තර වෙති.",
  "The assembly is said to have reached the tamed state through ending the taints; BJT Sinhala specifies arahants and identifies that state as Nibbāna.": "ආස්‍රව ක්ෂය කිරීමෙන් දමනය ලැබූ පිරිස සිංහල පරිවර්තනයෙහි නිවනට පැමිණි රහතන් වහන්සේලා ලෙස දක්වයි.",
  "The narrator, as Khema, gives extensively to Kakusandha and his disciples in this account.": "ඛේම ලෙස කථකයා කකුසඳ බුදුරජාණන් වහන්සේට හා ශ්‍රාවකයන්ට බොහෝ දන් දුන් බව කියයි.",
  "Koṇāgamana crosses the wilderness in the awakening account; the BJT Sinhala identifies the wilderness as saṃsāra.": "කෝණාගමන බුදුරජාණන් වහන්සේ සම්බෝධිය ලබන විට කතර ඉක්මවීම, සිංහල පරිවර්තනයේ සසර කතර ඉක්මවීම ලෙස දැක්වේ.",
  "The narrator invites and gives to the Saṅgha in the presence of Koṇāgamana.": "කථකයා කෝණාගමන බුදුරජාණන් වහන්සේ සහිත සංඝයාට ආරාධනා කොට දන් දෙයි.",
  "Koṇāgamana’s teaching is pictured as a cluster of flowers in the verse’s closing imagery.": "කෝණාගමන බුදුරජාණන් වහන්සේ පිළිබඳ අවසාන විස්තරයේ දහම මල් ගුලකට උපමා කරයි.",
  "Kassapa teaches in a divine assembly; the BJT Sinhala identifies this particular teaching as Abhidhamma.": "කාශ්‍යප බුදුරජාණන් වහන්සේ දිව්‍ය සභාවක දහම් දෙසති. සිංහල පරිවර්තනය එම දේශනාව අභිධර්මය ලෙස හඳුන්වයි.",
  "The monks in Kassapa’s assembly are described as alike in ethical conduct and moral shame, not as a description of every monk.": "කාශ්‍යප බුදුරජාණන් වහන්සේගේ සන්නිපාතයේ භික්ෂූහු හිරියෙන් හා ශීලයෙන් සමාන වූවෝ වෙති. එය සියලු භික්ෂූන් ගැන පොදු ප්‍රකාශයක් නොවේ.",
  "The disappearance of the noble assembly is used to illustrate the impermanence of conditioned things, not the impermanence of Nibbāna.": "උතුම් සංඝයා අතුරුදහන් වීමෙන් සංස්කාරවල අනිත්‍යතාව පෙන්වයි. එය නිවන ගැන ප්‍රකාශයක් නොවේ.",
  "Gotama declares the Four Noble Truths out of compassion for those seeking fruits and wishing to abandon desire for becoming.": "ගෞතම බුදුරජාණන් වහන්සේ ඵල කැමැති හා භවතෘෂ්ණාව හැරීමට කැමැති සත්ත්වයන්ට අනුකම්පාවෙන් සිව්සස් දේශනා කරති.",
  "Gotama’s accompanying monks are described as collected in mind, free from taints and without passion; the verse does not describe all monks.": "ගෞතම බුදුරජාණන් වහන්සේ පිරිවරා සිටි භික්ෂූහු සමාධියට පැමිණි, ආස්‍රව හා රාග නැති අය ලෙස දැක්වෙති. එය සියලු භික්ෂූන් ගැන පොදු ප්‍රකාශයක් නොවේ.",
  "The attending monks who are described as free of taints and passion are also described as peaceful in mind.": "ආස්‍රව හා රාග නැති පිරිවර භික්ෂූහු ශාන්ත සිත් ඇති අය ලෙස ද විස්තර වෙති.",
  "The mindful people pictured crossing the stream of saṃsāra also delight in the Dhamma and esteem the noble path; the verse does not isolate mindfulness as sufficient by itself.": "සසර සැඩපහර තරණය කරන ස්මෘතිමත් පිරිස දහමෙහි ඇලී ආර්ය මාර්ගය පසසති. සිහිය පමණක් ප්‍රමාණවත් බව මෙහි නොකියයි.",
  "The verse describes the fading of the splendour just enumerated as illustrating the transience of conditioned things.": "කලින් විස්තර කළ තේජස අතුරුදහන් වන බව පවසමින් සංස්කාරවල අනිත්‍යතාව දක්වයි.",
  "Vipassī is said to free beings from bondage; the Sinhala translation explicitly names the bonds of saṃsāra.": "විපස්සී බුදුරජාණන් වහන්සේ සත්ත්වයන් බන්ධනයෙන් මුදාලති. සිංහල පරිවර්තනය එය සංසාර බන්ධනය ලෙස හඳුන්වයි.",
  "The miscellany says the five compassionate Buddhas make known the path before their final extinguishment; this is the text’s account, not independent chronology.": "ප්‍රකීර්ණකයේ දැක්වෙන්නේ අනුකම්පා ඇති බුදුවරුන් පස් නම පිරිනිවීමට පෙර මාර්ගය ප්‍රකාශ කළ බවයි. මෙය පාඨයේ විස්තරයකි.",
  "The relic chapter places Gotama’s final extinguishment at Kusinārā before describing the dispersal of relics. This is not his first awakening or a modern-site identification.": "ධාතු බෙදීමේ කාණ්ඩය ගෞතම බුදුරජාණන් වහන්සේ කුසිනාරාවේ පිරිනිවූ බව කියයි. එය බුද්ධත්වය ලැබූ තැන හෝ නූතන ස්ථානයක් හඳුනා ගැනීමක් නොවේ.",
  "Siddhattha’s teaching is pictured as rain while he guides beings across. BJT Sinhala makes saṃsāra explicit.": "සිද්ධත්ථ බුදුන් සත්ත්වයන් එතෙර කරවන දහම වැස්සකට උපමා කරයි. සිංහල පාඨයේ සසර පැහැදිලිව සඳහන් වේ.",
  "Siddhattha teaches at Vebhāra; the text describes an occasion of understanding, not a guarantee for every listener.": "සිද්ධත්ථ බුදුන් වේභාරයේ දහම් දෙසති. මෙය ධර්මාවබෝධය වූ අවස්ථාවක් මිස සෑම අසන්නකුටම දෙන සහතිකයක් නොවේ.",
  "Siddhattha’s assembly of those whose taints have ended is described as having peaceful minds.": "සිද්ධත්ථ බුදුන්ගේ ක්ෂීණාස්‍රව ශ්‍රාවක සන්නිපාතය සන්සුන් සිත් ඇති පිරිසක් ලෙස දක්වයි.",
  "The narrator, as the ascetic Maṅgala, offers fruit from the jambū tree to Siddhattha.": "මඞ්ගල තවුසා ලෙස කථකයා දඹ ඵල සිද්ධත්ථ බුදුන්ට පූජා කරයි.",
  "The narrator holds flowers over Tissa in the presence of the fourfold assembly.": "සිව්පිරිස මැද කථකයා තිස්ස බුදුන්ගේ හිස මත්තෙහි කුසුම් දරයි.",
  "The account describes Tissa’s final extinguishment with his disciples after shining like a mass of fire; it does not date first realization.": "තිස්ස බුදුන් ගිනිකඳක් මෙන් දිලිහී ශ්‍රාවකයන් සමඟ පිරිනිවන් පෑ බව කියයි. මෙය පළමු නිවන් අවබෝධය පිළිබඳ ප්‍රකාශයක් නොවේ.",
  "BJT Sinhala identifies the darkness dispelled by Phussa as ignorance; the Pāli uses the darkness image.": "ඵුස්ස බුදුන් දුරු කළ අඳුර සිංහල පාඨයේ අවිද්‍යා අන්ධකාරය ලෙස දක්වයි. පාලියේ අඳුරේ රූපකය යෙදේ.",
  "BJT Sinhala explains the unravelling of the great tangle as Phussa abandoning craving, not as a universal promise for listeners.": "මහා අවුල ලිහීම සිංහල පාඨයේ ඵුස්ස බුදුන් තෘෂ්ණාව හැරීම ලෙස දක්වයි. එය සියලු අසන්නන් පිළිබඳ සහතිකයක් නොවේ.",
  "Piyadassī dispels darkness before turning the Dhamma wheel; BJT Sinhala identifies the darkness as delusion.": "පියදස්සී බුදුන් දම්සක් පැවැත්වීමට පෙර දුරු කළ අඳුර සිංහල පාඨය මෝහය ලෙස දක්වයි.",
  "Piyadassī teaches the Dhamma to dispel the wrong view of the deity Sudassana.": "පියදස්සී බුදුන් සුදස්සන දෙව්රජුගේ මිථ්‍යාදෘෂ්ටිය දුරු කරමින් දහම් දෙසති.",
  "In this account, hearing Piyadassī’s Dhamma inspires confidence (pasāda) in the brahmin Kassapa.": "මෙම කථාවේ කාශ්‍යප බමුණා පියදස්සී බුදුන්ගේ දහම අසා පැහැදෙයි. මෙහි ප්‍රසාදය යන්න විශ්වාසයේ ප්‍රකාශයකි.",
  "Kassapa offers the monastery to Piyadassī, then undertakes refuge and the five precepts; no universal causal claim is made.": "කාශ්‍යප බමුණා පියදස්සී බුදුන්ට ආරාමය පූජා කර සරණ හා පන්සිල් සමාදන් වෙයි. මෙය හැම දානයකම ඵලයක් පිළිබඳ ප්‍රකාශයක් නොවේ.",
  "Atthadassī turns the Dhamma wheel and is pictured as satisfying the world with the Deathless; this is teaching imagery, not a claim that every hearer attains Nibbāna.": "අත්ථදස්සී බුදුන් දම්සක් පවත්වා ලොව අමාවෙන් සැතැප්වූ බව උපමාවෙන් දක්වයි. සියලු අසන්නන් නිවන් ලැබූ බවක් නොකියයි.",
  "The arahants in Atthadassī’s assemblies are described as peaceful in mind.": "අත්ථදස්සී බුදුන්ගේ ශ්‍රාවක සන්නිපාතවල රහතුන් සන්සුන් සිත් ඇති අය ලෙස දක්වයි.",
  "Atthadassī’s passing illustrates impermanence through the simile of fire when fuel is exhausted. The scope is conditioned life, not Nibbāna.": "ඉන්ධන අවසන් වූ විට ගින්න නිවෙන උපමාවෙන් අත්ථදස්සී බුදුන්ගේ ජීවිතයේ අනිත්‍යතාව දක්වයි. මෙය නිවන අනිත්‍ය බවක් නොකියයි.",
  "The chapter reports Dhammadassī’s final extinguishment at Kesārāma, not his first realization of Nibbāna.": "මෙහි දැක්වෙන්නේ ධම්මදස්සී බුදුන් කෙසාරාමයෙහි පිරිනිවන් පෑමයි; පළමුවරට නිවන් අවබෝධ කළ අවස්ථාව නොවේ.",
  "Padumuttara guides many across; BJT Sinhala names what they cross as saṃsāra.": "පියුමතුරා බුදුන් බොහෝ දෙනා එතෙර කරවති. සිංහල බුද්ධ ජයන්ති පාඨය එය සසරින් එතෙර කිරීමක් ලෙස දක්වයි.",
  "Jaṭila gives robes with food to the Saṅgha headed by Padumuttara.": "ජටිල තෙම පියුමතුරා බුදුන් ප්‍රමුඛ සංඝයාට ආහාර සහ සිවුරු පූජා කරයි.",
  "Padumuttara establishes visiting ascetics in the five precepts.": "පියුමතුරා බුදුන් පැමිණි තීර්ථකයන් පන්සිල්හි පිහිටුවති.",
  "The arahants in Sumedha’s assemblies are described as peaceful in mind.": "සුමේධ බුදුන්ගේ ශ්‍රාවක සමාගම්වල රහතුන් සන්සුන් සිත් ඇති අය ලෙස දක්වයි.",
  "Uttara offers his wealth to Sumedha together with the Saṅgha.": "උත්තර තෙම සුමේධ බුදුන් සමඟ සංඝයාට තම ධනය පූජා කරයි.",
  "Sujāta teaches the Dhamma; the verse reports understanding among his listeners.": "සුජාත බුදුන් දහම් දෙසති. අසන්නන් ධර්මය අවබෝධ කළ බව ගාථාවේ දැක්වේ.",
  "Local supporters bring requisites and lodgings to the community of monks.": "දනව්වැසියෝ භික්ෂු සංඝයාට ප්‍රත්‍යය හා සේනාසන සපයති.",
  "The disappearance of Sujāta and his qualities illustrates the instability of conditioned things.": "සුජාත බුදුන් හා උන් වහන්සේගේ ගුණ අතුරුදහන් වීමෙන් සංස්කාරයන්ගේ අනිත්‍ය බව පෙන්වයි.",
  "Anomadassī teaches the path to gods and humans; the Sinhala specifies the Noble Eightfold Path.": "ශ්‍රී ලංකා පරිවර්තනයෙහි මෙය ආර්ය අෂ්ටාංගික මාර්ගය ලෙස පැහැදිලි කරයි.",
  "In Anomadassī’s narrative, listeners reach the Deathless on hearing his teaching; seeing him is said to bring joy.": "මෙය අනෝමදස්සී බුදුන්ගේ දේශනාව ඇසූ පිරිස පිළිබඳ වංස කථනයකි. ඇසීම පමණක් සැමට ප්‍රමාණවත් බවක් නොකියයි.",
  "The narrator provides food and drink to Anomadassī together with his Saṅgha.": "අනෝමදස්සී බුදුන් සමඟ සංඝයාට ආහාරපාන පූජා කළ අවස්ථාවයි.",
  "The teacher and his disciples have vanished; their passing illustrates the instability of formations.": "ගුරුවරයා සහ ශ්‍රාවකයන් අතුරුදහන් වීම නිදසුනයි. මෙය අනිච්ච යන පදය වචනාර්ථයෙන් යෙදුණු තැනක් නොවේ.",
  "Paduma is praised for incomparable virtue, alongside concentration, knowledge, and liberation.": "පදුම බුදුන්ගේ ගුණ වර්ණනාවකි; ශීලය සහ විමුක්තිය අතර හේතුඵලයක් මෙහි ප්‍රකාශ නොවේ.",
  "Realizations at Paduma’s turning of the Dhamma wheel are said to drive away great darkness, understood by the Sinhala as delusion.": "මොහඳුර දුරු කිරීම අදාළ වන්නේ දේශනාවෙහි ධර්මාවබෝධයටය; ධර්මය ඇසීමට පමණක් නොවේ.",
  "The nāga Verocana gives an offering to the teacher Nārada; the disciples’ gathering is a separate detail.": "වෙරෝචන නා රජු නාරද බුදුන්ට දන් දෙන බව කථාවේ සඳහන් වේ.",
  "The Dhamma is pictured as a bridge for those practising to cross the stream of saṃsāra.": "සංසාරය තරණය කිරීමට පිළිපදින අයට දහම හෙයක් ලෙස උපමා කරයි.",
  "The arahants at Sumana’s assemblies are described as having peaceful minds.": "සුමන බුදුරදුන්ගේ ශ්‍රාවක සමාගම්වල රහතන් වහන්සේලා සන්සුන් සිත් ඇති අය ලෙස විස්තර කෙරෙති.",
  "In Sumana’s closing verse, the disappearance of his knowledge and treasures illustrates the transience of conditioned things.": "සුමන බුද්ධවංසයේ අවසන් ගාථාවෙහි ඤාණය හා රත්න අතුරුදහන් වීමෙන් සංස්කාරයන්ගේ අනිත්‍ය බව පෙන්වයි.",
  "Revata’s teaching is described as ending the processes of becoming, with BJT Sinhala qualifying bhavābhava as growth and decline.": "රේවත බුදුරදුන්ගේ දහම භවාභව ප්‍රහාණය කරන බව කියයි. බුද්ධ ජයන්ති සිංහල පරිවර්තනය එය වෘද්ධි හා හානි ආදියෙන් විස්තර කරයි.",
  "Revata is portrayed as bringing many across; the BJT Sinhala identifies what is crossed as saṃsāra.": "රේවත බුදුරදුන් බොහෝ දෙනා එතෙර කළ බව කියයි. බුද්ධ ජයන්ති සිංහල පරිවර්තනය එය සසරින් එතෙර කිරීමක් ලෙස දක්වයි.",
  "In Revata’s closing account, he proclaims the deathless before his final extinguishment.": "රේවත බුද්ධවංසයේ අවසන් විස්තරය අනුව උන් වහන්සේ පිරිනිවීමට පෙර අමෘතය ප්‍රකාශ කරති.",
  "The opening verse introduces Sobhita as collected and peaceful of mind.": "ආරම්භක ගාථාවෙහි සෝභිත බුදුරදුන් සමාහිත වූ සන්සුන් සිත් ඇති කෙනෙකු ලෙස හඳුන්වයි.",
  "Sobhita is depicted turning the wheel of Dhamma for the assembled audience.": "රැස්වූ පිරිස මැද සෝභිත බුදුරදුන් දම්සක් පවත්වන බව දැක්වේ.",
  "King Uggata gives a gift to Sobhita; the gathered arahants are not named as its recipients.": "උග්ගත රජු සෝභිත බුදුරදුන්ට දන් දෙයි. රැස්වූ රහතන් වහන්සේලා එහි ලබන්නන් ලෙස සඳහන් නොවේ.",
  "This is praise of Gotama alongside past Buddhas, not a claim that virtue alone produces awakening.": "මෙය අතීත බුදුවරුන් සමඟ ගෞතම බුදුන් වහන්සේගේ ගුණ වර්ණනා කිරීමකි. ශීලය පමණක් බෝධියට හේතු වන බවක් නොකියයි.",
  "Concentration is one of several distinct qualities praised in this stanza.": "සමාධිය මෙහි වර්ණනා කරන වෙන වෙනම ගුණ කිහිපයෙන් එකකි.",
  "The BJT Sinhala specifies supramundane wisdom; this edge describes an attributed quality.": "සිංහල බුද්ධ ජයන්ති පාඨය ලෝකෝත්තර ප්‍රඥාව විශේෂයෙන් සඳහන් කරයි. මෙම සබැඳිය වර්ණනා කළ ගුණයක් පෙන්වයි.",
  "This is a visual simile in Sāriputta’s encounter, not a geographical clue.": "මෙය සැරියුත් තෙරුන් බුදුන් වහන්සේ දකින අවස්ථාවේ දෘශ්‍ය උපමාවකි. භූගෝලීය සාක්ෂියක් නොවේ.",
  "The image is a whole clear pool with blossoming lotuses, not a statement about the physical site.": "උපමාව පිපුණු නෙළුම් සහිත පැහැදිලි විලක් පිළිබඳවය. එය සිද්ධිය වූ ස්ථානය පිළිබඳ ප්‍රකාශයක් නොවේ.",
  "The Pāli explicitly urges careful practice; the Sinhala makes the local Buddhavaṃsa setting of the exhortation explicit.": "පාලි පාඨය සැලකිල්ලෙන් පිළිපදින්නැයි කියයි. සිංහල පාඨය එම අවවාදයේ බුද්ධවංශ සන්දර්භය පැහැදිලි කරයි.",
  "The claim concerns release from the round of rebirth, not destroying saṃsāra as a place.": "මෙහි කියන්නේ සංසාර බැඳීමෙන් මිදීම ගැනයි. සංසාරය නම් ස්ථානයක් විනාශ කිරීම ගැන නොවේ.",
  "In the narrative this is Sumedha’s confidence in the prediction of his awakening.": "කථාව තුළ මෙය තමාගේ අනාගත බුදුවීම පිළිබඳ අනාවැකිය කෙරෙහි සුමේධගේ විශ්වාසයයි.",
  "The condition is actively questioning the wise, not mere association; the passage addresses Sumedha’s bodhisatta training.": "මෙහි ප්‍රත්‍යය ප්‍රඥාවන්තයන්ගෙන් ප්‍රශ්න ඇසීමයි. හුදු ඇසුර නොවේ. මෙය සුමේධගේ බෝසත් පුහුණුවට අදාළයි.",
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
  ...tanhaScopesSi,
  ...backfillConditionsSi,
  "Saṅkha reasons that withholding a gift from someone worthy of it would cost him merit.": "දක්ෂිණාර්හයකු දැකත් දන් නොදුනහොත් පිනෙන් පිරිහෙන බව සංඛ සිතයි.",
  "The elephant narrator says he would not become angry even under attack, for fear of breaking his ethical commitment.": "හිංසා කළත් තම සිල් බිඳෙතැයි බියෙන් නොකිපෙන බව ඇත්රජ කියයි.",
  "Campeyya says that submitting to his mind in this situation would undermine his ethical conduct.": "එම අවස්ථාවේ සිතට වසඟ වුවහොත් තමා ශීලයෙන් පිරිහෙන බව චම්පෙය්‍ය කියයි.",
  "When anger arises, Cūḷabodhi recollects his ethical commitment and subdues the anger before it grows.": "කෝපය උපන් විට චුල්ලබෝධි ශීලව්‍රතය සිහි කර කෝපය වැඩෙන්නට පෙර මැඩ ගනී.",
  "Temiya is advised to keep his wisdom but let others take him for a fool.": "තම පණ්ඩිත බව නොහැර අන් අයට බාලයකු ලෙස පෙනී සිටින්නැයි තේමියට උපදෙස් දෙයි.",
  "The account attributes Maṇḍavya’s painful punishment to a former deed.": "මාණ්ඩව්‍යගේ වේදනාකාරී දඬුවම පෙර කළ කර්මයකට කතාව සම්බන්ධ කරයි.",
  "Sāma describes being unafraid in the forest while sustained by the strength of loving-kindness.": "මෙත් බලයෙන් යුතුව වනයේ බියෙන් තොරව විසූ බව සාම කියයි.",
  "The Mahālomahaṃsa account describes meeting pain and pleasure evenly, alongside fame and disrepute.": "මහාලෝමහංස චරියාව සුවදුක හා යසඅයස හමුවේ සමව සිටීම විස්තර කරයි.",

  "Padumuttara guides many across; BJT Sinhala names what they cross as saṃsāra.": "පියුමතුරා බුදුන් බොහෝ දෙනා එතෙර කරවති. සිංහල බුද්ධ ජයන්ති පාඨය එය සසරින් එතෙර කිරීමක් ලෙස දක්වයි.",
  "Jaṭila gives robes with food to the Saṅgha headed by Padumuttara.": "ජටිල තෙම පියුමතුරා බුදුන් ප්‍රමුඛ සංඝයාට ආහාර සහ සිවුරු පූජා කරයි.",
  "Padumuttara establishes visiting ascetics in the five precepts.": "පියුමතුරා බුදුන් පැමිණි තීර්ථකයන් පන්සිල්හි පිහිටුවති.",
  "The arahants in Sumedha’s assemblies are described as peaceful in mind.": "සුමේධ බුදුන්ගේ ශ්‍රාවක සමාගම්වල රහතුන් සන්සුන් සිත් ඇති අය ලෙස දක්වයි.",
  "Uttara offers his wealth to Sumedha together with the Saṅgha.": "උත්තර තෙම සුමේධ බුදුන් සමඟ සංඝයාට තම ධනය පූජා කරයි.",
  "Sujāta teaches the Dhamma; the verse reports understanding among his listeners.": "සුජාත බුදුන් දහම් දෙසති. අසන්නන් ධර්මය අවබෝධ කළ බව ගාථාවේ දැක්වේ.",
  "Local supporters bring requisites and lodgings to the community of monks.": "දනව්වැසියෝ භික්ෂු සංඝයාට ප්‍රත්‍යය හා සේනාසන සපයති.",
  "The disappearance of Sujāta and his qualities illustrates the instability of conditioned things.": "සුජාත බුදුන් හා උන් වහන්සේගේ ගුණ අතුරුදහන් වීමෙන් සංස්කාරයන්ගේ අනිත්‍ය බව පෙන්වයි.",
  "Anomadassī teaches the path to gods and humans; the Sinhala specifies the Noble Eightfold Path.": "ශ්‍රී ලංකා පරිවර්තනයෙහි මෙය ආර්ය අෂ්ටාංගික මාර්ගය ලෙස පැහැදිලි කරයි.",
  "In Anomadassī’s narrative, listeners reach the Deathless on hearing his teaching; seeing him is said to bring joy.": "මෙය අනෝමදස්සී බුදුන්ගේ දේශනාව ඇසූ පිරිස පිළිබඳ වංස කථනයකි. ඇසීම පමණක් සැමට ප්‍රමාණවත් බවක් නොකියයි.",
  "The narrator provides food and drink to Anomadassī together with his Saṅgha.": "අනෝමදස්සී බුදුන් සමඟ සංඝයාට ආහාරපාන පූජා කළ අවස්ථාවයි.",
  "The teacher and his disciples have vanished; their passing illustrates the instability of formations.": "ගුරුවරයා සහ ශ්‍රාවකයන් අතුරුදහන් වීම නිදසුනයි. මෙය අනිච්ච යන පදය වචනාර්ථයෙන් යෙදුණු තැනක් නොවේ.",
  "Paduma is praised for incomparable virtue, alongside concentration, knowledge, and liberation.": "පදුම බුදුන්ගේ ගුණ වර්ණනාවකි; ශීලය සහ විමුක්තිය අතර හේතුඵලයක් මෙහි ප්‍රකාශ නොවේ.",
  "Realizations at Paduma’s turning of the Dhamma wheel are said to drive away great darkness, understood by the Sinhala as delusion.": "මොහඳුර දුරු කිරීම අදාළ වන්නේ දේශනාවෙහි ධර්මාවබෝධයටය; ධර්මය ඇසීමට පමණක් නොවේ.",
  "The nāga Verocana gives an offering to the teacher Nārada; the disciples’ gathering is a separate detail.": "වෙරෝචන නා රජු නාරද බුදුන්ට දන් දෙන බව කථාවේ සඳහන් වේ.",
  "The Dhamma is pictured as a bridge for those practising to cross the stream of saṃsāra.": "සංසාරය තරණය කිරීමට පිළිපදින අයට දහම හෙයක් ලෙස උපමා කරයි.",
  ...culavaggaScopesSi,
  "Dīpaṅkara establishes some listeners in five or ten precepts.": "දීපඞ්කර බුදුරජාණන් වහන්සේ ඇතැම් ශ්‍රාවකයන් පංචශීලයෙහි හෝ දසශීලයෙහි පිහිටුවති.",
  "Dīpaṅkara imparts the paths of recluseship to some listeners, distinct from the fruits.": "දීපඞ්කර බුදුරජාණන් වහන්සේ ඇතැමුන්ට ශ්‍රාමණ්‍ය මාර්ග දක්වති. මෙහි ඒවා ඵලවලින් වෙන් කර දක්වා ඇත.",
  "In the joined passage, Dīpaṅkara turns the wheel of teaching at Nandārāma.": "එකට පරිවර්තනය වූ මේ ගාථා දෙකෙහි දීපඞ්කර බුදුරජාණන් වහන්සේ නන්දාරාමයේ දම්සක් පවත්වති.",
  "The verse likens Koṇḍañña to Mount Meru in his concentration.": "මේ ගාථාව කොණ්ඩඤ්ඤ බුදුරජාණන් වහන්සේගේ සමාධිය මේරු පර්වතයට උපමා කරයි.",
  "Maṅgala proclaims the four excellent truths.": "මඞ්ගල බුදුරජාණන් වහන්සේ උතුම් සත්‍ය හතර ප්‍රකාශ කරති.",
  "The verse says that tasting truth dispels darkness, glossed as ignorance in BJT Sinhala.": "සත්‍යය රස විඳීමෙන් අඳුර දුරු වන බව ගාථාව කියයි. බුද්ධ ජයන්ති සිංහල පරිවර්තනය ඒ අඳුර අවිද්‍යාව ලෙස දක්වයි.",
  "The narrator offers scents, flowers, and food to the community headed by Maṅgala.": "කථකයා මඞ්ගල බුදුරජාණන් වහන්සේ ප්‍රමුඛ සංඝයාට සුවඳ ද්‍රව්‍ය, මල් හා ආහාර පුදයි.",
  "Carrying the torch of Dhamma, Maṅgala is said to have brought many across; BJT Sinhala specifies saṃsāra.": "ධර්මය පහනක් මෙන් දරා මඞ්ගල බුදුරජාණන් වහන්සේ බොහෝ දෙනකු එතෙර කළ බව ගාථාව කියයි. බුද්ධ ජයන්ති සිංහල පරිවර්තනය එය සසරින් එතෙර වීම ලෙස දක්වයි.",
  "Maṅgala is said to have shown the nature of conditioned formations to the world including the devas.": "මඞ්ගල බුදුරජාණන් වහන්සේ දෙවියන් ඇතුළු ලෝකයාට සංස්කාරයන්ගේ ස්වභාවය දැක්වූ බව ගාථාව කියයි.",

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
  const english=language==='en',pali=['pali','pi'].includes(language);
  return {
    visibleScope:english?scope:pali?'':scopesSi[scope]??'',
    visibleConditions:english?raw:pali?[]:raw.map(x=>conditionsSi[x]).filter(Boolean),
    originalScope:english||(!pali&&scopesSi[scope])?'':scope,
    originalConditions:english?[]:pali?raw:raw.filter(x=>!conditionsSi[x]),
  };
}
