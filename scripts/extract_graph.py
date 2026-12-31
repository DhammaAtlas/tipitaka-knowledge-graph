"""Extract explicit, bounded assertions plus bilingual concept mentions."""
import json
from lexicon import entries, match
from ontology_headwords import NEW_LABELS, EXACT_FORMS
from reviewed_lexicon import sides, baseline_pairs, canonical_sides
from reviewed_semantics import V3, LABELS_V3
from packs import PACKS, ENTITY_TYPES, CANONICAL_PROMOTIONS
from itivuttaka_graph import ITI_LABELS, SEMANTIC_ITI, ITI_MENTIONS, iti_mention_sides
from udana_graph import UD_LABELS_V5, SEMANTIC_UD, contextual_epithet, UD_MENTIONS, udana_mention_sides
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

for k,labels in NEW_LABELS.items():
    if k in LABELS:
        raise ValueError(f'Duplicate new ontology headword: {k}')
    LABELS[k]=labels
    LEX[k]=EXACT_FORMS[k]

VAGGA_EN=('Pairs','Heedfulness','Mind','Flowers','Fools','The Wise','Arahants','Thousands','Evil','Violence','Ageing','Self','The World','The Buddha','Happiness','The Dear','Anger','Impurities','The Just','The Path','Miscellaneous','Hell','The Elephant','Craving','The Monk','The Brahmin')

def node(id,type,pali,si,en,description):
    obj=dict(id=id,type=type,name_pali=pali,name_sinhala=si,name_en=en,description=description)
    if type in ENTITY_TYPES:
        obj['node_tier']='canonical' if id in LABELS or id in CANONICAL_PROMOTIONS else 'contextual_phrase'
    return obj

def mention_sides(adapter,row,key):
    if key in EXACT_FORMS:
        return canonical_sides(row,key,CANONICAL_TERMS)
    if adapter=='dhp':
        if contextual_epithet(row,key):
            return True,True
        if key in LEX:
            return sides(row,key,LEX)
    elif adapter=='ud' and key in UD_MENTIONS:
        return udana_mention_sides(row,key)
    elif adapter=='iti' and key in ITI_MENTIONS:
        return iti_mention_sides(row,key)
    elif adapter not in {'dhp','ud','iti'} and key in FORMER_PILOT_TERMS:
        return sides(row,key,LEX)
    return canonical_sides(row,key,CANONICAL_TERMS) if key in CANONICAL_TERMS else (False,False)

def mention_candidates(pack,rows,prior):
    terms=TERMS[pack.adapter]
    for row in rows:
        ref=row['id']
        for k,forms in terms.items():
            if any(mention_sides(pack.adapter,row,k)) or (
                pack.adapter=='dhp' and k not in EXACT_FORMS and ((ref,k) in prior or match(row['pali'],forms[0]) or match(row['sinhala'],forms[1])
                or (k in BASELINE_LEX and any(any(x in row[lang] for x in BASELINE_LEX[k][i])
                                              for i,lang in enumerate(('pali','sinhala')))))):
                yield edge(row,ref,k,'mentions')

def edge(row,s,t,r):
    return dict(source_id=s,target_id=t,relation_type=r,sutta_ref=row['id'],evidence_quote_pali=row['pali'],evidence_quote_sinhala=row['sinhala'],status='needs_review')

# Keep existing receipt-scoped and book-specific aliases, but all books now
# search the complete canonical inventory, including the promoted concepts.
FORMER_PILOT_TERMS=frozenset(UD_MENTIONS)
PROMOTED_TERMS={
    'becoming':(('භව',),('භව',)),
    'contact':(('ඵස්ස',),('පහස','ස්පර්ශ')),
    'feeling':(('වෙදනා',),('වේදනා','වෙදනා')),
    'ignorance':(('අවිජ්ජා',),('අවිද්‍යා','අවිජ්ජා')),
    'lust':(('රාග',),('රාග',)),
    **{k:pair for k,pair in EXACT_FORMS.items() if k not in NEW_LABELS},
}
if set(PROMOTED_TERMS)!=set(CANONICAL_PROMOTIONS):
    raise ValueError('Promoted ontology headwords and lexical inventory differ')
