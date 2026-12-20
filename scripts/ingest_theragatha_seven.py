"""BJT Sattakanipāta only: 5 poems, oral attributions, no summary verses."""
import csv
import json
import re
from ingest_theragatha import FILE
from source_ranges import native_anchor

def build_theragatha_seven(raw,tsv):
    book=json.loads(raw)
    pages=book['pages']
    if book['filename']!=FILE or len(pages)!=81:
        raise ValueError('Unexpected shared Theragāthā source')
    for p,n in ((66,7),(70,8)):
        for lane in ('pali','sinh'):
            h=pages[p][lane]['entries'][0]
            if (h['type'],h['level'])!=('heading',3) or not h['text'].startswith(f'{n}. '):
                raise ValueError('Unexpected Sattakanipāta boundary')
    table=[]
    for p in range(66,70):
        a,b=(pages[p][l]['entries'] for l in ('pali','sinh'))
        if len(a)!=len(b):raise ValueError('Unaligned Sattakanipāta page')
        table.extend(((p,e),x,y) for e,(x,y) in enumerate(zip(a,b)))
    h=table[0]
    chapter=dict(id='thag-7-vagga-01',number=1,pali=h[1]['text'],sinhala=h[2]['text'],english='Sattakanipāta · Seven-Verse Chapter')
    cst={}
    for q in csv.DictReader(tsv.decode('utf-8-sig').splitlines(),delimiter='\t'):
        if q['file']==FILE and (m:=re.fullmatch(r'Thag 7\.([1-9]\d*)',q['unit'])):
            n=int(m[1])
            if n in cst:raise ValueError('Duplicate Sattakanipāta crosswalk')
            cst[n]=(int(q['page']),int(q['entry']))
    suttas,segments=[],[]
    checked=set()
    for i,(_,a,b) in enumerate(table):
        m=re.fullmatch(r'7\. 1\. ([1-9]\d*)\.',a['text'])
        if not m:continue
        n=len(suttas)+1
        if int(m[1])!=n or (a['type'],a['level'],b['type'],b.get('level'),b['text'])!=('centered',1,'centered',1,a['text']):
            raise ValueError('Sattakanipāta marker mismatch')
        p1,p2,p3,p4,p5,p6,p7,attr,end=table[i+1:i+10]
        if p1[0]!=cst.get(n):raise ValueError('Sattakanipāta crosswalk mismatch')
        if any(h['type']!='heading' or h.get('level')!=1 or not h['text'].strip() for h in end[1:]):
            raise ValueError('Sattakanipāta title mismatch')
        sid=f'thag7.{n}'
        suttas.append(dict(id=sid,chapter_id=chapter['id'],english=f'Theragāthā 7.{n}',pali=end[1]['text'],sinhala=end[2]['text'],
                           heading_anchor=native_anchor(FILE,end[0]),first_segment_ref=sid+'#s01',bjt_anchor=native_anchor(FILE,p1[0]),
                           anchor_origin='upstream_verified_start',segment_count=8))
        for j,(pos,p,s) in enumerate((p1,p2,p3,p4,p5,p6,p7,attr),1):
            extra={}
            if j<=7:
                v=458+(n-1)*7+j
                if p['type']!='gatha' or s['type']!='paragraph' or not all(x['text'].startswith(f'{v}. ') for x in (p,s)):
                    raise ValueError(f'Numbered Sattakanipāta verse mismatch at {pos}')
                extra['native_verse_number']=v
            elif p['type']!=s['type'] or p['type']!='paragraph' or not p['text'].startswith('ඉත්ථං සුදං') or not s['text'].strip():
                raise ValueError('Sattakanipāta attribution mismatch')
            checked.add(pos)
            segments.append(dict(id=f'{sid}#s{j:02d}',sutta_id=sid,chapter_id=chapter['id'],type=p['type'],
                                  source_page=pos[0],source_entry=pos[1],printed_page=pages[pos[0]]['pageNum'],
                                  bjt_anchor=native_anchor(FILE,pos),pali=p['text'],sinhala=s['text'],
                                  anchor_origin='native_bjt_paired_row' if j<=7 else 'native_bjt_paired_attribution',**extra))
    if len(suttas)!=5 or len(segments)!=40 or set(cst)!=set(range(1,6)) or any(
        (p['type']=='paragraph' or p['type']=='gatha' and re.match(r'\d+\. ',p['text'])) and pos not in checked and pos!=(69,6) for pos,p,_ in table
    ):raise ValueError('Incomplete Sattakanipāta coverage')
    return dict(chapters=[chapter],suttas=suttas,segments=segments,gatha_rows=35,prose_rows=5,range_receipts=0,documented_crosswalk_starts=5)
