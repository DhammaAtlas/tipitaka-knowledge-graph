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

def udana_mention_sides(row,key):
    forms=UD_MENTIONS.get(key)
    return tuple(match(row[lang],forms[i]) for i,lang in enumerate(('pali','sinhala'))) if forms else (False,False)

def udana_mention(row,key):
    return all(udana_mention_sides(row,key))

def contextual_epithet(row,key):
    if (rule:=EPITHETS.get((row['id'],key))) is None:
        return False
    return all(x in row['pali'] for x in rule[0]) and all(x in row['sinhala'] for x in rule[1])