CANONICAL_TERMS={**LEX,**PROMOTED_TERMS,
    'vera':(('වෙර',),('වෛර','වෙර')),
    'avera':(('අවෙර',),('අවෛර','අවෙර')),
    'dhamma':(('ධම්ම',),('ධර්ම','ධම්ම')),
}
if set(CANONICAL_TERMS)!=set(LABELS)|set(CANONICAL_PROMOTIONS):
    raise ValueError('Canonical nodes and lexical inventory differ')
_PACK_TERMS={'ud':UD_MENTIONS,'iti':ITI_MENTIONS}
TERMS={p.adapter:{**CANONICAL_TERMS,**_PACK_TERMS.get(p.adapter,{})} for p in PACKS}
PHRASE_LABELS={'dhp':LABELS_V3,'ud':UD_LABELS_V5,'iti':ITI_LABELS,'snp':{},'snp-2':{},'snp-3':{},'snp-4':{},'snp-5':{},'khp':{},'thag':{},'thag-2':{},'thag-3':{},'thag-4':{},'thag-5':{},'thag-6':{},'thag-7':{},'thag-8':{},'thag-9':{},'thag-10':{}}
PHRASE_LABELS['jat-20']={'parental_care':('මවුපිය උපස්ථානය','මාතාපිතුපාරිචරියා'),'parental_neglect':('මවුපිය උපස්ථාන නොකිරීම','මාතාපිතුඅපරිචරියා')}
# Promotions change metadata only; existing corpus labels and rules remain authoritative.
for _promoted_id,_expected_pali in CANONICAL_PROMOTIONS.items():
    _phrase_forms=[pa for labels in PHRASE_LABELS.values() for key,(_,pa) in labels.items() if key==_promoted_id]
    if _promoted_id in LABELS or _phrase_forms!=[_expected_pali]:
        raise ValueError(f'Canonical promotion must match one existing contextual label: {_promoted_id}')

SEMANTIC_SNP={}
for _raw_rule in (GRAPH/'suttanipata_semantic_rules.tsv').read_text(encoding='utf-8').splitlines():
    _ref,_source,_target,_predicate,_scope,_digest=_raw_rule.split('	')
    _rule=(_ref,_source,_target,_predicate)
    if _rule in SEMANTIC_SNP or _source==_target or not _scope or len(_digest)!=64:
        raise ValueError(f'Invalid Sutta Nipāta semantic rule: {_rule}')
    SEMANTIC_SNP[_rule]=(_scope,_digest)
