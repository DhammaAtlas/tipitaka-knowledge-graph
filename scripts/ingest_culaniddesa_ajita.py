"""Exact Ajitasuttaniddesa native exposition after the Pārāyana recension."""
import json
from hashlib import sha256
from collections import Counter
from source_ranges import native_anchor
FILE='kn-nc'
COUNTS=[10,5,3,2,5,6,7,5,8,9,3,5,6,7,6,4,5,7]
HEADINGS=[(26,1),(27,0),(30,3),(32,0),(34,4),(35,4),(37,0),(39,3)]
REPEATS={(26,9),(30,2),(31,5),(34,3),(35,3),(36,2),(39,2),(43,4)}
MARKERS={(26,8),(30,1),(31,4),(34,2),(35,2),(36,1),(39,1),(43,3)}
CITED={(37,3),(40,1),(43,1)}
WITNESS='419f040bc9b728f05e99d23445604b2a2fe6efc0cdd60e5715e81a996888e66d'
SIZES=[6,10,5,13,5,5,11,22]
def build_culaniddesa_ajita(raw,_):
    b=json.loads(raw);pages=b['pages']
    def fail(x):raise ValueError('Ajita exposition alignment: '+str(x))
    if b.get('filename')!=FILE or len(pages)!=96:fail('edition')
    witness=[]
    for p,count in enumerate(COUNTS,26):
        if pages[p]['pageNum']!=2+2*p:fail('printed page')
        for lane in ('pali','sinh'):
            rows=pages[p][lane]['entries']
            if len(rows)!=count:fail('row count')
            witness.extend([p,i,lane,r['type'],r.get('level'),r['text']] for i,r in enumerate(rows))
    for lane in ('pali','sinh'):
        r=pages[44][lane]['entries'][0];witness.append([44,0,lane,r['type'],r.get('level'),r['text']])
    if sha256(json.dumps(witness,ensure_ascii=False,separators=(',',':')).encode()).hexdigest()!=WITNESS:fail('exact boundary and row witness')
    c=dict(id='nc2-vagga-1',number=1,pali=pages[26]['pali']['entries'][0]['text'],sinhala=pages[26]['sinh']['entries'][0]['text'],english='Ajitasuttaniddesa (Exposition of Ajita)')
    suttas=[];segments=[];active=None
    for p,count in enumerate(COUNTS,26):
        a,y=(pages[p][l]['entries'] for l in ('pali','sinh'))
        for i,(x,z) in enumerate(zip(a,y)):
            pos=(p,i)
            if pos in {(26,0),(43,6)}|MARKERS|REPEATS:continue
            if pos in HEADINGS:
                n=HEADINGS.index(pos)+1
                if any(r['type']!='heading' or r.get('level')!=1 or r['text']!=f'1. {n}.' for r in (x,z)):fail(pos)
                active=dict(id=f'nc2.{n}',chapter_id=c['id'],pali=f'අජිතසුත්තනිද්දෙසො {n}',sinhala=f'අජිත සූත්‍ර නිර්දේශය {n}',english=f'Ajitasuttaniddesa · exposition section {n}',heading_anchor=native_anchor(FILE,pos),anchor_origin='native_bjt_section_start',segment_count=0)
                suttas.append(active);continue
            if not active:fail(pos)
            k=active['segment_count'];role='root_verse' if k==0 else 'quoted_verse' if pos in CITED else 'exposition'
            if (x['type'],z['type'])!=(('paragraph','paragraph') if role=='exposition' else ('gatha','paragraph')) or not x['text'].strip() or not z['text'].strip():fail(pos)
            active['segment_count']+=1
            ref=f"{active['id']}#s{k+1:02d}";anchor=native_anchor(FILE,pos)
            if not k:active.update(first_segment_ref=ref,bjt_anchor=anchor)
            segments.append(dict(id=ref,sutta_id=active['id'],chapter_id=c['id'],type=x['type'],passage_role=role,source_page=p,source_entry=i,printed_page=pages[p]['pageNum'],pali=x['text'],sinhala=z['text'],bjt_anchor=anchor,anchor_origin='native_bjt_paired_row'))
    if [s['segment_count'] for s in suttas]!=SIZES or Counter(r['passage_role'] for r in segments)!=dict(root_verse=8,quoted_verse=3,exposition=66):fail('coverage')
    return dict(chapters=[c],suttas=suttas,segments=segments,gatha_rows=11,prose_rows=66,range_receipts=0,editorial_labels_excluded=10+len(MARKERS),recitation_markers_excluded=len(REPEATS))
