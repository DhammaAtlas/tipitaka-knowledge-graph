"""Native Mahāniddesa third chapter; exact paired BJT records only."""
import json,re
from source_ranges import native_anchor
FILE='kn-mn'
HEADINGS={(42,7):1,(43,4):2,(45,4):3,(47,4):4,(49,3):5,(51,2):6,(52,3):7,(55,3):8}
ROOTS={(p,i+1) for p,i in HEADINGS}
REPEATS={(43,3),(45,3),(47,3),(49,2),(51,1),(52,2),(55,2),(56,4)}
TRANSITIONS={(p,i-1) for p,i in REPEATS}
LEMMA=(48,1)
COUNTS=(11,6,2,7,3,7,5,7,2,7,6,2,1,6,6)
def build_mahaniddesa_duttha(raw,_crosswalk):
    b=json.loads(raw);pages=b['pages']
    def fail(x):raise ValueError('Duṭṭhaṭṭhaka alignment: '+x)
    if b.get('filename')!=FILE or len(pages)!=80 or [p['pageNum'] for p in pages[42:57]]!=list(range(86,116,2)):fail('edition')
    pair=lambda p,i:tuple(pages[p][l]['entries'][i] for l in ('pali','sinh'))
    clean=lambda x:x.replace('\u200c','').replace('\u200d','')
    for p,i,pa,si,t,level in [(42,5,'දුට්ඨට්ඨකසුත්තනිද්දෙසො.','දුට්ඨට්ඨකසූත්‍රනිර්දේශය','heading',2),(56,5,'දුට්ඨට්ඨකසුත්තනිද්දෙසො තතියො.','තුන්වැනි දුට්ඨට්ඨක සූත්‍රනිර්දේශය යි.','centered',1),(57,1,'සුද්ධට්ඨකසුත්තනිද්දෙසො','සුද්ධට්ඨකසූත්‍රනිර්දේශය','heading',2)]:
        if any(x['type']!=t or x.get('level')!=level or clean(x['text'])!=clean(v) for x,v in zip(pair(p,i),(pa,si))):fail(f'boundary {p}:{i}')
    for p,i,v in [(42,4,'3.'),(57,0,'4.')]:
        if any(x['text']!=v or x['type']!='centered' for x in pair(p,i)):fail('chapter number')
    if any(x['type']!='unindented' or not x['text'].strip() for x in pair(42,6)):fail('opening attribution')
    cid='mnd3-vagga-1';ch=[dict(id=cid,number=3,english='Duṭṭhaṭṭhakasuttaniddesa (Exposition of the Duṭṭhaṭṭhakasutta)',pali=pair(42,5)[0]['text'],sinhala=pair(42,5)[1]['text'])]
    suttas=[];segments=[];active=None;n=0
    for p,count in enumerate(COUNTS,42):
        a,y=(pages[p][l]['entries'] for l in ('pali','sinh'))
        if len(a)!=count or len(y)!=count:fail(f'row count {p}')
        for i,(x,z) in enumerate(zip(a,y)):
            c=p,i
            if (p==42 and i<7) or (p==56 and i>=5):continue
            if c in HEADINGS:
                sect=HEADINGS[c]
                if any(r['type']!='heading' or r.get('level')!=1 or r['text']!=f'3. {sect}.' for r in (x,z)):fail(f'section {c}')
                if active:active['segment_count']=n
                active=dict(id=f'mnd3.{sect}',chapter_id=cid,pali=f'දුට්ඨට්ඨකසුත්තනිද්දෙසො {sect}',sinhala=f'දුට්ඨට්ඨකසූත්‍රනිර්දේශය {sect}',english=f'Duṭṭhaṭṭhakasuttaniddesa · exposition section {sect}',heading_anchor=native_anchor(FILE,c),anchor_origin='bjt_heading_fallback')
                suttas.append(active);n=0;continue
            if c in REPEATS:
                if x['type']!='gatha' or z['type']!='paragraph' or not re.search(r'-\s*පෙ\s*-',z['text']):fail(f'reprise {c}')
                continue
            if c in TRANSITIONS:
                if x['type']!='unindented' or z['type']!='unindented' or x['text']!='තෙනාහ භගවා:' or not z['text'].strip():fail(f'attribution {c}')
                continue
            if c==LEMMA:
                if x['type']!='unindented' or z['type']!='unindented' or x['text']!='සන්තො ච භික්ඛු.' or not z['text'].strip():fail('lemma')
                continue
            if not active or not x['text'].strip() or not z['text'].strip() or (x['type'],z['type']) not in {('paragraph','paragraph'),('gatha','paragraph')}:fail(f'row {c}')
            if c in ROOTS and x['type']!='gatha':fail(f'root {c}')
            role='root_verse' if c in ROOTS else 'quoted_verse' if x['type']=='gatha' else 'exposition'
            n+=1;ref=f"{active['id']}#s{n:02d}";anchor=native_anchor(FILE,c)
            if n==1:active.update(first_segment_ref=ref,bjt_anchor=anchor)
            segments.append(dict(id=ref,sutta_id=active['id'],chapter_id=cid,type=x['type'],passage_role=role,source_page=p,source_entry=i,printed_page=pages[p]['pageNum'],pali=x['text'],sinhala=z['text'],bjt_anchor=anchor,anchor_origin='native_bjt_paired_row'))
    active['segment_count']=n
    if [s['segment_count'] for s in suttas]!=[5,5,7,7,5,5,6,5] or len(segments)!=45 or sum(r['passage_role']=='root_verse' for r in segments)!=8:fail('coverage')
    return dict(chapters=ch,suttas=suttas,segments=segments,gatha_rows=10,prose_rows=35,range_receipts=0,editorial_labels_excluded=12+len(TRANSITIONS)+1,recitation_markers_excluded=8)
