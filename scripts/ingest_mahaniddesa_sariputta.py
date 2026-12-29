"""Pinned sixteenth Mahāniddesa chapter, distinct paired native recitation rows."""
import json
from hashlib import sha256
from collections import Counter
from source_ranges import native_anchor
FILE='kn-mn-14'
HEADINGS={(80, 7): 1, (82, 3): 2, (89, 6): 3, (96, 0): 4, (97, 3): 5, (98, 0): 6, (101, 7): 7, (106, 3): 8, (107, 3): 9, (109, 4): 10, (111, 5): 11, (112, 4): 12, (113, 5): 13, (115, 3): 14, (116, 3): 15, (117, 6): 16, (119, 5): 17, (122, 0): 18, (125, 3): 19, (127, 3): 20, (128, 4): 21}
ROOTS={(p,i+1) for p,i in HEADINGS}
REPEATS={(97, 2), (111, 4), (132, 2), (113, 4), (97, 10), (119, 4), (109, 3), (125, 2), (127, 2), (116, 2), (107, 2), (121, 4), (128, 3), (95, 6), (89, 5), (112, 3), (101, 6), (82, 2), (115, 2), (106, 2), (117, 5)}
TRANSITIONS={(89, 4), (100, 10), (88, 5), (82, 1), (104, 1), (112, 2), (115, 1), (101, 5), (103, 2), (106, 1), (97, 1), (117, 4), (111, 3), (100, 6), (92, 2), (80, 6), (100, 9), (126, 6), (99, 1), (132, 1), (99, 4), (113, 3), (119, 3), (87, 2), (109, 2), (87, 5), (97, 9), (125, 1), (100, 5), (116, 1), (127, 1), (107, 1), (126, 2), (121, 3), (128, 2), (95, 5), (89, 1), (119, 2)}
CITED={(100, 4), (126, 1), (83, 0), (105, 0), (127, 6), (129, 3), (130, 2), (119, 1), (89, 0), (100, 0), (100, 3), (83, 2), (126, 0), (127, 8), (130, 1), (129, 2), (88, 4), (101, 1), (119, 0), (100, 2), (92, 1), (100, 8), (100, 11), (126, 5), (127, 7), (130, 0), (130, 3), (99, 6), (88, 3), (87, 1), (87, 4), (100, 1)}
COUNTS=(11, 2, 7, 5, 3, 3, 2, 8, 8, 8, 3, 5, 3, 4, 3, 7, 5, 11, 6, 7, 13, 10, 4, 5, 4, 4, 9, 6, 2, 6, 2, 7, 7, 7, 3, 7, 6, 8, 4, 9, 2, 5, 4, 4, 3, 6, 8, 10, 7, 4, 6, 1, 5)
SIZES=[6, 32, 23, 5, 5, 24, 18, 6, 6, 6, 3, 5, 5, 4, 6, 7, 8, 11, 9, 8, 14]
QUOTED_PROSE={(100, 7), (99, 3), (103, 3), (104, 2), (99, 2), (99, 5)}
def build_mahaniddesa_sariputta(raw,_crosswalk):
    b=json.loads(raw);pages=b['pages']
    def fail(x):raise ValueError('Sāriputta alignment: '+x)
    if b.get('filename')!=FILE or len(pages)!=133 or [p['pageNum'] for p in pages[80:133]]!=list(range(626,732,2)):fail('edition')
    pair=lambda p,i:tuple(pages[p][l]['entries'][i] for l in ('pali','sinh'))
    # Irreversible SHA-256 for every exact native row and both boundaries.
    # Only official headings/labels are emitted; no source text embedded in code.
    witness=[]
    for p,count in enumerate(COUNTS,80):
        a,y=(pages[p][lane]['entries'] for lane in ('pali','sinh'))
        if len(a)!=count or len(y)!=count:fail(f'row count {p}')
        for i in range(count):
            for lane,r in zip(('pali','sinh'),pair(p,i)):
                witness.append([p,i,lane,r['type'],r.get('level'),r['text']])
    if sha256(json.dumps(witness,ensure_ascii=False,separators=(',',':')).encode()).hexdigest()!='d03f547397414002c1d1b73d5093cabb7b99599812c3b32af5202af4f3cd876f':fail('exact boundary and row witness')
    cid='mnd16-vagga-1';ch=[dict(id=cid,number=16,english='Sāriputtasuttaniddesa (Exposition of the Sāriputtasutta)',pali=pair(80,5)[0]['text'],sinhala=pair(80,5)[1]['text'])]
    suttas=[];segments=[];active=None;n=0
    for p,count in enumerate(COUNTS,80):
        a,y=(pages[p][l]['entries'] for l in ('pali','sinh'))
        if len(a)!=count or len(y)!=count:fail(f'row count {p}')
        for i,(x,z) in enumerate(zip(a,y)):
            c=p,i
            if (p==80 and i<7) or (p==132 and i>=3):continue
            if c in HEADINGS:
                sect=HEADINGS[c]
                if any(r['type']!='heading' or r.get('level')!=1 or r['text']!=f'16. {sect}.' for r in (x,z)):fail(f'section {c}')
                if active:active['segment_count']=n
                active=dict(id=f'mnd16.{sect}',chapter_id=cid,pali=f'සාරිපුත්තසුත්තනිද්දෙසො {sect}',sinhala=f'සාරිපුත්තසූත්‍රනිර්දේශය {sect}',english=f'Sāriputtasuttaniddesa · exposition section {sect}',heading_anchor=native_anchor(FILE,c),anchor_origin='bjt_heading_fallback')
                suttas.append(active);n=0;continue
            # Full witness above already authenticates abbreviated recitations
            # and speaker markers, including both chapter boundaries.
            if c in REPEATS or c in TRANSITIONS:continue
            types=('gatha','paragraph') if c in ROOTS|CITED else ('paragraph','paragraph')
            if not active or (x['type'],z['type'])!=types or not x['text'].strip() or not z['text'].strip():fail(f'row {c}')
            role='root_verse' if c in ROOTS else 'quoted_verse' if c in CITED else 'quoted_prose' if c in QUOTED_PROSE else 'exposition'
            n+=1;ref=f"{active['id']}#s{n:02d}";anchor=native_anchor(FILE,c)
            if n==1:active.update(first_segment_ref=ref,bjt_anchor=anchor)
            segments.append(dict(id=ref,sutta_id=active['id'],chapter_id=cid,type=x['type'],passage_role=role,source_page=p,source_entry=i,printed_page=pages[p]['pageNum'],pali=x['text'],sinhala=z['text'],bjt_anchor=anchor,anchor_origin='native_bjt_paired_row'))
    active['segment_count']=n
    if [s['segment_count'] for s in suttas]!=SIZES or Counter(r['passage_role'] for r in segments)!=dict(root_verse=21,quoted_verse=32,quoted_prose=6,exposition=152):fail('coverage')
    return dict(chapters=ch,suttas=suttas,segments=segments,gatha_rows=53,prose_rows=158,range_receipts=0,editorial_labels_excluded=25+len(TRANSITIONS),recitation_markers_excluded=21)
