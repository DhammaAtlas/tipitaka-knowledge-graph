"""Reviewed lexical entries for the 84-headword ontology.
A match records lexical attestation, not co-reference or doctrinal identity.
Forms are exact normalized whole tokens, including selected inflections and
unambiguous attested compounds. Pāli and Sinhala must match independently.
"""
from lexicon import tokens

NEW_LABELS = {'rupa': ('රූප', 'රූපය', 'Form (rūpa)'), 'sanna': ('සඤ්ඤා', 'සංඥාව', 'Perception / recognition'), 'upekkha': ('උපෙක්ඛා', 'උපේක්ෂාව', 'Equanimity'), 'kamacchanda': ('කාමච්ඡන්ද', 'කාමච්ඡන්දය', 'Sensual desire (hindrance)')}

NEW_LABELS.update({
    'sloth_torpor': ('ථීනමිද්ධ','ථීනමිද්ධය','Sloth and torpor'),
    'restlessness_remorse': ('උද්ධච්චකුක්කුච්ච','උද්ධච්චකුක්කුච්චය','Restlessness and remorse'),
    'right_view': ('සම්මාදිට්ඨි','සම්මා දිට්ඨිය','Right view'),
    'wrong_view': ('මිච්ඡාදිට්ඨි','මිථ්‍යා දෘෂ්ටිය','Wrong view'),
    'right_intention': ('සම්මාසඞ්කප්ප','සම්මා සංකප්පය','Right intention'),
    'awakening_factors': ('සත්ත බොජ්ඣඞ්ගා','සත් බොජ්ඣංග','Seven factors of awakening'),
    'noble_truths': ('චත්තාරි අරියසච්චානි','චතුරාර්ය සත්‍යය','Four Noble Truths'),
    'eightfold_path': ('අරියො අට්ඨඞ්ගිකො මග්ගො','ආර්ය අෂ්ටාංගික මාර්ගය','Noble Eightfold Path'),
    'fetters': ('සංයොජන','සංයෝජන','Fetters'),
})

