"""Exact Mettagūsuttaniddesa native exposition after the Pārāyana recension."""
import json
from hashlib import sha256
from collections import Counter
from source_ranges import native_anchor,build_multirow_receipt
FILE='kn-nc'
COUNTS=[10, 5, 5, 3, 6, 3, 8, 3, 6, 5, 5, 5, 9, 7, 3, 7, 3, 7, 4, 3, 7, 9, 5, 7, 5, 2, 4, 6, 4, 5]
HEADINGS=[(66, 1), (72, 4), (74, 3), (76, 0), (79, 3), (81, 3), (83, 3), (85, 0), (86, 4), (87, 6), (89, 4), (93, 3)]
REPEATS={(93, 2), (75, 4), (86, 3), (89, 3), (84, 3), (72, 3), (83, 2), (87, 5), (95, 2), (79, 2), (74, 2), (81, 2)}
MARKERS={(95, 1), (79, 1), (74, 1), (72, 2), (81, 1), (75, 3), (93, 1), (87, 4), (89, 2), (84, 2), (83, 1), (86, 2)}
CITED={(68, 1), (78, 7), (70, 3), (78, 1), (94, 0), (78, 6), (90, 0), (70, 2), (78, 5), (70, 5), (88, 2), (78, 2), (92, 1), (70, 4), (70, 1)}
WITNESS='7edb9f1055df7fcaa6abc492fd0fe7083319142ae43365f4ec76aecafdcf91c6'
SIZES=[32, 7, 5, 19, 7, 7, 5, 4, 6, 9, 14, 8]
def build_culaniddesa_mettagu(raw,_):
    b=json.loads(raw);pages=b['pages']
    def fail(x):raise ValueError('Mettagū exposition alignment: '+str(x))
    if b.get('filename')!=FILE or len(pages)!=96:fail('edition')
    witness=[]
    for p,count in enumerate(COUNTS,66):
        if pages[p]['pageNum']!=2+2*p:fail('printed page')
        for lane in ('pali','sinh'):
            rows=pages[p][lane]['entries']
            if len(rows)!=count:fail('row count')
            witness.extend([p,i,lane,r['type'],r.get('level'),r['text']] for i,r in enumerate(rows))
    if sha256(json.dumps(witness,ensure_ascii=False,separators=(',',':')).encode()).hexdigest()!=WITNESS:fail('exact boundary and row witness')
    c=dict(id='nc5-vagga-1',number=1,pali=pages[66]['pali']['entries'][0]['text'],sinhala=pages[66]['sinh']['entries'][0]['text'],english='Mettagūsuttaniddesa (Exposition of Mettagū)')
    suttas=[];segments=[];active=None
    for p,count in enumerate(COUNTS,66):
        a,y=(pages[p][l]['entries'] for l in ('pali','sinh'))
        for i,(x,z) in enumerate(zip(a,y)):
            pos=(p,i)
            if pos in {(66,0),(95,4)}|MARKERS|REPEATS:continue
            if pos in HEADINGS:
                n=HEADINGS.index(pos)+1
                if any(r['type']!='heading' or r.get('level')!=1 or r['text']!=f'4. {n}.' for r in (x,z)):fail(pos)
                active=dict(id=f'nc5.{n}',chapter_id=c['id'],pali=f'මෙත්තගූසුත්තනිද්දෙසො {n}',sinhala=f'මෙත්තගූ සූත්‍ර නිර්දේශය {n}',english=f'Mettagūsuttaniddesa · exposition section {n}',heading_anchor=native_anchor(FILE,pos),anchor_origin='native_bjt_section_start',segment_count=0)
                suttas.append(active);continue
            if not active:fail(pos)
            k=active['segment_count'];role='root_verse' if k==0 else 'quoted_verse' if pos in CITED else 'exposition'
            if (x['type'],z['type'])!=(('unindented','unindented') if pos==(68,2) else ('paragraph','paragraph') if role=='exposition' else ('gatha','paragraph')) or not x['text'].strip() or not z['text'].strip():fail(pos)
            active['segment_count']+=1
            ref=f"{active['id']}#s{k+1:02d}";anchor=native_anchor(FILE,pos)
            if not k:active.update(first_segment_ref=ref,bjt_anchor=anchor)
            pair=dict(pali=x['text'],sinhala=z['text'],bjt_anchor=anchor,anchor_origin='native_bjt_paired_row')
            segments.append(dict(id=ref,sutta_id=active['id'],chapter_id=c['id'],type=x['type'],passage_role=role,source_page=p,source_entry=i,printed_page=pages[p]['pageNum'],**pair))
    if [s['segment_count'] for s in suttas]!=SIZES or Counter(r['passage_role'] for r in segments)!=dict(root_verse=12,quoted_verse=15,exposition=96):fail('coverage')
    return dict(chapters=[c],suttas=suttas,segments=segments,gatha_rows=27,prose_rows=96,range_receipts=0,editorial_labels_excluded=14+len(MARKERS),recitation_markers_excluded=len(REPEATS))
