"""Pinned tenth Mahāniddesa chapter, distinct paired native recitation rows."""
import json
from hashlib import sha256
from collections import Counter
from source_ranges import native_anchor
FILE='kn-mn-6'
HEADINGS={(61, 7): 1, (62, 6): 2, (65, 0): 3, (69, 0): 4, (70, 5): 5, (77, 3): 6, (80, 4): 7, (82, 4): 8, (85, 0): 9, (86, 0): 10, (87, 0): 11, (87, 6): 12, (89, 2): 13, (90, 2): 14}
ROOTS={(p,i+1) for p,i in HEADINGS}
REPEATS={(90, 1), (77, 2), (91, 4), (82, 3), (84, 10), (80, 3), (86, 7), (85, 6), (68, 3), (64, 3), (87, 5), (70, 4), (62, 5), (89, 1)}
TRANSITIONS={(62, 4), (70, 3), (77, 1), (89, 0), (90, 0), (91, 3), (82, 2), (84, 9), (86, 6), (64, 2), (68, 2), (80, 2), (87, 4), (85, 5)}
CITED={(84, 1), (80, 0), (84, 3), (84, 4), (84, 2), (84, 0)}
COUNTS=(9, 9, 2, 4, 4, 2, 1, 4, 4, 7, 3, 3, 4, 7, 4, 3, 6, 2, 2, 7, 3, 7, 2, 11, 7, 8, 8, 3, 7, 6, 12)
SIZES=[5, 6, 8, 6, 26, 8, 7, 13, 4, 5, 3, 4, 4, 6]
def build_mahaniddesa_purabheda(raw,_crosswalk):
    b=json.loads(raw);pages=b['pages']
    def fail(x):raise ValueError('Purabheda alignment: '+x)
    if b.get('filename')!=FILE or len(pages)!=152 or [p['pageNum'] for p in pages[61:92]]!=list(range(284,346,2)):fail('edition')
    pair=lambda p,i:tuple(pages[p][l]['entries'][i] for l in ('pali','sinh'))
    # Irreversible SHA-256 for every exact native row and both boundaries.
    # Only official headings/labels are emitted; no source text embedded in code.
    witness=[]
    for p,count in enumerate(COUNTS,61):
        a,y=(pages[p][lane]['entries'] for lane in ('pali','sinh'))
        if len(a)!=count or len(y)!=count:fail(f'row count {p}')
        for i in range(count):
            if p==61 and i<3 or p==91 and i>9:continue
            for lane,r in zip(('pali','sinh'),pair(p,i)):
                witness.append([p,i,lane,r['type'],r.get('level'),r['text']])
    if sha256(json.dumps(witness,ensure_ascii=False,separators=(',',':')).encode()).hexdigest()!='4ffec6beafbdd426b26fccf6aed38d9939be82e59910d419562e9db92838d6b4':fail('exact boundary and row witness')
    cid='mnd10-vagga-1';ch=[dict(id=cid,number=10,english='Purābhedasuttaniddesa (Exposition of the Purābhedasutta)',pali=pair(61,5)[0]['text'],sinhala=pair(61,5)[1]['text'])]
    suttas=[];segments=[];active=None;n=0
    for p,count in enumerate(COUNTS,61):
        a,y=(pages[p][l]['entries'] for l in ('pali','sinh'))
        if len(a)!=count or len(y)!=count:fail(f'row count {p}')
        for i,(x,z) in enumerate(zip(a,y)):
            c=p,i
            if (p==61 and i<7) or (p==91 and i>=5):continue
            if c in HEADINGS:
                sect=HEADINGS[c]
                if any(r['type']!='heading' or r.get('level')!=1 or r['text']!=f'10. {sect}.' for r in (x,z)):fail(f'section {c}')
                if active:active['segment_count']=n
                active=dict(id=f'mnd10.{sect}',chapter_id=cid,pali=f'පුරාභෙදසුත්තනිද්දෙසො {sect}',sinhala=f'පුරාභේද සූත්‍රනිර්දේශය {sect}',english=f'Purābhedasuttaniddesa · exposition section {sect}',heading_anchor=native_anchor(FILE,c),anchor_origin='bjt_heading_fallback')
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
    if [s['segment_count'] for s in suttas]!=SIZES or Counter(r['passage_role'] for r in segments)!=dict(root_verse=14,quoted_verse=6,exposition=85):fail('coverage')
    return dict(chapters=ch,suttas=suttas,segments=segments,gatha_rows=20,prose_rows=85,range_receipts=0,editorial_labels_excluded=18+len(TRANSITIONS),recitation_markers_excluded=14)
