"""Extract explicit, bounded assertions plus bilingual concept mentions."""
import json
from ingest_bjt import INDEX, ROOT, dump

GRAPH=ROOT/'graph'
TYPE_SET={'Person','Place','Concept','Sutta','Event'}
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
 ('dhp277','sankhara','anicca','described_as'):(('සබ්බෙ සඞ්ඛාරා අනිච්චා',),('සියලු සංස්කාරයෝ අනිත්‍යයහ',)),
 ('dhp278','sankhara','dukkha','described_as'):(('සබ්බෙ සඞ්ඛාරා දුක්ඛා',),('සියලු සංස්කාරයෝ','දුක්හ')),
 ('dhp5','avera','vera','quells'):(('අවෙරෙන ච සම්මන්ති',),('අවෛරයෙන්','සංහිඳෙත්')),
 ('dhp279','dhamma','anatta','described_as'):(('සබ්බෙ ධම්මා අනත්තා',),('සියලු ධර්මයෝ',)),
}
def node(id,type,pali,si,en,description):
    return dict(id=id,type=type,name_pali=pali,name_sinhala=si,name_en=en,description=description)

def edge(row,s,t,r):
    return dict(source_id=s,target_id=t,relation_type=r,sutta_ref=row['id'],evidence_quote_pali=row['pali'],evidence_quote_sinhala=row['sinhala'],status='needs_review')

def extract(index):
    nodes=[node(k,'Concept',*labels,'BJT pilot concept') for k,labels in LABELS.items()]
    candidates=[]
    for row in index['verses']:
        r=row['id']
        n=r[3:]
        nodes.append(node(r,'Sutta',f'ධම්මපද {n}',f'ධම්මපද ගාථා {n}',f'Dhammapada {n}','Canonical Dhammapada verse'))
        for k,(pa,si) in LEX.items():
            if any(x in row['pali'] for x in pa) or any(x in row['sinhala'] for x in si):
                candidates.append(edge(row,r,k,'mentions'))
        for ref,s,t,rel in SEMANTIC:
            if r==ref:
                candidates.append(edge(row,s,t,rel))
    return nodes,candidates

if __name__=='__main__':
    nodes,candidates=extract(json.loads(INDEX.read_text(encoding='utf-8')))
    dump(GRAPH/'candidate_nodes.json',nodes)
    dump(GRAPH/'candidate_edges.json',candidates)
    print(f'Extracted {len(nodes)} nodes and {len(candidates)} edge candidates; all initially needs_review')

