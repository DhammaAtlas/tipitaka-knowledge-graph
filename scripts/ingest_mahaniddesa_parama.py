"""Native Mahāniddesa fifth chapter; exact paired BJT records only."""
import json,re
from source_ranges import native_anchor
FILE='kn-mn'
HEADINGS={(69,8):1,(70,5):2,(72,0):3,(72,7):4,(73,5):5,(74,5):6,(76,0):7,(77,0):8}
ROOTS={(p,i+1) for p,i in HEADINGS}
REPEATS={(70,4),(71,4),(72,6),(73,4),(74,4),(75,5),(76,6),(79,2)}
TRANSITIONS={(p,i-1) for p,i in REPEATS}
COUNTS=(11,7,5,9,8,7,6,7,6,3,4)
def build_mahaniddesa_parama(raw,_crosswalk):
    b=json.loads(raw);pages=b['pages']
    def fail(x):raise ValueError('Paramaṭṭhaka alignment: '+x)
    if b.get('filename')!=FILE or len(pages)!=80 or [p['pageNum'] for p in pages[69:80]]!=list(range(140,162,2)):fail('edition')
    pair=lambda p,i:tuple(pages[p][l]['entries'][i] for l in ('pali','sinh'))
    clean=lambda x:x.replace('\u200c','').replace('\u200d','')
    for p,i,pa,si,t,level in [(69,6,'පරමට්ඨකසුත්තනිද්දෙසො','පරමට්ඨකසූත්‍රනිර්දේශය','heading',2),(79,3,'පරමට්ඨකසුත්තනිද්දෙසො පඤ්චමො.','පස්වැනි පරමට්ඨකසූත්‍රනිර්දෙශය යි.','centered',1)]:
        if any(x['type']!=t or x.get('level')!=level or clean(x['text'])!=clean(v) for x,v in zip(pair(p,i),(pa,si))):fail(f'boundary {p}:{i}')
    if any(x['text']!='5.' or x['type']!='centered' for x in pair(69,5)):fail('chapter number')
    if any(x['type']!='unindented' or clean(x['text'])!=clean(v) for x,v in zip(pair(69,7),('අථ පරමට්ඨකසුත්තනිද්දෙසො වුච්චති.{2}','ඉක්බිති පරමට්ඨකසූත්‍රනිර්දෙශය කියනු ලැබේ.'))):fail('opening attribution')
    cid='mnd5-vagga-1';ch=[dict(id=cid,number=5,english='Paramaṭṭhakasuttaniddesa (Exposition of the Paramaṭṭhakasutta)',pali=pair(69,6)[0]['text'],sinhala=pair(69,6)[1]['text'])]
    suttas=[];segments=[];active=None;n=0
    for p,count in enumerate(COUNTS,69):
        a,y=(pages[p][l]['entries'] for l in ('pali','sinh'))
        if len(a)!=count or len(y)!=count:fail(f'row count {p}')
        for i,(x,z) in enumerate(zip(a,y)):
            c=p,i
            if (p==69 and i<8) or (p==79 and i>=3):continue
            if c in HEADINGS:
                sect=HEADINGS[c]
                if any(r['type']!='heading' or r.get('level')!=1 or r['text']!=f'5. {sect}.' for r in (x,z)):fail(f'section {c}')
                if active:active['segment_count']=n
                active=dict(id=f'mnd5.{sect}',chapter_id=cid,pali=f'පරමට්ඨකසුත්තනිද්දෙසො {sect}',sinhala=f'පරමට්ඨකසූත්‍රනිර්දේශය {sect}',english=f'Paramaṭṭhakasuttaniddesa · exposition section {sect}',heading_anchor=native_anchor(FILE,c),anchor_origin='bjt_heading_fallback')
                suttas.append(active);n=0;continue
            if c in REPEATS:
                if x['type']!='gatha' or z['type']!='paragraph' or not re.search(r'-\s*පෙ\s*-',z['text']):fail(f'reprise {c}')
                continue
            if c in TRANSITIONS:
                if x['type']!='unindented' or z['type']!='unindented' or x['text']!='තෙනාහ භගවා:' or not z['text'].strip():fail(f'attribution {c}')
                continue
            if not active or not x['text'].strip() or not z['text'].strip() or (x['type'],z['type']) not in {('paragraph','paragraph'),('gatha','paragraph')}:fail(f'row {c}')
            if c in ROOTS and x['type']!='gatha':fail(f'root {c}')
            role='root_verse' if c in ROOTS else 'quoted_verse' if x['type']=='gatha' else 'exposition'
            n+=1;ref=f"{active['id']}#s{n:02d}";anchor=native_anchor(FILE,c)
            if n==1:active.update(first_segment_ref=ref,bjt_anchor=anchor)
            segments.append(dict(id=ref,sutta_id=active['id'],chapter_id=cid,type=x['type'],passage_role=role,source_page=p,source_entry=i,printed_page=pages[p]['pageNum'],pali=x['text'],sinhala=z['text'],bjt_anchor=anchor,anchor_origin='native_bjt_paired_row'))
    active['segment_count']=n
    if [s['segment_count'] for s in suttas]!=[5,4,4,4,5,5,4,9] or len(segments)!=40 or sum(r['passage_role']=='root_verse' for r in segments)!=8:fail('coverage')
    return dict(chapters=ch,suttas=suttas,segments=segments,gatha_rows=8,prose_rows=32,range_receipts=0,editorial_labels_excluded=12+len(TRANSITIONS),recitation_markers_excluded=8)
