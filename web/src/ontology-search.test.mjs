import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {decodeViewerCore} from './core-transport.mjs';
import {searchKeys,searchTerms} from './search-aliases.mjs';
const verified=decodeViewerCore(JSON.parse(readFileSync(new URL('../public/data/core_graph.json',import.meta.url))));
const expected=[
 ["bias_desire", "chandāgati", "ඡන්දයෙන් අගතියට යාම"],
 ["bias_aversion", "dosāgati", "ද්වේෂයෙන් අගතියට යාම"],
 ["bias_delusion", "mohāgati", "මෝහයෙන් අගතියට යාම"],
 ["bias_fear", "bhayāgati", "භයින් අගතියට යාම"],
 ["sensual_yoke", "kāmayoga", "කාමයෝගය"],
 ["becoming_yoke", "bhavayoga", "භවයෝගය"],
 ["meritorious_formation", "puññābhisaṅkhāra", "පුණ්‍යාභිසංස්කාරය"],
 ["demeritorious_formation", "apuññābhisaṅkhāra", "අපුණ්‍යාභිසංස්කාරය"],
 ["imperturbable_formation", "āneñjābhisaṅkhāra", "ආනෙඤ්ජාභිසංස්කාරය"],

 ["sensual_lust_tendency", "kāmarāgānusaya", "කාමරාගානුශය"],
 ["aversion_tendency", "paṭighānusaya", "ප්‍රතිඝානුශය"],
 ["views_tendency", "diṭṭhānusaya", "දෘෂ්ට්‍යනුශය"],
 ["doubt_tendency", "vicikicchānusaya", "විචිකිත්සානුශය"],
 ["conceit_tendency", "mānānusaya", "මානානුශය"],
 ["becoming_lust_tendency", "bhavarāgānusaya", "භවරාගානුශය"],
 ["ignorance_tendency", "avijjānusaya", "අවිද්‍යානුශය"],
 ["sensual_flood", "kāmogha", "කාමෝඝය"],
 ["becoming_flood", "bhavogha", "භවෝඝය"],
 ["views_flood", "diṭṭhogha", "දෘෂ්ටියෝඝය"],
 ["ignorance_flood", "avijjogha", "අවිද්‍යෝඝය"],
 ["right_action", "sammakammanta", "සම්‍යක් කර්මාන්තය"],
 ["right_livelihood", "sammaajiva", "සම්‍යගාජීවය"],
 ["right_effort", "sammavayama", "සම්‍යක් ව්‍යායාමය"],
 ["right_concentration", "sammasamadhi", "සම්‍යක් සමාධිය"],
 ["higher_wisdom_training", "adhipannasikkha", "අධිප්‍රඥා ශික්ෂාව"],
 ["volition", "cetana", "චේතනාව"],
 ["sensual_taint", "kamasava", "කාමාස්‍රවය"],
 ["becoming_taint", "bhavasava", "භවාස්‍රවය"],
 ["ignorance_taint", "avijjasava", "අවිද්‍යාස්‍රවය"],
 ["bodily_misconduct", "kayaduccarita", "කාය දුශ්චරිතය"],
 ["verbal_misconduct", "vaciduccarita", "වාග් දුශ්චරිතය"],
 ["mental_misconduct", "manoduccarita", "මනෝ දුශ්චරිතය"],

 ["first_jhana", "paṭhamajjhāna", "ප්‍රථම ධ්‍යානය"],
 ["second_jhana", "dutiyajjhāna", "ද්විතීය ධ්‍යානය"],
 ["third_jhana", "tatiyajjhāna", "තෘතීය ධ්‍යානය"],
 ["fourth_jhana", "catutthajjhāna", "චතුර්ථ ධ්‍යානය"],
 ["infinite_space", "ākāsānañcāyatana", "ආකාසානඤ්චායතනය"],
 ["infinite_consciousness", "viññāṇañcāyatana", "විඤ්ඤාණඤ්චායතනය"],
 ["nothingness_base", "ākiñcaññāyatana", "ආකිඤ්චඤ්ඤායතනය"],
 ["neither_perception_nor_nonperception", "nevasaññānāsaññāyatana", "නේවසඤ්ඤානාසඤ්ඤායතනය"],
 ["form_lust", "rūparāga", "රූපරාගය"],
 ["formless_lust", "arūparāga", "අරූපරාගය"],
 ["right_mindfulness", "sammāsati", "සම්‍යක් ස්මෘතිය"],
 ["five_clinging_aggregates", "pañcupādānakkhandha", "පංච උපාදානස්කන්ධ"],
 ["direct_knowledge", "abhinnā", "අභිඥා"],
 ["full_understanding", "parinna", "පරිඥාව"],
 ["liberation_mind", "cetovimutti", "චේතෝවිමුක්තිය"],
 ["liberation_wisdom", "pannavimutti", "ප්‍රඥාවිමුක්තිය"],
 ["true_teaching", "saddhamma", "සද්ධර්මය"],
 ["purification", "visuddhi", "විශුද්ධිය"],
 ["liberation_knowledge", "vimuttinanadassana", "විමුක්තිඥානදර්ශනය"],
 ["nonclinging", "anupadana", "උපාදාන රහිත බව"],
 ["rebirth", "punabbhava", "පුනර්භවය"],
 ["noble_disciple", "ariyasavaka", "ආර්ය ශ්‍රාවකයා"],
 ["restraint", "samvara", "සංවරය"],
 ["awakening", "sambodhi", "සම්බෝධිය"],

 ['rupa','rūpa','රූපය'],['sanna','saññā','සංඥාව'],
 ['consciousness','viññāṇa','විඥානය'],['name_form','nāmarūpa','නාමරූප'],
 ['sense_bases','saḷāyatana','ෂඩායතන'],['clinging','upādāna','උපාදානය'],
 ['energy','viriya','වීර්යය'],['upekkha','upekkhā','උපේක්ෂාව'],
 ['kamacchanda','kāmacchanda','කාමච්ඡන්දය'],['ill_will','vyāpāda','ව්‍යාපාදය'],
 ['doubt','vicikicchā','සැකය'],['sloth_torpor','thīnamiddha','ථීනමිද්ධය'],
 ['restlessness_remorse','uddhaccakukkucca','උද්ධච්චකුක්කුච්චය'],['right_view','sammādiṭṭhi','සම්මා දිට්ඨිය'],
 ['wrong_view','micchādiṭṭhi','මිථ්‍යා දෘෂ්ටිය'],['right_intention','sammāsaṅkappa','සම්මා සංකප්පය'],
 ['awakening_factors','satta bojjhaṅgā','සත් බොජ්ඣංග'],['noble_truths','cattāri ariyasaccāni','චතුරාර්ය සත්‍යය'],
 ['eightfold_path','ariyo aṭṭhaṅgiko maggo','ආර්ය අෂ්ටාංගික මාර්ගය'],['fetters','saṃyojana','සංයෝජන'],
 ['karuna','karuṇā','කරුණාව'],['mudita','muditā','මුදිතාව'],['patience','khanti','ඉවසීම'],
 ['hiri','hiri','හිරිය'],['ottappa','ottappa','ඔත්තප්පය'],['piti','pīti','ප්‍රීතිය'],
 ['passaddhi','passaddhi','සංහිඳීම'],['clear_comprehension','sampajañña','සම්පජඤ්ඤය'],
 ['asava','āsava','ආස්‍රව'],['vimutti','vimutti','විමුක්තිය'],['right_speech','sammāvācā','සම්මා වාචාව'],
 ["five_aggregates", "pañcakkhandha", "පඤ්චස්කන්ධ"],
 ["renunciation", "nekkhamma", "නෛෂ්ක්‍රම්‍යය"],
 ["insight", "vipassanā", "විදර්ශනාව"],
 ["calm_meditation", "samatha", "සමථ භාවනාව"],
 ["disenchantment", "nibbidā", "නිර්වේදය"],
 ["dispassion", "virāga", "විරාගය"],
 ["latent_tendencies", "anusaya", "අනුශය"],
 ["analytical_knowledges", "paṭisambhidā", "පටිසම්භිදා"],
 ["body_mindfulness", "kāyagatāsati", "කායගතාසතිය"],
 ["origin_suffering", "dukkhasamudaya", "දුක්ඛ සමුදය"],
 ["cessation_suffering", "dukkhanirodha", "දුක්ඛ නිරෝධය"],
 ["dependent_origination", "paṭiccasamuppāda", "ප්‍රතීත්‍යසමුත්පාදය"],

 ['five_faculties','pañcindriya','පස් ඉඳුරු'],['five_powers','pañcabala','පස් බල'],['five_hindrances','pañcanīvaraṇa','පංචනීවරණ'],['stream_entry','sotāpatti','සෝවාන් වීම'],['once_returning','sakadāgāmī','සකෘදාගාමීත්වය'],['good_friendship','kalyāṇamittatā','කල්‍යාණ මිත්‍රත්වය'],['training_precepts','sikkhāpada','ශික්ෂාපද'],['higher_virtue','adhisīla','අධිශීලය'],['higher_mind','adhicitta','අධිචිත්තය'],['non_returning','anāgāmī','අනාගාමීත්වය'],['unconditioned','asaṅkhata','අසංස්කෘතය'],['miserliness','macchariya','මසුරුකම'],
 ["ahirika", "ahirika", "පවට ලජ්ජා නැති බව"],["anottappa", "anottappa", "පවට බිය නැති බව"],["unwholesome_roots", "akusalamūla", "අකුසල මූල"],["wholesome_roots", "kusalamūla", "කුසල මූල"],["generosity", "cāga", "ත්‍යාගය"],["determination", "adhiṭṭhāna", "අධිෂ්ඨානය"],["gratitude", "kataññutā", "කළගුණ දන්නා බව"],["contentment", "santuṭṭhi", "ලද දැයින් සතුටු වීම"],["patimokkha", "pātimokkha", "ප්‍රාතිමෝක්ෂය"],["immeasurables", "appamaññā", "අප්‍රමාණ්‍යය"],["learnedness", "bāhusacca", "බහුශ්‍රැතභාවය"],["uposatha_observance", "uposatha", "පෙහෙවස්"],
 ["wise_attention", "yoniso manasikara", "යෝනිසෝ මනසිකාරය"],
 ["unwise_attention", "ayoniso manasikara", "අයෝනිසෝ මනසිකාරය"],
 ["mental_proliferation", "papanca", "ප්‍රපංචය"],
 ["non_proliferation", "nippapanca", "ප්‍රපංච රහිත බව"],
 ["spiritual_urgency", "samvega", "සංවේගය"],
 ["seclusion", "viveka", "විවේකය"],
 ["knowledge_vision", "nana dassana", "ඥානදර්ශනය"],
 ["brahmavihara", "brahmavihara", "බ්‍රහ්මවිහාරය"],
 ["ending_taints", "asavakkhaya", "ආස්‍රවක්ෂය"],
 ["sensual_craving", "kamatanha", "කාමතෘෂ්ණාව"],
 ["craving_for_becoming", "bhavatanha", "භවතෘෂ්ණාව"],
 ["craving_non_becoming", "vibhavatanha", "විභවතෘෂ්ණාව"],

];
test('promoted and added canonical headwords remain searchable in all scripts',()=>{
 for(const [id,roman,sinhala] of expected){
  const node=verified.nodes.find(n=>n.id===id);
  assert.equal(node.node_tier,'canonical',id);
  assert.equal(node.name_sinhala,sinhala,id);
  assert.match(node.name_pali,/[\u0d80-\u0dff]/,id);
  for(const term of [roman,sinhala,node.name_pali,node.name_en]){
   assert.ok(searchTerms(term).some(q=>searchKeys(node).includes(q)),id+' missing '+term);
  }
 }
});
