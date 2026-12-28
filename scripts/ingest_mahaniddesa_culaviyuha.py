"""Pinned twelfth Mahāniddesa chapter, distinct paired native recitation rows."""
import json
from hashlib import sha256
from collections import Counter
from source_ranges import native_anchor
FILE='kn-mn-6'
HEADINGS={(113, 8): 1, (114, 6): 2, (115, 5): 3, (116, 3): 4, (117, 0): 5, (117, 8): 6, (118, 6): 7, (119, 5): 8, (120, 4): 9, (121, 2): 10, (121, 10): 11, (122, 6): 12, (123, 5): 13, (124, 2): 14, (124, 9): 15, (125, 6): 16, (126, 5): 17}
ROOTS={(p,i+1) for p,i in HEADINGS}
REPEATS={(118, 5), (127, 4), (122, 5), (124, 1), (123, 4), (117, 7), (116, 10), (119, 4), (120, 3), (124, 8), (126, 4), (121, 9), (125, 5), (116, 2), (121, 1), (114, 5), (115, 4)}
TRANSITIONS={(118, 4), (127, 3), (114, 4), (121, 0), (115, 3), (123, 3), (124, 7), (117, 6), (116, 9), (119, 3), (120, 2), (122, 4), (124, 0), (126, 3), (121, 8), (125, 4), (116, 1)}
CITED=set()
COUNTS=(10, 9, 10, 11, 10, 9, 9, 9, 12, 9, 11, 11, 8, 8, 11)
SIZES=[5, 5, 5, 5, 5, 5, 5, 5, 4, 5, 5, 5, 5, 4, 5, 4, 5]
def build_mahaniddesa_culaviyuha(raw,_crosswalk):
    b=json.loads(raw);pages=b['pages']
    def fail(x):raise ValueError('Culaviyuha alignment: '+x)
    if b.get('filename')!=FILE or len(pages)!=152 or [p['pageNum'] for p in pages[113:128]]!=list(range(388,418,2)):fail('edition')
    pair=lambda p,i:tuple(pages[p][l]['entries'][i] for l in ('pali','sinh'))
    # Irreversible SHA-256 for every exact native row and both boundaries.
    # Only official headings/labels are emitted; no source text embedded in code.
    witness=[]
    for p,count in enumerate(COUNTS,113):
        a,y=(pages[p][lane]['entries'] for lane in ('pali','sinh'))
        if len(a)!=count or len(y)!=count:fail(f'row count {p}')
        for i in range(count):
            if p==113 and i<4 or p==127 and i>10:continue
            for lane,r in zip(('pali','sinh'),pair(p,i)):
                witness.append([p,i,lane,r['type'],r.get('level'),r['text']])
    if sha256(json.dumps(witness,ensure_ascii=False,separators=(',',':')).encode()).hexdigest()!='a297c4ed59cd3c18fea52df97fab196f5f49fc89976def58ccd08eafa1280675':fail('exact boundary and row witness')
    cid='mnd12-vagga-1';ch=[dict(id=cid,number=12,english='Cūḷaviyūhasuttaniddesa (Exposition of the Cūḷaviyūhasutta)',pali=pair(113,6)[0]['text'],sinhala=pair(113,6)[1]['text'])]
    suttas=[];segments=[];active=None;n=0
    for p,count in enumerate(COUNTS,113):
        a,y=(pages[p][l]['entries'] for l in ('pali','sinh'))
        if len(a)!=count or len(y)!=count:fail(f'row count {p}')
        for i,(x,z) in enumerate(zip(a,y)):
            c=p,i
            if (p==113 and i<8) or (p==127 and i>=5):continue
            if c in HEADINGS:
                sect=HEADINGS[c]
                if any(r['type']!='heading' or r.get('level')!=1 or r['text']!=f'12. {sect}.' for r in (x,z)):fail(f'section {c}')
                if active:active['segment_count']=n
                active=dict(id=f'mnd12.{sect}',chapter_id=cid,pali=f'චූලවියූහසුත්තනිද්දෙසො {sect}',sinhala=f'චූළවියූහසූත්‍රනිර්දේශය {sect}',english=f'Cūḷaviyūhasuttaniddesa · exposition section {sect}',heading_anchor=native_anchor(FILE,c),anchor_origin='bjt_heading_fallback')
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
    if [s['segment_count'] for s in suttas]!=SIZES or Counter(r['passage_role'] for r in segments)!=dict(root_verse=17,exposition=65):fail('coverage')
    return dict(chapters=ch,suttas=suttas,segments=segments,gatha_rows=17,prose_rows=65,range_receipts=0,editorial_labels_excluded=21+len(TRANSITIONS),recitation_markers_excluded=17)
