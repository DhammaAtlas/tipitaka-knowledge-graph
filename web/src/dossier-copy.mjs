// Independent dossier / fly-path UI copy; never applied to source quotations.
const words={
 title:['ධර්ම කරුණු විමසුම: {name}','ධම්ම විචයො: {name}','Concept dossier: {name}'],
 causes:['හේතු, ප්‍රත්‍ය හා මඟ පාදන කරුණු','හෙතූ, පච්චයා, මග්ගා','Conditions and ways toward'],
 causesDescription:['තෝරාගත් කරුණ දෙසට යොමු වූ හේතු, ප්‍රත්‍ය හෝ මඟ පාදන සබඳතා පමණි.','තෝරාගත් කරුණ දෙසට යොමු වූ හේතු, ප්‍රත්‍ය හෝ මඟ පාදන සබඳතා පමණි.','Incoming causes, conditions or leads-to links; the recorded predicate is retained.'],
 outcomesDescription:['තෝරාගත් කරුණෙන් පිටතට යොමු වූ හේතු, ප්‍රත්‍ය හෝ මඟ පාදන සබඳතා පමණි.','තෝරාගත් කරුණෙන් පිටතට යොමු වූ හේතු, ප්‍රත්‍ය හෝ මඟ පාදන සබඳතා පමණි.','Outgoing causes, conditions or leads-to links only.'],
 restraintsDescription:['තෝරාගත් කරුණ දෙසට යොමු වූ සංවර හෝ දුරු කිරීමේ සබඳතා පමණි.','තෝරාගත් කරුණ දෙසට යොමු වූ සංවර හෝ දුරු කිරීමේ සබඳතා පමණි.','Incoming verified restraint or quelling links only.'],
 outcomes:['මෙම කරුණෙන් ඇති වන ප්‍රතිඵල','විපාකා','Consequences'],
 restraints:['මෙම කරුණ සංවර හෝ දුරු කරන කරුණු','සංවරො පහානඤ්ච','What restrains or quells this concept'],
 compareEmpty:['තහවුරු කළ පාඨ සඳහන්වීම් මෙම සූචියෙහි නැත.','තහවුරු කළ පාඨ සඳහන්වීම් මෙම සූචියෙහි නැත.','No indexed attestations for this concept.'],
 paper:['පුස්කොළ කියවීම','පුස්කොළ කියවීම','Parchment reading'],
 night:['අඳුරු කියවීම','අඳුරු කියවීම','Night reading'],
 fly:['සූත්‍ර මඟ ඔස්සේ යන්න','සුත්ත මග්ගො','Fly Path'],
 flyDescription:['තහවුරු කළ සබඳතාවෙන් සබඳතාවට යන්න. කියවීමේ අනුපිළිවෙළ අලුත් හේතුඵල සබඳතාවක් නොවේ.','තහවුරු කළ සබඳතාවෙන් සබඳතාවට යන්න. කියවීමේ අනුපිළිවෙළ අලුත් හේතුඵල සබඳතාවක් නොවේ.','Visit one verified relationship at a time. A guided reading sequence does not imply additional causal links.'],
 unavailable:['සම්පූර්ණයෙන් තහවුරු කළ දිශානුගත මඟක් මෙහි නැත.','සම්පූර්ණයෙන් තහවුරු කළ දිශානුගත මඟක් මෙහි නැත.','No complete verified forward semantic route is available.'],
 missingSteps:['තහවුරු නොවූ හෝ නොපූරණය වූ පියවර {count} ක් තවම පෙන්විය නොහැක.','තහවුරු නොවූ හෝ නොපූරණය වූ පියවර {count} ක් තවම පෙන්විය නොහැක.','{count} steps are unavailable or not yet loaded.'],
 progress:['පියවර {total} න් {current}','පියවර {total} න් {current}','Stop {current} of {total}'],
 start:['මඟ පටන් ගන්න','ආරභති','Start path'],
 play:['මඟ ඉදිරියට ගෙන යන්න','පවත්ති','Play'],
 pause:['නවත්වන්න','නවත්වන්න','Pause'],
 previous:['පෙර පියවර','පුරිමං','Previous'],
 next:['ඊළඟ පියවර','පරං','Next'],
 close:['මඟ වසන්න','මඟ වසන්න','Close fly path'],
 motion:['චලනය අඩු කිරීම සක්‍රියයි. පියවර අතින් තෝරන්න.','චලනය අඩු කිරීම සක්‍රියයි. පියවර අතින් තෝරන්න.','Reduced motion is enabled. Advance manually.'],
};
export function dossierText(lang,key,vars={}){
 const index=lang==='en'?2:['pali','pi'].includes(lang)?1:0;
 return (words[key]?.[index]??key).replace(/\{(\w+)\}/g,(s,k)=>Object.hasOwn(vars,k)?String(vars[k]):s);
}