FINGERPRINT_RULES={'dhp':V3,'ud':SEMANTIC_UD,'iti':SEMANTIC_ITI,'snp':SEMANTIC_SNP,'snp-2':{k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('snp2.')},'snp-3':{k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('snp3.')},'snp-4':{k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('snp4.')},'snp-5':{k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('snp5.')},'khp':{k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('khp')}}
FINGERPRINT_RULES['thag']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('thag1.')}
FINGERPRINT_RULES['thag-2']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('thag2.')}
FINGERPRINT_RULES['thag-3']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('thag3.')}
FINGERPRINT_RULES['thag-4']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('thag4.')}
FINGERPRINT_RULES['thag-5']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('thag5.')}
FINGERPRINT_RULES['thag-6']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('thag6.')}
FINGERPRINT_RULES['thag-7']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('thag7.')}
FINGERPRINT_RULES['thag-8']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('thag8.')}
FINGERPRINT_RULES['thag-9']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('thag9.')}
FINGERPRINT_RULES['thag-10']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('thag10.')}
FINGERPRINT_RULES['thag-11']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('thag11.')}
FINGERPRINT_RULES['thag-12']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('thag12.')}
FINGERPRINT_RULES['thag-13']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('thag13.')}
FINGERPRINT_RULES['thag-14']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('thag14.')}
FINGERPRINT_RULES['thag-16']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('thag16.')}
FINGERPRINT_RULES['thag-20']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('thag20.')}
FINGERPRINT_RULES['thag-30']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('thag30.')}
FINGERPRINT_RULES['thag-40']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('thag40.')}
FINGERPRINT_RULES['thag-50']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('thag50.')}
FINGERPRINT_RULES['thag-60']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('thag60.')}
FINGERPRINT_RULES['thag-70']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('thag70.')}
FINGERPRINT_RULES['thig']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('thig101.')}
FINGERPRINT_RULES['thig-3-4']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('thig102.')}
FINGERPRINT_RULES['thig-5']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('thig103.')}
FINGERPRINT_RULES['thig-6']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('thig104.')}
FINGERPRINT_RULES['thig-7']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('thig105.')}
FINGERPRINT_RULES['thig-8-11']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('thig106.')}
FINGERPRINT_RULES['mnd-2']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('mnd2.')}
for pack_id, ref_prefix in [('nc-6','nc7.'),('nc-7','nc8.'),('nc-8','nc9.'),('nc-9','nc10.'),('nc-10','nc11.'),('nc-11','nc12.'),('nc-12','nc13.'),('nc-13','nc14.'),('nc-16','nc17.'),('nc-15','nc16.'),('nc-14','nc15.')]:
    FINGERPRINT_RULES[pack_id]={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith(ref_prefix)}
