"""Native Mahāniddesa chapter 2 (Guhaṭṭhakasuttaniddesa), no reconstructed reprises."""
import json
from source_ranges import build_multirow_receipt,native_anchor
FILE='kn-mn'
HEADINGS={(15,3):1,(20,5):2,(24,3):3,(26,5):4,(31,3):5,(34,0):6,(35,5):7,(39,2):8}
ROOTS={(p,i+1) for p,i in HEADINGS}
REPEATS={(20,4),(24,2),(26,4),(31,2),(33,4),(35,4),(39,1),(42,2)}
TRANSITIONS={(15,7),(16,2),(16,4),(17,0),(20,3),(22,0),(22,2),(22,5),(22,8),(24,1),(26,3),(31,1),(33,3),(35,3),(39,0),(42,1)}
COUNTS=(9,6,4,4,4,8,5,10,2,6,3,8,3,4,11,7,6,1,5,6,7,4,3,2,8,8,3,11)
RANGE=(40,6)
CLOSE=(42,3)
def build_mahaniddesa_guha(raw,_crosswalk):
    book=json.loads(raw);pages=book['pages']
    if book.get('filename')!=FILE or len(pages)!=80 or [p['pageNum'] for p in pages[15:43]]!=list(range(32,88,2)):
        raise ValueError('Guhaṭṭhaka alignment: edition')
    pair=lambda p,i:tuple(pages[p][l]['entries'][i] for l in ('pali','sinh'))
    clean=lambda x:x.replace('\u200c','').replace('\u200d','')
    for p,i,pa,si,t,level in [(15,1,'ගුහට්ඨකසුත්තනිද්දෙසො','ගුහට්ඨකසූත්‍රනිර්දේශය','heading',2),(42,3,'ගුහට්ඨකසුත්තනිද්දෙසො දුතියො.','දෙවැනි වූ ගුහට්ඨකසූත්‍රනිර්දෙශය යි.','centered',1),(42,5,'දුට්ඨට්ඨකසුත්තනිද්දෙසො.','දුට්ඨට්ඨකසූත්‍රනිර්දේශය','heading',2)]:
        if any(x['type']!=t or x.get('level')!=level or clean(x['text'])!=clean(v) for x,v in zip(pair(p,i),(pa,si))):raise ValueError(f'Guhaṭṭhaka alignment: boundary {p}:{i}')
    if any(x['text']!=v or x['type']!='centered' for p,i,v in [(15,0,'2.'),(42,4,'3.')] for x in pair(p,i)):raise ValueError('Guhaṭṭhaka alignment: chapter numbers')
    cid='mnd2-vagga-1'
    chapters=[dict(id=cid,number=2,english='Guhaṭṭhakasuttaniddesa (Exposition of the Guhaṭṭhakasutta)',pali=pair(15,1)[0]['text'],sinhala=pair(15,1)[1]['text'])]
    suttas=[];segments=[];active=None;count=0
    for p,n in enumerate(COUNTS,15):
        a,b=(pages[p][l]['entries'] for l in ('pali','sinh'))
        if len(a)!=n or len(b)!=n:raise ValueError(f'Guhaṭṭhaka alignment: row count {p}')
        for i,(x,y) in enumerate(zip(a,b)):
            c=p,i
            if (p==15 and i<3) or (p==42 and i>=3):continue
            if c in HEADINGS:
                part=HEADINGS[c]
                if any(r['type']!='heading' or r.get('level')!=1 or r['text']!=f'2. {part}.' for r in (x,y)):raise ValueError(f'Guhaṭṭhaka alignment: section {c}')
                if active:active['segment_count']=count
                active=dict(id=f'mnd2.{part}',chapter_id=cid,pali=f'ගුහට්ඨකසුත්තනිද්දෙසො {part}',sinhala=f'ගුහට්ඨකසූත්‍රනිර්දේශය {part}',english=f'Guhaṭṭhakasuttaniddesa · exposition section {part}',heading_anchor=native_anchor(FILE,c),anchor_origin='bjt_heading_fallback')
                suttas.append(active);count=0;continue
            if c in REPEATS:
                if x['type']!='gatha' or y['type']!='paragraph' or '-පෙ-' not in y['text']:raise ValueError(f'Guhaṭṭhaka alignment: reprise {c}')
                continue
            if c in TRANSITIONS:
                if x['text'] not in {'තෙනාහ භගවා:','වුත්තං හෙතං භගවතා:','වුත්තම්පි හෙතං භගවතා:'} or x['type']!=y['type'] or y['type'] not in {'paragraph','unindented'} or not y['text'].strip():raise ValueError(f'Guhaṭṭhaka alignment: attribution {c}')
                continue
            if c==(40,7):
                if x['type']!='gatha' or y['type']!='paragraph' or y['text']!='':raise ValueError('Guhaṭṭhaka alignment: range tail')
                continue
            if not active or not x['text'].strip() or not y['text'].strip() or (x['type'],y['type']) not in {('paragraph','paragraph'),('gatha','paragraph')}:raise ValueError(f'Guhaṭṭhaka alignment: row {c}')
            if c in ROOTS and x['type']!='gatha':raise ValueError(f'Guhaṭṭhaka alignment: root {c}')
            if c==RANGE:
                if not x['text'].startswith('3. ') or not a[i+1]['text'].startswith('4. ') or not y['text'].startswith('3-4. ') or b[i+1]['text']!='':raise ValueError('Guhaṭṭhaka alignment: range')
                coord=lambda j:dict(page_idx=p,entry_idx=j)
                data=build_multirow_receipt(book,dict(pali=[coord(i),coord(i+1)],sinhala=[coord(i)]));data['anchor_origin']='native_bjt_aligned_range'
            else:data=dict(pali=x['text'],sinhala=y['text'],bjt_anchor=native_anchor(FILE,c),anchor_origin='native_bjt_paired_row')
            count+=1;ref=f"{active['id']}#s{count:02d}"
            if count==1:active.update(first_segment_ref=ref,bjt_anchor=data['bjt_anchor'])
            role='root_verse' if c in ROOTS else 'quoted_verse' if x['type']=='gatha' else 'quoted_prose' if c in {(15,8),(16,3),(16,5),(17,1),(17,2),(22,1),(22,9)} else 'exposition'
            segments.append(dict(id=ref,sutta_id=active['id'],chapter_id=cid,type=x['type'],passage_role=role,source_page=p,source_entry=i,printed_page=pages[p]['pageNum'],**data))
    active['segment_count']=count
    if len(suttas)!=8 or sum(r['passage_role']=='root_verse' for r in segments)!=8 or sum('source_entries' in r for r in segments)!=1 or len(segments)!=114:
        raise ValueError(f'Guhaṭṭhaka alignment: coverage {len(segments)}')
    return dict(chapters=chapters,suttas=suttas,segments=segments,gatha_rows=sum(r['type']=='gatha' for r in segments),prose_rows=sum(r['type']!='gatha' for r in segments),range_receipts=1,editorial_labels_excluded=12+len(TRANSITIONS),recitation_markers_excluded=8)
