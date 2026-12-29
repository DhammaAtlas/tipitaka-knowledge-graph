"""Pinned fourteenth Mahāniddesa chapter, distinct paired native recitation rows."""
import json
from hashlib import sha256
from collections import Counter
from source_ranges import native_anchor
FILE='kn-mn-14'
HEADINGS={(0, 3): 1, (3, 5): 2, (7, 0): 3, (8, 0): 4, (8, 8): 5, (9, 5): 6, (10, 4): 7, (18, 4): 8, (21, 3): 9, (23, 0): 10, (24, 3): 11, (27, 5): 12, (30, 0): 13, (32, 0): 14, (33, 3): 15, (36, 3): 16, (40, 5): 17, (42, 3): 18, (43, 4): 19, (44, 5): 20}
ROOTS={(p,i+1) for p,i in HEADINGS}
REPEATS={(31, 5), (3, 4), (27, 4), (42, 2), (33, 2), (10, 3), (43, 3), (24, 2), (40, 4), (7, 7), (22, 4), (44, 4), (9, 4), (18, 3), (21, 2), (45, 5), (36, 2), (8, 7), (6, 6), (29, 5)}
TRANSITIONS={(45, 4), (36, 1), (17, 9), (17, 6), (0, 2), (17, 12), (8, 6), (16, 1), (29, 4), (6, 5), (31, 4), (3, 3), (17, 5), (27, 3), (42, 1), (10, 2), (43, 2), (33, 1), (24, 1), (16, 3), (40, 3), (7, 6), (22, 3), (14, 2), (9, 3), (17, 10), (44, 3), (18, 2), (21, 1)}
CITED={(17, 1), (14, 4), (14, 1), (17, 0), (31, 1), (31, 2), (17, 3), (17, 2), (16, 5), (17, 11), (17, 8), (17, 4)}
COUNTS=(12, 5, 4, 7, 3, 3, 7, 8, 11, 8, 7, 2, 1, 2, 7, 4, 6, 14, 7, 4, 4, 6, 5, 4, 7, 3, 3, 8, 2, 6, 7, 6, 5, 6, 2, 2, 6, 4, 6, 4, 8, 4, 7, 8, 7, 7)
SIZES=[20, 12, 5, 5, 5, 4, 32, 11, 5, 4, 12, 8, 10, 5, 7, 19, 7, 5, 6, 5]
def build_mahaniddesa_tuvataka(raw,_crosswalk):
    b=json.loads(raw);pages=b['pages']
    def fail(x):raise ValueError('Tuvaṭaka alignment: '+x)
    if b.get('filename')!=FILE or len(pages)!=133 or [p['pageNum'] for p in pages[:47]]!=list(range(466,560,2)):fail('edition')
    pair=lambda p,i:tuple(pages[p][l]['entries'][i] for l in ('pali','sinh'))
    # Irreversible SHA-256 for every exact native row and both boundaries.
    # Only official headings/labels are emitted; no source text embedded in code.
    witness=[]
    for p,count in enumerate(COUNTS):
        a,y=(pages[p][lane]['entries'] for lane in ('pali','sinh'))
        if len(a)!=count or len(y)!=count:fail(f'row count {p}')
        for i in range(count):
            for lane,r in zip(('pali','sinh'),pair(p,i)):
                witness.append([p,i,lane,r['type'],r.get('level'),r['text']])
    for i in range(3):
        for lane,r in zip(('pali','sinh'),pair(46,i)):
            witness.append([46,i,lane,r['type'],r.get('level'),r['text']])
    if sha256(json.dumps(witness,ensure_ascii=False,separators=(',',':')).encode()).hexdigest()!='1f4b49045bcb58ff3d490ff27910cc13f0572b6587c102a75a1f2205c6164150':fail('exact boundary and row witness')
    cid='mnd14-vagga-1';ch=[dict(id=cid,number=14,english='Tuvaṭakasuttaniddesa (Exposition of the Tuvaṭakasutta)',pali=pair(0,1)[0]['text'],sinhala=pair(0,1)[1]['text'])]
    suttas=[];segments=[];active=None;n=0
    for p,count in enumerate(COUNTS):
        a,y=(pages[p][l]['entries'] for l in ('pali','sinh'))
        if len(a)!=count or len(y)!=count:fail(f'row count {p}')
        for i,(x,z) in enumerate(zip(a,y)):
            c=p,i
            if (p==0 and i<3) or (p==45 and i>=6):continue
            if c in HEADINGS:
                sect=HEADINGS[c]
                if any(r['type']!='heading' or r.get('level')!=1 or r['text']!=f'14. {sect}.' for r in (x,z)):fail(f'section {c}')
                if active:active['segment_count']=n
                active=dict(id=f'mnd14.{sect}',chapter_id=cid,pali=f'තුවටකසුත්තනිද්දෙසො {sect}',sinhala=f'තුවටකසූත්‍රනිර්දේශය {sect}',english=f'Tuvaṭakasuttaniddesa · exposition section {sect}',heading_anchor=native_anchor(FILE,c),anchor_origin='bjt_heading_fallback')
                suttas.append(active);n=0;continue
            # Full witness above already authenticates abbreviated recitations
            # and speaker markers, including both chapter boundaries.
            if c in REPEATS or c in TRANSITIONS:continue
            types=('gatha','paragraph') if c in ROOTS|CITED else ('paragraph','paragraph')
            if not active or (x['type'],z['type'])!=types or not x['text'].strip() or not z['text'].strip():fail(f'row {c}')
            role='root_verse' if c in ROOTS else 'quoted_verse' if c in CITED else 'quoted_prose' if c in {(16,2),(16,4),(17,7)} else 'exposition'
            n+=1;ref=f"{active['id']}#s{n:02d}";anchor=native_anchor(FILE,c)
            if n==1:active.update(first_segment_ref=ref,bjt_anchor=anchor)
            segments.append(dict(id=ref,sutta_id=active['id'],chapter_id=cid,type=x['type'],passage_role=role,source_page=p,source_entry=i,printed_page=pages[p]['pageNum'],pali=x['text'],sinhala=z['text'],bjt_anchor=anchor,anchor_origin='native_bjt_paired_row'))
    active['segment_count']=n
    if [s['segment_count'] for s in suttas]!=SIZES or Counter(r['passage_role'] for r in segments)!=dict(root_verse=20,quoted_verse=12,quoted_prose=3,exposition=152):fail('coverage')
    return dict(chapters=ch,suttas=suttas,segments=segments,gatha_rows=32,prose_rows=155,range_receipts=0,editorial_labels_excluded=23+len(TRANSITIONS),recitation_markers_excluded=20)