FINGERPRINT_RULES['nc-5']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('nc6.')}
FINGERPRINT_RULES['nc-4']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('nc5.')}
FINGERPRINT_RULES['nc-3']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('nc4.')}
FINGERPRINT_RULES['nc-2']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('nc3.')}
FINGERPRINT_RULES['nc-1']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('nc2.')}
FINGERPRINT_RULES['nc']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('nc1.')}
FINGERPRINT_RULES['mnd-16']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('mnd16.')}
FINGERPRINT_RULES['mnd-15']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('mnd15.')}
FINGERPRINT_RULES['mnd-14']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('mnd14.')}
FINGERPRINT_RULES['mnd-13']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('mnd13.')}
FINGERPRINT_RULES['mnd-12']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('mnd12.')}
FINGERPRINT_RULES['mnd-11']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('mnd11.')}
FINGERPRINT_RULES['mnd-10']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('mnd10.')}
FINGERPRINT_RULES['mnd-9']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('mnd9.')}
FINGERPRINT_RULES['mnd-8']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('mnd8.')}
FINGERPRINT_RULES['mnd-7']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('mnd7.')}
FINGERPRINT_RULES['mnd-6']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('mnd6.')}
FINGERPRINT_RULES['mnd-5']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('mnd5.')}
FINGERPRINT_RULES['mnd-4']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('mnd4.')}
FINGERPRINT_RULES['mnd-3']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('mnd3.')}
FINGERPRINT_RULES['mnd']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('mnd1.')}
FINGERPRINT_RULES['jat-22-10']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('jat228.')}
FINGERPRINT_RULES['jat-22-9']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('jat227.')}
FINGERPRINT_RULES['jat-22-8']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('jat226.')}
FINGERPRINT_RULES['jat-22-7']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('jat225.')}
FINGERPRINT_RULES['jat-22-6']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('jat224.')}
FINGERPRINT_RULES['jat-22-5']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('jat223.')}
FINGERPRINT_RULES['jat-22-4']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('jat222.')}
FINGERPRINT_RULES['jat-22-3']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('jat221.')}
FINGERPRINT_RULES['jat-22-2']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('jat220.')}
FINGERPRINT_RULES['jat-22']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('jat22.')}
FINGERPRINT_RULES['jat-21-closing']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('jat210.')}
FINGERPRINT_RULES['jat-21']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('jat21.')}
FINGERPRINT_RULES['jat-20']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('jat20.')}
FINGERPRINT_RULES['jat-19']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('jat19.')}
FINGERPRINT_RULES['jat-18']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('jat18.')}
FINGERPRINT_RULES['jat-17']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('jat17.')}
FINGERPRINT_RULES['jat-16']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('jat16.')}
FINGERPRINT_RULES['jat-15']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('jat15.')}
FINGERPRINT_RULES['jat-14']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('jat14.')}
FINGERPRINT_RULES['jat-13']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('jat13.')}
FINGERPRINT_RULES['jat-12']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('jat12.')}
FINGERPRINT_RULES['jat-11']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('jat11.')}
FINGERPRINT_RULES['jat-10']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('jat10.')}
FINGERPRINT_RULES['jat-9']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('jat9.')}
FINGERPRINT_RULES['jat-8']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('jat8.')}
FINGERPRINT_RULES['jat-7']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('jat7.')}
FINGERPRINT_RULES['jat-6']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('jat6.')}
FINGERPRINT_RULES['jat-5']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('jat5.')}
FINGERPRINT_RULES['jat-4']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('jat4.')}
FINGERPRINT_RULES['jat-3']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('jat3.')}
FINGERPRINT_RULES['jat-2']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('jat2.')}
FINGERPRINT_RULES['jat']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('jat1.')}
FINGERPRINT_RULES['cp']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith(('cp1.','cp2.','cp3.'))}
FINGERPRINT_RULES['bv-closing']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('bv25.')}
FINGERPRINT_RULES['bv-22-24']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('bv22.')}
FINGERPRINT_RULES['bv-19-21']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('bv19.')}
FINGERPRINT_RULES['bv-16-18']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('bv16.')}
FINGERPRINT_RULES['bv-13-15']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('bv13.')}
FINGERPRINT_RULES['bv-10-12']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('bv10.')}
FINGERPRINT_RULES['bv-7-9']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('bv7.')}
FINGERPRINT_RULES['bv-4-6']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('bv4.')}
FINGERPRINT_RULES['bv-1-3']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('bv3.')}
FINGERPRINT_RULES['bv']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith(('bv1#','bv2#'))}
FINGERPRINT_RULES['pv-4']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('pv4.')}
FINGERPRINT_RULES['pv-3']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('pv3.')}
FINGERPRINT_RULES['pv-2']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('pv2.')}
FINGERPRINT_RULES['pv']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('pv1.')}
FINGERPRINT_RULES['vv-7']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('vv7.')}
FINGERPRINT_RULES['vv-6']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('vv6.')}
FINGERPRINT_RULES['vv-5']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('vv5.')}
FINGERPRINT_RULES['vv-4']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('vv4.')}
FINGERPRINT_RULES['vv-3']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('vv3.')}
FINGERPRINT_RULES['vv-2']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('vv2.')}
FINGERPRINT_RULES['vv']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('vv1.')}
FINGERPRINT_RULES['snp']={k:v for k,v in SEMANTIC_SNP.items() if k[0].startswith('snp1.')}
SEGMENT_TEXT={'ud':('උදාන','උදාන කොටස'),'iti':('ඉතිවුත්තක','ඉතිවුත්තක කොටස'),'snp':('සුත්තනිපාත','සූත්‍රනිපාත කොටස'),'snp-2':('සුත්තනිපාත','සූත්‍රනිපාත කොටස'),'snp-3':('සුත්තනිපාත','සූත්‍රනිපාත කොටස'),'snp-4':('සුත්තනිපාත','සූත්‍රනිපාත කොටස'),'snp-5':('සුත්තනිපාත','සූත්‍රනිපාත කොටස'),'khp':('ඛුද්දකපාඨ','ඛුද්දකපාඨ කොටස'),'thag':('ථෙරගාථා','ථේරගාථා කොටස'),'thag-2':('ථෙරගාථා','ථේරගාථා කොටස'),'thag-3':('ථෙරගාථා','ථේරගාථා කොටස'),'thag-4':('ථෙරගාථා','ථේරගාථා කොටස'),'thag-5':('ථෙරගාථා','ථේරගාථා කොටස'),'thag-6':('ථෙරගාථා','ථේරගාථා කොටස'),'thag-7':('ථෙරගාථා','ථේරගාථා කොටස'),'thag-8':('ථෙරගාථා','ථේරගාථා කොටස'),'thag-9':('ථෙරගාථා','ථේරගාථා කොටස'),'thag-10':('ථෙරගාථා','ථේරගාථා කොටස'), 'thag-11':('ථෙරගාථා','ථේරගාථා කොටස'), 'thag-12':('ථෙරගාථා','ථේරගාථා කොටස'), 'thag-13':('ථෙරගාථා','ථේරගාථා කොටස'), 'thag-14':('ථෙරගාථා','ථේරගාථා කොටස'), 'thag-16':('ථෙරගාථා','ථේරගාථා කොටස'), 'thag-20':('ථෙරගාථා','ථේරගාථා කොටස'), 'thag-30':('ථෙරගාථා','ථේරගාථා කොටස'), 'thag-40':('ථෙරගාථා','ථේරගාථා කොටස'), 'thag-50':('ථෙරගාථා','ථේරගාථා කොටස'), 'thag-60':('ථෙරගාථා','ථේරගාථා කොටස'), 'thag-70':('ථෙරගාථා','ථේරගාථා කොටස'), 'thig':('ථෙරීගාථා','ථේරීගාථා කොටස')}

