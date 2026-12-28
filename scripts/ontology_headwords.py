"""Reviewed lexical entries for the 131-headword ontology.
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

# Third expansion: explicit bilingual terms, not inference from group lists.
NEW_LABELS.update({'karuna': ('කරුණා', 'කරුණාව', 'Compassion'), 'mudita': ('මුදිතා', 'මුදිතාව', 'Appreciative joy (muditā)'), 'hiri': ('හිරි', 'හිරිය', 'Moral shame (hiri)'), 'ottappa': ('ඔත්තප්ප', 'ඔත්තප්පය', 'Moral caution (ottappa)'), 'piti': ('පීති', 'ප්\u200dරීතිය', 'Joy (pīti)'), 'passaddhi': ('පස්සද්ධි', 'සංහිඳීම', 'Tranquillity (passaddhi)'), 'clear_comprehension': ('සම්පජඤ්ඤ', 'සම්පජඤ්ඤය', 'Clear comprehension'), 'asava': ('ආසව', 'ආස්\u200dරව', 'Taints (āsava)'), 'vimutti': ('විමුත්ති', 'විමුක්තිය', 'Liberation (vimutti)'), 'right_speech': ('සම්මාවාචා', 'සම්මා වාචාව', 'Right speech')})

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
# Restrict technical joy to the explicitly named appreciative joy, not the
# monk Mudita or adjectival gladness. For moral caution use the complete
# Sinhala moral-context phrase rather than generic fear (භය).
_RAW_PHRASES.update({
 'karuna': (('කරුණං','කරුණා','කරුණාපි','කරුණාය'),('කරුණාව','කරුණාවක්','කරුණාවෙන්')),
 'mudita': (('මුදිතඤ්ච',),('මුදිතාව',)),
 'patience': (('ඛන්ති','ඛන්තිං','ඛන්තිඤ්චාපි','ඛන්තිපාරමිං','ඛන්තිපාරමිතං','ඛන්තිබලං','ඛන්තිබලො','ඛන්තිමා','ඛන්තියා','ඛන්තිවාදානං','ඛන්තිසච්චමධිට්ඨානං'),('ඉවසනසුලු','ඉවසන්නේ','ඉවසන්නේයැ','ඉවසනුවහු','ඉවසා','ඉවසීම','ඉවසීම්','ඉවසීමෙන්','ඉවසීමේ','ක්ෂාන්ති','ක්ෂාන්තිපාරමිතාව','ක්ෂාන්තිපාරමිතාවට','ක්ෂාන්තිබලය','ක්ෂාන්තිය','ක්ෂාන්තියෙන්','ක්ෂාන්තිවාදීන්ගේ')),
 'hiri': (('හිරි','හිරිං','හිරිඔත්තප්පං','හිරිඔත්තප්පසම්පන්නා','හිරිමා','හිරියා','හිරිසම්පන්නං','හිරිසීලෙන'),('ලජ්ජා','ලජ්ජායෙන්','ලජ්ජාව','හිරි','හිරිඔතප්','හිරිය','හිරියට','හිරියෙන්')),
 'ottappa': (('ඔත්තප්පඤ්ච','ඔත්තප්පී','ඔත්තප්පං','හිරිඔත්තප්පං','හිරිඔත්තප්පසම්පන්නා'),('ලජ්ජාව ද බිය ද','ලජ්ජා භය දෙක','හිරිඔතප් දෙක','පවට බිය ඇති','පවෙහි බිය ඇති','ඔත්තප්පය')),
 'piti': (('පීති','පීතිං','පීතිකරං','පීතිඤ්චි','පීතිපාමොජ්ජජනනං','පීතිභක්ඛා','පීතිමනා','පීතිමනො','පීතිමුඛෙන','පීතියා','පීතියාති','පීතිසුඛෙන','පීතිසොමනස්සජාතං','පීතිසොමනස්සජාතා','පීතිසොමනස්සජාතො'),('ප්රීති','ප්රීතිකර','ප්රීතිප්රමෝදය','ප්රීතිය','ප්රීතියට','ප්රීතියෙන්','ප්රීතිසිත්','ප්රීතිසුඛයෙන්','ප්රීතිසොම්නස්')),
 'passaddhi': (('පස්සද්ධි','පස්සද්ධියා','පස්සද්ධො'),('සංහිඳීම','සංසිඳුනේ','සන්හිඳුනේ')),
 'clear_comprehension': (('සම්පජඤ්ඤං','සම්පජානස්ස','සම්පජානානං','සම්පජානො'),('සම්පජඤ්ඤයෙන්','සම්යක්ප්රඥා','සම්යක්ප්රඥාවත්','සම්පජානකාරී')),
 'asava': (('ආසවක්ඛය','ආසවක්ඛයං','ආසවක්ඛයා','ආසවක්ඛයෙ','ආසවක්ඛයො','ආසවා','ආසවාති','ආසවානං','ආසවානඤ්ච','ආසවාරිගණක්ඛයා','ආසවාස්ස','ආසවෙ','ආසවෙහි','ආසවො'),('ආශ්රව','ආශ්රවයන්','ආශ්රවයෝ','ආස්රව','ආස්රවක්ෂය','ආස්රවක්ෂයට','ආස්රවක්ෂයයට','ආස්රවක්ෂයයෙන්','ආස්රවක්ෂයෙහි','ආස්රවයන්','ආස්රවයන්ගෙන්','ආස්රවයන්ගේ','ආස්රවයෝ','ආස්රවරහිත')),
 'vimutti': (('විමුත්තිං','විමුත්තිකථා','විමුත්තික්ඛන්ධො','විමුත්තිකුසුමසඤ්ඡන්නො','විමුත්තිඤාණදස්සනකථා','විමුත්තිඤාණදස්සනක්ඛන්ධො','විමුත්තිඤාණදස්සනසම්පන්නා','විමුත්තිඤාණමුත්තමං','විමුත්තියා','විමුත්තිරසො','විමුත්තිසම්පන්නා','විමුත්තිසාරා','විමුත්තිසාරානං','විමුත්තිසුඛෙන'),('විමුක්තයනට','විමුක්ති','විමුක්තිකථා','විමුක්තිඥානදර්ශන','විමුක්තිඥානදර්ශනකථා','විමුක්තිඥානදර්ශනස්කන්ධය','විමුක්තිඥානය','විමුක්තිය','විමුක්තියට','විමුක්තියෙන්','විමුක්තිරස','විමුක්තිසඞ්ඛ්යාත','විමුක්තිස්කන්ධය')),
 'right_speech': (('සම්මාවාචං',),('යහපත් වචන',)),
})
# Fourth expansion: exact paired terms only. Compound or glossary-only matches
# are excluded unless independently attested in both source languages.
NEW_LABELS.update({'identity_view': ('සක්කායදිට්ඨි', 'සත්කාය දෘෂ්ටිය', 'Identity view'), 'attachment_to_rites': ('සීලබ්බතපරාමාස', 'ශීලව්\u200dරත පරාමර්ශය', 'Clinging to rites and observances'), 'conceit': ('මාන', 'මානය', 'Conceit'), 'sensual_lust': ('කාමරාග', 'කාමරාගය', 'Sensual lust'), 'restlessness': ('උද්ධච්ච', 'ඖද්ධත්\u200dයය', 'Restlessness'), 'mindfulness_foundations': ('සතිපට්ඨාන', 'සතිපට්ඨාන', 'Foundations of mindfulness'), 'bases_of_spiritual_power': ('ඉද්ධිපාද', 'ඍද්ධිපාද', 'Bases of spiritual power'), 'emptiness': ('සුඤ්ඤතා', 'ශූන්\u200dයතාව', 'Emptiness'), 'signlessness': ('අනිමිත්ත', 'අනිමිත්තය', 'Signlessness'), 'right_endeavour': ('සම්මප්පධාන', 'සම්\u200dයක් ප්\u200dරධාන', 'Right endeavours')})
_RAW_PHRASES.update({'identity_view': (('සක්කායදිට්ඨි', 'සක්කායදිට්ඨිමෙව'), ('සත්කාය දෘෂ්ටි', 'සත්කායදෘෂ්ටිය')), 'attachment_to_rites': (('සීලබ්බතපරාමාසං',), ('ශීලව්රතපරාමර්ශය',)), 'i_am_conceit': (('අස්මිමානස්ස', 'අස්මිමානසමුග්ඝාතාය', 'අස්මිමානසමුග්ඝාතං', 'අස්මිමානො'), ('අස්මිමානයාගේ', 'අස්මිමානය')), 'conceit': (('මානො', 'මානං', 'මානෙන', 'මාන', 'මානා'), ('මාන', 'මානය', 'මානයෙක්', 'මානයෙකින්', 'මානයෙන්', 'මානයත්')), 'sensual_lust': (('කාමරාගං', 'කාමරාගප්පහානාය', 'කාමරාගෙන', 'කාමරාගො', 'කාමරාගෙනවස්සුතා'), ('කාමරාගය', 'කාමරාගයන්', 'කාමරාගයෙන්', 'කාමරාග')), 'restlessness': (('උද්ධච්චං', 'උද්ධච්චමෙඝථනිතං', 'උද්ධච්චඤ්ච'), ('උද්ධච්ච', 'ඖද්ධත්ය', 'ඖද්ධත්යය')), 'mindfulness_of_breath': (('ආනාපානස්සති', 'ආනාපානසති', 'ආනාපානසතියා', 'ආනාපානසතී'), ('ආනාපාන ස්මෘතිය', 'ආනාපානසතිය')), 'mindfulness_foundations': (('සතිපට්ඨානානි', 'සතිපට්ඨානගොචරො', 'සතිපට්ඨානෙ', 'සතිපට්ඨානපාසාදං', 'සතිපට්ඨානගීවො', 'සතිපට්ඨානවරුත්තමං'), ('සීවටන්හු', 'සීවටන්', 'සතරසීවටන්', 'සතිපට්ඨාන')), 'bases_of_spiritual_power': (('ඉද්ධිපාදා', 'ඉද්ධිපාදානි'), ('සතර ඉදුපා', 'ඍද්ධිපාදයෝ', 'ඍද්ධිපාදයන්')), 'emptiness': (('සුඤ්ඤතො', 'සුඤ්ඤතා', 'සුඤ්ඤතස්සානිමිත්තස්ස'), ('සුඤ්ඤත', 'ශූන්ය හෙයින්', 'ශුන්යත', 'ශූන්යතසමාපත්තිය')), 'signlessness': (('අනිමිත්තො', 'අනිමිත්තඤ්ච', 'සුඤ්ඤතස්සානිමිත්තස්ස'), ('අනිමිත්ත', 'අනිමිත්තභාවනාව', 'අනිමිත්තසමාපත්තිය')), 'right_endeavour': (('සම්මප්පධානානි', 'සම්මප්පධානසම්පන්නො'), ('සම්යක් ප්රධාන', 'සම්යක් ප්රධන්'))})

# Fifth expansion: exact independently paired doctrinal headwords.
NEW_LABELS.update({'five_aggregates': ('පඤ්චක්ඛන්ධ', 'පඤ්චස්කන්ධ', 'Five aggregates'), 'renunciation': ('නෙක්ඛම්ම', 'නෛෂ්ක්\u200dරම්\u200dයය', 'Renunciation (nekkhamma)'), 'insight': ('විපස්සනා', 'විදර්ශනාව', 'Insight (vipassanā)'), 'calm_meditation': ('සමථ', 'සමථ භාවනාව', 'Calm meditation (samatha)'), 'disenchantment': ('නිබ්බිදා', 'නිර්වේදය', 'Disenchantment (nibbidā)'), 'dispassion': ('විරාග', 'විරාගය', 'Dispassion (virāga)'), 'latent_tendencies': ('අනුසය', 'අනුශය', 'Latent tendencies (anusaya)'), 'analytical_knowledges': ('පටිසම්භිදා', 'පටිසම්භිදා', 'Analytical knowledges (paṭisambhidā)'), 'body_mindfulness': ('කායගතාසති', 'කායගතාසතිය', 'Mindfulness immersed in the body'), 'origin_suffering': ('දුක්ඛසමුදය', 'දුක්ඛ සමුදය', 'Origin of suffering'), 'cessation_suffering': ('දුක්ඛනිරොධ', 'දුක්ඛ නිරෝධය', 'Cessation of suffering')})
_RAW_PHRASES.update({'five_aggregates': (('පඤ්චක්ඛන්ධා', 'පඤ්චක්ඛන්ධෙ'), ('පඤ්චස්කන්ධයෝ', 'පඤ්චස්කන්ධයන්', 'පඤ්චස්කන්ධය')), 'renunciation': (('නෙක්ඛම්මූපසමෙ', 'නෙක්ඛම්මසුඛං', 'නෙක්ඛම්මෙ', 'නෙක්ඛම්මං', 'නෙක්ඛම්මවිතක්කො', 'නෙක්ඛම්මස්සෙතං', 'නෙක්ඛම්මරතං', 'නෙක්ඛම්මපාරමිං', 'නෙක්ඛම්මපාරමි', 'නෙක්ඛම්මාභිමුඛො', 'නෙක්ඛම්මාභිරතො'), ('නෙක්ඛම්ම', 'නෙක්ඛම්මයෙහි', 'නෙක්ඛම්මපටිසංයුක්ත', 'නෙක්ඛම්මයට', 'නෛෂ්ක්රම්යයක්ෂේම', 'නෛෂ්ක්රම්යය', 'නෛෂ්ක්රම්යයෙහි', 'නෛෂ්ක්රම්ය', 'නෛෂ්ක්රම්යපාරමිතාව', 'නෛෂ්ක්රම්යයාගේ', 'නෛෂ්ක්රම්යයට')), 'insight': (('විපස්සනාය', 'විපස්සනං'), ('විදර්ශනාවෙන්', 'විදර්ශනායෙහි')), 'calm_meditation': (('චෙතොසමථමනුයුත්තො', 'චෙතොසමථමනුයුත්තා', 'චෙතොසමථමනුයුත්තානං', 'චෙතොසමථමනුයුත්තං', 'සමථං'), ('චිත්තසමථයෙහි', 'සමථය', 'ශමථයෙහි')), 'disenchantment': (('නිබ්බිදා', 'නිබ්බිදාය', 'නිබ්බිදාබහුලො'), ('කළකිරීම', 'නිර්වේදය', 'නිබ්බිදාඤාණය', 'නිර්වේදඥානය', 'නිර්වේද')), 'dispassion': (('විරාගො', 'විරාගමත්තනො', 'විරාගතා', 'විරාගාය', 'විරාගෙ', 'විරාගං', 'විරාගනිරොධා', 'විරාගනිස්සිතං'), ('විරාගධර්මය', 'රාගවිගමනය', 'විරාගතාව', 'විරාගය', 'විරාගධර්මයෙහි', 'විරාග', 'අශේෂවිරාගනිරෝධයෙන්', 'විරාගනිඃශ්රිත')), 'latent_tendencies': (('අනුසයෙ', 'අනුසයජාලමොත්ථතො'), ('සප්තානුශය', 'සත්අනුශයන්', 'අනුසය', 'අනුශය')), 'analytical_knowledges': (('පටිසම්භිදා',), ('පටිසම්භිදාවන්', 'සිව්පිළිසැඹියා', 'ප්\u200dරතිසංවිද්ධර්\u200dම')), 'body_mindfulness': (('කායගතාසතිං',), ('කාගියාසී',)), 'origin_suffering': (('දුක්ඛසමුදයො',), ('දුක්ඛසමුදය', 'දුංඛසමුදය', 'දුඃඛසමුදයෙහි')), 'cessation_suffering': (('දුක්ඛනිරොධො',), ('දුක්ඛනිරෝධයැ', 'දුක්ඛනිරෝධ', 'දුඃඛනිරෝධය'))})

NEW_LABELS['dependent_origination']=('පටිච්චසමුප්පාද','ප්‍රතීත්‍යසමුත්පාදය','Dependent origination')
_RAW_PHRASES['dependent_origination']=(('පටිච්චසමුප්පාදං',),('ප්රතීත්යසමුත්පාදය','පිළිසසමුපාව'))

# Sixth expansion: reviewed exact doctrinal headwords.
NEW_LABELS.update({'five_faculties': ('පඤ්චින්ද්\u200dරියානි', 'පස් ඉඳුරු', 'Five spiritual faculties'), 'five_powers': ('පඤ්චබලානි', 'පස් බල', 'Five spiritual powers'), 'five_hindrances': ('පඤ්චනීවරණ', 'පංචනීවරණ', 'Five hindrances'), 'stream_entry': ('සොතාපත්ති', 'සෝවාන් වීම', 'Stream-entry'), 'once_returning': ('සකදාගාමි', 'සකෘදාගාමීත්වය', 'Once-returning'), 'good_friendship': ('කල්\u200dයාණමිත්තතා', 'කල්\u200dයාණ මිත්\u200dරත්වය', 'Good spiritual companionship'), 'training_precepts': ('සික්ඛාපද', 'ශික්ෂාපද', 'Training precepts'), 'higher_virtue': ('අධිසීල', 'අධිශීලය', 'Higher virtue'), 'higher_mind': ('අධිචිත්ත', 'අධිචිත්තය', 'Higher mind training')})
_RAW_PHRASES.update({'five_faculties': (('පඤ්චින්ද්රියානි',), ('පස් ඉඳුරෝ',)), 'five_powers': (('පඤ්චබලානි',), ('පස් බල',)), 'five_hindrances': (('පඤ්චනීවරණෙ', 'නීවරණෙ පහාය පඤ්ච'), ('පඤ්චනීවරණයන්', 'පඤ්චනීවරණයෙන්')), 'stream_entry': (('සොතාපත්තිඵලං', 'සොතාපන්නො', 'සොතාපත්තිඵලසච්ඡිකිරියාය', 'සොතාපන්නා'), ('සෝවාන් පලය', 'සෝවාන් ඵලය', 'සෝවාන්', 'සෝවාන්වූ', 'සෝවාන්වීමි')), 'once_returning': (('සකදාගාමි', 'සකදාගාමිඵලසච්ඡිකිරියාය', 'සකදාගාමිනියො', 'සකදාගාමිඵලෙ', 'සකදාගාමිනී'), ('සෙදැගැමි', 'සකෘදාගාමී ඵලයෙහි', 'සෙදගැමිනියක්')), 'non_returning': (('අනාගාමී', 'අනාගාමිඵලසච්ඡිකිරියාය', 'අනාගාමිනියො', 'අනාගාමිතාය', 'අනාගාමිතායා'), ('අනැඟැමි', 'අනැගැමි', 'අනාගාමිභාවය')), 'unconditioned': (('අසඞ්ඛතං', 'අසඞ්ඛත'), ('අසංස්කෘත', 'අසඞ්ඛත', 'අසඞ්ඛතධාතු')), 'miserliness': (('මච්ඡෙරං', 'මච්ඡෙරමලං', 'මච්ඡෙරමලඤ්ච', 'මච්ඡරියයුත්තා', 'මච්ඡරියෙන', 'මච්ඡෙරෙන', 'මච්ඡෙරා', 'වීතමච්ඡෙරො'), ('මසුරුබව', 'මසුරු මල', 'මසුරුමල', 'මසුරුමලද', 'මාත්සර්ය්යයෝත්', 'මාත්සර්ය්යය', 'මාත්සර්ය්ය', 'මසුරුකමින්', 'මසුරුකමත්', 'මසුරුකම')), 'good_friendship': (('කල්යාණමිත්තො', 'කල්යාණමිත්තස්සෙතං', 'කල්යාණමිත්තතා', 'කල්යාණමිත්තම්හි', 'කල්යාණමිත්තෙ'), ('කලණමිතුරන්', 'කලණ මිතුරන්', 'කල්යාණ මිත්රයන්', 'කල්යාණමිත්රයන්', 'කල්යාණමිත්රයන්ගේ', 'කලණමිතුරා', 'කල්යාණමිත්ර')), 'training_precepts': (('සික්ඛාපදෙසු', 'සික්ඛාපදං', 'වෙරමණීසික්ඛාපදං', 'සික්ඛාපදා', 'සික්ඛාපදෙ', 'අඛණ්ඩසික්ඛාපදා', 'සික්ඛාපදානං', 'පඤ්චසික්ඛාපදෙ'), ('සිකපදයන්හි', 'ශික්ෂාපදයන්හි', 'සිකපදයෙක්', 'ශික්ෂාපදයන්', 'සිකපදය', 'සිඛපද', 'සිකපද', 'සිකපදයන්ගේ', 'පස්සිකපද')), 'higher_virtue': (('අධිසීලෙ',), ('අධිශීලයෙහි', 'අධිශීලයෙන්')), 'higher_mind': (('අධිචිත්තෙ',), ('අධිචිත්තයෙහි',))})

# Seventh expansion: exact independently reviewed paired doctrinal headwords.
NEW_LABELS.update({'ahirika': ('අහිරික', 'පවට ලජ්ජා නැති බව', 'Moral shamelessness'), 'anottappa': ('අනොත්තප්ප', 'පවට බිය නැති බව', 'Moral recklessness'), 'unwholesome_roots': ('අකුසලමූල', 'අකුසල මූල', 'Unwholesome roots'), 'wholesome_roots': ('කුසලමූල', 'කුසල මූල', 'Wholesome roots'), 'generosity': ('චාග', 'ත්\u200dයාගය', 'Generosity and relinquishment'), 'determination': ('අධිට්ඨාන', 'අධිෂ්ඨානය', 'Determination'), 'gratitude': ('කතඤ්ඤුතා', 'කළගුණ දන්නා බව', 'Gratitude'), 'contentment': ('සන්තුට්ඨි', 'ලද දැයින් සතුටු වීම', 'Contentment'), 'patimokkha': ('පාතිමොක්ඛ', 'ප්\u200dරාතිමෝක්ෂය', 'Pātimokkha discipline'), 'immeasurables': ('අප්පමඤ්ඤා', 'අප්\u200dරමාණ්\u200dයය', 'Immeasurable states'), 'learnedness': ('බාහුසච්ච', 'බහුශ්\u200dරැතභාවය', 'Much learning'), 'uposatha_observance': ('උපොසථ', 'පෙහෙවස්', 'Uposatha observance')})
_RAW_PHRASES.update({'ahirika': (('අහිරිකං', 'අහිරික්කතාය', 'අහිරිකා', 'අහිරිකෙන', 'අහිරිකො'), ('අහිරික', 'අහිරිකයෝ', 'නිර්ලජ්ජ බැවින්', 'පවට ලජ්ජා නැත්තේ', 'පවෙහි හිරි ඔතප් නැති')), 'anottappa': (('අනොත්තප්පං', 'අනොත්තප්පී'), ('අනොත්තප්ප', 'පවෙහි බිය නැති')), 'unwholesome_roots': (('අකුසලමූලං', 'අකුසලමූලානි', 'අකුසලමූලානීති'), ('අකුශලමූලයෝ', 'අකුසල්මුලකි')), 'wholesome_roots': (('කුසලමූලෙන',), ('කුසලමූලයෙන්',)), 'generosity': (('චාගං', 'චාගමත්තා', 'චාගමථොපි', 'චාගවා', 'චාගස්ස', 'චාගා', 'චාගී', 'චාගො'), ('ත්යාගය', 'ත්යාගයට', 'ත්යාගයෙන්', 'ත්යාගයෙහි', 'ත්යාගවත්', 'ත්යාගශීලී', 'පරිත්යාග', 'පරිත්යාගශීලී')), 'determination': (('අධිට්ඨානපාරමිං', 'අධිට්ඨානපාරමීති', 'අධිට්ඨානෙ', 'අධිට්ඨානෙන'), ('අධිෂ්ඨානපාරමිතාව', 'අධිෂ්ඨානයෙන්', 'අධිෂ්ඨානයෙහි')), 'gratitude': (('කතඤ්ඤුතං', 'කතඤ්ඤුතා', 'කතඤ්ඤුනො'), ('කළ ගුණ දන්නා', 'කළ ගුණ සලකන', 'කළගුණ දන්නා බව', 'කළගුණ දන්නෝ', 'කෙළෙහි ගුණ දන්නා බව')), 'contentment': (('සන්තුට්ඨං', 'සන්තුට්ඨා', 'සන්තුට්ඨි', 'සන්තුට්ඨිකථා', 'සන්තුට්ඨො'), ('ලද දැයින් සතුටු වන බව', 'ලද දැයින් සතුටු වැ', 'ලද දැයින් සතුටු වීම', 'සන්තුෂ්ට වූ', 'සන්තුෂ්ට වූයේත්', 'සන්තුෂ්ට වූවාහු', 'සන්තුෂ්ට වූවෝ', 'සන්තුෂ්ටිකථා')), 'patimokkha': (('පාතිමොක්ඛං', 'පාතිමොක්ඛසංවරසංවුතා', 'පාතිමොක්ඛසංවරසංවුතානං', 'පාතිමොක්ඛසංවරසංවුතො', 'පාතිමොක්ඛස්මිං', 'පාතිමොක්ඛෙ'), ('ප්රාතිමෝක්ෂ සංවරයෙන්', 'ප්රාතිමෝක්ෂයෙහි', 'ප්රාතිමෝක්ෂසංවරයෙන්', 'ප්රාතිමෝක්ෂසංවරශීලයෙහිද', 'පාතිමොක්ඛයෙහි', 'පාතිමොක්ඛසංවරයෙන්', 'පාතිමොක්ඛසංවරසීලයෙන්', 'පාතිමොක්ඛසීලයෙන්', 'පාමොක්')), 'immeasurables': (('අප්පමඤ්ඤං', 'අප්පමඤ්ඤායො'), ('අප්රාමාණ්යය', 'අප්රාමාණ්යයන්')), 'learnedness': (('බාහුසච්චං', 'බාහුසච්චඤ්ච', 'බාහුසච්චෙන'), ('ඇසූ පිරූ තැන් ඇති බව', 'බහුශ්රැතභාව', 'බොහෝ ඇසූ පිරූ තැන් ඇති බව')), 'uposatha_observance': (('උපොසථං', 'උපොසථකම්මං', 'උපොසථඤ්ච', 'උපොසථම්හි', 'උපොසථෙ'), ('පෙහෙවස කෝපනය', 'පෙහෙවසක් හෝ විසූයෙහි', 'පෙහෙවස් ද විසුයේ', 'පෙහෙවස් රැකීමෙහි', 'පෙහෙවස් වසන්නෙමි', 'පෙහෙවස් වසවු', 'පෙහෙවස් විසී', 'පෙහෙවස් විසීමක්', 'පෙහෙවස් විසීමි', 'පෙහෙවස් වීසිමි', 'පෙහෙවස් වුසූහු', 'පෙහෙවස් වූසුමු', 'පෙහෙවස් සමාදන්', 'පෙහෙවස්හි', 'පොහෝ කරන්නෙමි', 'පොහෝ කරවු', 'පොහෝ නො කරන්නෙමි', 'පොහෝකමක්'))})

# Eighth expansion: bounded exact bilingual phrases; independent lexical senses.
NEW_LABELS.update({'wise_attention': ('යොනිසො මනසිකාර', 'යෝනිසෝ මනසිකාරය', 'Wise attention'), 'unwise_attention': ('අයොනිසො මනසිකාර', 'අයෝනිසෝ මනසිකාරය', 'Unwise attention'), 'mental_proliferation': ('පපඤ්ච', 'ප්\u200dරපංචය', 'Mental proliferation'), 'non_proliferation': ('නිප්පපඤ්ච', 'ප්\u200dරපංච රහිත බව', 'Freedom from proliferation'), 'spiritual_urgency': ('සංවෙග', 'සංවේගය', 'Spiritual urgency'), 'seclusion': ('විවෙක', 'විවේකය', 'Seclusion'), 'knowledge_vision': ('ඤාණදස්සන', 'ඥානදර්ශනය', 'Knowledge and vision'), 'brahmavihara': ('බ්\u200dරහ්මවිහාර', 'බ්\u200dරහ්මවිහාරය', 'Divine abidings'), 'ending_taints': ('ආසවක්ඛය', 'ආස්\u200dරවක්ෂය', 'Ending of taints'), 'sensual_craving': ('කාමතණ්හා', 'කාමතෘෂ්ණාව', 'Craving for sensual pleasures'), 'craving_for_becoming': ('භවතණ්හා', 'භවතෘෂ්ණාව', 'Craving for becoming'), 'craving_non_becoming': ('විභවතණ්හා', 'විභවතෘෂ්ණාව', 'Craving for non-becoming')})
_RAW_PHRASES.update({'wise_attention': (('යොනිසො මනසිකාරො', 'මනසිකාරො යොනිසො'), ('යෝනිසෝමනසිකාරය', 'යෝනිසෝමනසිකාර', 'යෝනිසෝ මනසිකාරය', 'නුවණින් මෙනෙහි කිරීම්')), 'unwise_attention': (('අයොනිසො මනසිකාරා',), ('අයෝනිසෝ මනසිකාරයෙන්', 'අනුපාය මනසිකාරය')), 'mental_proliferation': (('පපඤ්ච', 'පපඤ්චා', 'පපඤ්චං', 'පපඤ්චසමතික්කන්තෙ', 'පපඤ්චාභිරතා', 'පපඤ්චසඤ්ඤාසඞ්ඛාපහාණං', 'පපඤ්චසඤ්ඤාසඞ්ඛාපහානං', 'පපඤ්චනාමරූපං', 'පපඤ්චසඞ්ඛා', 'පපඤ්චසඞ්ඝාට', 'පපඤ්චමනුයුත්තො', 'පපඤ්චාභිරතො', 'සබ්බපපඤ්ච'), ('ප්රපංචයන්', 'ප්රපංචයෙහි', 'ප්රපඤ්චයන්', 'ප්රපඤ්චසංඥාවන්ගේ', 'ප්රපඤ්චයෝත්', 'ප්රපඤ්චය', 'ප්රපඤ්ච', 'තෘෂ්ණාදෘෂ්ටිප්රපඤ්චයාගේ', 'ප්රපඤ්චයෙහි')), 'non_proliferation': (('නිප්පපඤ්චා',), ('ප්රපංච රහිතයෝ',)), 'spiritual_urgency': (('සංවෙගං', 'සංවෙගො', 'සංවෙගමාපාදිං', 'ධම්මසංවෙගමාපාදිං', 'සංවෙගමලත්ථං', 'සංවෙගමනුබ්රූහයිං'), ('සංවේග', 'සංවේගය', 'සංවේගපත්', 'සංවේගයෙක්', 'සංවේගයට', 'ධර්මසංවේගයට', 'සංවේගයක්')), 'seclusion': (('විවෙකමනුබ්රූහයෙ', 'විවෙකෙ', 'පවිවෙකරසං', 'විවෙකො', 'පවිවෙකකථා', 'පවිවෙකං', 'පවිවෙකො', 'පවිවෙකාරාමො', 'පවිවෙකරතො', 'පවිවෙකාරාමං', 'පවිවෙකරතං', 'පවිවෙකාරාමා', 'පවිවෙකරතා', 'පවිවෙකාරාමානං', 'පවිවෙකරතානං', 'විවෙකදස්සී', 'විවෙකා', 'විවෙකං', 'විවෙකමනුබ්රූහයන්ති', 'විවෙකමනුබ්රූහය', 'විවෙකකාමස්ස', 'විවෙකපටිසඤ්ඤුතා', 'පවිවෙකියං', 'පවිවෙක', 'විවෙකමනුබ්රූහෙන්තා', 'විවෙකාය', 'විවෙකානං', 'විවෙකෙන', 'පවිවෙකගතෙ', 'විවෙකජං'), ('විවේකය', 'උපධිවිවේකයෙක්හි', 'කායචිත්තවිවේකයෙන්', 'ප්රවිවෙකකථා', 'කායවිවේකය', 'ප්රවිවේක', 'විවේකයෙහි', 'විවෙක', 'විවේක', 'උපධිවිවේකය', 'විවේකයෙන්', 'ත්රිවිධවිවේකයෙහි', 'විවේකසුව', 'ප්රවිවේකරසය', 'පවිවේකය', 'විවේකප්රතිසංයුක්ත', 'පවිවේකයෙහි', 'පවිවේකයෙන්', 'විවේකයට', 'විවේකයන්', 'විවේකරසය', 'චිත්තවිවේක', 'උපධිවිවෙක')), 'knowledge_vision': (('ඤාණදස්සනමත්තනො', 'ඤාණදස්සනපත්තියා'), ('ඥානදර්ශනය', 'ඥානදර්ශනයාගේ')), 'brahmavihara': (('බ්රහ්මවිහාරං',), ('බ්රහ්මවිහාරය',)), 'ending_taints': (('ආසවක්ඛයා', 'ආසවක්ඛයං', 'ආසවක්ඛය', 'ආසවක්ඛයො', 'ආසවක්ඛයෙ'), ('ආස්රවක්ෂය', 'ආස්රවක්ෂයට', 'ආස්රවක්ෂයයට', 'ආස්රවක්ෂයෙහි')), 'sensual_craving': (('කාමතණ්හා',), ('කාමතෘෂ්ණාය', 'කාම තෘෂ්ණාවෝ')), 'craving_for_becoming': (('භවතණ්හා', 'භවතණ්හාය', 'උච්ඡින්නභවතණ්හස්ස', 'භවතණ්හාපරික්ඛයා'), ('භවතෘෂ්ණාව', 'භවතෘෂ්ණා', 'භවතෘෂ්ණාය', 'භවතෘෂ්ණාවගේ')), 'craving_non_becoming': (('විභවතණ්හා',), ('විභවතෘෂ්ණාය',))})

# Ninth expansion, exact independently paired headwords.
NEW_LABELS.update({'direct_knowledge': ('අභිඤ්ඤා', 'අභිඥා', 'Direct knowledge (abhiññā)'), 'full_understanding': ('පරිඤ්ඤා', 'පරිඥාව', 'Full understanding (pariññā)'), 'liberation_mind': ('චෙතොවිමුත්ති', 'චේතෝවිමුක්තිය', 'Liberation of mind (cetovimutti)'), 'liberation_wisdom': ('පඤ්ඤාවිමුත්ති', 'ප්\u200dරඥාවිමුක්තිය', 'Liberation by wisdom (paññāvimutti)'), 'true_teaching': ('සද්ධම්ම', 'සද්ධර්මය', 'True teaching (saddhamma)'), 'purification': ('විසුද්ධි', 'විශුද්ධිය', 'Purification (visuddhi)'), 'liberation_knowledge': ('විමුත්තිඤාණදස්සන', 'විමුක්තිඥානදර්ශනය', 'Knowledge and vision of liberation'), 'nonclinging': ('අනුපාදාන', 'උපාදාන රහිත බව', 'Non-clinging (anupādāna)'), 'rebirth': ('පුනබ්භව', 'පුනර්භවය', 'Renewed becoming (punabbhava)'), 'noble_disciple': ('අරියසාවක', 'ආර්ය ශ්\u200dරාවකයා', 'Noble disciple (ariyasāvaka)'), 'restraint': ('සංවර', 'සංවරය', 'Restraint (saṃvara)'), 'awakening': ('සම්බොධි', 'සම්බෝධිය', 'Awakening (sambodhi)')})
_RAW_PHRASES.update({'direct_knowledge': (('අභිඤ්ඤාවොසිතො', 'අභිඤ්ඤාබලමාහරිං', 'අභිඤ්ඤාබලමපාපුණිං', 'අභිඤ්ඤාසු', 'අභිඤ්ඤාබලත්තානං', 'අභිඤ්ඤාපාරමිං', 'අභිඤ්ඤාබලසමාහිතො'), ('අභිඥායෙන්', 'අභිඥාබලය', 'අභිඥාබලයට', 'අභිඥාවන්හි', 'අභිඥාවන්ගේ', 'අභිඥාබලසමාධි')), 'full_understanding': (('පරිඤ්ඤත්ථඤ්චාති', 'පරිඤ්ඤත්ථං', 'පරිඤ්ඤාය', 'පරිඤ්ඤචාරී', 'පරිඤ්ඤාතා'), ('පිරිසිඳ දැන', 'පිරිසිඳැ දැන', 'පිරිසිඳ දන්නා', 'පිරිසිඳැ දන්නාලද්දාහු', 'පිරිසිඳ දන්නාලද්දාහු', 'පරිඥායෙන්', 'පරිඥාතයහ', 'පරිඥාත', 'පිරිසිඳ ගෙන')), 'liberation_mind': (('චෙතොවිමුත්තියා', 'චෙතොවිමුත්තිහීනා', 'චෙතොවිමුත්තිසම්පන්නා', 'චෙතොවිමුත්තිං', 'චෙතොවිමුත්ති'), ('චිත්තවිමුක්තියගේ', 'චේතෝවිමුක්තියගේ', 'චේතෝවිමුක්තියෙන්', 'චිත්තවිමුක්තියෙන්', 'චේතෝවිමුක්තිය', 'චිත්තවිමුක්තිය')), 'liberation_wisdom': (('පඤ්ඤාවිමුත්තියා', 'පඤ්ඤාවිමුත්තිං'), ('ප්රඥාවිමුක්තියෙනුදු', 'ප්රඥාවිමුක්තියෙන්', 'ප්රඥාවිමුක්තිය')), 'true_teaching': (('සද්ධම්මං', 'සද්ධම්මදෙසනා', 'සද්ධම්මා', 'සද්ධම්මෙ', 'සද්ධම්මස්ස', 'සද්ධම්මසෙසකා', 'සද්ධම්මධාරකො', 'සද්ධම්මපුරවරුත්තමං', 'සද්ධම්මපණ්ඩරච්ඡත්තං', 'සද්ධම්මමඤ්ඤාය'), ('සදහම්', 'සද්ධර්මදේශනාව', 'සද්ධර්මයෙන්', 'සද්ධර්මයෙහි', 'සද්ධර්මය', 'සදහම්හි', 'සද්ධර්මශේෂක', 'සද්ධර්මධාරක', 'සද්ධර්ම', 'සද්ධර්මයට')), 'purification': (('විසුද්ධියා', 'විසුද්ධිමාහු', 'විසුද්ධි'), ('විශුද්ධිය', 'විසුද්ධියට', 'විශුද්ධිපචාරණය', 'විශුද්ධි', 'විසුද්ධි')), 'liberation_knowledge': (('විමුත්තිඤාණදස්සනකථා', 'විමුත්තිඤාණදස්සනසම්පන්නා', 'විමුත්තිඤාණදස්සනක්ඛන්ධො'), ('විමුක්තිඥානදර්ශනකථා', 'විමුක්තිඥානදර්ශන', 'විමුක්තිඥානදර්ශනස්කන්ධය')), 'nonclinging': (('අනුපාදානා', 'අනුපාදානො'), ('උපාදාන නැති', 'උපාදාන රහිත', 'උපාදාන විසින් නොගන්නා', 'උපාදාන නැතියේ')), 'rebirth': (('පුනබ්භවො', 'පුනබ්භවං', 'පුනබ්භවන්ති', 'පුනබ්භවොති', 'පුනබ්භවා', 'පුනබ්භවෙසිනො', 'පුනබ්භව'), ('පුනර්භවයෙක්', 'පුනර්භවයට', 'පුනර්භව', 'පුනර්භවයක්', 'පුනර්භවය', 'පුනර්භවයෝ')), 'noble_disciple': (('අරියසාවකො',), ('ආර්ය්ය ශ්රාවක', 'ආර්ය්යශ්රාවක')), 'restraint': (('සංවරො', 'සංවරත්ථඤ්ච', 'සංවරත්ථං', 'සංවරං', 'සංවරවත්තෙන', 'සංවර'), ('සංවරය', 'සංවර', 'සංවරයත්', 'සංවරයෙහි', 'සංවරයෙක්')), 'awakening': (('සම්බොධාය', 'සම්බොධිපරායනො', 'සම්බොධිමුත්තමං', 'සම්බොධිමුත්තමන්ති', 'සම්බොධිමුත්තම', 'සම්බොධිමනුත්තරං', 'සම්බොධියග්ගං', 'සම්බොධිපත්තො', 'සම්බොධ', 'සම්බොධගාමිනං', 'සම්බොධිකාමස්ස', 'සම්බොධියං', 'සම්බොධිං', 'සම්බොධිවර', 'සම්බොධි', 'සම්බොධිමු'), ('සම්බෝධය', 'සම්බෝධිය', 'සම්බෝධියට', 'සම්බෝධිප්රාප්ත', 'සම්බෝධියෙහි'))})

# Tenth expansion: explicitly numbered absorptions, named formless bases, two higher fetters, right mindfulness and five clinging aggregates.
# Lexical attestation only; negated occurrences do not assert attainment.
NEW_LABELS.update({'first_jhana': ('පඨමජ්ඣාන', 'ප්\u200dරථම ධ්\u200dයානය', 'First absorption (paṭhamajjhāna)'), 'second_jhana': ('දුතියජ්ඣාන', 'ද්විතීය ධ්\u200dයානය', 'Second absorption (dutiyajjhāna)'), 'third_jhana': ('තතියජ්ඣාන', 'තෘතීය ධ්\u200dයානය', 'Third absorption (tatiyajjhāna)'), 'fourth_jhana': ('චතුත්ථජ්ඣාන', 'චතුර්ථ ධ්\u200dයානය', 'Fourth absorption (catutthajjhāna)'), 'infinite_space': ('ආකාසානඤ්චායතන', 'ආකාසානඤ්චායතනය', 'Base of infinite space'), 'infinite_consciousness': ('විඤ්ඤාණඤ්චායතන', 'විඤ්ඤාණඤ්චායතනය', 'Base of infinite consciousness'), 'nothingness_base': ('ආකිඤ්චඤ්ඤායතන', 'ආකිඤ්චඤ්ඤායතනය', 'Base of nothingness'), 'neither_perception_nor_nonperception': ('නෙවසඤ්ඤානාසඤ්ඤායතන', 'නේවසඤ්ඤානාසඤ්ඤායතනය', 'Base of neither perception nor non-perception'), 'form_lust': ('රූපරාග', 'රූපරාගය', 'Lust for form existence (rūparāga)'), 'formless_lust': ('අරූපරාග', 'අරූපරාගය', 'Lust for formless existence (arūparāga)'), 'right_mindfulness': ('සම්මාසති', 'සම්\u200dයක් ස්මෘතිය', 'Right mindfulness'), 'five_clinging_aggregates': ('පඤ්චුපාදානක්ඛන්ධ', 'පංච උපාදානස්කන්ධ', 'Five aggregates subject to clinging')})
_RAW_PHRASES.update({'first_jhana': (('පඨමජ්ඣානං',), ('ප්රථමධ්යානය', 'පළමුවන ධ්යානයට', 'පළමුවන දැහැනට')), 'second_jhana': (('දුතියජ්ඣානං', 'දුතියජ්ඣානසමාපත්ති'), ('ද්විතීයධ්යානය', 'දෙවැනි ධ්යානයට', 'දෙවැනි දැහැනට', 'ද්විතීයධ්යානසමාපත්තිය')), 'third_jhana': (('තතියජ්ඣානං',), ('තෘතීයධ්යානය', 'තුන්වැනි ධ්යානයට', 'තුන්වැනි දැහැනට')), 'fourth_jhana': (('චතුත්ථජ්ඣානං', 'චතුත්ථජ්ඣානසමාපත්ති'), ('චතුර්ත්ථධ්යානය', 'සතරවැනි ධ්යානයට', 'සිවුවැනි දැහැනට', 'චතුර්ත්ථධ්යානසමාපත්තිය')), 'infinite_space': (('ආකාසානඤ්චායතනං', 'ආකාසානඤ්චායතනසමාපත්තිං'), ('ආකාසානඤ්චායතන', 'ආකාසානඤ්චායතනසමාපත්තිය', 'අකාසානඤ්චායතනයට')), 'infinite_consciousness': (('විඤ්ඤාණඤ්චායතනං', 'විඤ්ඤාණඤ්චායතනසමාපත්තිං'), ('විඤ්ඤාණඤ්චායතන', 'විඤ්ඤාණඤ්චායතනසමාපත්තිය', 'විඤ්ඤාණඤ්චායතනයට')), 'nothingness_base': (('ආකිඤ්චඤ්ඤායතනං', 'ආකිඤ්චඤ්ඤායතනසමාපත්තිං'), ('ආකිඤ්චඤ්ඤායතන', 'ආකිඤ්චඤ්ඤායතනසමාපත්තිය', 'ආකිඤ්චඤ්ඤායතනයට')), 'neither_perception_nor_nonperception': (('නෙවසඤ්ඤානාසඤ්ඤායතනං', 'නෙවසඤ්ඤානාසඤ්ඤායතනසමාපත්තිං'), ('නේවසඤ්ඤානාසඤ්ඤායතන', 'නේවසඤ්ඤානාසඤ්ඤායතනසමාපත්තිය', 'නේවසඤ්ඤානාසඤ්ඤායතනයට', 'නෛවසංඥානාසංඥායතන සමාපත්ති')), 'form_lust': (('රූපරාගා',), ('රූපරාගයෙන්',)), 'formless_lust': (('අරූපරාගා',), ('අරූපරාගයෙන්',)), 'right_mindfulness': (('සම්මාසති',), ('සම්යක්ස්මෘතියෙක්',)), 'five_clinging_aggregates': (('පඤ්චුපාදානක්ඛන්ධා',), ('උපාදානස්කන්ධ පස',))})

_RAW_PHRASES['first_jhana']=( _RAW_PHRASES['first_jhana'][0], _RAW_PHRASES['first_jhana'][1]+('පළමුවන දැහැන්',))
_RAW_PHRASES['nothingness_base']=( _RAW_PHRASES['nothingness_base'][0], _RAW_PHRASES['nothingness_base'][1]+('අකිඤ්ඤචඤ්ඤායතන',))

# Eleventh expansion: remaining path factors, higher wisdom training, volition, named taints and misconduct.
NEW_LABELS.update({'right_action': ('සම්මාකම්මන්ත', 'සම්\u200dයක් කර්මාන්තය', 'Right action'), 'right_livelihood': ('සම්මාආජීව', 'සම්\u200dයගාජීවය', 'Right livelihood'), 'right_effort': ('සම්මාවායාම', 'සම්\u200dයක් ව්\u200dයායාමය', 'Right effort'), 'right_concentration': ('සම්මාසමාධි', 'සම්\u200dයක් සමාධිය', 'Right concentration'), 'higher_wisdom_training': ('අධිපඤ්ඤාසික්ඛා', 'අධිප්\u200dරඥා ශික්ෂාව', 'Higher wisdom training'), 'volition': ('චෙතනා', 'චේතනාව', 'Volition (cetanā)'), 'sensual_taint': ('කාමාසව', 'කාමාස්\u200dරවය', 'Taint of sensuality'), 'becoming_taint': ('භවාසව', 'භවාස්\u200dරවය', 'Taint of becoming'), 'ignorance_taint': ('අවිජ්ජාසව', 'අවිද්\u200dයාස්\u200dරවය', 'Taint of ignorance'), 'bodily_misconduct': ('කායදුච්චරිත', 'කාය දුශ්චරිතය', 'Bodily misconduct'), 'verbal_misconduct': ('වචීදුච්චරිත', 'වාග් දුශ්චරිතය', 'Verbal misconduct'), 'mental_misconduct': ('මනොදුච්චරිත', 'මනෝ දුශ්චරිතය', 'Mental misconduct')})
_RAW_PHRASES.update({'right_action': (('සම්මාකම්මන්තෙන',), ('සම්යක්කර්මාන්තයෙන්',)), 'right_livelihood': (('සම්මාආජීවෙන',), ('සම්යගාජීවයෙන්',)), 'right_effort': (('සම්මාවායාමෙන',), ('සම්යග්ව්යායාමයෙන්',)), 'right_concentration': (('සම්මාසමාධිනා',), ('සම්යක්සමාධියෙන්',)), 'higher_wisdom_training': (('අධිපඤ්ඤාසික්ඛා',), ('අධිප්රඥාශික්ෂා', 'අධිප්රඥා ශික්ෂා')), 'volition': (('චෙතනාය',), ('චේතනාව', 'චේතනායෙන්')), 'sensual_taint': (('කාමාසවො',), ('කාමාස්රවය',)), 'becoming_taint': (('භවාසවො', 'භවාසවා'), ('භවාස්රවය',)), 'ignorance_taint': (('අවිජ්ජාසවො',), ('අවිද්යාස්රවය',)), 'bodily_misconduct': (('කායදුච්චරිතං', 'කායදුච්චරිතෙන', 'කායදුච්චරිතානං'), ('කායදුශ්චරිත', 'කායදුශ්චරිතය', 'කායදුශ්චරිතයෙන්', 'කායදුශ්චරිතයන්ගේ')), 'verbal_misconduct': (('වචීදුච්චරිතං', 'වචීදුච්චරිතානි', 'වචීදුච්චරිතෙන', 'වචීදුච්චරිතානං'), ('වාග්දුශ්චරිත', 'වාග්දුශ්චරිතය', 'වාග්දුශ්චරිතයෙන්', 'වාග්දුශ්චරිතයන්ගේ')), 'mental_misconduct': (('මනොදුච්චරිතං', 'මනොදුච්චරිතෙන', 'මනොදුච්චරිතානං'), ('මනෝදුශ්චරිත', 'මනෝදුශ්චරිතය', 'මනෝදුශ්චරිතයෙන්', 'මනෝදුශ්චරිතයන්ගේ'))})

# Twelfth expansion: distinct wholesome conduct, wisdom and ethical headwords.
NEW_LABELS.update({'bodily_good_conduct': ('කායසුචරිත', 'කාය සුචරිතය', 'Bodily good conduct'), 'verbal_good_conduct': ('වචීසුචරිත', 'වාග් සුචරිතය', 'Verbal good conduct'), 'mental_good_conduct': ('මනොසුචරිත', 'මනෝ සුචරිතය', 'Mental good conduct'), 'investigation_of_dhamma': ('ධම්මවිචය', 'ධර්මවිචය', 'Investigation of phenomena'), 'covetousness': ('අභිජ්ඣා', 'අභිධ්\u200dයාව', 'Covetousness'), 'good_person': ('සප්පුරිස', 'සත්පුරුෂයා', 'Good person (sappurisa)'), 'bad_person': ('අසප්පුරිස', 'අසත්පුරුෂයා', 'Bad person (asappurisa)'), 'non_covetousness': ('අනභිජ්ඣා', 'අනභිධ්\u200dයාව', 'Non-covetousness'), 'non_delusion': ('අමොහ', 'අමෝහය', 'Non-delusion'), 'taintless': ('අනාසව', 'ආස්\u200dරව රහිත බව', 'Freedom from taints (anāsava)'), 'mental_defilements': ('උපක්කිලෙස', 'උපක්ලේශ', 'Mental defilements (upakkilesa)'), 'recollection_of_peace': ('උපසමානුස්සති', 'උපශමානුස්මෘතිය', 'Recollection of peace')})
_RAW_PHRASES.update({'bodily_good_conduct': (('කායසුචරිත', 'කායසුචරිතං', 'කායසුචරිතෙන'), ('කායසුචරිතය', 'කායසුචරිතයෙන්')), 'verbal_good_conduct': (('වචීසුචරිත', 'වචීසුචරිතං', 'වචීසුචරිතෙන'), ('වාග්සුචරිතය', 'වාක්සුචරිතය', 'වාක්සුචරිතයෙන්')), 'mental_good_conduct': (('මනොසුචරිත', 'මනොසුචරිතං', 'මනොසුචරිතෙන'), ('මනස්සුචරිතය', 'මනඃසුචරිතයෙන්', 'මනෝසුචරිතය')), 'investigation_of_dhamma': (('ධම්මවිචයො', 'ධම්මවිචයසම්බොජ්ඣඞ්ගො'), ('ධර්මවිචය', 'ධර්මවිචයයෙක්', 'ධම්මවිචයසම්බොධ්යඞ්ගය')), 'covetousness': (('අභිජ්ඣා', 'අභිජ්ඣාය'), ('අභිධ්යා', 'අභිධ්යාව', 'අභිධ්යාවෙක්', 'අභිධ්යායෙක්', 'අභිධ්යාවක්', 'අභිධ්යායෙන්', 'අභිධ්යායෙහි', 'අභිධ්යාවත්')), 'good_person': (('සප්පුරිසො', 'සප්පුරිසා', 'සප්පුරිසං', 'සප්පුරිසෙන', 'සප්පුරිසෙහි', 'සප්පුරිසාන', 'සප්පුරිසෙ', 'සප්පුරිසානං', 'සප්පුරිසානන්ති'), ('සත්පුරුෂ', 'සත්පුරුෂයා', 'සත්පුරුෂයෝ', 'සත්පුරුෂයෙකු', 'සත්පුරුෂයකු', 'සත්පුරුෂයන්', 'සත්පුරුෂයනට', 'සත්පුරුෂයන්ගේ')), 'bad_person': (('අසප්පුරිසා', 'අසප්පුරිසෙ', 'අසප්පුරිසස්ස', 'අසප්පුරිසානං', 'අසප්පුරිසානන්ති'), ('අසත්පුරුෂ', 'අසත්පුරුෂයා', 'අසත්පුරුෂයෝ', 'අසත්පුරුෂයන්', 'අසත්පුරුෂයන්ගේ')), 'non_covetousness': (('අනභිජ්ඣා',), ('අනභිධ්යාව',)), 'non_delusion': (('අමොහො',), ('අමෝහය', 'අමෝහයෙක්')), 'taintless': (('අනාසවා', 'අනාසවො', 'අනාසවං', 'අනාසවාති', 'අනාසවස්ස', 'අනාසවන්ති', 'අනාසවෙ'), ('අනාස්රව', 'ආස්රවරහිත', 'අනාස්රවත්')), 'mental_defilements': (('උපක්කිලෙසෙ', 'උපක්කිලෙසො'), ('උපක්ලේශයන්',)), 'recollection_of_peace': (('උපසමානුස්සතිං', 'උපසමානුස්සතියා'), ('උපශමානුස්මෘතිය', 'උපශමානුස්මෘතියෙන්'))})


# Thirteenth expansion: explicit right/wrong path, knowledge and liberation pairings.
NEW_LABELS.update({'wrong_intention': ('මිච්ඡාසඞ්කප්ප', 'මිථ්\u200dයා සංකල්පය', 'Wrong intention'), 'wrong_speech': ('මිච්ඡාවාචා', 'මිථ්\u200dයා වචනය', 'Wrong speech'), 'wrong_action': ('මිච්ඡාකම්මන්ත', 'මිථ්\u200dයා කර්මාන්තය', 'Wrong action'), 'wrong_livelihood': ('මිච්ඡාආජීව', 'මිථ්\u200dයා ආජීවය', 'Wrong livelihood'), 'wrong_effort': ('මිච්ඡාවායාම', 'මිථ්\u200dයා ව්\u200dයායාමය', 'Wrong effort'), 'wrong_mindfulness': ('මිච්ඡාසති', 'මිථ්\u200dයා ස්මෘතිය', 'Wrong mindfulness'), 'wrong_concentration': ('මිච්ඡාසමාධි', 'මිථ්\u200dයා සමාධිය', 'Wrong concentration'), 'right_knowledge': ('සම්මාඤාණ', 'සම්\u200dයග් ඥානය', 'Right knowledge'), 'wrong_knowledge': ('මිච්ඡාඤාණ', 'මිථ්\u200dයා ඥානය', 'Wrong knowledge'), 'right_liberation': ('සම්මාවිමුත්ති', 'සම්\u200dයග් විමුක්තිය', 'Right liberation'), 'wrong_liberation': ('මිච්ඡාවිමුත්ති', 'මිථ්\u200dයා විමුක්තිය', 'Wrong liberation')})
_RAW_PHRASES.update({'wrong_intention': (('මිච්ඡාසඞ්කප්ප', 'මිච්ඡාසඞ්කප්පො'), ('මිත්ථ්යාසඞ්කල්පය', 'මිත්ථ්යාසංකල්පය')), 'wrong_speech': (('මිච්ඡාවාචා',), ('මිත්ථ්යාවචනය',)), 'wrong_action': (('මිච්ඡාකම්මන්ත', 'මිච්ඡාකම්මන්තො'), ('මිත්ථ්යාකර්මාන්තය',)), 'wrong_livelihood': (('මිච්ඡාආජීව', 'මිච්ඡාආජීවො'), ('මිත්ථ්යාජීවය',)), 'wrong_effort': (('මිච්ඡාවායාම', 'මිච්ඡාවායාමො'), ('මිත්ථ්යාව්යායාමය',)), 'wrong_mindfulness': (('මිච්ඡාසති',), ('මිත්ථ්යාස්මෘතිය',)), 'wrong_concentration': (('මිච්ඡාසමාධි',), ('මිත්ථ්යාසමාධිය',)), 'right_knowledge': (('සම්මාඤාණ', 'සම්මාඤාණෙන'), ('සම්යග්ඥානයෙන්',)), 'wrong_knowledge': (('මිච්ඡාඤාණ', 'මිච්ඡාඤාණං'), ('මිත්ථ්යාඥානය',)), 'right_liberation': (('සම්මාවිමුත්ති', 'සම්මාවිමුත්තියා'), ('සම්යග්විමුක්තියෙන්',)), 'wrong_liberation': (('මිච්ඡාවිමුත්ති',), ('මිත්ථ්යාවිමුක්තිය',))})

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
SENSE_OVERLAP={('jat222.4#s4762','jati'):'reviewed_lexical_sense_overlap',('jat222.4#s4772','magga'):'reviewed_lexical_sense_overlap',('jat221.3#s4675','pandita'):'reviewed_lexical_sense_overlap',('jat221.3#s4679','dhamma'):'reviewed_lexical_sense_overlap',('jat2.61#s277','sanna'):'reviewed_lexical_sense_overlap',('jat220.2#s4489','wheel'):'reviewed_lexical_sense_overlap',('jat220.2#s4555','sangha'):'reviewed_lexical_sense_overlap',('jat220.2#s4556','sangha'):'reviewed_lexical_sense_overlap',('jat220.2#s4492','jati'):'reviewed_lexical_sense_overlap',('jat220.2#s4525','jati'):'reviewed_lexical_sense_overlap',('jat220.2#s4484','citta'):'reviewed_lexical_sense_overlap',('jat220.2#s4593','citta'):'reviewed_lexical_sense_overlap'}

# Five faculties in Iti 44 are the physical sense faculties, not awakening faculties.
SENSE_OVERLAP[('iti44#s04','five_faculties')]='reviewed_lexical_sense_overlap'

# Khaṇḍahāla: Pu(pp)havatī is a city name, not a flower; the king attributes conventional discipline to the priest.
SENSE_OVERLAP.update({(f'jat223.5#s{v}','flower'):'reviewed_lexical_sense_overlap' for v in (4914,4994,4995,4996,4997,4998,4999,5000,5016)})
SENSE_OVERLAP[('jat223.5#s4915','dhamma')]='reviewed_lexical_sense_overlap'

# Bhūridatta: attested words with a different lexical sense, not canonical headwords.
SENSE_OVERLAP.update({(f'jat224.6#s{v}',term):'reviewed_lexical_sense_overlap' for v,term in (
    (5121,'citta'),(5151,'sati'),(5161,'wheel'),(5206,'dhamma'),
    (5223,'training'),(5240,'dhamma'),(5266,'kamma'),(5267,'kamma'),
    (5271,'citta'),(5278,'sukha')
)})

# Seventh-expansion lexical sense exclusions: candidates retained in quarantine.
SENSE_OVERLAP.update({})

# Mahānāradakassapa: generic conduct, occupational work, and narrative advice are not the canonical senses.
SENSE_OVERLAP.update({(f'jat225.7#s{v}',term):'reviewed_lexical_sense_overlap' for v,term in ((5312,'dhamma'),(5317,'dhamma'),(5337,'kamma'),(5415,'dhamma'),(5419,'magga'),(5419,'dhamma'),(5426,'dhamma'),(5434,'kamma'),(5457,'dhamma'),(5459,'dhamma'))})

# Vidhura: lexical sense overlaps retained for review, not canonical claims.
SENSE_OVERLAP.update({(f'jat226.8#s{v}',term):'reviewed_lexical_sense_overlap' for v,term in ((5502, 'kamma'), (5529, 'citta'), (5543, 'wheel'), (5574, 'citta'), (5588, 'dhamma'), (5602, 'dhamma'), (5623, 'magga'), (5644, 'sukha'), (5651, 'buddha'), (5657, 'citta'), (5705, 'dhamma'), (5707, 'dhamma'), (5708, 'dhamma'), (5727, 'dhamma'), (5732, 'kamma'), (5742, 'kamma'), (5743, 'kamma'), (5745, 'panna'), (5767, 'kamma'), (5779, 'metta'), (5783, 'dhamma'), (5784, 'dhamma'))})

# Ordinary fright, narrative shock, or non-doctrinal senses retained for review.
SENSE_OVERLAP.update({(ref,'spiritual_urgency'):'reviewed_lexical_sense_overlap' for ref in ('vv4.12#s13','thig106.4#s01','thag2.27#s01','cp1.7#s46','jat15.5#s2454')})

# Ummagga pinned passage senses: generic wisdom/morality, physical road, conversational doubt, ease of rescue.
SENSE_OVERLAP.update({(f'jat227.9#s{v}',term):'reviewed_lexical_sense_overlap' for v,term in ((5836, 'buddha'), (5838, 'magga'), (5849, 'dhamma'), (5850, 'dhamma'), (5852, 'dhamma'), (5852, 'doubt'), (5969, 'sukha'))})

# Vessantara literal roads, birds, flowers and context-specific homonyms are not doctrinal or simile attestations.
SENSE_OVERLAP.update({(f'jat228.10#s{v}',term):'reviewed_lexical_sense_overlap' for v,term in ((6182, 'dhamma'), (6209, 'flower'), (6230, 'sukha'), (6231, 'sukha'), (6241, 'wheel'), (6242, 'wheel'), (6243, 'wheel'), (6321, 'sukha'), (6334, 'magga'), (6374, 'flower'), (6450, 'flower'), (6453, 'flower'), (6456, 'flower'), (6461, 'flower'), (6464, 'flower'), (6469, 'magga'), (6492, 'citta'), (6500, 'flower'), (6514, 'flower'), (6541, 'wheel'), (6584, 'sukha'), (6608, 'flower'), (6611, 'sukha'), (6628, 'flower'), (6653, 'bala'), (6656, 'magga'), (6657, 'magga'), (6660, 'magga'), (6661, 'magga'), (6663, 'bala'), (6692, 'magga'), (6704, 'flower'), (6710, 'wheel'), (6750, 'dhamma'), (6815, 'jati'), (6819, 'flower'), (6819, 'magga'), (6820, 'magga'), (6821, 'magga'), (6822, 'magga'), (6826, 'magga'), (6829, 'magga'), (6830, 'flower'))})

# Named King Saṃvara, contextual ethical truth distinguished from canonical teaching.
SENSE_OVERLAP.update({(ref,term):"reviewed_lexical_sense_overlap" for ref,term in [('jat11.8#s1628', 'restraint'), ('jat11.8#s1635', 'restraint'), ('cp3.12#s349', 'true_teaching')]})

# Mahāniddesa Kāmasuttaniddesa. Work occupations differ from kamma;
# the quoted paired stanzas use dhamma in a semantically unresolved sense.
SENSE_OVERLAP[('mnd1.2#s04','kamma')]='reviewed_lexical_sense_overlap'
SENSE_OVERLAP.update({(ref,'dhamma'):'reviewed_lexical_sense_ambiguous' for ref in ('mnd1.5#s10','mnd1.5#s11','mnd1.5#s12')})
# Guhaṭṭhaka: conservatively preserve ambiguous dhamma senses as review,
# especially mental objects, qualities and the unexpanded abbreviated passages.
SENSE_OVERLAP.update({(ref,'dhamma'):'reviewed_lexical_sense_ambiguous' for ref in (
 'mnd2.1#s07','mnd2.1#s18','mnd2.2#s02','mnd2.2#s08','mnd2.2#s14','mnd2.2#s15',
 'mnd2.4#s28','mnd2.5#s04','mnd2.5#s06','mnd2.6#s07','mnd2.7#s08','mnd2.8#s02','mnd2.8#s05','mnd2.8#s13')})
SENSE_OVERLAP[('mnd2.3#s02','kamma')]='reviewed_lexical_sense_overlap'

# Duṭṭhaṭṭhaka scope-specific lexical judgment. These are actual paired
# attestations in the source, but the sense is sectarian views/path, expertise
# (rather than moral wholesomeness), lineage, or occupational activity.
SENSE_OVERLAP.update({(ref,term):'reviewed_lexical_sense_overlap' for ref,term in (
    ('mnd3.2#s04','magga'),('mnd3.2#s04','dhamma'),
    ('mnd3.3#s05','jati'),('mnd3.3#s05','kamma'),('mnd3.3#s06','kusala'),
    ('mnd3.4#s05','jati'),('mnd3.4#s06','kusala'),
    ('mnd3.6#s05','magga'),('mnd3.7#s05','jati'),('mnd3.7#s05','kamma'),
)})
SENSE_OVERLAP.update({(ref,'dhamma'):'reviewed_lexical_sense_ambiguous' for ref in (
    'mnd3.5#s01','mnd3.5#s02','mnd3.6#s01','mnd3.6#s03','mnd3.6#s05','mnd3.8#s02',
)})

# Suddhaṭṭhaka: ritual/sectarian routes are not the noble path; attributed
# speech uses dhamma as qualities, not the canonical teaching.
SENSE_OVERLAP.update({(ref,term):'reviewed_lexical_sense_overlap' for ref,term in (
    ('mnd4.1#s05','magga'),('mnd4.3#s14','dhamma'),
    ('mnd4.4#s04','magga'),('mnd4.5#s03','magga'),('mnd4.5#s07','magga'),
)})
SENSE_OVERLAP.update({(ref,'dhamma'):'reviewed_lexical_sense_ambiguous' for ref in (
    'mnd4.4#s02','mnd4.4#s04','mnd4.5#s03','mnd4.5#s06','mnd4.5#s07',
)})

# Paramaṭṭhaka: the rival sect's path/teaching and purity-by-rites claims
# are not endorsed Buddhist path or liberation. Occupation and lineage
# are not doctrinal kamma or rebirth.
SENSE_OVERLAP.update({(ref,term):'reviewed_lexical_sense_overlap' for ref,term in (
    ('mnd5.1#s03','magga'),('mnd5.1#s03','dhamma'),('mnd5.1#s04','magga'),('mnd5.1#s04','dhamma'),
    ('mnd5.2#s01','sila'),('mnd5.2#s02','sila'),('mnd5.2#s02','vimutti'),('mnd5.2#s04','magga'),('mnd5.2#s04','dhamma'),
    ('mnd5.3#s02','kusala'),('mnd5.3#s03','magga'),('mnd5.3#s03','dhamma'),
    ('mnd5.4#s03','kamma'),('mnd5.4#s03','jati'),('mnd5.4#s04','jati'),
    ('mnd5.6#s05','dhamma'),('mnd5.8#s06','dhamma'),
)})
SENSE_OVERLAP.update({(ref,term):'reviewed_lexical_sense_ambiguous' for ref,term in (
    ('mnd5.3#s01','sila'),('mnd5.3#s04','sila'),('mnd5.4#s01','sila'),('mnd5.4#s02','sila'),
    ('mnd5.4#s03','sila'),('mnd5.5#s04','dhamma'),('mnd5.8#s01','sila'),('mnd5.8#s07','sila'),
)})

# Jarā: buddhimā is intelligent, not the historical Buddha; plural dhammas
# as sense objects or liberated qualities are not necessarily the Teaching.
SENSE_OVERLAP.update({(ref,term):'reviewed_lexical_sense_overlap' for ref,term in (
    ('mnd6.3#s06','buddha'),('mnd6.8#s02','dhamma'),('mnd6.10#s02','dhamma'),
)})
SENSE_OVERLAP.update({(ref,'dhamma'):'reviewed_lexical_sense_ambiguous' for ref in (
    'mnd6.6#s04','mnd6.7#s04','mnd6.8#s06',
)})

# Mahāniddesa chapter 9: the narrative names Taṇhā as a Māra daughter;
# exclusive truth claims and debating parties' doctrines are not doctrinal headwords.
SENSE_OVERLAP.update({(ref,term):'reviewed_lexical_sense_overlap' for ref,term in (
    ('mnd9.1#s01','tanha'),('mnd9.1#s02','tanha'),
    ('mnd9.3#s03','dhamma'),('mnd9.3#s04','sacca'),
    ('mnd9.6#s05','dhamma'),('mnd9.13#s04','magga'),
)})
SENSE_OVERLAP.update({(ref,'dhamma'):'reviewed_lexical_sense_ambiguous' for ref in (
    'mnd9.9#s03','mnd9.9#s05','mnd9.10#s15','mnd9.10#s16','mnd9.13#s04',
)})

# Purābheda: samagga harmony is not the Noble Path; a bare dhamma
# in the sense-object compound or unruly mental qualities is not the Teaching.
# Mixed technical paṭisambhidā and teaching contexts are kept ambiguous.
SENSE_OVERLAP.update({(ref,term):'reviewed_lexical_sense_overlap' for ref,term in (
    ('mnd10.3#s08','magga'),('mnd10.7#s05','dhamma'),('mnd10.14#s05','dhamma'),
)})
SENSE_OVERLAP[('mnd10.6#s04','dhamma')]='reviewed_lexical_sense_ambiguous'
