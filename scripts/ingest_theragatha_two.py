"""Read only the second Theragāthā nipāta from the pinned shared BJT file."""
import csv
import json
import re
from functools import partial
from ingest_theragatha import FILE, ORDINALS
from source_ranges import build_multirow_receipt, native_anchor

def build_theragatha_two(raw, tsv):
    book=json.loads(raw)
    if book['filename']!=FILE or len(book['pages'])!=81: raise ValueError('Unexpected Theragāthā file')
    anchor=partial(native_anchor,FILE)
    table=[]
    for p in range(25,40):
        pg=book['pages'][p]
        pa,si=(pg[k]['entries'] for k in ('pali','sinh'))
        if len(pa)!=len(si): raise ValueError(f'Mismatched Dukanipāta lanes on {p}')
        table.extend(((p,e),a,b) for e,(a,b) in enumerate(zip(pa,si)))
    for p,n in ((25,2),(40,3)):
        pg=book['pages'][p]
        if any(l[0]['type']!='heading' or l[0].get('level')!=3 or not l[0]['text'].startswith(f'{n}. ')
               for l in (pg[k]['entries'] for k in ('pali','sinh'))):
            raise ValueError('Native Dukanipāta boundary mismatch')
    cst={}
    for q in csv.DictReader(tsv.decode('utf-8-sig').splitlines(),delimiter='\t'):
        if q['file']==FILE and (m:=re.fullmatch(r'Thag 2\.([1-9]\d*)',q['unit'])):
            n=int(m[1])
            if n in cst: raise ValueError('Duplicate Dukanipāta crosswalk')
            cst[n]=(int(q['page']),int(q['entry']))
    chapters,suttas,segments=[],[],[]
    covered=set()
    def loc(pos):return dict(page_idx=pos[0],entry_idx=pos[1])
    for i,(pos,a,b) in enumerate(table):
        if a['type']=='heading' and a.get('level')==2:
            v=len(chapters)+1
            if v>5 or len(suttas)!=(v-1)*10 or b['type']!='heading' or b.get('level')!=2 or not b['text'].strip():
                raise ValueError(f'Unexpected Dukanipāta vagga at {pos}')
            chapters.append(dict(id=f'thag-2-vagga-{v:02d}',number=v,pali=a['text'],sinhala=b['text'],
                                 english=f'{ORDINALS[v-1]} Vagga · Chapter {v}'))
        if not (m:=re.fullmatch(r'2\. ([1-9]\d*)\. ([1-9]\d*)\.',a['text'])):continue
        n=len(suttas)+1
        if (tuple(map(int,m.groups()))!=((n-1)//10+1,(n-1)%10+1) or len(chapters)!=(n-1)//10+1
            or (a['type'],b['type'],a.get('level'),b.get('level'),b['text'])!=('centered','centered',1,1,a['text'])):
            raise ValueError(f'Dukanipāta section marker mismatch at {pos}')
        left,right,attr,head=table[i+1:i+5]
        v1,v2=119+2*n,120+2*n
        sid=f'thag2.{n}'
        chapter=chapters[-1]['id']
        if cst.get(n)!=left[0]:raise ValueError(f'Crosswalk does not match {sid}')
        if any(x[1]['type']!='gatha' or x[2]['type']!='paragraph' or not x[1]['text'].startswith(f'{v}. ')
               for x,v in zip((left,right),(v1,v2))):raise ValueError(f'Wrong numbered Pāli rows at {sid}')
        if n==15:
            if (left[0],right[0],v1,v2)!=((29,1),(29,2),149,150) or not left[2]['text'].startswith('149-150. ') or right[2]['text']!='':
                raise ValueError('Printed Sabbamitta range does not match')
            body=build_multirow_receipt(book,dict(pali=[loc(left[0]),loc(right[0])],sinhala=[loc(left[0])]))
            parts=[(left[0],'gatha',dict(native_verse_number=v1,native_verse_end=v2,anchor_origin='native_bjt_printed_range',**body))]
        else:
            parts=[]
            for (p,x,y),v in zip((left,right),(v1,v2)):
                if not y['text'].startswith(f'{v}. '):raise ValueError(f'Wrong numbered Sinhala row at {sid}')
                parts.append((p,'gatha',dict(native_verse_number=v,pali=x['text'],sinhala=y['text'],bjt_anchor=anchor(p),anchor_origin='native_bjt_paired_row')))
        z,x,y=attr
        if (x['type']!=y['type'] or x['type']!='paragraph' or not x['text'].startswith('ඉත්ථං සුදං') or not y['text'].strip()
            or any(h['type']!='heading' or h.get('level')!=1 or not h['text'].strip() for h in head[1:])):
            raise ValueError(f'Wrong attribution or title at {sid}')
        parts.append((z,'paragraph',dict(pali=x['text'],sinhala=y['text'],bjt_anchor=anchor(z),anchor_origin='native_bjt_paired_attribution')))
        suttas.append(dict(id=sid,english=f'Theragāthā 2.{n}',pali=head[1]['text'],sinhala=head[2]['text'],chapter_id=chapter,
                           heading_anchor=anchor(head[0]),first_segment_ref=sid+'#s01',bjt_anchor=anchor(left[0]),
                           anchor_origin='upstream_verified_start',segment_count=len(parts)))
        for j,(p,kind,body) in enumerate(parts,1):
            segments.append(dict(id=f'{sid}#s{j:02d}',sutta_id=sid,chapter_id=chapter,type=kind,
                                 source_page=p[0],source_entry=p[1],printed_page=book['pages'][p[0]]['pageNum'],**body))
        covered.update(x[0] for x in (left,right,attr,head))
    if (len(chapters),len(suttas),len(segments))!=(5,49,146) or set(cst)!=set(range(1,50)):
        raise ValueError('Unexpected Dukanipāta coverage')
    if any((a['type']=='paragraph' or a['type']=='gatha' and re.match(r'\d+\. ',a['text'])) and pos not in covered for pos,a,_ in table):
        raise ValueError('Unaccounted Dukanipāta passage')
    return dict(chapters=chapters,suttas=suttas,segments=segments,gatha_rows=98,prose_rows=49,range_receipts=1,documented_crosswalk_starts=49)
