"""Kāmasuttaniddesa, first native chapter of the pinned Mahāniddesa.
Expository passages and quotations remain distinct; no reconstructed repeats.
"""
import json,re
from source_ranges import build_multirow_receipt, native_anchor
FILE='kn-mn'
HEADINGS={(0,5):1,(2,2):2,(3,6):3,(6,4):4,(7,9):5,(11,6):6}
ROOTS={(0,6),(2,3),(3,7),(6,5),(7,10),(11,7)}
REPEATS={(2,1),(3,5),(6,3),(7,8),(11,5),(14,5)}
TRANSITIONS={(3,4),(6,2),(7,7),(9,3),(10,0),(10,9),(10,13),(11,4),(13,1),(14,4)}
RANGES={(10,2):1,(10,4):3,(10,6):5}
RANGE_TAILS={(p,i+1) for p,i in RANGES}
SUBSTANTIVE_UNINDENTED={(10,8),(10,12),(11,0),(14,3)}
COUNTS=(9,6,7,10,4,3,6,11,3,5,15,8,3,3,7)
def build_mahaniddesa_kama(raw,_crosswalk):
    book=json.loads(raw);pages=book['pages']
    if book.get('filename')!=FILE or len(pages)!=80 or [p['pageNum'] for p in pages[:16]]!=list(range(2,34,2)):
        raise ValueError('Mahāniddesa alignment: edition or pagination')
    def pair(p,i):return tuple(pages[p][l]['entries'][i] for l in ('pali','sinh'))
    for p,i,pa,si,typ,level in [
        (0,4,'කාමසුත්තනිද්දෙසො','කාමසූත්‍රනිර්දේශය','heading',2),
        (14,6,'කාමසුත්තනිද්දෙසො පඨමො සමත්තො.','පළමුවැනි කාමසූත්‍ර නිර්‍දෙශය සමාප්ත යි.','centered',1),
        (15,1,'ගුහට්ඨකසුත්තනිද්දෙසො','ගුහට්‌ඨකසූත්‍රනිර්දේශය','heading',2)]:
        # Source closure may include an explicit zero-width joiner; reject any
        # content change and verify the actual native strings using the pinned hash.
        rows=pair(p,i)
        clean=lambda x:x.replace('\u200d','').replace('\u200c','')
        if any(a['type']!=typ or a.get('level')!=level or clean(a['text'])!=clean(v) for a,v in zip(rows,(pa,si))):
            raise ValueError(f'Mahāniddesa alignment: boundary {p}:{i}')
    if pair(15,0)[0]['text']!='2.' or pair(15,0)[1]['text']!='2.':
        raise ValueError('Mahāniddesa alignment: next chapter marker')
    chapter='mnd1-vagga-1'
    chapters=[dict(id=chapter,number=1,english='Kāmasuttaniddesa (Exposition of the Kāmasutta)',pali=pair(0,4)[0]['text'],sinhala=pair(0,4)[1]['text'])]
    suttas=[];segments=[];active=None;count=0
    for p,n in enumerate(COUNTS):
        a,b=(pages[p][l]['entries'] for l in ('pali','sinh'))
        if len(a)!=n or len(b)!=n:raise ValueError(f'Mahāniddesa alignment: row count {p}')
        for i,(x,y) in enumerate(zip(a,b)):
            c=p,i
            if p==0 and i<5 or c==(14,6):continue
            if c in HEADINGS:
                part=HEADINGS[c]
                if any(r['type']!='heading' or r.get('level')!=1 or r['text']!=f'1. {part}.' for r in (x,y)):
                    raise ValueError(f'Mahāniddesa alignment: numbered section {c}')
                if active:
                    if not count:raise ValueError('Mahāniddesa alignment: empty section')
                    active['segment_count']=count
                active=dict(id=f'mnd1.{part}',chapter_id=chapter,pali=f'කාමසුත්තනිද්දෙසො {part}',sinhala=f'කාමසූත්‍ර නිර්දේශය {part}',english=f'Kāmasuttaniddesa · exposition section {part}',heading_anchor=native_anchor(FILE,c),anchor_origin='bjt_heading_fallback')
                suttas.append(active);count=0;continue
            if c in REPEATS:
                if x['type']!='gatha' or y['type']!='paragraph' or '-පෙ-' not in y['text']:raise ValueError(f'Mahāniddesa alignment: abbreviated reprise {c}')
                continue
            if c in TRANSITIONS:
                if x['text'] not in {'තෙනාහ භගවා:','වුත්තං හෙතං භගවතා:'} or x['type']!=y['type'] or y['type'] not in {'paragraph','unindented'} or not y['text'].strip():raise ValueError(f'Mahāniddesa alignment: attribution marker {c}')
                continue
            if c in RANGE_TAILS:
                if x['type']!='gatha' or y['type']!='paragraph' or y['text']!='':raise ValueError(f'Mahāniddesa alignment: shared translation tail {c}')
                continue
            if not active or not x['text'].strip() or not y['text'].strip() or (x['type'],y['type']) not in ({('paragraph','paragraph'),('gatha','paragraph')}|({('unindented','unindented')} if c in SUBSTANTIVE_UNINDENTED else set())):
                raise ValueError(f'Mahāniddesa alignment: substantive row {c}')
            if c in ROOTS and (x['type']!='gatha' if c!=(11,7) else x['type']!='paragraph'):
                raise ValueError(f'Mahāniddesa alignment: root verse {c}')
            if c in RANGES:
                v=RANGES[c];assert c[0]==10
                if y['text'][:len(f'{v} – {v+1}.')]!=f'{v} – {v+1}.' or not x['text'].startswith(f'{v}. ') or not a[i+1]['text'].startswith(f'{v+1}. ') or b[i+1]['text']!='':
                    raise ValueError(f'Mahāniddesa alignment: range {c}')
                coord=lambda j:dict(page_idx=p,entry_idx=j)
                data=build_multirow_receipt(book,dict(pali=[coord(i),coord(i+1)],sinhala=[coord(i)]))
                data['anchor_origin']='native_bjt_aligned_range'
            else:data=dict(pali=x['text'],sinhala=y['text'],bjt_anchor=native_anchor(FILE,c),anchor_origin='native_bjt_paired_row')
            count+=1;ref=f"{active['id']}#s{count:02d}"
            if count==1:active.update(first_segment_ref=ref,bjt_anchor=data['bjt_anchor'])
            role='root_verse' if c in ROOTS else 'quoted_verse' if x['type']=='gatha' else 'quoted_prose' if c in {(9,4),(10,1),(10,10),(13,2)} else 'exposition'
            segments.append(dict(id=ref,sutta_id=active['id'],chapter_id=chapter,type=x['type'],passage_role=role,source_page=p,source_entry=i,printed_page=pages[p]['pageNum'],**data))
    active['segment_count']=count
    if len(suttas)!=6 or len(segments)!=69 or sum(r['passage_role']=='root_verse' for r in segments)!=6 or sum('source_entries' in r for r in segments)!=3:
        raise ValueError('Mahāniddesa alignment: coverage')
    return dict(chapters=chapters,suttas=suttas,segments=segments,gatha_rows=sum(r['type']=='gatha' for r in segments),prose_rows=sum(r['type']!='gatha' for r in segments),range_receipts=3,editorial_labels_excluded=8+10,recitation_markers_excluded=6)
