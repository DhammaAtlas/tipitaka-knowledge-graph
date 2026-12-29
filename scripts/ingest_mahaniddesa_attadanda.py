"""Pinned fifteenth Mahāniddesa chapter, distinct paired native recitation rows."""
import json
from hashlib import sha256
from collections import Counter
from source_ranges import native_anchor
FILE='kn-mn-14'
HEADINGS={(46, 3): 1, (49, 6): 2, (51, 4): 3, (53, 6): 4, (54, 5): 5, (60, 0): 6, (61, 3): 7, (62, 3): 8, (64, 6): 9, (66, 5): 10, (67, 6): 11, (68, 6): 12, (69, 4): 13, (70, 4): 14, (71, 4): 15, (72, 5): 16, (74, 5): 17, (77, 0): 18, (78, 3): 19, (79, 4): 20}
ROOTS={(p,i+1) for p,i in HEADINGS}
REPEATS={(53, 5), (64, 5), (59, 3), (70, 3), (68, 5), (61, 2), (69, 3), (51, 3), (66, 4), (76, 5), (71, 3), (72, 4), (78, 2), (67, 5), (80, 2), (74, 4), (79, 3), (49, 5), (62, 2), (54, 4)}
TRANSITIONS={(67, 4), (80, 1), (52, 6), (74, 3), (79, 2), (49, 4), (62, 1), (53, 4), (64, 4), (54, 3), (59, 2), (70, 2), (52, 2), (74, 2), (68, 4), (53, 3), (64, 3), (69, 2), (61, 1), (75, 0), (51, 2), (75, 3), (76, 4), (66, 3), (71, 2), (72, 3), (78, 1)}
CITED={(52, 3), (75, 5), (76, 0), (75, 8), (48, 2), (48, 8), (48, 5), (48, 11), (64, 1), (73, 4), (48, 14), (73, 2), (75, 4), (75, 1), (52, 5), (75, 7), (48, 1), (48, 4), (48, 7), (48, 13), (48, 10), (64, 0), (73, 3), (74, 1), (52, 4), (48, 0), (48, 6), (64, 2), (48, 3), (48, 9), (48, 12), (53, 2)}
COUNTS=(6, 2, 15, 9, 3, 7, 7, 9, 10, 4, 2, 3, 2, 4, 6, 7, 6, 3, 9, 4, 8, 8, 10, 8, 7, 7, 8, 5, 8, 9, 6, 4, 7, 8, 11)
SIZES=[23, 7, 10, 5, 17, 6, 4, 8, 9, 6, 5, 5, 5, 4, 5, 9, 13, 4, 5, 4]
def build_mahaniddesa_attadanda(raw,_crosswalk):
    b=json.loads(raw);pages=b['pages']
    def fail(x):raise ValueError('Attadaṇḍa alignment: '+x)
    if b.get('filename')!=FILE or len(pages)!=133 or [p['pageNum'] for p in pages[46:81]]!=list(range(558,628,2)):fail('edition')
    pair=lambda p,i:tuple(pages[p][l]['entries'][i] for l in ('pali','sinh'))
    # Irreversible SHA-256 for every exact native row and both boundaries.
    # Only official headings/labels are emitted; no source text embedded in code.
    witness=[]
    for p,count in enumerate(COUNTS,46):
        a,y=(pages[p][lane]['entries'] for lane in ('pali','sinh'))
        if len(a)!=count or len(y)!=count:fail(f'row count {p}')
        for i in range(count if p<80 else 6):
            for lane,r in zip(('pali','sinh'),pair(p,i)):
                witness.append([p,i,lane,r['type'],r.get('level'),r['text']])
    if sha256(json.dumps(witness,ensure_ascii=False,separators=(',',':')).encode()).hexdigest()!='92f8432b12eeb90553026547699cfb2af2dbaf6015f80b74106439b600c64092':fail('exact boundary and row witness')
    cid='mnd15-vagga-1';ch=[dict(id=cid,number=15,english='Attadaṇḍasuttaniddesa (Exposition of the Attadaṇḍasutta)',pali=pair(46,1)[0]['text'],sinhala=pair(46,1)[1]['text'])]
    suttas=[];segments=[];active=None;n=0
    for p,count in enumerate(COUNTS,46):
        a,y=(pages[p][l]['entries'] for l in ('pali','sinh'))
        if len(a)!=count or len(y)!=count:fail(f'row count {p}')
        for i,(x,z) in enumerate(zip(a,y)):
            c=p,i
            if (p==46 and i<3) or (p==80 and i>=3):continue
            if c in HEADINGS:
                sect=HEADINGS[c]
                if any(r['type']!='heading' or r.get('level')!=1 or r['text']!=f'15. {sect}.' for r in (x,z)):fail(f'section {c}')
                if active:active['segment_count']=n
                active=dict(id=f'mnd15.{sect}',chapter_id=cid,pali=f'අත්තදණ්ඩසුත්තනිද්දෙසො {sect}',sinhala=f'අත්තදණ්ඩසූත්‍රනිර්දේශය {sect}',english=f'Attadaṇḍasuttaniddesa · exposition section {sect}',heading_anchor=native_anchor(FILE,c),anchor_origin='bjt_heading_fallback')
                suttas.append(active);n=0;continue
            # Full witness above already authenticates abbreviated recitations
            # and speaker markers, including both chapter boundaries.
            if c in REPEATS or c in TRANSITIONS:continue
            types=('gatha','paragraph') if c in ROOTS|CITED else ('paragraph','paragraph')
            if not active or (x['type'],z['type'])!=types or not x['text'].strip() or not z['text'].strip():fail(f'row {c}')
            role='root_verse' if c in ROOTS else 'quoted_verse' if c in CITED else 'quoted_prose' if c in {(76, 1), (75, 2)} else 'exposition'
            n+=1;ref=f"{active['id']}#s{n:02d}";anchor=native_anchor(FILE,c)
            if n==1:active.update(first_segment_ref=ref,bjt_anchor=anchor)
            segments.append(dict(id=ref,sutta_id=active['id'],chapter_id=cid,type=x['type'],passage_role=role,source_page=p,source_entry=i,printed_page=pages[p]['pageNum'],pali=x['text'],sinhala=z['text'],bjt_anchor=anchor,anchor_origin='native_bjt_paired_row'))
    active['segment_count']=n
    if [s['segment_count'] for s in suttas]!=SIZES or Counter(r['passage_role'] for r in segments)!=dict(root_verse=20,quoted_verse=32,quoted_prose=2,exposition=100):fail('coverage')
    return dict(chapters=ch,suttas=suttas,segments=segments,gatha_rows=52,prose_rows=102,range_receipts=0,editorial_labels_excluded=24+len(TRANSITIONS),recitation_markers_excluded=20)
