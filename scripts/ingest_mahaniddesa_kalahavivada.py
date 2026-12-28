"""Pinned eleventh Mahāniddesa chapter, distinct paired native recitation rows."""
import json
from hashlib import sha256
from collections import Counter
from source_ranges import native_anchor
FILE='kn-mn-6'
HEADINGS={(91, 9): 1, (93, 4): 2, (95, 3): 3, (96, 5): 4, (98, 4): 5, (99, 3): 6, (100, 4): 7, (103, 3): 8, (104, 6): 9, (105, 6): 10, (106, 6): 11, (108, 3): 12, (109, 6): 13, (110, 5): 14, (111, 5): 15, (112, 3): 16}
ROOTS={(p,i+1) for p,i in HEADINGS}
REPEATS={(103, 2), (111, 4), (96, 4), (113, 3), (110, 4), (108, 2), (100, 3), (112, 2), (98, 3), (93, 3), (99, 2), (109, 5), (104, 5), (95, 2), (105, 5), (106, 5)}
TRANSITIONS={(95, 1), (98, 2), (93, 2), (105, 4), (106, 4), (112, 1), (103, 1), (111, 3), (96, 3), (113, 2), (110, 3), (108, 1), (100, 2), (99, 1), (109, 4), (104, 4)}
CITED={(97, 3)}
COUNTS=(12, 4, 6, 4, 6, 8, 4, 9, 8, 6, 3, 3, 5, 8, 8, 9, 4, 5, 9, 8, 8, 7, 10)
SIZES=[8, 6, 5, 8, 5, 6, 8, 5, 5, 5, 7, 5, 5, 5, 3, 5]
def build_mahaniddesa_kalahavivada(raw,_crosswalk):
    b=json.loads(raw);pages=b['pages']
    def fail(x):raise ValueError('Kalahavivada alignment: '+x)
    if b.get('filename')!=FILE or len(pages)!=152 or [p['pageNum'] for p in pages[91:114]]!=list(range(344,390,2)):fail('edition')
    pair=lambda p,i:tuple(pages[p][l]['entries'][i] for l in ('pali','sinh'))
    # Irreversible SHA-256 for every exact native row and both boundaries.
    # Only official headings/labels are emitted; no source text embedded in code.
    witness=[]
    for p,count in enumerate(COUNTS,91):
        a,y=(pages[p][lane]['entries'] for lane in ('pali','sinh'))
        if len(a)!=count or len(y)!=count:fail(f'row count {p}')
        for i in range(count):
            if p==91 and i<5 or p==113 and i>8:continue
            for lane,r in zip(('pali','sinh'),pair(p,i)):
                witness.append([p,i,lane,r['type'],r.get('level'),r['text']])
    if sha256(json.dumps(witness,ensure_ascii=False,separators=(',',':')).encode()).hexdigest()!='6e40db277383f1f001e4461799163080c033051c0050c218866a6847c8acbfe3':fail('exact boundary and row witness')
    cid='mnd11-vagga-1';ch=[dict(id=cid,number=11,english='Kalahavivādasuttaniddesa (Exposition of the Kalahavivādasutta)',pali=pair(91,7)[0]['text'],sinhala=pair(91,7)[1]['text'])]
    suttas=[];segments=[];active=None;n=0
    for p,count in enumerate(COUNTS,91):
        a,y=(pages[p][l]['entries'] for l in ('pali','sinh'))
        if len(a)!=count or len(y)!=count:fail(f'row count {p}')
        for i,(x,z) in enumerate(zip(a,y)):
            c=p,i
            if (p==91 and i<9) or (p==113 and i>=4):continue
            if c in HEADINGS:
                sect=HEADINGS[c]
                if any(r['type']!='heading' or r.get('level')!=1 or r['text']!=f'11. {sect}.' for r in (x,z)):fail(f'section {c}')
                if active:active['segment_count']=n
                active=dict(id=f'mnd11.{sect}',chapter_id=cid,pali=f'කලහවිවාදසුත්තනිද්දෙසො {sect}',sinhala=f'කලහවිවාද සූත්‍රනිර්දේශය {sect}',english=f'Kalahavivādasuttaniddesa · exposition section {sect}',heading_anchor=native_anchor(FILE,c),anchor_origin='bjt_heading_fallback')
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
    if [s['segment_count'] for s in suttas]!=SIZES or Counter(r['passage_role'] for r in segments)!=dict(root_verse=16,quoted_verse=1,exposition=74):fail('coverage')
    return dict(chapters=ch,suttas=suttas,segments=segments,gatha_rows=17,prose_rows=74,range_receipts=0,editorial_labels_excluded=20+len(TRANSITIONS),recitation_markers_excluded=16)
