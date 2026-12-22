// Independent dossier / fly-path UI copy; never applied to source quotations.
const words={
 title:['ධර්ම කරුණු විමසුම: {name}','ධම්ම විචයො: {name}','Concept dossier: {name}'],
 causes:['හේතු, ප්‍රත්‍ය හා මඟ පාදන කරුණු','හෙතූ, පච්චයා, මග්ගා','Conditions and ways toward'],
 causesDescription:['තෝරාගත් කරුණ දෙසට යොමු වූ හේතු, ප්‍රත්‍ය හෝ මඟ පාදන සබඳතා පමණි.','ඉමං ධම්මං පති හෙතූ පච්චයා මග්ගා ච; සම්බන්ධත්ථො න පරිවත්තති.','Incoming causes, conditions or leads-to links; the recorded predicate is retained.'],
 outcomesDescription:['තෝරාගත් කරුණෙන් පිටතට යොමු වූ හේතු, ප්‍රත්‍ය හෝ මඟ පාදන සබඳතා පමණි.','ඉමස්මා ධම්මා නිබ්බත්තා හෙතුපච්චයමග්ගසම්බන්ධා.','Outgoing causes, conditions or leads-to links only.'],
 restraintsDescription:['තෝරාගත් කරුණ දෙසට යොමු වූ සංවර හෝ දුරු කිරීමේ සබඳතා පමණි.','ඉමං ධම්මං පති සංවරපහානසම්බන්ධා.','Incoming verified restraint or quelling links only.'],
 outcomes:['මෙම කරුණෙන් ඇති වන ප්‍රතිඵල','විපාකා','Consequences'],
 restraints:['මෙම කරුණ සංවර හෝ දුරු කරන කරුණු','සංවරො පහානඤ්ච','What restrains or quells this concept'],
 compareEmpty:['තහවුරු කළ පාඨ සඳහන්වීම් මෙම සූචියෙහි නැත.','ඉමිස්සං සූචියං පමාණපාඨා නත්ථි.','No indexed attestations for this concept.'],
 paper:['පුස්කොළ කියවීම','පත්තපඨනං','Parchment reading'],
 night:['අඳුරු කියවීම','රත්තිපඨනං','Night reading'],
 fly:['සූත්‍ර මඟ ඔස්සේ යන්න','සුත්ත මග්ගො','Fly Path'],
 flyDescription:['තහවුරු කළ සබඳතාවෙන් සබඳතාවට යන්න. කියවීමේ අනුපිළිවෙළ අලුත් හේතුඵල සබඳතාවක් නොවේ.','පමාණිතසම්බන්ධෙන අනුපුබ්බං ගච්ඡථ. පඨනානුක්කමො න නවහෙතුපරම්පරා.','Visit one verified relationship at a time. A guided reading sequence does not imply additional causal links.'],
 unavailable:['සම්පූර්ණයෙන් තහවුරු කළ දිශානුගත මඟක් මෙහි නැත.','සම්පුණ්ණො අනුලොමපමාණමග්ගො නත්ථි.','No complete verified forward semantic route is available.'],
 missingSteps:['තහවුරු නොවූ හෝ නොපූරණය වූ පියවර {count} ක් තවම පෙන්විය නොහැක.','{count} පදානි න තාව ලබ්භන්ති.','{count} steps are unavailable or not yet loaded.'],
 progress:['පියවර {total} න් {current}','පදං {current}/{total}','Stop {current} of {total}'],
 start:['මඟ පටන් ගන්න','ආරභති','Start path'],
 play:['මඟ ඉදිරියට ගෙන යන්න','පවත්ති','Play'],
 pause:['නවත්වන්න','නිවාරෙථ','Pause'],
 previous:['පෙර පියවර','පුරිමං','Previous'],
 next:['ඊළඟ පියවර','පරං','Next'],
 close:['මඟ වසන්න','මග්ගං සංවරථ','Close fly path'],
 motion:['චලනය අඩු කිරීම සක්‍රියයි. පියවර අතින් තෝරන්න.','චලනං පරිත්තං. හත්ථෙන පදානි චිනථ.','Reduced motion is enabled. Advance manually.'],
};
export function dossierText(lang,key,vars={}){
 const index=lang==='en'?2:['pali','pi'].includes(lang)?1:0;
 return (words[key]?.[index]??key).replace(/\{(\w+)\}/g,(s,k)=>Object.hasOwn(vars,k)?String(vars[k]):s);
}
