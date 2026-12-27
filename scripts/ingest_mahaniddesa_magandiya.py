"""Pinned ninth Mahāniddesa chapter, distinct paired native recitation rows."""
import json
from hashlib import sha256
from collections import Counter
from source_ranges import native_anchor
FILE='kn-mn-6'
HEADINGS={(43, 7): 1, (44, 0): 2, (44, 4): 3, (46, 3): 4, (47, 3): 5, (49, 3): 6, (51, 0): 7, (52, 0): 8, (52, 6): 9, (53, 6): 10, (56, 7): 11, (59, 0): 12, (60, 4): 13}
ROOTS={(p,i+1) for p,i in HEADINGS}
REPEATS={(53, 5), (50, 6), (44, 3), (56, 6), (56, 3), (49, 2), (60, 3), (51, 7), (58, 3), (61, 2), (46, 2), (47, 2), (43, 12), (52, 5)}
TRANSITIONS={(49, 1), (60, 2), (47, 1), (61, 1), (43, 11), (52, 4), (51, 6), (46, 1), (53, 4), (50, 5), (56, 5), (58, 2)}
CITED={(57, 1), (59, 3), (54, 1)}
COUNTS=(13, 8, 1, 7, 7, 2, 5, 7, 8, 8, 8, 6, 6, 10, 5, 4, 7, 8, 9)
SIZES=[3, 2, 5, 4, 6, 6, 5, 3, 5, 17, 9, 8, 4]
def build_mahaniddesa_magandiya(raw,_crosswalk):
    b=json.loads(raw);pages=b['pages']
    def fail(x):raise ValueError('Magandiya alignment: '+x)
    if b.get('filename')!=FILE or len(pages)!=152 or [p['pageNum'] for p in pages[43:62]]!=list(range(248,286,2)):fail('edition')
    pair=lambda p,i:tuple(pages[p][l]['entries'][i] for l in ('pali','sinh'))
    # Irreversible SHA-256 for every exact native row and both boundaries.
    # Only official headings/labels are emitted; no source text embedded in code.
    witness=[]
    for p,count in enumerate(COUNTS,43):
        a,y=(pages[p][lane]['entries'] for lane in ('pali','sinh'))
        if len(a)!=count or len(y)!=count:fail(f'row count {p}')
        for i in range(count):
            if p==43 and i<3 or p==61 and i>5:continue
            for lane,r in zip(('pali','sinh'),pair(p,i)):
                witness.append([p,i,lane,r['type'],r.get('level'),r['text']])
    if sha256(json.dumps(witness,ensure_ascii=False,separators=(',',':')).encode()).hexdigest()!='0b7e7550c72c9d33e9ab6b7d735bab3d89b7831214951771cbe1583c16b51133':fail('exact boundary and row witness')
    cid='mnd9-vagga-1';ch=[dict(id=cid,number=9,english='Māgaṇḍiyasuttaniddesa (Exposition of the Māgaṇḍiyasutta)',pali=pair(43,5)[0]['text'],sinhala=pair(43,5)[1]['text'])]
    suttas=[];segments=[];active=None;n=0
    for p,count in enumerate(COUNTS,43):
        a,y=(pages[p][l]['entries'] for l in ('pali','sinh'))
        if len(a)!=count or len(y)!=count:fail(f'row count {p}')
        for i,(x,z) in enumerate(zip(a,y)):
            c=p,i
            if (p==43 and i<7) or (p==61 and i>=3):continue
            if c in HEADINGS:
                sect=HEADINGS[c]
                if any(r['type']!='heading' or r.get('level')!=1 or r['text']!=f'9. {sect}.' for r in (x,z)):fail(f'section {c}')
                if active:active['segment_count']=n
                active=dict(id=f'mnd9.{sect}',chapter_id=cid,pali=f'මාගන්දියසුත්තනිද්දෙසො {sect}',sinhala=f'මාගණ්දිය සූත්‍රනිර්දේශය {sect}',english=f'Māgaṇḍiyasuttaniddesa · exposition section {sect}',heading_anchor=native_anchor(FILE,c),anchor_origin='bjt_heading_fallback')
                suttas.append(active);n=0;continue
            # Full witness above already authenticates abbreviated recitations
            # and speaker markers, including the sole empty Pali marker.
            if c in REPEATS or c in TRANSITIONS:continue
            types=('gatha','paragraph') if c in ROOTS|CITED else ('paragraph','paragraph')
            if not active or (x['type'],z['type'])!=types or not x['text'].strip() or not z['text'].strip():fail(f'row {c}')
            role='root_verse' if c in ROOTS else 'quoted_verse' if c in CITED else 'exposition'
            n+=1;ref=f"{active['id']}#s{n:02d}";anchor=native_anchor(FILE,c)
            if n==1:active.update(first_segment_ref=ref,bjt_anchor=anchor)
            segments.append(dict(id=ref,sutta_id=active['id'],chapter_id=cid,type=x['type'],passage_role=role,source_page=p,source_entry=i,printed_page=pages[p]['pageNum'],pali=x['text'],sinhala=z['text'],bjt_anchor=anchor,anchor_origin='native_bjt_paired_row'))
    active['segment_count']=n
    if [s['segment_count'] for s in suttas]!=SIZES or Counter(r['passage_role'] for r in segments)!=dict(root_verse=13,quoted_verse=3,exposition=61):fail('coverage')
    return dict(chapters=ch,suttas=suttas,segments=segments,gatha_rows=16,prose_rows=61,range_receipts=0,editorial_labels_excluded=17+len(TRANSITIONS),recitation_markers_excluded=14)
