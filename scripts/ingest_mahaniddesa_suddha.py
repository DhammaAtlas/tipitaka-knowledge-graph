"""Native Mahāniddesa fourth chapter; exact paired BJT records only."""
import json,re
from source_ranges import native_anchor
FILE='kn-mn'
HEADINGS={(57,3):1,(58,0):2,(59,0):3,(61,6):4,(62,6):5,(65,2):6,(66,4):7,(68,3):8}
ROOTS={(p,i+1) for p,i in HEADINGS}
REPEATS={(57,10),(58,7),(61,5),(62,5),(65,1),(66,3),(68,2),(69,3)}
TRANSITIONS={(p,i-1) for p,i in REPEATS}
COUNTS=(11,8,9,7,8,8,4,2,10,6,3,6,11)
QUOTED_PROSE={(60,5)}
def build_mahaniddesa_suddha(raw,_crosswalk):
    b=json.loads(raw);pages=b['pages']
    def fail(x):raise ValueError('Suddhaṭṭhaka alignment: '+x)
    if b.get('filename')!=FILE or len(pages)!=80 or [p['pageNum'] for p in pages[57:70]]!=list(range(116,142,2)):fail('edition')
    pair=lambda p,i:tuple(pages[p][l]['entries'][i] for l in ('pali','sinh'))
    clean=lambda x:x.replace('\u200c','').replace('\u200d','')
    for p,i,pa,si,t,level in [(57,1,'සුද්ධට්ඨකසුත්තනිද්දෙසො','සුද්ධට්ඨකසූත්‍රනිර්දේශය','heading',2),(69,4,'සුද්ධට්ඨකසුත්තනිද්දෙසො චතුත්ථො.','සතරවැනි සුද්ධට්ඨක සූත්‍රනිර්දේශය යි.','centered',1),(69,6,'පරමට්ඨකසුත්තනිද්දෙසො','පරමට්ඨකසූත්‍රනිර්දේශය','heading',2)]:
        if any(x['type']!=t or x.get('level')!=level or clean(x['text'])!=clean(v) for x,v in zip(pair(p,i),(pa,si))):fail(f'boundary {p}:{i}')
    for p,i,v in [(57,0,'4.'),(69,5,'5.')]:
        if any(x['text']!=v or x['type']!='centered' for x in pair(p,i)):fail('chapter number')
    if any(x['type']!='paragraph' or not x['text'].strip() for x in pair(57,2)):fail('opening attribution')
    cid='mnd4-vagga-1';ch=[dict(id=cid,number=4,english='Suddhaṭṭhakasuttaniddesa (Exposition of the Suddhaṭṭhakasutta)',pali=pair(57,1)[0]['text'],sinhala=pair(57,1)[1]['text'])]
    suttas=[];segments=[];active=None;n=0
    for p,count in enumerate(COUNTS,57):
        a,y=(pages[p][l]['entries'] for l in ('pali','sinh'))
        if len(a)!=count or len(y)!=count:fail(f'row count {p}')
        for i,(x,z) in enumerate(zip(a,y)):
            c=p,i
            if (p==57 and i<3) or (p==69 and i>=4):continue
            if c in HEADINGS:
                sect=HEADINGS[c]
                if any(r['type']!='heading' or r.get('level')!=1 or r['text']!=f'4. {sect}.' for r in (x,z)):fail(f'section {c}')
                if active:active['segment_count']=n
                active=dict(id=f'mnd4.{sect}',chapter_id=cid,pali=f'සුද්ධට්ඨකසුත්තනිද්දෙසො {sect}',sinhala=f'සුද්ධට්ඨකසූත්‍රනිර්දේශය {sect}',english=f'Suddhaṭṭhakasuttaniddesa · exposition section {sect}',heading_anchor=native_anchor(FILE,c),anchor_origin='bjt_heading_fallback')
                suttas.append(active);n=0;continue
            if c in REPEATS:
                if x['type']!='gatha' or z['type']!='paragraph' or not re.search(r'-\s*පෙ\s*-',z['text']):fail(f'reprise {c}')
                continue
            if c in TRANSITIONS:
                if x['type']!='unindented' or z['type']!='unindented' or x['text']!=('නතෙනාහ භගවා:' if c==(68,1) else 'තෙනාහ භගවා:') or not z['text'].strip():fail(f'attribution {c}')
                continue
            if not active or not x['text'].strip() or not z['text'].strip() or (x['type'],z['type']) not in {('paragraph','paragraph'),('gatha','paragraph')}:fail(f'row {c}')
            if c in ROOTS and x['type']!='gatha':fail(f'root {c}')
            role='root_verse' if c in ROOTS else 'quoted_verse' if x['type']=='gatha' else 'quoted_prose' if c in QUOTED_PROSE else 'exposition'
            n+=1;ref=f"{active['id']}#s{n:02d}";anchor=native_anchor(FILE,c)
            if n==1:active.update(first_segment_ref=ref,bjt_anchor=anchor)
            segments.append(dict(id=ref,sutta_id=active['id'],chapter_id=cid,type=x['type'],passage_role=role,source_page=p,source_entry=i,printed_page=pages[p]['pageNum'],pali=x['text'],sinhala=z['text'],bjt_anchor=anchor,anchor_origin='native_bjt_paired_row'))
    active['segment_count']=n
    if [s['segment_count'] for s in suttas]!=[5,5,19,5,7,9,5,4] or len(segments)!=59 or sum(r['passage_role']=='root_verse' for r in segments)!=8:fail('coverage')
    return dict(chapters=ch,suttas=suttas,segments=segments,gatha_rows=14,prose_rows=45,range_receipts=0,editorial_labels_excluded=12+len(TRANSITIONS),recitation_markers_excluded=8)
