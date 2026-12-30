"""Exact Tissametteyyasuttaniddesa native exposition after the Pārāyana recension."""
import json
from hashlib import sha256
from collections import Counter
from source_ranges import native_anchor,build_multirow_receipt
FILE='kn-nc'
COUNTS=[9,7,3,7,3,6]
HEADINGS=[(44,1),(45,3),(47,4)]
REPEATS={(45,2),(47,3),(49,3)}
MARKERS={(45,1),(47,2),(49,2)}
CITED=set()
WITNESS='5916e690725308f82d7746ba369f555a1cf6ce42776e3e7816bd0a86ff75bc4a'
SIZES=[8,8,7]
def build_culaniddesa_tissametteyya(raw,_):
    b=json.loads(raw);pages=b['pages']
    def fail(x):raise ValueError('Tissametteyya exposition alignment: '+str(x))
    if b.get('filename')!=FILE or len(pages)!=96:fail('edition')
    witness=[]
    for p,count in enumerate(COUNTS,44):
        if pages[p]['pageNum']!=2+2*p:fail('printed page')
        for lane in ('pali','sinh'):
            rows=pages[p][lane]['entries']
            if len(rows)!=count:fail('row count')
            witness.extend([p,i,lane,r['type'],r.get('level'),r['text']] for i,r in enumerate(rows))
    for lane in ('pali','sinh'):
        r=pages[50][lane]['entries'][0];witness.append([50,0,lane,r['type'],r.get('level'),r['text']])
    if sha256(json.dumps(witness,ensure_ascii=False,separators=(',',':')).encode()).hexdigest()!=WITNESS:fail('exact boundary and row witness')
    c=dict(id='nc3-vagga-1',number=1,pali=pages[44]['pali']['entries'][0]['text'],sinhala=pages[44]['sinh']['entries'][0]['text'],english='Tissametteyyasuttaniddesa (Exposition of Tissametteyya)')
    suttas=[];segments=[];active=None
    for p,count in enumerate(COUNTS,44):
        a,y=(pages[p][l]['entries'] for l in ('pali','sinh'))
        for i,(x,z) in enumerate(zip(a,y)):
            pos=(p,i)
            if pos in {(44,0),(49,5),(49,0)}|MARKERS|REPEATS:continue
            if pos in HEADINGS:
                n=HEADINGS.index(pos)+1
                if any(r['type']!='heading' or r.get('level')!=1 or r['text']!=f'2. {n}.' for r in (x,z)):fail(pos)
                active=dict(id=f'nc3.{n}',chapter_id=c['id'],pali=f'තිස්සමෙත්තෙය්යසුත්තනිද්දෙසො {n}',sinhala=f'තිස්සමෙත්තෙය්‍ය සූත්‍ර නිර්දේශය {n}',english=f'Tissametteyyasuttaniddesa · exposition section {n}',heading_anchor=native_anchor(FILE,pos),anchor_origin='native_bjt_section_start',segment_count=0)
                suttas.append(active);continue
            if not active:fail(pos)
            k=active['segment_count'];role='root_verse' if k==0 else 'quoted_verse' if pos in CITED else 'exposition'
            if (x['type'],z['type'])!=(('paragraph','paragraph') if role=='exposition' else ('gatha','paragraph')) or not x['text'].strip() or not z['text'].strip():fail(pos)
            active['segment_count']+=1
            ref=f"{active['id']}#s{k+1:02d}";anchor=native_anchor(FILE,pos)
            if not k:active.update(first_segment_ref=ref,bjt_anchor=anchor)
            pair=dict(pali=x['text'],sinhala=z['text'],bjt_anchor=anchor,anchor_origin='native_bjt_paired_row')
            if pos==(48,2):
                coords=[dict(page_idx=48,entry_idx=2),dict(page_idx=49,entry_idx=0)]
                pair.update(build_multirow_receipt(b,dict(pali=coords,sinhala=coords)),anchor_origin='native_bjt_printed_range')
            segments.append(dict(id=ref,sutta_id=active['id'],chapter_id=c['id'],type=x['type'],passage_role=role,source_page=p,source_entry=i,printed_page=pages[p]['pageNum'],**pair))
    if [s['segment_count'] for s in suttas]!=SIZES or Counter(r['passage_role'] for r in segments)!=dict(root_verse=3,exposition=20):fail('coverage')
    return dict(chapters=[c],suttas=suttas,segments=segments,gatha_rows=3,prose_rows=20,range_receipts=1,editorial_labels_excluded=5+len(MARKERS),recitation_markers_excluded=len(REPEATS))
