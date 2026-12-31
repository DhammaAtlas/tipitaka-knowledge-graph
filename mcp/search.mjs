// Search-only equivalents, never evidence licenses or semantic edge assertions.
const aliases={
  gains:["lābha"],loss_of_gain:["alābha"],reputation:["yasa"],disrepute:["ayasa"],blame:["nindā"],praise:["pasaṃsā"],health:["ārogya"],illness:["byādhi","vyādhi"],
  dwelling_miserliness:["āvāsamacchariya"],
  family_miserliness:["kulamacchariya"],
  gain_miserliness:["lābhamacchariya"],
  praise_miserliness:["vaṇṇamacchariya"],
  teaching_miserliness:["dhammamacchariya"],
  recollection_buddha:["buddhānussati"],
  recollection_dhamma:["dhammānussati"],
  recollection_sangha:["saṅghānussati"],
  recollection_virtue:["sīlānussati"],
  recollection_generosity:["cāgānussati"],
  recollection_deities:["devatānussati"],
  mindfulness_death:["maraṇasati", "maraṇānussati"],

  full_understanding_known:["ñātapariññā"],
  full_understanding_investigation:["tīraṇapariññā"],
  full_understanding_abandonment:["pahānapariññā"],
  sensual_thought:["kāmavitakka"],
  ill_will_thought:["byāpādavitakka"],
  harmful_thought:["vihiṃsāvitakka"],
  renunciation_thought:["nekkhammavitakka"],
  non_ill_will_thought:["abyāpādavitakka"],
  non_harming_thought:["avihiṃsāvitakka"],


  bias_desire:["chandāgati"],
  bias_aversion:["dosāgati"],
  bias_delusion:["mohāgati"],
  bias_fear:["bhayāgati"],
  sensual_yoke:["kāmayoga"],
  becoming_yoke:["bhavayoga"],
  meritorious_formation:["puññābhisaṅkhāra"],
  demeritorious_formation:["apuññābhisaṅkhāra"],
  imperturbable_formation:["āneñjābhisaṅkhāra"],

  sensual_lust_tendency:["kāmarāgānusaya"],
  aversion_tendency:["paṭighānusaya"],
  views_tendency:["diṭṭhānusaya"],
  doubt_tendency:["vicikicchānusaya"],
  conceit_tendency:["mānānusaya"],
  becoming_lust_tendency:["bhavarāgānusaya"],
  ignorance_tendency:["avijjānusaya"],
  sensual_flood:["kāmogha"],
  becoming_flood:["bhavogha"],
  views_flood:["diṭṭhogha"],
  ignorance_flood:["avijjogha"],
  wrong_intention:["micchāsaṅkappa", "micchasankappa"],
  wrong_speech:["micchāvācā", "micchavaca"],
  wrong_action:["micchākammanta", "micchakammanta"],
  wrong_livelihood:["micchāājīva", "micchaajiva", "micchajiva", "micchā ājīva"],
  wrong_effort:["micchāvāyāma", "micchavayama"],
  wrong_mindfulness:["micchāsati", "micchasati"],
  wrong_concentration:["micchāsamādhi", "micchasamadhi"],
  right_knowledge:["sammāñāṇa", "sammanana"],
  wrong_knowledge:["micchāñāṇa", "micchanana"],
  right_liberation:["sammāvimutti", "sammavimutti"],
  wrong_liberation:["micchāvimutti", "micchavimutti"],

  right_action:["sammākammanta", "sammakammanta"],
  right_livelihood:["sammāājīva", "samma ajiva", "sammaajiva"],
  right_effort:["sammāvāyāma", "sammavayama"],
  right_concentration:["sammāsamādhi", "sammasamadhi"],
  higher_wisdom_training:["adhipaññāsikkhā", "adhipannasikkha"],
  volition:["cetanā", "cetana"],
  sensual_taint:["kāmāsava", "kamasava"],
  becoming_taint:["bhavāsava", "bhavasava"],
  ignorance_taint:["avijjāsava", "avijjasava"],
  bodily_misconduct:["kāyaduccarita", "kayaduccarita"],
  verbal_misconduct:["vacīduccarita", "vaciduccarita"],
  mental_misconduct:["manoduccarita"],
  first_jhana:["paṭhamajjhāna", "pathamajjhana"],
  second_jhana:["dutiyajjhāna", "dutiyajjhana"],
  third_jhana:["tatiyajjhāna", "tatiyajjhana"],
  fourth_jhana:["catutthajjhāna", "catutthajjhana"],
  infinite_space:["ākāsānañcāyatana", "akasanancayatana"],
  infinite_consciousness:["viññāṇañcāyatana", "vinnanancayatana"],
  nothingness_base:["ākiñcaññāyatana", "akincannayatana"],
  neither_perception_nor_nonperception:["nevasaññānāsaññāyatana", "nevasannanasannayatana"],
  form_lust:["rūparāga", "ruparaga"],
  formless_lust:["arūparāga", "aruparaga"],
  right_mindfulness:["sammāsati", "sammasati"],
  five_clinging_aggregates:["pañcupādānakkhandha", "pancupadanakkhandha"],
  direct_knowledge:["abhinnā", "abhinna"],
  full_understanding:["parinna", "pariññā"],
  liberation_mind:["cetovimutti"],
  liberation_wisdom:["pannavimutti", "paññāvimutti"],
  true_teaching:["saddhamma"],
  purification:["visuddhi"],
  liberation_knowledge:["vimuttinanadassana"],
  nonclinging:["anupadana", "anupādāna"],
  rebirth:["punabbhava"],
  noble_disciple:["ariyasavaka"],
  restraint:["samvara", "saṃvara"],
  awakening:["sambodhi"],

  wise_attention:["yoniso manasikara", "yonisomanasikara"],
  unwise_attention:["ayoniso manasikara", "ayonisomanasikara"],
  mental_proliferation:["papanca", "papanca"],
  non_proliferation:["nippapanca", "nippapanca"],
  spiritual_urgency:["samvega", "samvega"],
  seclusion:["viveka", "viveka"],
  knowledge_vision:["nana dassana", "nanadassana"],
  brahmavihara:["brahmavihara", "brahmavihara"],
  ending_taints:["asavakkhaya", "asavakkhaya"],
  sensual_craving:["kamatanha", "kamatanha"],
  craving_for_becoming:["bhavatanha", "bhavatanha"],
  craving_non_becoming:["vibhavatanha", "vibhavatanha"],
  ahirika:["ahirika", "shamelessness"],
  anottappa:["anottappa", "anottappī", "anottappi"],
  unwholesome_roots:["akusalamūla", "akusalamula"],
  wholesome_roots:["kusalamūla", "kusalamula"],
  generosity:["cāga", "caga"],
  determination:["adhiṭṭhāna", "adhitthana"],
  gratitude:["kataññutā", "katannuta", "katannu"],
  contentment:["santuṭṭhi", "santutthi"],
  patimokkha:["pātimokkha", "patimokkha"],
  immeasurables:["appamaññā", "appamanna"],
  learnedness:["bāhusacca", "bahusacca"],
  uposatha_observance:["uposatha", "uposatha observance"],

  five_faculties:["pañcindriya", "pancindriya", "pañcindriyāni"],
  five_powers:["pañcabala", "pancabala", "pañca balāni"],
  five_hindrances:["pañcanīvaraṇa", "pancanivarana"],
  stream_entry:["sotāpatti", "sotapatti", "sotāpanna", "sotapanna"],
  once_returning:["sakadāgāmī", "sakadagami"],
  non_returning:["anāgāmī", "anagami", "anāgāmitā"],
  unconditioned:["asaṅkhata", "asankhata"],
  miserliness:["macchariya", "macchera"],
  good_friendship:["kalyāṇamittatā", "kalyanamittata", "kalyāṇamitta"],
  training_precepts:["sikkhāpada", "sikkhapada"],
  higher_virtue:["adhisīla", "adhisila"],
  higher_mind:["adhicitta"],

  dependent_origination:["paṭiccasamuppāda","paticcasamuppada"],
  five_aggregates:["pañcakkhandha", "pancakkhandha"],
  renunciation:["nekkhamma"],
  insight:["vipassanā", "vipassana"],
  calm_meditation:["samatha", "cetosamatha"],
  disenchantment:["nibbidā", "nibbida"],
  dispassion:["virāga", "viraga"],
  latent_tendencies:["anusaya"],
  analytical_knowledges:["paṭisambhidā", "patisambhida"],
  body_mindfulness:["kāyagatāsati", "kayagatasati"],
  origin_suffering:["dukkhasamudaya"],
  cessation_suffering:["dukkhanirodha"],

  parental_care:["mātāpitu pāricariyā","matapituparicariya","parental service"],
  parental_neglect:["mātāpitu aparicariyā","matapituaparicariya"],
  nibbana:['Nirvāṇa','නිවන','නිර්වාණය','නිර්වාණ'],
  dukkha:['Unsatisfactoriness','දුක්'],
  tanha:['Thirst','තෘෂ්ණාව','තණ්හාව'],
  citta:['සිත්','චිත්තය'],
  panna:['Paññā','Discernment','ප්‍රඥාව','පඤ්ඤා'],
  appamada:['Appamāda','Diligence','අප්‍රමාදය'],
  sati:['සිහිය','සතිය'],
  metta:['Mettā','Loving kindness','මෛත්‍රිය','මෙත්තා'],
  anicca:['අනිත්‍යතාව','අනිච්චතාව','Transience'],
  anatta:['Anattā','Non-self','අනත්ත','අනාත්මය'],
  kamma:['Karma','කර්මය','කම්මය'],
  sila:['Sīla','Ethical conduct','ශීලය','සීලය'],
  arahant:['Arhat','අරහත්','අර්හත්'],
  bhikkhu:['Monk','භික්ෂුව','භික්ඛු'],
  maara:['Māra','මාරයා'],
  mara:['Māra','මාරයා'],
  sangha:['Saṅgha','සංඝයා','සංඝ'],
  buddha:['Buddha','බුදුන්','බුදුරජාණන් වහන්සේ'],
  dhamma:['Dharma','ධර්මය','ධම්මය'],
  kodha:['ක්‍රෝධය','කෝපය'],
  rupa:['rūpa','Form'],
  sanna:['saññā','Perception','Recognition'],
  consciousness:['viññāṇa'],
  name_form:['nāmarūpa','nāma-rūpa'],
  sense_bases:['saḷāyatana','six sense bases'],
  clinging:['upādāna'],
  energy:['viriya','vīriya'],
  upekkha:['upekkhā'],
  kamacchanda:['kāmacchanda','Sensual desire hindrance'],
  doubt:['kankha','kaṅkhā','vicikiccha','vicikicchā'],
  sloth_torpor:['thinamiddha','thīnamiddha'],restlessness_remorse:['uddhaccakukkucca'],
  right_view:['sammaditthi','sammādiṭṭhi'],wrong_view:['micchaditthi','micchādiṭṭhi'],
  right_intention:['sammasankappa','sammāsaṅkappa'],
  awakening_factors:['satta bojjhanga','satta bojjhaṅgā'],
  noble_truths:['cattari ariyasaccani','cattāri ariyasaccāni'],
  eightfold_path:['ariya atthangika magga','ariyo aṭṭhaṅgiko maggo'],
  fetters:['samyojana','saṃyojana','sanyojana'],
  karuna:['karuṇā', 'karuna'],
  mudita:['muditā', 'mudita'],
  patience:['khanti'],
  hiri:['hiri'],
  ottappa:['ottappa'],
  piti:['pīti', 'piti'],
  passaddhi:['passaddhi'],
  clear_comprehension:['sampajañña', 'sampajanna', 'sampajāna'],
  asava:['āsava', 'asava'],
  vimutti:['vimutti'],
  right_speech:['sammāvācā', 'sammavaca', 'samma vaca'],

  identity_view:['sakkāyadiṭṭhi','sakkayaditthi'],
  attachment_to_rites:['sīlabbataparāmāsa','silabbataparamasa'],
  i_am_conceit:['asmimāna','asmimana'],
  conceit:['māna','mana'],
  sensual_lust:['kāmarāga','kamaraga'],
  restlessness:['uddhacca'],
  mindfulness_of_breath:['ānāpānasati','anapanasati','ānāpānassati'],
  mindfulness_foundations:['satipaṭṭhāna','satipatthana'],
  bases_of_spiritual_power:['iddhipāda','iddhipada'],
  emptiness:['suññatā','sunnata'],
  signlessness:['animitta'],
  right_endeavour:['sammappadhāna','sammappadhana'],
  ill_will:['vyāpāda','byāpāda','ව්‍යාපාද','බ්‍යාපාද'],
};
export const key=x=>String(x??'').normalize('NFD').replace(/(\p{Script=Latin})\p{M}+/gu,'$1').replace(/[\u200c\u200d]/g,'').normalize('NFC').toLowerCase().trim();
const phrase=x=>key(x).replace(/[-_\p{Pd}\s]+/gu,' ').trim();
const segmenter=new Intl.Segmenter(undefined,{granularity:'grapheme'});
const chars=s=>Array.from(segmenter.segment(s),x=>x.segment);
function typo(a,b){
  if(a.length<4||Math.abs(a.length-b.length)>1)return false;
  const threshold=a.length>=10?2:1;
  let prev2,prev=Array.from({length:b.length+1},(_,i)=>i);
  for(let i=1;i<=a.length;i++){
    const next=[i];
    for(let j=1;j<=b.length;j++){
      next[j]=Math.min(next[j-1]+1,prev[j]+1,prev[j-1]+(a[i-1]!==b[j-1]));
      if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])next[j]=Math.min(next[j],prev2[j-2]+1);
    }
    prev2=prev;prev=next;
  }
  return prev[b.length]<=threshold;
}
const script=s=>/\p{Script=Sinhala}/u.test(s)?'si':/^\p{Script=Latin}[\p{Script=Latin} ]*$/u.test(s)?'la':'other';
export function searchIndex(nodes){
  const indexed=nodes.map(node=>({node,candidates:[
    ...[node.id,node.name_en,node.name_pali,node.name_sinhala].map(value=>[value,false]),
    ...(Object.hasOwn(aliases,node.id)?aliases[node.id]:[]).map(value=>[value,true]),
    ...(Array.isArray(node.aliases)?node.aliases.filter(x=>typeof x==='string'&&x.length<=120).slice(0,32):[]).map(value=>[value,true]),
  ].map(([value,alias])=>({candidate:phrase(value),alias})).filter(x=>x.candidate).map(x=>({...x,script:script(x.candidate),chars:chars(x.candidate)}))}));
  return (query)=>{
    const q=phrase(query), qChars=chars(q), qs=script(q);
    if(!q)return [];
    return indexed.flatMap(({node,candidates})=>{
      const ranks=candidates.map(({candidate,alias,script:candidateScript,chars:candidateChars})=>{
        if(candidate===q)return alias?1:0;
        if(candidate.startsWith(q))return alias?3:2;
        if(qChars.length>=2&&candidate.includes(q))return alias?5:4;
        return qs!=='other'&&qs===candidateScript&&typo(qChars,candidateChars)?(alias?7:6):Infinity;
      });
      const rank=Math.min(...ranks);
      return Number.isFinite(rank)?[{node,rank}]:[];
    }).sort((a,b)=>a.rank-b.rank||Number(a.node.node_tier==='contextual_phrase')-Number(b.node.node_tier==='contextual_phrase')||a.node.id.localeCompare(b.node.id)).map(x=>x.node);
  };
}
