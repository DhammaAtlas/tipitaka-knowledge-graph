"""Exact Hemakasuttaniddesa native exposition after the Pārāyana recension."""
import json
from hashlib import sha256
from collections import Counter
from source_ranges import native_anchor,build_multirow_receipt
FILE='kn-nc-5'
COUNTS=[7, 8, 7, 6, 5, 5]
HEADINGS=[(36, 1), (37, 3), (38, 3), (40, 0)]
REPEATS={(39, 5), (38, 2), (41, 2), (37, 2)}
MARKERS={(38, 1), (41, 1), (37, 1), (39, 4)}
CITED=set()
WITNESS='9c856a840605e68b92381829403d15786c11e48abd7d589bdcbd2abc174ffe6c'
SIZES=[6, 5, 7, 6]
def build_culaniddesa_hemaka(raw,_):
    b=json.loads(raw);pages=b['pages']
    def fail(x):raise ValueError('Hemaka exposition alignment: '+str(x))
    if b.get('filename')!=FILE or len(pages)!=144:fail('edition')
    witness=[]
    for p,count in enumerate(COUNTS,36):
        if pages[p]['pageNum']!=194+2*p:fail('printed page')
        for lane in ('pali','sinh'):
            rows=pages[p][lane]['entries']
            if len(rows)!=count:fail('row count')
            witness.extend([p,i,lane,r['type'],r.get('level'),r['text']] for i,r in enumerate(rows))
    for lane in ('pali','sinh'):
        r=pages[42][lane]['entries'][0];witness.append([42,0,lane,r['type'],r.get('level'),r['text']])
    if sha256(json.dumps(witness,ensure_ascii=False,separators=(',',':')).encode()).hexdigest()!=WITNESS:fail('exact boundary and row witness')
    c=dict(id='nc9-vagga-1',number=1,pali=pages[36]['pali']['entries'][0]['text'],sinhala=pages[36]['sinh']['entries'][0]['text'],english='Hemakasuttaniddesa (Exposition of Hemaka)')
    suttas=[];segments=[];active=None
    for p,count in enumerate(COUNTS,36):
        a,y=(pages[p][l]['entries'] for l in ('pali','sinh'))
        for i,(x,z) in enumerate(zip(a,y)):
            pos=(p,i)
            if pos in {(36,0),(41,4)}|MARKERS|REPEATS:continue
            if pos in HEADINGS:
                n=HEADINGS.index(pos)+1
                if any(r['type']!='heading' or r.get('level')!=1 or r['text']!=f'8. {n}.' for r in (x,z)):fail(pos)
                active=dict(id=f'nc9.{n}',chapter_id=c['id'],pali=f'හෙමකසුත්තනිද්දෙසො {n}',sinhala=f'හේමක සූත්‍ර නිර්දේශය {n}',english=f'Hemakasuttaniddesa · exposition section {n}',heading_anchor=native_anchor(FILE,pos),anchor_origin='native_bjt_section_start',segment_count=0)
                suttas.append(active);continue
            if not active:fail(pos)
            k=active['segment_count'];role='root_verse' if k==0 else 'quoted_verse' if pos in CITED else 'exposition'
            if (x['type'],z['type'])!=(('unindented','unindented') if pos==(39, 0) else ('paragraph','paragraph') if role=='exposition' else ('gatha','paragraph')) or not x['text'].strip() or not z['text'].strip():fail(pos)
            active['segment_count']+=1
            ref=f"{active['id']}#s{k+1:02d}";anchor=native_anchor(FILE,pos)
            if not k:active.update(first_segment_ref=ref,bjt_anchor=anchor)
            pair=dict(pali=x['text'],sinhala=z['text'],bjt_anchor=anchor,anchor_origin='native_bjt_paired_row')
            segments.append(dict(id=ref,sutta_id=active['id'],chapter_id=c['id'],type=x['type'],passage_role=role,source_page=p,source_entry=i,printed_page=pages[p]['pageNum'],**pair))
    if [s['segment_count'] for s in suttas]!=SIZES or Counter(r['passage_role'] for r in segments)!=dict(root_verse=4,exposition=20):fail('coverage')
    return dict(chapters=[c],suttas=suttas,segments=segments,gatha_rows=4,prose_rows=20,range_receipts=0,editorial_labels_excluded=6+len(MARKERS),recitation_markers_excluded=len(REPEATS))
