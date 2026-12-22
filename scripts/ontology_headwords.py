"""Reviewed lexical entries for the 74-headword ontology.
A match records lexical attestation, not co-reference or doctrinal identity.
Forms are exact normalized whole tokens, including selected inflections and
unambiguous attested compounds. Pāli and Sinhala must match independently.
"""
from lexicon import tokens

NEW_LABELS = {'rupa': ('රූප', 'රූපය', 'Form (rūpa)'), 'sanna': ('සඤ්ඤා', 'සංඥාව', 'Perception / recognition'), 'upekkha': ('උපෙක්ඛා', 'උපේක්ෂාව', 'Equanimity'), 'kamacchanda': ('කාමච්ඡන්ද', 'කාමච්ඡන්දය', 'Sensual desire (hindrance)')}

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
EXACT_FORMS={key:tuple(tuple(dict.fromkeys(tokens(variants))) for variants in pair)
             for key,pair in _RAW_FORMS.items()}

# Saññā in this Jātaka stanza means the agreed signal rather than perception
# or recognition as a mental faculty. Preserve the lexical candidate for review.
SENSE_OVERLAP={('jat2.61#s277','sanna'):'reviewed_lexical_sense_overlap'}
