"""Source-attested lexical variants and exact, whole-token compound forms."""
from collections import Counter
from pathlib import Path
from lexicon import match, tokens
from ontology_headwords import EXACT_FORMS, PHRASE_FORMS, phrase_match

ROOT=Path(__file__).resolve().parents[1]
# Extend aliases only where the Pali stem or traditional Sinhala rendering is
# specific enough to remark on. These are mentions, not doctrinal identities.
ADD={
 'sacca':(('සච්ච','සච්චාන'),('සත්‍ය','සත්ත්‍ය','සැබෑ','ඇත්ත')),
 'panna':(('පඤ්ඤ','භූරි'),('සිහි නුවණ','ප්‍රඥා','නැණ','නුවණ','පැණ')),
 'citta':(('චිත්ත','චෙතස','චෙතො','මනො','මනං','මනසා','මානස'),('විදර්ශනාචිත්ත','කායචිත්ත','චිත්ත','සිත','සිත්','මනස')),
 'arahant':(('අරහත','අරහන්ත','අරහං'),('අරහත්','අරහතුන්','අර්හත්','අර්හද්','රහත්','අරහද්')),
 'nibbana':(('නිබ්බාණ','නිබ්බාන','පරිනිබ්බ'),('නිවන','නිවණ','නිවන්','නිර්වාණ','පරිනිර්වාණ','පිරිනිව')),
 'elephant':(('හත්ථි','කුඤ්ජර','වාරණ'),('ඇතා','ඇතකු','ඇතු','ඇත්තු','ඇතුන්','හස්ති','කුඤ්ජර')),
 'bhikkhu':(('භික්ඛු','භික්ඛූ'),('භික්ෂු','භික්‍ෂු','මහණ','මහනහු','පැවිදි මහණ')),
 'tanha':(('තණ්හ','තසිණ'),('තෘෂ්ණා','තණ්හා','තැණ්හා')),
 'magga':(('මග්ග','මග්ගාන'),('මාර්ග','මර්ග','මඟ','මග','අටැඟි මඟ')),
 'kamma':(('කම්ම','කම්මා'),('කර්ම','කර්‍ම','කම්ම','ක්‍රියාව')),
 'akusala':(('අකුසල','පාප','දුච්චරිත'),('අකුසල','අකුසල්','පාප','පව්','දුසිරිත්','දුශ්චරිත','පවිටු')),
 'buddha':(('බුද්ධ','තථාගත','සම්බුද්ධ'),('බුද්ධ','බුදු','තථාගත','සම්බුදු','පසේබුදු')),
 'dukkha':(('දුක්ඛ','දුඛ'),('දුක','දුක්','දුක්ඛ','දුඃඛ')),
 'dana':(('දාන','දානා'),('දාන','දන්','දීම','දෙන්නේ','දෙන්න')),
 'pandita':(('පණ්ඩිත','මෙධාවි','සුමෙධස','විඤ්ඤූ','ධීර'),('පණ්ඩිත','ප්‍රාඥ','නුවණැත්තා','නුවණැත්ත','නුවණැති','නැණැති')),
}
# Replace overbroad aliases rather than merely appending. "ඇත්" matches
# "ඇත්ත" and "ඇත්තා"; neither spelling alone says "elephant".
REPLACE={'sacca','elephant','kamma','dana'}
COMPOUNDS={
 'sacca': 'දමසච්චෙන අරියසච්චානි',
 'panna': 'ගම්භීරපඤ්ඤං දුප්පඤ්ඤො අපඤ්ඤස්ස',
 'citta': 'අනවට්ඨිතචිත්තස්ස අනවස්සුතචිත්තස්ස සචිත්තපරියොදපනං සචිත්තමනුරක්ඛථ සන්තචිත්තස්ස',
 'tanha': 'වීතතණ්හො භොගතණ්හාය',
 'magga': 'සන්තිමග්ගමෙව අට්ඨඞ්ගිකමග්ගං',
 'kamma': 'නිහීනකම්මා සුචිකම්මස්ස පාපකම්මිනො',
 'akusala': 'පුඤ්ඤපාපපහීණස්ස බාහිතපාපො',
 'buddha': 'තම්බුද්ධමනන්තගොචරං සම්බුද්ධානං',
 'dukkha': 'සබ්බදුක්ඛා සබ්බදුක්ඛං පරදුක්ඛූපදානෙන',
 'dana': 'සබ්බදානං ධම්මදානං',
}
def forms(legacy,k):
    old=legacy[k]
    if k not in ADD:
        return old
    if k in REPLACE:
        return ADD[k]
    return tuple(tuple(dict.fromkeys(a+b)) for a,b in zip(old,ADD[k]))

