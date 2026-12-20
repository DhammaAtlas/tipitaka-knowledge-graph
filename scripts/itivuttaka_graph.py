"""Conservative lexical Itivuttaka mentions and exact curated semantics."""
from pathlib import Path
from lexicon import match
from reviewed_semantics import fingerprint
from udana_graph import UD_MENTIONS

ROOT=Path(__file__).resolve().parents[1]
def table(name):
    return (ROOT/'graph'/name).read_text(encoding='utf-8').splitlines()

ITI_LABELS={k:(si,pa) for k,si,pa in (row.split('\t') for row in table('itivuttaka_semantic_labels.tsv'))}
SEMANTIC_ITI={}
for record in table('itivuttaka_semantic_rules.tsv'):
    ref,s,t,rel,scope,digest=record.split('\t')
    key=(ref,s,t,rel)
    if key in SEMANTIC_ITI or s==t or not scope or len(digest)!=64:
        raise ValueError(f'Invalid Itivuttaka semantic rule {key}')
    SEMANTIC_ITI[key]=(scope,digest)

ITI_MENTIONS={
 **UD_MENTIONS,
 'lobha':(('ලොභ','ලොභග්ගි'),('ලෝභ','ලොභ')),
 'dosa':(('දොස','දොසග්ගි'),('ද්වේෂ','ද්වෙෂ')),
 'moha':(('මොහ','මොහග්ගි'),('මෝහ','මොහ')),
 'kodha':(('කොධ','කුද්ධ'),('ක්‍රෝධ','කිප')),
 'lust':(('රාග','රාගග්ගි'),('රාග',)),
 'akusala':(('අකුසල','පාප'),('අකුශල','අකුසල','අකුසල්','පාප','පව්')),
 'kusala':(('කුසල',),('කුශල','කුසල','කුසල්')),
 'punna':(('පුඤ්ඤ',),('පින්','පිණ','පුණ්‍ය')),
 'dana':(('දාන',),('දාන','දන්','දීම')),
 'sukha':(('සුඛ','සොමනස්ස'),('සැප','සුව','සුඛ')),
 'fear':(('භය',),('භය','බිය')),
 'grief':(('සොක',),('ශෝක','සෝක')),
 'magga':(('මග්ග',),('මග','මඟ','මාර්ග','මාර්‍ග')),
 'samsara':(('සංසාර','සංසර'),('සංසාර','සසර')),
 'jara':(('ජරා',),('ජරා','මහලු')),
 'marana':(('මරණ','මච්චු'),('මරණ','මරු','මිය')),
 'feeling':(('වෙදනා',),('වේදනා',)),
 'contact':(('ඵස්ස',),('පහස','ස්පර්ශ')),
 'ignorance':(('අවිජ්ජා',),('අවිද්‍යා','අවිජ්ජා')),
 'becoming':(('භව',),('භව',)),
 'mara':(('මාර','පාපිම'),('මාර','මරු')),
 'buddha':(('බුද්ධ','තථාගත','සම්මාසම්බුද්ධ'),('බුද්ධ','බුදු','තථාගත')),
 'arahant':(('අරහං','අරහත','අරහන්ත'),('අර්හත්','රහත්','අරහත්')),
}
# These checked inflected source forms are matched as whole Sinhala-script
# Pāli tokens. The Sinhala counterpart remains mandatory; no substring shortcut.
COMPLETE_FORMS={
 'citta':{'පදුට්ඨචිත්තං','පසන්නචිත්තං','චෙතොසමථමනුයුත්තා'},
 'tanha':{'තණ්හාසඤ්ඤොජනං','තණ්හාසංයොජනං'},
 'ignorance':{'අවිජ්ජානීවරණං'},
}
def iti_mention(row,key):
    forms=ITI_MENTIONS.get(key)
    if not forms or not match(row['sinhala'],forms[1]):
        return False
    if match(row['pali'],forms[0]):
        return True
    if key in COMPLETE_FORMS:
        from lexicon import tokens
        return bool(set(tokens(row['pali']))&COMPLETE_FORMS[key])
    return False

def add_itivuttaka(index,node,edge,nodes,candidates):
    iti=index['itivuttaka']
    nodes.extend(node(k,'Concept',pa,si,k.replace('_',' ').title(),
                      'Verse-scoped analytic label with an editorial Pāli rendering; not a verbatim source quote')
                 for k,(si,pa) in ITI_LABELS.items())
    nodes.extend(node(c['id'],'Vagga',c['pali'],c['sinhala'],f"Itivuttaka {c['nipata']}.{c['number']}",
                      'Native Itivuttaka text group')
                 for c in iti['chapters'])
    rows={r['id']:r for r in iti['segments']}
    for s in iti['suttas']:
        nodes.append(node(s['id'],'Sutta',s['pali'],s['sinhala'],f"Itivuttaka {s['id'][3:]}",
                          'Canonical Itivuttaka discourse'))
        candidates.append(edge(rows[s['first_segment_ref']],s['id'],s['chapter_id'],'part_of'))
    for row in iti['segments']:
        ref=row['id']
        nodes.append(node(ref,'Segment','ඉතිවුත්තක පාඨභාගො','ඉතිවුත්තක කොටස',f"Itivuttaka {ref[3:].replace('#s',' / segment ')}",
                          'One verbatim aligned BJT source row; not a whole discourse'))
        candidates.append(edge(row,ref,row['sutta_id'],'part_of'))
        for key in ITI_MENTIONS:
            if iti_mention(row,key):
                candidates.append(edge(row,ref,key,'mentions'))
    for (ref,s,t,r),(_,digest) in SEMANTIC_ITI.items():
        if ref not in rows or fingerprint(rows[ref])!=digest:
            raise ValueError(f'Itivuttaka curated source row changed: {ref}')
        candidates.append(edge(rows[ref],s,t,r))
