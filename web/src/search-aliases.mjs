import {key} from './logic.mjs';
const compact=x=>key(x).replace(/[\s_-]+/g,'');
const romanAliases=Object.freeze({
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
  dependent_origination:["paṭiccasamuppāda", "paticcasamuppada"],

  parental_care:["matapitupāricariyā","mātāpitu pāricariyā","matapituparicariya"],parental_neglect:["mātāpitu aparicariyā","matapituaparicariya"],
  nibbana:['nirvana'],dosa:['dvesa','dvesha','patigha'],panna:['prajna','prajna wisdom'],
  samadhi:['samadhi'],tanha:['trsna','trishna'],kamma:['karma'],dukkha:['duhkha'],
  sati:['smrti'], sankhara:['samskara'], name_form:['namarupa','nama rupa'],
  sense_bases:['salayatana','sadayatana'],
  consciousness:['vinnana'],clinging:['upadana'],energy:['viriya','vīriya'],
  rupa:['rupa'],sanna:['sanna'],upekkha:['upekkha'],kamacchanda:['kamacchanda'],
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

  ill_will:['vyapada','byapada','ව්‍යාපාද','බ්‍යාපාද'],
});
export const searchKeys=node=>[node.id,node.name_en,node.name_pali,node.name_sinhala,...(Array.isArray(node.aliases)?node.aliases:[]),...(romanAliases[node.id]??[])].flatMap(value=>[key(value),compact(value)]);
export const searchTerms=query=>[key(query),compact(query)].filter(Boolean);
export const searchJourney=(query,journeys)=>{
 const q=compact(query);
 if(!q)return null;
 const configured=journeys.find(j=>[j.id,j.title,...(Array.isArray(j.aliases)?j.aliases:[])].some(alias=>compact(alias)===q));
 return configured??((q==='paticcasamuppada'||q==='pratityasamutpada')?journeys.find(j=>j.id==='dependent-origination')??null:null);
};
