"""BJT Catukkanipāta only: 12 poems, oral attributions, no summary verses."""
import csv
import json
import re
from ingest_theragatha import FILE
from source_ranges import build_multirow_receipt, native_anchor

def build_theragatha_four(raw,tsv):
    book=json.loads(raw)
    pages=book['pages']
    if book['filename']!=FILE or len(pages)!=81:
        raise ValueError('Unexpected shared Theragāthā source')
    for p,n in ((46,4),(51,5)):
        for lane in ('pali','sinh'):
            h=pages[p][lane]['entries'][0]
            if (h['type'],h['level'])!=('heading',3) or not h['text'].startswith(f'{n}. '):
                raise ValueError('Unexpected Catukkanipāta boundary')
    table=[]
    for p in range(46,51):
        a,b=(pages[p][l]['entries'] for l in ('pali','sinh'))
        if len(a)!=len(b):raise ValueError('Unaligned Catukkanipāta page')
        table.extend(((p,e),x,y) for e,(x,y) in enumerate(zip(a,b)))
    h=table[0]
    chapter=dict(id='thag-4-vagga-01',number=1,pali=h[1]['text'],sinhala=h[2]['text'],english='Catukkanipāta · Four-Verse Chapter')
    cst={}
    for q in csv.DictReader(tsv.decode('utf-8-sig').splitlines(),delimiter='\t'):
        if q['file']==FILE and (m:=re.fullmatch(r'Thag 4\.([1-9]\d*)',q['unit'])):
            n=int(m[1])
            if n in cst:raise ValueError('Duplicate Catukkanipāta crosswalk')
            cst[n]=(int(q['page']),int(q['entry']))
    suttas,segments=[],[]
    checked=set()
    for i,(_,a,b) in enumerate(table):
        m=re.fullmatch(r'4\. 1\. ([1-9]\d*)\.',a['text'])
        if not m:continue
        n=len(suttas)+1
        if int(m[1])!=n or (a['type'],a['level'],b['type'],b.get('level'),b['text'])!=('centered',1,'centered',1,a['text']):
            raise ValueError('Catukkanipāta marker mismatch')
        p1,p2,p3,p4,attr,end=table[i+1:i+7]
        if p1[0]!=cst.get(n):raise ValueError('Catukkanipāta crosswalk mismatch')
        if any(h['type']!='heading' or h.get('level')!=1 or not h['text'].strip() for h in end[1:]):
            raise ValueError('Catukkanipāta title mismatch')
        sid=f'thag4.{n}'
        suttas.append(dict(id=sid,chapter_id=chapter['id'],english=f'Theragāthā 4.{n}',pali=end[1]['text'],sinhala=end[2]['text'],
                           heading_anchor=native_anchor(FILE,end[0]),first_segment_ref=sid+'#s01',bjt_anchor=native_anchor(FILE,p1[0]),
                           anchor_origin='upstream_verified_start',segment_count=4 if n==8 else 5))
        j=0
        for k,(pos,p,s) in enumerate((p1,p2,p3,p4,attr),1):
            extra={}
            body=dict(bjt_anchor=native_anchor(FILE,pos),pali=p['text'],sinhala=s['text'])
            if k<=4:
                v=266+(n-1)*4+k
                if p['type']!='gatha' or s['type']!='paragraph' or not p['text'].startswith(f'{v}. '):
                    raise ValueError(f'Numbered Pāli verse mismatch at {pos}')
                extra['native_verse_number']=v
                if v==295:
                    if pos!=(48,8) or p2[0]!=(48,9) or not s['text'].startswith('295-296. ') or p2[2]['text']!='':
                        raise ValueError('Printed Rāhula range mismatch')
                    def loc(row):return dict(page_idx=row[0],entry_idx=row[1])
                    body=build_multirow_receipt(book,dict(pali=[loc(pos),loc(p2[0])],sinhala=[loc(pos)]))
                    extra.update(native_verse_end=296,anchor_origin='native_bjt_printed_range')
                elif v==296:
                    checked.add(pos)
                    continue
                elif not s['text'].startswith(f'{v}.' if v in (270,289) else f'{v}. '):
                    raise ValueError(f'Numbered Sinhala verse mismatch at {pos}')
            elif p['type']!=s['type'] or p['type']!='paragraph' or not p['text'].startswith('ඉත්ථං සුදං') or not s['text'].strip():
                raise ValueError('Catukkanipāta attribution mismatch')
            extra.setdefault('anchor_origin','native_bjt_paired_row' if k<=4 else 'native_bjt_paired_attribution')
            checked.add(pos)
            j+=1
            segments.append(dict(id=f'{sid}#s{j:02d}',sutta_id=sid,chapter_id=chapter['id'],type=p['type'],
                                  source_page=pos[0],source_entry=pos[1],printed_page=pages[pos[0]]['pageNum'],**body,**extra))
    if len(suttas)!=12 or len(segments)!=59 or set(cst)!=set(range(1,13)) or any(
        (p['type']=='paragraph' or p['type']=='gatha' and re.match(r'\d+\. ',p['text'])) and pos not in checked and pos!=(50,8) for pos,p,_ in table
    ):raise ValueError('Incomplete Catukkanipāta coverage')
    return dict(chapters=[chapter],suttas=suttas,segments=segments,gatha_rows=48,prose_rows=12,range_receipts=1,documented_crosswalk_starts=12)
