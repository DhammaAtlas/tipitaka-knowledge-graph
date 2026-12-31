"""Exact Todeyyasuttaniddesa native exposition after the Pārāyana recension."""
import json
from hashlib import sha256
from collections import Counter
from source_ranges import native_anchor,build_multirow_receipt
FILE='kn-nc-5'
COUNTS=[12, 8, 5, 6, 5]
HEADINGS=[(42, 1), (42, 9), (43, 5), (45, 0)]
REPEATS={(46, 2), (43, 4), (44, 4), (42, 8)}
MARKERS={(43, 3), (44, 3), (42, 7), (46, 1)}
CITED=set()
WITNESS='c529b36d551376e13076f5b4a3a607fc8b0570d015dd2153eea24d511e7c5399'
SIZES=[5, 5, 5, 7]
def build_culaniddesa_todeyya(raw,_):
    b=json.loads(raw);pages=b['pages']
    def fail(x):raise ValueError('Todeyya exposition alignment: '+str(x))
    if b.get('filename')!=FILE or len(pages)!=144:fail('edition')
    witness=[]
    for p,count in enumerate(COUNTS,42):
        if pages[p]['pageNum']!=194+2*p:fail('printed page')
        for lane in ('pali','sinh'):
            rows=pages[p][lane]['entries']
            if len(rows)!=count:fail('row count')
            witness.extend([p,i,lane,r['type'],r.get('level'),r['text']] for i,r in enumerate(rows))
    for lane in ('pali','sinh'):
        r=pages[47][lane]['entries'][0];witness.append([47,0,lane,r['type'],r.get('level'),r['text']])
    if sha256(json.dumps(witness,ensure_ascii=False,separators=(',',':')).encode()).hexdigest()!=WITNESS:fail('exact boundary and row witness')
    c=dict(id='nc10-vagga-1',number=1,pali=pages[42]['pali']['entries'][0]['text'],sinhala=pages[42]['sinh']['entries'][0]['text'],english='Todeyyasuttaniddesa (Exposition of Todeyya)')
    suttas=[];segments=[];active=None
    for p,count in enumerate(COUNTS,42):
        a,y=(pages[p][l]['entries'] for l in ('pali','sinh'))
        for i,(x,z) in enumerate(zip(a,y)):
            pos=(p,i)
            if pos in {(42,0),(46,4)}|MARKERS|REPEATS:continue
            if pos in HEADINGS:
                n=HEADINGS.index(pos)+1
                if any(r['type']!='heading' or r.get('level')!=1 or r['text']!=f'9. {n}.' for r in (x,z)):fail(pos)
                active=dict(id=f'nc10.{n}',chapter_id=c['id'],pali=f'තොදෙය්යසුත්තනිද්දෙසො {n}',sinhala=f'තෝදෙය්‍ය සූත්‍ර නිර්දේශය {n}',english=f'Todeyyasuttaniddesa · exposition section {n}',heading_anchor=native_anchor(FILE,pos),anchor_origin='native_bjt_section_start',segment_count=0)
                suttas.append(active);continue
            if not active:fail(pos)
            k=active['segment_count'];role='root_verse' if k==0 else 'quoted_verse' if pos in CITED else 'exposition'
            if (x['type'],z['type'])!=(('unindented','unindented') if False else ('paragraph','paragraph') if role=='exposition' else ('gatha','paragraph')) or not x['text'].strip() or not z['text'].strip():fail(pos)
            active['segment_count']+=1
            ref=f"{active['id']}#s{k+1:02d}";anchor=native_anchor(FILE,pos)
            if not k:active.update(first_segment_ref=ref,bjt_anchor=anchor)
            pair=dict(pali=x['text'],sinhala=z['text'],bjt_anchor=anchor,anchor_origin='native_bjt_paired_row')
            segments.append(dict(id=ref,sutta_id=active['id'],chapter_id=c['id'],type=x['type'],passage_role=role,source_page=p,source_entry=i,printed_page=pages[p]['pageNum'],**pair))
    if [s['segment_count'] for s in suttas]!=SIZES or Counter(r['passage_role'] for r in segments)!=dict(root_verse=4,exposition=18):fail('coverage')
    return dict(chapters=[c],suttas=suttas,segments=segments,gatha_rows=4,prose_rows=18,range_receipts=0,editorial_labels_excluded=6+len(MARKERS),recitation_markers_excluded=len(REPEATS))
