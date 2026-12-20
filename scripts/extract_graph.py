"""Extract explicit, bounded assertions plus bilingual concept mentions."""
import json
from lexicon import entries, match
from reviewed_lexicon import sides, baseline_pairs
from reviewed_semantics import BY_VERSE, LABELS_V3
from itivuttaka_graph import add_itivuttaka
from udana_graph import add_udana, contextual_epithet
from ingest_bjt import INDEX, ROOT, dump

GRAPH=ROOT/'graph'
TYPE_SET={'Person','Place','Concept','Sutta','Event','Vagga','Verse','Segment'}
LABELS={
 'dukkha':('දුක්ඛ','දුක','Suffering'),
 'nibbana':('නිබ්බාණ','නිවන්','Nibbāna'),
 'kamma':('කම්ම','කර්ම','Kamma'),
 'sati':('සති','සිහිය','Mindfulness'),
 'anicca':('අනිච්ච','අනිත්‍ය','Impermanence'),
 'anatta':('අනත්තා','අනාත්ම','Not-self'),
 'sankhara':('සඞ්ඛාරා','සංස්කාර','Conditioned formations'),
 'sukha':('සුඛ','සුව','Happiness'),
 'vera':('වෙර','වෛරය','Hostility'),
 'avera':('අවෙර','අවෛරය','Non-hostility'),
 'dhamma':('ධම්ම','ධර්ම','Dhammas'),
}
# Conservative substring variants in the Sinhala-script BJT. A lexical hit is
# a mention, never proof of a claimed doctrinal relation by itself.
LEX={
 'dukkha':(('දුක්ඛ',),('දුක','දුක්')),
 'nibbana':(('නිබ්බාණ',),('නිවන්','නිර්‍වාණ','නිර්වාණ')),
 'kamma':(('කම්ම',),('කර්‍ම','කර්ම')),
 'sati':(('සතිමා','සතිමතො','සතිං','සතී'),('සිහි','ස්මෘති')),
 'anicca':(('අනිච්ච',),('අනිත්‍ය','අනිත්')),
 'anatta':(('අනත්තා',),('අනාත්ම',)),
 'sankhara':(('සඞ්ඛාර',),('සංස්කාර',)),
 'sukha':(('සුඛ',),('සුව','සැප')),
}
# Whitelisted bilingual phrase predicates for a deliberately small semantic pilot.
SEMANTIC={
 ('dhp21','appamada','pamada','contrasts_with'):(('අප්පමාදො අමතපදං','පමාදො මච්චුනො පදං'),('නොපමා බව','පමා බව','මරණයට කරුණු')),
 ('dhp35','mind_tamed','sukha','leads_to'):(('චිත්තං දන්තං සුඛාවහං',),('සිත දැමුනේ','සුව','එළවන්නේ')),
 ('dhp282','training','panna','leads_to'):(('යොගා වෙ ජායතී භූරි',),('යෙදීමෙන්','නුවණ ඒකාන්තයෙන් උපදී')),
 ('dhp338','tanha','dukkha','causes'):(('තණ්හානුසයෙ අනූහතෙ','නිබ්බත්තති දුක්ඛමිදං'),('තෘෂ්ණාවගේ අනුශය සිඳ නොපියන','දුඃඛජාතය නැවත නැවතත් උපදී')),
 ('dhp354','tanha_ending','dukkha','quells'):(('තණ්හක්ඛයො සබ්බදුක්ඛං ජිනාති',),('තෘෂ්ණාක්‍ෂයය','සියලු දුක් පරදවයි')),
 ('dhp277','sankhara','anicca','described_as'):(('සබ්බෙ සඞ්ඛාරා අනිච්චා',),('සියලු සංස්කාරයෝ අනිත්‍යයහ',)),
 ('dhp278','sankhara','dukkha','described_as'):(('සබ්බෙ සඞ්ඛාරා දුක්ඛා',),('සියලු සංස්කාරයෝ','දුක්හ')),
 ('dhp5','avera','vera','quells'):(('අවෙරෙන ච සම්මන්ති',),('අවෛරයෙන්','සංහිඳෙත්')),
 ('dhp279','dhamma','anatta','described_as'):(('සබ්බෙ ධම්මා අනත්තා',),('සියලු ධර්මයෝ',)),
}
BASELINE_LEX=LEX.copy()
LEX={
 **LEX,
 'dukkha':(('දුක්ඛ','දුක්ඛා'),('දුක','දුක්','දුක්ඛ','දුඃඛ','දුකෙ','දුකෙහි')),
 'nibbana':(('නිබ්බාණ','නිබ්බාන'),('නිවන','නිවන්','නිර්වාණ','නිර්‍වාණ')),
 'kamma':(('කම්ම',),('කර්ම','කර්‍ම','කම්ම','කම්','ක්‍රියා','ක්‍රියාකර්ම')),
 'sati':(('සතිමා','සතිමත','සතිං','සතී','සතො','සතා','සති'),('සිහි','සිහිය','ස්මෘති')),
 'sankhara':(('සඞ්ඛාර','සංඛාර'),('සංස්කාර','සඞ්ඛාර','සකස්')),
 'sukha':(('සුඛ','සුඛා'),('සුව','සැප','සුඛ')),
}
CONCEPT_TYPES={}
for k,labels,pa,si,typ in entries():
    if k in LABELS:
        raise ValueError(f'Duplicate lexicon key: {k}')
    LABELS[k]=labels
    LEX[k]=(pa,si)
    CONCEPT_TYPES[k]=typ

