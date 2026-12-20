"""Curated Udāna links and source-structural nodes. All receipts index native rows."""
from pathlib import Path
from reviewed_semantics import fingerprint
from lexicon import match

ROOT=Path(__file__).resolve().parents[1]
def lines(name):
    return (ROOT/'graph'/name).read_text(encoding='utf-8').splitlines()

def _rules():
    compiled={}
    for line in lines('udana_semantic_rules.tsv'):
        ref,source,target,rel,scope,digest=line.split('\t')
        key=(ref,source,target,rel)
        if key in compiled or source==target or not scope or len(digest)!=64:
            raise ValueError(f'Invalid Udāna rule: {key}')
        compiled[key]=(scope,digest)
    return compiled

SEMANTIC_UD=_rules()
UD_LABELS_V5={k:(si,pa) for k,si,pa in (line.split('\t') for line in lines('udana_semantic_labels.tsv'))}
EPITHETS={
 ('dhp21','nibbana'):(('අමතපදං',),('නිර්‍වාණාධිගම',)),
 ('dhp114','nibbana'):(('අමතං පදං',),('මරණරහිත පදය','මහානිර්‍වාණය')),
 ('dhp126','arahant'):(('අනාසවා',),('ක්‍ෂය කළ ආස්‍රව ඇති රහත්හු',)),
}

# Narrow surface forms only for the first Udāna cross-text bridge pass.
# No translation-only hint or unanalyzed internal compound becomes a mention.
UD_MENTIONS={
 'citta':(('චිත්ත','චෙතස','චෙතො','මනසා','මනසො'),('සිත','සිත්','චිත්ත')),
 'dukkha':(('දුක්ඛ','දුඛ'),('දුක්','දුක','දුඃඛ')),
 'nibbana':(('නිබ්බාන','නිබ්බාණ','පරිනිබ්බ'),('නිවන','නිවණ','නිවන්','නිර්වාණ','පරිනිර්වාණ','පිරිනිව')),
 'tanha':(('තණ්හ','තසිණ'),('තෘෂ්ණා','තණ්හා')),
 'panna':(('පඤ්ඤ',),('ප්‍රඥා','නුවණ','නැණ')),
 'sila':(('සීල',),('ශීල','සීල','සිල්')),
 'metta':(('මෙත්ත',),('මෛත්‍රි','මෛත්‍රී','මෙත්')),
 'sati':(('සතීමා','සතිමා','සතිමත','සතිං'),('සිහි','ස්මෘති')),
 'appamada':(('අප්පමාද','අප්පමත්ත'),('අප්‍රමාද','නොපමා','නො පමා')),
 'kamma':(('කම්ම',),('කර්ම','කම්ම')),
}

def udana_mention(row,key):
    forms=UD_MENTIONS.get(key)
    return bool(forms and match(row['pali'],forms[0]) and match(row['sinhala'],forms[1]))

def contextual_epithet(row,key):
    if (rule:=EPITHETS.get((row['id'],key))) is None:
        return False
    return all(x in row['pali'] for x in rule[0]) and all(x in row['sinhala'] for x in rule[1])

def add_udana(index,node,edge,nodes,candidates):
    ud=index['udana']
    nodes.extend(node(k,'Concept',pa,si,k.replace('_',' ').title(),
                      'Verse-scoped analytic label with an editorial Pāli rendering; not a verbatim source quote')
                 for k,(si,pa) in UD_LABELS_V5.items())
    nodes.extend(node(c['id'],'Vagga',c['pali'],c['sinhala'],c['english'],f"Udāna chapter {c['number']}")
                 for c in ud['chapters'])
    rows={r['id']:r for r in ud['segments']}
    for s in ud['suttas']:
        nodes.append(node(s['id'],'Sutta',s['pali'],s['sinhala'],f"Udāna {s['id'][2:]}",'Canonical Udāna discourse'))
        candidates.append(edge(rows[s['first_segment_ref']],s['id'],s['chapter_id'],'part_of'))
    for row in ud['segments']:
        ref=row['id']
        nodes.append(node(ref,'Segment','උදාන පාඨභාගො','උදාන කොටස',f"Udāna {ref[2:].replace('#s',' / segment ')}",
                          'One verbatim aligned BJT source row; not a whole discourse'))
        candidates.append(edge(row,ref,row['sutta_id'],'part_of'))
        for key in UD_MENTIONS:
            if udana_mention(row,key):
                candidates.append(edge(row,ref,key,'mentions'))
    for (ref,s,t,r),(_,digest) in SEMANTIC_UD.items():
        if ref not in rows or fingerprint(rows[ref])!=digest:
            raise ValueError(f'Udāna curated source row changed: {ref}')
        candidates.append(edge(rows[ref],s,t,r))

def structure_valid(row,s,t,known):
    if row['id'].startswith('dhp'):
        return s==row['id'] and t==row['chapter_id'] and known[s]['type']=='Verse' and known[t]['type']=='Vagga'
    if known[s]['type']=='Segment':
        return s==row['id'] and t==row['sutta_id'] and known[t]['type']=='Sutta'
    return (s==row['sutta_id'] and row['id']==f'{s}#s01' and t==row['chapter_id']
            and known[s]['type']=='Sutta' and known[t]['type']=='Vagga')
