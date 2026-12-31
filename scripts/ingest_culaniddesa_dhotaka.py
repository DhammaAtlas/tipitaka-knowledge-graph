"""Exact Dhotakasuttaniddesa native exposition after the Pārāyana recension."""
import json
from hashlib import sha256
from collections import Counter
from source_ranges import native_anchor,build_multirow_receipt
FILE='kn-nc-5'
COUNTS=[7, 6, 6, 4, 6, 6, 8, 8, 3, 7, 6, 8, 10]
HEADINGS=[(0, 1), (1, 3), (3, 0), (5, 3), (7, 5), (9, 2), (11, 0), (12, 0)]
REPEATS={(7, 4), (10, 5), (1, 2), (11, 7), (12, 7), (9, 1), (2, 5), (5, 2)}
MARKERS={(9, 0), (2, 4), (10, 4), (1, 1), (5, 1), (7, 3), (11, 6), (12, 6)}
CITED={(6, 3), (4, 0), (4, 3)}
WITNESS='4dc3e8a797d7ce2c965c83f9efe2759dfa9fff596c0d4986556de36663ee62df'
SIZES=[6, 6, 10, 13, 5, 8, 5, 6]
def build_culaniddesa_dhotaka(raw,_):
    b=json.loads(raw);pages=b['pages']
    def fail(x):raise ValueError('Dhotaka exposition alignment: '+str(x))
    if b.get('filename')!=FILE or len(pages)!=144:fail('edition')
    witness=[]
    for p,count in enumerate(COUNTS):
        if pages[p]['pageNum']!=194+2*p:fail('printed page')
        for lane in ('pali','sinh'):
            rows=pages[p][lane]['entries']
            if len(rows)!=count:fail('row count')
            witness.extend([p,i,lane,r['type'],r.get('level'),r['text']] for i,r in enumerate(rows))
    for lane in ('pali','sinh'):
        r=pages[13][lane]['entries'][0];witness.append([13,0,lane,r['type'],r.get('level'),r['text']])
    if sha256(json.dumps(witness,ensure_ascii=False,separators=(',',':')).encode()).hexdigest()!=WITNESS:fail('exact boundary and row witness')
    c=dict(id='nc6-vagga-1',number=1,pali=pages[0]['pali']['entries'][0]['text'],sinhala=pages[0]['sinh']['entries'][0]['text'],english='Dhotakasuttaniddesa (Exposition of Dhotaka)')
    suttas=[];segments=[];active=None
    for p,count in enumerate(COUNTS):
        a,y=(pages[p][l]['entries'] for l in ('pali','sinh'))
        for i,(x,z) in enumerate(zip(a,y)):
            pos=(p,i)
            if pos in {(0,0),(12,9)}|MARKERS|REPEATS:continue
            if pos in HEADINGS:
                n=HEADINGS.index(pos)+1
                if any(r['type']!='heading' or r.get('level')!=1 or r['text']!=f'5. {n}.' for r in (x,z)):fail(pos)
                active=dict(id=f'nc6.{n}',chapter_id=c['id'],pali=f'ධොතකසුත්තනිද්දෙසො {n}',sinhala=f'ධෝතක සූත්‍ර නිර්දේශය {n}',english=f'Dhotakasuttaniddesa · exposition section {n}',heading_anchor=native_anchor(FILE,pos),anchor_origin='native_bjt_section_start',segment_count=0)
                suttas.append(active);continue
            if not active:fail(pos)
            k=active['segment_count'];role='root_verse' if k==0 else 'quoted_verse' if pos in CITED else 'exposition'
            if (x['type'],z['type'])!=(('unindented','unindented') if pos==(10,0) else ('paragraph','paragraph') if role=='exposition' else ('gatha','paragraph')) or not x['text'].strip() or not z['text'].strip():fail(pos)
            active['segment_count']+=1
            ref=f"{active['id']}#s{k+1:02d}";anchor=native_anchor(FILE,pos)
            if not k:active.update(first_segment_ref=ref,bjt_anchor=anchor)
            pair=dict(pali=x['text'],sinhala=z['text'],bjt_anchor=anchor,anchor_origin='native_bjt_paired_row')
            segments.append(dict(id=ref,sutta_id=active['id'],chapter_id=c['id'],type=x['type'],passage_role=role,source_page=p,source_entry=i,printed_page=pages[p]['pageNum'],**pair))
    if [s['segment_count'] for s in suttas]!=SIZES or Counter(r['passage_role'] for r in segments)!=dict(root_verse=8,quoted_verse=3,exposition=48):fail('coverage')
    return dict(chapters=[c],suttas=suttas,segments=segments,gatha_rows=11,prose_rows=48,range_receipts=0,editorial_labels_excluded=10+len(MARKERS),recitation_markers_excluded=len(REPEATS))