SEGMENT_TEXT['thig-3-4']=SEGMENT_TEXT['thig-5']=SEGMENT_TEXT['thig-6']=SEGMENT_TEXT['thig-7']=SEGMENT_TEXT['thig-8-11']=SEGMENT_TEXT['thig']

SEGMENT_TEXT['jat-22-10']=SEGMENT_TEXT['jat-22-9']=SEGMENT_TEXT['jat-22-8']=SEGMENT_TEXT['jat-22-7']=SEGMENT_TEXT['jat-22-6']=SEGMENT_TEXT['jat-22-5']=SEGMENT_TEXT['jat-22-4']=SEGMENT_TEXT['jat-22-3']=SEGMENT_TEXT['jat-22-2']=SEGMENT_TEXT['jat-22']=SEGMENT_TEXT['jat-21-closing']=SEGMENT_TEXT['jat-21']=SEGMENT_TEXT['jat-20']=SEGMENT_TEXT['jat-19']=SEGMENT_TEXT['jat-18']=SEGMENT_TEXT['jat-17']=SEGMENT_TEXT['jat-16']=SEGMENT_TEXT['jat-15']=SEGMENT_TEXT['jat-14']=SEGMENT_TEXT['jat-13']=SEGMENT_TEXT['jat-12']=SEGMENT_TEXT['jat-11']=SEGMENT_TEXT['jat-10']=SEGMENT_TEXT['jat-9']=SEGMENT_TEXT['jat-8']=SEGMENT_TEXT['jat-7']=SEGMENT_TEXT['jat-6']=SEGMENT_TEXT['jat-5']=SEGMENT_TEXT['jat-4']=SEGMENT_TEXT['jat-3']=SEGMENT_TEXT['jat-2']=SEGMENT_TEXT['jat']=('ජාතක','ජාතක ගාථාව')
SEGMENT_TEXT['mnd-16']=SEGMENT_TEXT['mnd-15']=SEGMENT_TEXT['mnd-14']=SEGMENT_TEXT['mnd-13']=SEGMENT_TEXT['mnd-12']=SEGMENT_TEXT['mnd-11']=SEGMENT_TEXT['mnd-10']=SEGMENT_TEXT['mnd-9']=SEGMENT_TEXT['mnd-8']=SEGMENT_TEXT['mnd-7']=SEGMENT_TEXT['mnd-6']=SEGMENT_TEXT['mnd-5']=SEGMENT_TEXT['mnd-4']=SEGMENT_TEXT['mnd-3']=SEGMENT_TEXT['mnd-2']=SEGMENT_TEXT['mnd']=('මහානිද්දෙස','මහානිර්දේශ කොටස')
SEGMENT_TEXT['nc-14']=SEGMENT_TEXT['nc-15']=SEGMENT_TEXT['nc-16']=SEGMENT_TEXT['nc-10']=SEGMENT_TEXT['nc-11']=SEGMENT_TEXT['nc-12']=SEGMENT_TEXT['nc-13']=SEGMENT_TEXT['nc-6']=SEGMENT_TEXT['nc-7']=SEGMENT_TEXT['nc-8']=SEGMENT_TEXT['nc-9']=SEGMENT_TEXT['nc-5']=SEGMENT_TEXT['nc-4']=SEGMENT_TEXT['nc-3']=SEGMENT_TEXT['nc-2']=SEGMENT_TEXT['nc-1']=SEGMENT_TEXT['nc']=('චුල්ලනිද්දෙස','චූලනිර්දේශ කොටස')
SEGMENT_TEXT['cp']=('චරියාපිටක','චරියාපිටක කොටස')
SEGMENT_TEXT['bv-closing']=SEGMENT_TEXT['bv-22-24']=SEGMENT_TEXT['bv-19-21']=SEGMENT_TEXT['bv-16-18']=SEGMENT_TEXT['bv-13-15']=SEGMENT_TEXT['bv-10-12']=SEGMENT_TEXT['bv-7-9']=SEGMENT_TEXT['bv-4-6']=SEGMENT_TEXT['bv-1-3']=SEGMENT_TEXT['bv']=('බුද්ධවංස','බුද්ධවංශ කොටස')
SEGMENT_TEXT['pv-4']=SEGMENT_TEXT['pv-3']=SEGMENT_TEXT['pv-2']=SEGMENT_TEXT['pv']=('පෙතවත්ථු','ප්‍රේතවස්තු කොටස')
SEGMENT_TEXT['vv-7']=SEGMENT_TEXT['vv-6']=SEGMENT_TEXT['vv-5']=SEGMENT_TEXT['vv-4']=SEGMENT_TEXT['vv-3']=SEGMENT_TEXT['vv-2']=('විමානවත්ථු','විමානවස්තු කොටස')
SEGMENT_TEXT['vv']=('විමානවත්ථු','විමානවස්තු කොටස')