VAGGA_EN=('Pairs','Heedfulness','Mind','Flowers','Fools','The Wise','Arahants','Thousands','Evil','Violence','Ageing','Self','The World','The Buddha','Happiness','The Dear','Anger','Impurities','The Just','The Path','Miscellaneous','Hell','The Elephant','Craving','The Monk','The Brahmin')

def node(id,type,pali,si,en,description):
    return dict(id=id,type=type,name_pali=pali,name_sinhala=si,name_en=en,description=description)

def edge(row,s,t,r):
    return dict(source_id=s,target_id=t,relation_type=r,sutta_ref=row['id'],evidence_quote_pali=row['pali'],evidence_quote_sinhala=row['sinhala'],status='needs_review')

def extract(index):
    nodes=[node(k,CONCEPT_TYPES.get(k,'Concept'),*labels,'BJT pilot concept') for k,labels in LABELS.items()]
    nodes.extend(node(c['id'],'Vagga',c['pali'],c['sinhala'],VAGGA_EN[c['number']-1],f"Dhammapada chapter {c['number']}") for c in index['chapters'])
    nodes.extend(node(k,'Concept',pa,si,k.replace('_',' ').title(),'Verse-scoped analytic label with an editorial Pāli rendering; not a verbatim source quote') for k,(si,pa) in LABELS_V3.items())
    prior=baseline_pairs()
    candidates=[]
    for row in index['verses']:
        r=row['id']
        n=r[3:]
        nodes.append(node(r,'Verse',f'ධම්මපද {n}',f'ධම්මපද ගාථා {n}',f'Dhammapada {n}','Canonical Dhammapada verse'))
        candidates.append(edge(row,r,row['chapter_id'],'part_of'))
        for k,(pa,si) in LEX.items():
            if contextual_epithet(row,k) or (r,k) in prior or any(sides(row,k,LEX)) or match(row['pali'],pa) or match(row['sinhala'],si) or (k in BASELINE_LEX and (any(x in row['pali'] for x in BASELINE_LEX[k][0]) or any(x in row['sinhala'] for x in BASELINE_LEX[k][1]))):
                candidates.append(edge(row,r,k,'mentions'))
        for _,s,t,rel in BY_VERSE.get(r, ()):
            candidates.append(edge(row,s,t,rel))
        for ref,s,t,rel in SEMANTIC:
            if r==ref:
                candidates.append(edge(row,s,t,rel))
    add_udana(index,node,edge,nodes,candidates)
    add_itivuttaka(index,node,edge,nodes,candidates)
    return nodes,candidates

if __name__=='__main__':
    nodes,candidates=extract(json.loads(INDEX.read_text(encoding='utf-8')))
    dump(GRAPH/'candidate_nodes.json',nodes)
    dump(GRAPH/'candidate_edges.json',candidates)
    print(f'Extracted {len(nodes)} nodes and {len(candidates)} edge candidates; all initially needs_review')

