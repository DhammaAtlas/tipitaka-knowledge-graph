"""Cūḷaniddesa opening Pārāyana recension, not the later expositions."""
import json
from hashlib import sha256
from source_ranges import build_multirow_receipt,native_anchor
from ingest_parayanavagga import TITLES
FILE='kn-nc'
COUNTS=[14,11,9,11,11,7,10,7,6,7,7,7,8,8,5,8,8,8,9,9,8,7,8,8,7,8]
STARTS=[(0,5),(6,0),(7,0),(7,5),(9,0),(11,0),(12,3),(13,5),(15,2),(16,0),(16,6),(17,4),(18,3),(19,0),(20,0),(20,6),(21,4),(22,3),(23,3)]
RANGES={(3,2):3,(14,2):2,(24,0):2,(24,2):2,(24,4):2}
WITNESS='fd8fd2173a833936e417e0205602a0cdc29b1a6f6a5fddb999fb921ea01cbd3b'
def build_culaniddesa_opening(raw,_):
    book=json.loads(raw);pages=book['pages']
    def fail(where):raise ValueError(f'Cūḷaniddesa opening alignment: {where}')
    if book['filename']!=FILE or len(pages)!=96:fail('edition')
    witness=[]
    for p,count in enumerate(COUNTS):
        if pages[p]['pageNum']!=2+2*p:fail(f'printed page {p}')
        for lane in ('pali','sinh'):
            rows=pages[p][lane]['entries']
            if len(rows)!=count:fail(f'row count {p}')
            for i,r in enumerate(rows):witness.append([p,i,lane,r['type'],r.get('level'),r['text']])
    for lane in ('pali','sinh'):
        r=pages[26][lane]['entries'][0];witness.append([26,0,lane,r['type'],r.get('level'),r['text']])
    if sha256(json.dumps(witness,ensure_ascii=False,separators=(',',':')).encode()).hexdigest()!=WITNESS:fail('exact boundary and row witness')
    c=dict(id='nc1-vagga-1',number=1,pali=pages[0]['pali']['entries'][4]['text'],sinhala=pages[0]['sinh']['entries'][4]['text'],english='Pārāyanavagga (opening recension)')
    suttas=[];segments=[];skips=set();active=None;excluded=0
    for p,count in enumerate(COUNTS):
        a,b=[pages[p][l]['entries'] for l in ('pali','sinh')]
        for i,(x,y) in enumerate(zip(a,b)):
            pos=(p,i)
            if pos in skips:continue
            if pos in STARTS:
                n=STARTS.index(pos)+1
                if n<=17:pa,si=x['text'],y['text']
                elif n==18:pa,si='පාරායනනිගමනං','පාරායණ නිගමනය'
                else:pa,si='පාරායනානුගීති','පාරායණ අනුගීති'
                active=dict(id=f'nc1.{n}',chapter_id=c['id'],pali=pa,sinhala=si,english=TITLES[n-1],heading_anchor=native_anchor(FILE,pos),anchor_origin='native_bjt_section_start',segment_count=0)
                suttas.append(active)
                if n<=17:excluded+=1;continue
            if x['type'] in ('heading','centered') and y['type']==x['type']:excluded+=1;continue
            if not active or x['type'] not in ('gatha','paragraph') or y['type']!='paragraph' or not x['text'].strip() or not y['text'].strip():fail(pos)
            row=dict(pali=x['text'],sinhala=y['text'],bjt_anchor=native_anchor(FILE,pos),anchor_origin='native_bjt_paired_row')
            if pos in RANGES:
                n=RANGES[pos];coords=[dict(page_idx=p,entry_idx=i+j) for j in range(n)]
                if any(a[i+j]['type']!='gatha' or b[i+j]['type']!='paragraph' or b[i+j]['text']!='' for j in range(1,n)):fail(pos)
                row.update(build_multirow_receipt(book,dict(pali=coords,sinhala=coords[:1])),anchor_origin='native_bjt_printed_range')
                skips.update((p,i+j) for j in range(1,n))
            active['segment_count']+=1
            ref=f"{active['id']}#s{active['segment_count']:02d}"
            if active['segment_count']==1:active.update(first_segment_ref=ref,bjt_anchor=row['bjt_anchor'])
            segments.append(dict(id=ref,sutta_id=active['id'],chapter_id=c['id'],type=x['type'],source_page=p,source_entry=i,printed_page=pages[p]['pageNum'],**row))
    if len(suttas)!=19 or len(skips)!=6 or len([r for r in segments if 'source_entries'in r])!=5:fail('coverage')
    return dict(chapters=[c],suttas=suttas,segments=segments,gatha_rows=sum(r['type']=='gatha' for r in segments),prose_rows=sum(r['type']=='paragraph' for r in segments),range_receipts=5,editorial_labels_excluded=excluded)