def extract_nodes(index):
    nodes=[node(k,CONCEPT_TYPES.get(k,'Concept'),*labels,('Canonical doctrinal headword; lexical attestations are not doctrinal equivalences' if k in NEW_LABELS else 'BJT pilot concept')) for k,labels in LABELS.items()]
    for pack in PACKS:
        section=pack.section(index)
        nodes.extend(node(k,'Concept',pa,si,k.replace('_',' ').title(),
                          ('Canonical doctrinal headword; lexical attestations and semantic claims retain separate receipts'
                           if k in CANONICAL_PROMOTIONS else 'Verse-scoped analytic label with an editorial Pāli rendering; not a verbatim source quote'))
                     for k,(si,pa) in PHRASE_LABELS.get(pack.adapter,{}).items())
        for c in section['chapters']:
            if pack.record_kind=='verse':
                title=VAGGA_EN[c['number']-1]
                desc=f"{pack.label} chapter {c['number']}"
            elif 'nipata' in c:
                title=f"{pack.label} {c['nipata']}.{c['number']}"
                desc=f'Native {pack.label} text group'
            else:
                title=c['english']
                desc=f"{pack.label} book grouping" if c.get("group_kind")=="book" else f"{pack.label} chapter {c['number']}"
            nodes.append(node(c['id'],'Vagga',c['pali'],c['sinhala'],title,desc))
        for discourse in section.get('suttas',()):
            ref=discourse['id']
            title=discourse.get('english') or f'{pack.label} {ref if pack.ref_prefix else ref[len(pack.id):]}'
            nodes.append(node(ref,'Sutta',discourse['pali'],discourse['sinhala'],title,('Canonical exposition section, not an independent sutta' if pack.adapter in {'nc-6','nc-7','nc-8','nc-9','nc-10','nc-11','nc-12','nc-13','nc-16','nc-15','nc-14','nc-5','nc-4','nc-3','nc-2','nc-1','mnd','mnd-2','mnd-3','mnd-4','mnd-5','mnd-6','mnd-7','mnd-8','mnd-9','mnd-10','mnd-11','mnd-12','mnd-13','mnd-14','mnd-15','mnd-16'} else f'Canonical {pack.label} discourse')))
        for row in pack.rows(index):
            ref=row['id']
            ref_number=ref if pack.ref_prefix else ref[len(pack.id):]
            if pack.record_kind=='verse':
                nodes.append(node(ref,'Verse',f'ධම්මපද {ref_number}',f'ධම්මපද ගාථා {ref_number}',
                                  f'{pack.label} {ref_number}',f'Canonical {pack.label} verse'))
            else:
                pali,si=SEGMENT_TEXT[pack.adapter]
                title=f"{pack.label} {ref_number.replace('#s',' / segment ')}"
                if pack.adapter in {'nc-6','nc-7','nc-8','nc-9','nc-10','nc-11','nc-12','nc-13','nc-16','nc-15','nc-14','nc-5','nc-4','nc-3','nc-2','nc-1','mnd','mnd-2','mnd-3','mnd-4','mnd-5','mnd-6','mnd-7','mnd-8','mnd-9','mnd-10','mnd-11','mnd-12','mnd-13','mnd-14','mnd-15','mnd-16'}:
                    en_role,pi_role,si_role={'root_verse':('root verse','මූලගාථා','මූල ගාථාව'),'quoted_verse':('quoted verse','උදාහටගාථා','උපුටා දැක්වූ ගාථාව'),'quoted_prose':('quoted prose','උදාහටපාඨො','උපුටා දැක්වූ ඡේදය'),'exposition':('exposition','නිද්දෙසො','නිර්දේශය')}[row['passage_role']]
                    nodes.append(node(ref,'Segment',f'{pali} {pi_role}',f'{si} · {si_role}',f'{title} · {en_role}',f'{"Cūḷaniddesa" if pack.adapter in {"nc-1","nc-2","nc-3","nc-4","nc-5","nc-6","nc-7","nc-8","nc-9","nc-10","nc-11","nc-12","nc-13","nc-16","nc-15","nc-14"} else "Mahāniddesa"} {en_role}; exact native bilingual passage, not an independent discourse'))
                    continue
                nodes.append(node(ref,'Segment',f'{pali} පාඨභාගො',si,title,
                                  ('One exact aligned BJT passage; multiple source rows may share one translation'
                                   if pack.ref_prefix or 'source_entries' in row else 'One verbatim aligned BJT source row; not a whole discourse')))
    return nodes

