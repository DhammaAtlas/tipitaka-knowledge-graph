"""BJT Navakanipāta only: Bhūta’s poem, oral attributions, no summary verses."""
import csv
import json
import re
from ingest_theragatha import FILE
from source_ranges import native_anchor

def build_theragatha_nine(raw,tsv):
    book=json.loads(raw)
    pages=book['pages']
    if book['filename']!=FILE or len(pages)!=81:
        raise ValueError('Unexpected shared Theragāthā source')
    for p,n in ((73,9),(75,10)):
        for lane in ('pali','sinh'):
            h=pages[p][lane]['entries'][0]
            if (h['type'],h['level'])!=('heading',3) or not h['text'].startswith(f'{n}. '):
                raise ValueError('Unexpected Navakanipāta boundary')
    table=[]
    for p in range(73,75):
        a,b=(pages[p][l]['entries'] for l in ('pali','sinh'))
        if len(a)!=len(b):raise ValueError('Unaligned Navakanipāta page')
        table.extend(((p,e),x,y) for e,(x,y) in enumerate(zip(a,b)))
    h=table[0]
    chapter=dict(id='thag-9-vagga-01',number=1,pali=h[1]['text'],sinhala=h[2]['text'],english='Navakanipāta · Nine-Verse Chapter')
    cst={}
    for q in csv.DictReader(tsv.decode('utf-8-sig').splitlines(),delimiter='\t'):
        if q['file']==FILE and (m:=re.fullmatch(r'Thag 9\.([1-9]\d*)',q['unit'])):
            n=int(m[1])
            if n in cst:raise ValueError('Duplicate Navakanipāta crosswalk')
            cst[n]=(int(q['page']),int(q['entry']))
    suttas,segments=[],[]
    checked=set()
    for i,(_,a,b) in enumerate(table):
        m=re.fullmatch(r'9\. 1\. ([1-9]\d*)\.',a['text'])
        if not m:continue
        n=len(suttas)+1
        if int(m[1])!=n or (a['type'],a['level'],b['type'],b.get('level'),b['text'])!=('centered',1,'centered',1,a['text']):
            raise ValueError('Navakanipāta marker mismatch')
        p1,p2,p3,p4,p5,p6,p7,p8,p9,attr,end=table[i+1:i+12]
        if p1[0]!=cst.get(n):raise ValueError('Navakanipāta crosswalk mismatch')
        if any(h['type']!='heading' or h.get('level')!=1 or not h['text'].strip() for h in end[1:]):
            raise ValueError('Navakanipāta title mismatch')
        sid=f'thag9.{n}'
        suttas.append(dict(id=sid,chapter_id=chapter['id'],english=f'Theragāthā 9.{n}',pali=end[1]['text'],sinhala=end[2]['text'],
                           heading_anchor=native_anchor(FILE,end[0]),first_segment_ref=sid+'#s01',bjt_anchor=native_anchor(FILE,p1[0]),
                           anchor_origin='upstream_verified_start',segment_count=10))
        for j,(pos,p,s) in enumerate((p1,p2,p3,p4,p5,p6,p7,p8,p9,attr),1):
            extra={}
            if j<=9:
                v=517+j
                if p['type']!='gatha' or s['type']!='paragraph' or not all(x['text'].startswith(f'{v}. ') for x in (p,s)):
                    raise ValueError(f'Numbered Navakanipāta verse mismatch at {pos}')
                extra['native_verse_number']=v
            elif p['type']!=s['type'] or p['type']!='paragraph' or not p['text'].startswith('ඉත්ථං සුදං') or not s['text'].strip():
                raise ValueError('Navakanipāta attribution mismatch')
            checked.add(pos)
            segments.append(dict(id=f'{sid}#s{j:02d}',sutta_id=sid,chapter_id=chapter['id'],type=p['type'],
                                  source_page=pos[0],source_entry=pos[1],printed_page=pages[pos[0]]['pageNum'],
                                  bjt_anchor=native_anchor(FILE,pos),pali=p['text'],sinhala=s['text'],
                                  anchor_origin='native_bjt_paired_row' if j<=9 else 'native_bjt_paired_attribution',**extra))
    if len(suttas)!=1 or len(segments)!=10 or set(cst)!={1} or any(
        (p['type']=='paragraph' or p['type']=='gatha' and re.match(r'\d+\. ',p['text'])) and pos not in checked for pos,p,_ in table
    ):raise ValueError('Incomplete Navakanipāta coverage')
    return dict(chapters=[chapter],suttas=suttas,segments=segments,gatha_rows=9,prose_rows=1,range_receipts=0,documented_crosswalk_starts=1)
