"""Pinned thirteenth Mahāniddesa chapter, distinct paired native recitation rows."""
import json
from hashlib import sha256
from collections import Counter
from source_ranges import native_anchor
FILE='kn-mn-6'
HEADINGS={(127, 9): 1, (128, 6): 2, (129, 5): 3, (130, 5): 4, (131, 6): 5, (133, 2): 6, (134, 3): 7, (135, 3): 8, (136, 3): 9, (137, 3): 10, (138, 0): 11, (138, 8): 12, (139, 6): 13, (140, 5): 14, (141, 5): 15, (142, 6): 16, (143, 6): 17, (145, 0): 18, (146, 3): 19, (147, 3): 20}
ROOTS={(p,i+1) for p,i in HEADINGS}
REPEATS={(133, 1), (143, 5), (136, 2), (137, 10), (147, 2), (141, 4), (134, 2), (130, 4), (151, 2), (131, 5), (142, 5), (144, 5), (135, 2), (138, 7), (129, 4), (140, 4), (146, 2), (137, 2), (139, 5), (128, 5)}
TRANSITIONS={(144, 4), (135, 1), (148, 1), (138, 6), (129, 3), (140, 3), (146, 1), (137, 1), (128, 4), (139, 4), (133, 0), (143, 4), (136, 1), (147, 1), (137, 9), (141, 3), (134, 1), (151, 1), (130, 3), (131, 4), (142, 4)}
CITED={(148, 5), (150, 1), (149, 4), (148, 2), (150, 3), (148, 4), (148, 3), (150, 2), (149, 5)}
COUNTS=(11, 9, 8, 8, 8, 4, 7, 9, 8, 8, 11, 10, 9, 8, 7, 8, 8, 6, 5, 8, 5, 8, 7, 6, 4)
SIZES=[5, 5, 5, 6, 5, 5, 6, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 22]
def build_mahaniddesa_mahaviyuha(raw,_crosswalk):
    b=json.loads(raw);pages=b['pages']
    def fail(x):raise ValueError('Mahaviyuha alignment: '+x)
    if b.get('filename')!=FILE or len(pages)!=152 or [p['pageNum'] for p in pages[127:152]]!=list(range(416,466,2)):fail('edition')
    pair=lambda p,i:tuple(pages[p][l]['entries'][i] for l in ('pali','sinh'))
    # Irreversible SHA-256 for every exact native row and both boundaries.
    # Only official headings/labels are emitted; no source text embedded in code.
    witness=[]
    for p,count in enumerate(COUNTS,127):
        a,y=(pages[p][lane]['entries'] for lane in ('pali','sinh'))
        if len(a)!=count or len(y)!=count:fail(f'row count {p}')
        for i in range(count):
            if p==127 and i<5:continue
            for lane,r in zip(('pali','sinh'),pair(p,i)):
                witness.append([p,i,lane,r['type'],r.get('level'),r['text']])
    if sha256(json.dumps(witness,ensure_ascii=False,separators=(',',':')).encode()).hexdigest()!='92a69eb2b905f890228388c912c4a7a4f45330a78338cde30ac55fbbf8d27b30':fail('exact boundary and row witness')
    cid='mnd13-vagga-1';ch=[dict(id=cid,number=13,english='Mahāviyūhasuttaniddesa (Exposition of the Mahāviyūhasutta)',pali=pair(127,7)[0]['text'],sinhala=pair(127,7)[1]['text'])]
    suttas=[];segments=[];active=None;n=0
    for p,count in enumerate(COUNTS,127):
        a,y=(pages[p][l]['entries'] for l in ('pali','sinh'))
        if len(a)!=count or len(y)!=count:fail(f'row count {p}')
        for i,(x,z) in enumerate(zip(a,y)):
            c=p,i
            if (p==127 and i<9) or (p==151 and i>=3):continue
            if c in HEADINGS:
                sect=HEADINGS[c]
                if any(r['type']!='heading' or r.get('level')!=1 or r['text']!=f'13. {sect}.' for r in (x,z)):fail(f'section {c}')
                if active:active['segment_count']=n
                active=dict(id=f'mnd13.{sect}',chapter_id=cid,pali=f'මහාවියූහසුත්තනිද්දෙසො {sect}',sinhala=f'මහාවියූහසූත්‍රනිර්දේශය {sect}',english=f'Mahāviyūhasuttaniddesa · exposition section {sect}',heading_anchor=native_anchor(FILE,c),anchor_origin='bjt_heading_fallback')
                suttas.append(active);n=0;continue
            # Full witness above already authenticates abbreviated recitations
            # and speaker markers, including both chapter boundaries.
            if c in REPEATS or c in TRANSITIONS:continue
            types=('gatha','paragraph') if c in ROOTS|CITED else ('paragraph','paragraph')
            if not active or (x['type'],z['type'])!=types or not x['text'].strip() or not z['text'].strip():fail(f'row {c}')
            role='root_verse' if c in ROOTS else 'quoted_verse' if c in CITED else 'exposition'
            n+=1;ref=f"{active['id']}#s{n:02d}";anchor=native_anchor(FILE,c)
            if n==1:active.update(first_segment_ref=ref,bjt_anchor=anchor)
            segments.append(dict(id=ref,sutta_id=active['id'],chapter_id=cid,type=x['type'],passage_role=role,source_page=p,source_entry=i,printed_page=pages[p]['pageNum'],pali=x['text'],sinhala=z['text'],bjt_anchor=anchor,anchor_origin='native_bjt_paired_row'))
    active['segment_count']=n
    if [s['segment_count'] for s in suttas]!=SIZES or Counter(r['passage_role'] for r in segments)!=dict(root_verse=20,quoted_verse=9,exposition=90):fail('coverage')
    return dict(chapters=ch,suttas=suttas,segments=segments,gatha_rows=29,prose_rows=90,range_receipts=0,editorial_labels_excluded=24+len(TRANSITIONS),recitation_markers_excluded=20)