def extract(index):
    nodes=extract_nodes(index)
    candidates=[]
    prior=baseline_pairs()
    for pack in PACKS:
        rows={row['id']:row for row in pack.rows(index)}
        for discourse in pack.section(index).get('suttas',()):
            candidates.append(edge(rows[discourse['first_segment_ref']],discourse['id'],discourse['chapter_id'],'part_of'))
        for ref,row in rows.items():
            candidates.append(edge(row,ref,row.get('sutta_id',row['chapter_id']),'part_of'))
        candidates.extend(mention_candidates(pack,rows.values(),prior))
        for (ref,s,t,rel),(_,digest) in FINGERPRINT_RULES[pack.adapter].items():
            if ref not in rows:
                raise ValueError(f'{pack.label} curated rule has an unknown source row: {ref}')
            candidates.append(edge(rows[ref],s,t,rel))
        if pack.record_kind=='verse':
            candidates.extend(edge(rows[ref],s,t,rel) for ref,s,t,rel in SEMANTIC)
    return nodes,candidates

if __name__=='__main__':
    nodes,candidates=extract(json.loads(INDEX.read_text(encoding='utf-8')))
    dump(GRAPH/'candidate_nodes.json',nodes)
    dump(GRAPH/'candidate_edges.json',candidates)
    print(f'Extracted {len(nodes)} nodes and {len(candidates)} edge candidates; all initially needs_review')