def sides(row,k,legacy):
    pa,si=forms(legacy,k)
    ptext=row['pali']
    return (match(ptext,pa) or bool(set(tokens(ptext)) & set(COMPOUNDS.get(k,'').split())),
            match(row['sinhala'],si))

# Stricter portable forms for terms with short, ambiguous prefixes. These
# bounds apply to the cross-corpus backfill, not the original audited rules.
PORTABLE_OVERRIDES={
 'buddha':(('බුද්ධ','තථාගත','සම්බුද්ධ'),('බුද්ධ','බුදු','තථාගත','සම්බුදු')),
 'jhana':(('ඣාන','ඣාය'),('ධ්‍යාන','දැහැන්')),
 'dana':(('දාන',),('දාන','දන්')),
 'dosa':(('දොස',),('ද්වේෂ','ද්වෙෂ')),
 'flower':(('පුප්ඵ',),('මල්','පුෂ්ප')),
 'river':(('නදී','සරිතා'),('ගඟ','ගංගා')),
 'sleep':(('නිද්දා','සුපති','සුපන්ති'),('නින්ද','නිදා')),
 'divine':(('දෙවතා','දෙවා','දෙවො'),('දෙවිය','දෙවිවරු','දෙවතා')),
 'marana':(('මරණ','මච්චු'),('මරණ','මිය','මැරෙ')),
 'samsara':(('සංසාර','සංසර'),('සංසාර','සසර')),
}
PORTABLE_EXACT={
 'becoming':(('භව','භවො','භවං','භවෙ','භවස්ස','භවෙන','භවා','පුනබ්භවං','පුනබ්භවො'),
             ('භව','භවය','භවයෙහි','භවයට','භවයෙන්','පුනර්භවය','පුනබ්භවය')),
 'mara':(('මාර','මාරො','මාරං','මාරෙන','මාරස්ස','මාරතො'),
         ('මාර','මාරයා','මාරයාගේ','මාරයාට','මාරයාගෙන්','මරු','මරහු')),
}

def canonical_sides(row,key,lexicon):
    """Portable bilingual evidence for newly enabled targets and shared probes."""
    if key in PHRASE_FORMS:
        return tuple(phrase_match(row[lang],allowed) for lang,allowed in zip(('pali','sinhala'),PHRASE_FORMS[key]))
    if key in EXACT_FORMS:
        return tuple(not set(tokens(row[lang])).isdisjoint(allowed)
                     for lang,allowed in zip(('pali','sinhala'),EXACT_FORMS[key]))
    if key in PORTABLE_EXACT:
        return tuple(not set(tokens(row[lang])).isdisjoint(allowed)
                     for lang,allowed in zip(('pali','sinhala'),PORTABLE_EXACT[key]))
    if key in PORTABLE_OVERRIDES:
        p,s=PORTABLE_OVERRIDES[key]
        return match(row['pali'],p),match(row['sinhala'],s)
    return sides(row,key,lexicon)

def baseline_pairs():
    path=ROOT/'docs/mention-cohort-v2.tsv'
    cohorts={}
    for line in path.read_text(encoding='utf-8').splitlines()[1:]:
        ref,term,reason=line.split('\t')
        cohorts[ref,term]=reason
    return cohorts

def diagnostics(approved,reviewed):
    old=baseline_pairs()
    approved_keys={(e['sutta_ref'],e['target_id']) for e in approved if e['relation_type']=='mentions'}
    pending_keys={(e['sutta_ref'],e['target_id']) for e in reviewed if e['relation_type']=='mentions'}
    cohort=set(old)
    assert len(cohort)==1040 and cohort <= approved_keys|pending_keys
    label_counts=Counter(t for _,t in cohort)
    return {
      'baseline_v2_flagged_mentions':len(cohort),
      'now_verified':len(cohort & approved_keys),
      'still_in_review':len(cohort & pending_keys),
      'top_15_baseline_entities':[
         {'entity':t,'baseline_flagged':n,
          'baseline_pali_only':sum(k[1]==t and v=='pali_only' for k,v in old.items()),
          'baseline_sinhala_only':sum(k[1]==t and v=='sinhala_only' for k,v in old.items()),
          'baseline_neither':sum(k[1]==t and v=='neither' for k,v in old.items()),
          'now_verified':sum(k[1]==t for k in cohort & approved_keys),
          'still_in_review':sum(k[1]==t for k in cohort & pending_keys)}
         for t,n in sorted(label_counts.items(),key=lambda a:(-a[1],a[0]))[:15]]
    }