# Stable prior phrase IDs are promoted in packs/ontology_tiers.json.
# These forms were independently checked against the pinned paired receipts.
_RAW_FORMS = {
    'rupa': ('රූප රූපං රූපෙ රූපා රූපෙන රූපෙහි රූපෙසු රූපානි රූපඤ්ච රූපානමෙතං රූපානඤ්ච',
        'රූප රූපය රූපයෝ රූපයෙහි රූපයෙන් රූපයත් රූපයන් රූපයන්ගේ'),
    'sanna': ('සඤ්ඤා සඤ්ඤං සඤ්ඤාය සඤ්ඤඤ්ච සඤ්ඤිනො',
        'සංඥා සංඥාව සංඥාවක් සංඥාවන් සංඥාවකුදු සංඥාවත් සංඥාවෝ'),
    'consciousness': ('විඤ්ඤාණ විඤ්ඤාණං විඤ්ඤාණස්ස විඤ්ඤාණානං විඤ්ඤාණපච්චයා විඤ්ඤාණපච්චයාති විඤ්ඤාණනිරොධො විඤ්ඤාණනිරොධා විඤ්ඤාණුපසමා විඤ්ඤාණට්ඨිතියො',
        'විඥානය විඥානයාගේ විඥානයන්ගේ විඤ්ඤාණය විඥාන විඥානප්\u200dරත්\u200dයයයෙන් විඥානප්\u200dරත්\u200dයයෙන් විඥානනිරෝධය විඥානනිරෝධයෙන් විඥානස්ථිතීන්'),
    'name_form': ('නාමරූප නාමරූපං නාමරූපස්මිං නාමරූපෙ නාමරූපඤ්ච නාමරූපපච්චයා නාමරූපනිරොධො නාමරූපනිරොධා',
        'නාමරූප නාමරූපය නාමරූපයෙහි නාමරූපප්\u200dරත්\u200dයයයෙන් නාමරූපනිරෝධය නාමරූපනිරෝධයෙන් නාමරූපයයන්'),
    'sense_bases': ('සළායතන සළායතනං සළායතනපච්චයා සළායතනනිරොධො සළායතනනිරොධා',
        'ෂඩායතන ෂඩායතනප්\u200dරත්\u200dයයයෙන් ෂඩායතනනිරෝධයෙන් ෂඩායතනනිරෝධය'),
    'clinging': ('උපාදාන උපාදානං උපාදානස්ස උපාදානානං උපාදානපච්චයා උපාදානපච්චයාති උපාදානනිරොධො උපාදානනිරොධා උපාදානඛයෙ උපාදානක්ඛයා උපාදානප්පමොචනො උපාදානක්ඛයාරාමං',
        'උපාදානය උපාදාන උපාදානයා උපාදානයන්ගේ උපාදානයන්ගෙන් උපාදානප්\u200dරත්\u200dයයයෙන් උපාදානනිරෝධය උපාදානනිරෝධයෙන් උපාදානක්ෂය උපාදානක්ෂයයෙහි'),
    'energy': ('විරිය විරියං විරියවා විරියෙන වීරියෙන විරියවාති විරියමාරභතො වීරියාරම්භකථා විරියපරක්කමං විරියධුරනිග්ගහිතො විරියසාතච්චසම්පන්නො විරියම්හි විරියපාරමිතං විරියෙහු විරියමුත්තමං විරියබලූපපන්නො',
        'වීර්ය්යය වීර්ය්ය වීර්ය්යයෙන් වීර්ය්යවත් වීර්ය්යාරම්භකථා වීර්ය්යපරාක්\u200dරමය වීර්ය්යපාරමිතාව වීර්ය්යාරම්භය වීර්ය්යධුරයෙන් වීර්ය්යයත් වීර්ය්යයක් වීර්ය්යයෙනුදු'),
    'upekkha': ('උපෙක්ඛා උපෙක්ඛං උපෙක්ඛකො උපෙක්ඛාපාරමිං උපෙක්ඛාසෙතදන්තවා',
        'උපේක්ෂා උපේක්ෂාව උපේක්ෂාපාරමිතාව උපේක්ෂාපාරමිතාවට'),
    'kamacchanda': ('කාමච්ඡන්ද කාමච්ඡන්දො කාමච්ඡන්දානං කාමච්ඡන්දඤ්ච',
        'කාමච්ඡන්දය කාමච්ඡන්දයන්ගේ කාමච්ඡන්ද'),
    'ill_will': ('ව්යාපාද බ්යාපාද ව්යාපාදො බ්යාපාදො බ්යාපාදස්ස ව්යාපාදං බ්යාපාදවිතක්කො බ්යාපාදවිතක්කෙන ව්යාපාදවිතක්කො',
        'ව්යාපාදය ව්යාපාදවිතර්කයෙක් ව්යාපාදවිතර්ක ව්යාපාදප්\u200dරතිසංයුක්ත ව්යාපාදවිතර්කයක් ව්යාපාද'),
}
# Group designations and classical translations require the complete chosen
# phrase, never one component such as "four", "path", or "view".
_RAW_PHRASES = {
 'doubt': (('විචිකිච්ඡා','විචිකිච්ඡං','විචිකිච්ඡානං','තිණ්ණවිචිකිච්ඡො','විචිකිච්ඡිතං','විචිකිච්ඡිතඤ්ච','කඞ්ඛා','කඞ්ඛං'),('විචිකිච්ඡාව','විචිකිච්ඡා','විචිකිච්ඡාවක්','විචිකිච්ඡාවට','සැකය','සැක','සැකයෙක්','සැකයෙන්')),
 'sloth_torpor': (('ථිනමිද්ධං','ථීනමිද්ධං','ථිනමිද්ධාභිභූතෙන','ථීනමිද්ධාභිභූ','ථීනමිද්ධබහුලො','ථිනමිද්ධමපත්ථටෙ'),('ථීනමිද්ධය','ථීනමිද්ධ','ථිනමිද්ධය','ථීන මිද්ධය','තැනමිදු','තැනමිදුයෙන්')),
 'restlessness_remorse': (('උද්ධච්චකුක්කුච්චං',),('උද්ධච්චකුක්කුච්චය','නොසංසුන් බව හා කුකුස් බව')),
 'right_view': (('සම්මාදිට්ඨිකා','සම්මාදිට්ඨිකම්මසමාදානා','සම්මාදිට්ඨිසමාදානා'),('සම්යග්දෘෂ්ටිකවූ','සම්යග්දෘෂ්ටි','අවිපරීත වු ලබ්ධිය')),
 'wrong_view': (('මිච්ඡාදිට්ඨිකා','මිච්ඡාදිට්ඨිකම්මසමාදානා','මිච්ඡාදිට්ඨිසමාදානා','මිච්ඡාදිට්ඨි','මිච්ඡාදිට්ඨිං','මිච්ඡාදිට්ඨිගතෙන'),('මිත්ථ්යාදෘෂ්ටික','මිත්ථ්යාදෘෂ්ටි','විපරීත ලබ්ධිය')),
 'right_intention': (('සම්මාසඞ්කප්පගොචරා','සම්මාසඞ්කප්පගොචරො'),('සම්යක්සඞ්කල්පනා','නොවැරැදි අදහස්')),
 'awakening_factors': (('සත්තබොජ්ඣඞ්ගා','සත්තබොජ්ඣඞ්ගෙ','සත්ත බොජ්ඣඞ්ගා','සත්ත බොජ්ඣඞ්ගෙ'),('සත් බොඳඟහු','බෝධ්යඞ්ග සත','සප්තබෝධ්යඞ්ගයන්','සප්තබෝධ්යඞ්ග')),
 'noble_truths': (('චත්තාරි අරියසච්චානි','චතුන්නං අරියසච්චාන'),('සතර ආර්ය සත්යයන්','සතර ආර්ය සත්යයෝ','සිව්සස්දහම්','සිවුසස් දහම්')),
 'eightfold_path': (('අරියො අට්ඨඞ්ගිකො මග්ගො','අට්ඨඞ්ගිකො මග්ගො','අට්ඨඞ්ගිකං මග්ගං'),('අරීඅටඟි මඟ','ආර්ය අෂ්ටාඞ්ගික මාර්ගය','අෂ්ටාඞ්ගිකමාර්ගය','අරිඅටඟිමඟ')),
 'fetters': (('සංයොජනං','සංයොජනානං','සංයොජනානි','සංයොජනා','සංයොජනො','සඤ්ඤොජනං','සඤ්ඤොජනානි','සබ්බසංයොජනං','සබ්බසංයොජනක්ඛයො','සබ්බසඤ්ඤොජනක්ඛයො','ඛීණසංයොජනා','තණ්හාසඤ්ඤොජනං','තණ්හාසඤ්ඤොජනෙන','සංයොජනක්ඛයා','සංයොජනක්ඛයො'),('සංයෝජන','සංයෝජනයන්','සංයෝජනයන්ගේ','සංයෝජනයෝ','සංයෝජනක්ෂය','සර්වසංයෝජනක්ෂය','තෘෂ්ණාසංයෝජනය','සංයෝජනයෙහි','සංයෝජනයන්ගෙන්','සංයෝජනයට')),
}
PHRASE_FORMS={k:tuple(tuple(tuple(tokens(x)) for x in forms) for forms in pair) for k,pair in _RAW_PHRASES.items()}
def phrase_match(value, variants):
    words=tuple(tokens(value))
    if set(words).intersection(p[0] for p in variants if len(p)==1): return True
    return any(words[i:i+len(phrase)]==phrase for phrase in variants if len(phrase)>1 for i in range(len(words)-len(phrase)+1))

EXACT_FORMS={key:tuple(tuple(dict.fromkeys(tokens(variants))) for variants in pair)
             for key,pair in _RAW_FORMS.items()}
EXACT_FORMS.update({k:tuple(tuple(dict.fromkeys(t for phrase in forms for t in phrase)) for forms in pair) for k,pair in PHRASE_FORMS.items()})

# Saññā in this Jātaka stanza means the agreed signal rather than perception
# or recognition as a mental faculty. Preserve the lexical candidate for review.
SENSE_OVERLAP={('jat2.61#s277','sanna'):'reviewed_lexical_sense_overlap'}
