"""Pinned eighth Mahāniddesa chapter, distinct paired native recitation rows."""
import json,re
from collections import Counter
from source_ranges import native_anchor
FILE='kn-mn-6'
HEADINGS={(29, 7): 1, (31, 0): 2, (31, 8): 3, (33, 0): 4, (34, 3): 5, (35, 3): 6, (36, 0): 7, (36, 8): 8, (37, 6): 9, (38, 4): 10, (39, 7): 11}
ROOTS={(p,i+1) for p,i in HEADINGS}
REPEATS={(32, 5), (36, 7), (31, 7), (35, 10), (38, 3), (37, 5), (34, 2), (35, 2), (39, 6), (30, 5), (43, 2)}
TRANSITIONS={(p,i-1) for p,i in REPEATS}
COUNTS=(9, 6, 10, 6, 5, 8, 11, 10, 9, 7, 9, 3, 2, 3, 13)
SIZES=[5, 5, 5, 5, 5, 5, 5, 5, 4, 6, 10]
def build_mahaniddesa_pasura(raw,_crosswalk):
    b=json.loads(raw);pages=b['pages']
    def fail(x):raise ValueError('Pasura alignment: '+x)
    if b.get('filename')!=FILE or len(pages)!=152 or [p['pageNum'] for p in pages[29:44]]!=list(range(220,250,2)):fail('edition')
    pair=lambda p,i:tuple(pages[p][l]['entries'][i] for l in ('pali','sinh'))
    clean=lambda x:x.replace('\u200c','').replace('\u200d','')
    for p,i,pa,si,t,level in [(29,5,'පසූරසුත්තනිද්දෙසො','පසූරසූත්‍රනිර්දේශය','heading',2),(43,3,'පසූරසුත්තනිද්දෙසො අට්ඨමො.','අටවැනි ‘පසූර’ සූත්‍ර නිර්දෙශය යි.','centered',1),(43,5,'මාගන්දියසුත්තනිද්දෙසො','මාගණ්දියසූත්‍රනිර්දේශය','heading',2)]:
        if any(x['type']!=t or x.get('level')!=level or clean(x['text'])!=clean(v) for x,v in zip(pair(p,i),(pa,si))):fail(f'boundary {p}:{i}')
    for p,i,number in [(29,4,'8.'),(43,4,'9.')]:
        if any(x['text']!=number or x['type']!='centered' for x in pair(p,i)):fail('chapter number')
    if any(x['type']!='unindented' or clean(x['text'])!=clean(v) for x,v in zip(pair(29,6),('අථ පසූරසුත්තනිද්දෙසො වුච්චති:','ඉක්බිති පසූරසූත්‍රනිර්දෙශය කියනු ලැබේ.'))):fail('opening attribution')
    cid='mnd8-vagga-1';ch=[dict(id=cid,number=8,english='Pasūrasuttaniddesa (Exposition of the Pasūrasutta)',pali=pair(29,5)[0]['text'],sinhala=pair(29,5)[1]['text'])]
    suttas=[];segments=[];active=None;n=0
    for p,count in enumerate(COUNTS,29):
        a,y=(pages[p][l]['entries'] for l in ('pali','sinh'))
        if len(a)!=count or len(y)!=count:fail(f'row count {p}')
        for i,(x,z) in enumerate(zip(a,y)):
            c=p,i
            if (p==29 and i<7) or (p==43 and i>=3):continue
            if c in HEADINGS:
                sect=HEADINGS[c]
                if any(r['type']!='heading' or r.get('level')!=1 or r['text']!=f'8. {sect}.' for r in (x,z)):fail(f'section {c}')
                if active:active['segment_count']=n
                active=dict(id=f'mnd8.{sect}',chapter_id=cid,pali=f'පසූරසුත්තනිද්දෙසො {sect}',sinhala=f'පසූර සූත්‍රනිර්දේශය {sect}',english=f'Pasūrasuttaniddesa · exposition section {sect}',heading_anchor=native_anchor(FILE,c),anchor_origin='bjt_heading_fallback')
                suttas.append(active);n=0;continue
            if c==(39,0):
                if x['type']!='gatha' or x.get('level')!=1 or z['type']!='paragraph' or not re.search(r'-\s*පෙ\s*-',x['text']) or '(4. 6.' not in z['text']:fail('abbreviated cross-reference')
                continue
            if c in REPEATS:
                if x['type']!='gatha' or z['type']!='paragraph' or not re.search(r'-\s*පෙ\s*-',z['text']):fail(f'reprise {c}')
                continue
            if c in TRANSITIONS:
                if x['type']!='unindented' or z['type']!='unindented' or x['text']!='තෙනාහ භගවා:' or not z['text'].strip():fail(f'attribution {c}')
                continue
            types=('gatha','paragraph') if c in ROOTS else ('paragraph','paragraph')
            if not active or (x['type'],z['type'])!=types or not x['text'].strip() or not z['text'].strip():fail(f'row {c}')
            role='root_verse' if c in ROOTS else 'exposition'
            n+=1;ref=f"{active['id']}#s{n:02d}";anchor=native_anchor(FILE,c)
            if n==1:active.update(first_segment_ref=ref,bjt_anchor=anchor)
            segments.append(dict(id=ref,sutta_id=active['id'],chapter_id=cid,type=x['type'],passage_role=role,source_page=p,source_entry=i,printed_page=pages[p]['pageNum'],pali=x['text'],sinhala=z['text'],bjt_anchor=anchor,anchor_origin='native_bjt_paired_row'))
    active['segment_count']=n
    if [s['segment_count'] for s in suttas]!=SIZES or Counter(r['passage_role'] for r in segments)!=dict(root_verse=11,exposition=49):fail('coverage')
    return dict(chapters=ch,suttas=suttas,segments=segments,gatha_rows=11,prose_rows=49,range_receipts=0,editorial_labels_excluded=15+len(TRANSITIONS),recitation_markers_excluded=12)
