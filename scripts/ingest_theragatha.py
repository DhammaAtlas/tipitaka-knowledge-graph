"""Replay the first Theragāthā nipāta, bounded by native BJT headings."""
import csv
import json
import re
from source_ranges import build_multirow_receipt, native_anchor

FILE = 'kn-thag'
MARKER = re.compile(r'1\. ([1-9]\d*)\. ([1-9]\d*)\.')
EXPECTED_MISSING = {51, 114}
ORDINALS = ('Paṭhama', 'Dutiya', 'Tatiya', 'Catuttha', 'Pañcama', 'Chaṭṭha',
            'Sattama', 'Aṭṭhama', 'Navama', 'Dasama', 'Ekādasama', 'Dvādasama')

def build_theragatha_one(raw, tsv):
    book = json.loads(raw)
    pages = book['pages']
    if book['filename'] != FILE or len(pages) != 81:
        raise ValueError('Unexpected Theragāthā physical source')
    rows = []
    for p, page in enumerate(pages[:26]):
        a,b = (page[k]['entries'] for k in ('pali','sinh'))
        if len(a) != len(b):
            raise ValueError(f'Theragāthā lane mismatch at {p}')
        rows.extend(((p,e), l, r) for e,(l,r) in enumerate(zip(a,b)))
    if (rows[7][1]['text'], rows[7][2]['text']) != ('1. එකකනිපාතො','1. ඒකකනිපාතය'):
        raise ValueError('Missing BJT One-Verse opening')
    if not any(pos==(25,0) and a['type']==b['type']=='heading' and a.get('level')==b.get('level')==3
               and a['text'].startswith('2. ') and b['text'].startswith('2. ') for pos,a,b in rows):
        raise ValueError('Missing BJT next nipāta boundary')
    rows = [row for row in rows if (0,8)<=row[0]<(25,0)]
    index = {pos:i for i,(pos,_,_) in enumerate(rows)}
    mapped = {}
    for q in csv.DictReader(tsv.decode('utf-8-sig').splitlines(),delimiter='\t'):
        if q['file']!=FILE or not re.fullmatch(r'Thag 1\.[1-9]\d*',q['unit']):continue
        n=int(q['unit'].split('.')[1])
        if n in mapped:raise ValueError(f'Duplicate Theragāthā crosswalk {n}')
        mapped[n]=(int(q['page']),int(q['entry']))
    chapters,suttas,segments=[],[],[]
    checked=set()
    for i,(pos,a,b) in enumerate(rows):
        if a['type']=='heading' and a.get('level')==2:
            n=len(chapters)+1
            if n>12 or n*10-10!=len(suttas) or b['type']!='heading' or b.get('level')!=2 or not b['text'].strip():
                raise ValueError(f'Unexpected Theragāthā vagga at {pos}')
            chapters.append(dict(id=f'thag-vagga-{n:02d}',number=n,pali=a['text'],sinhala=b['text'],
                                 english=f'{ORDINALS[n-1]} Vagga · Chapter {n}'))
            continue
        m=MARKER.fullmatch(a['text'])
        if not m:continue
        vagga,number=map(int,m.groups())
        n=len(suttas)+1
        if ((vagga,number)!=((n-1)//10+1,(n-1)%10+1) or len(chapters)!=vagga or
            (a['type'],b['type'],a.get('level'),b.get('level'),b['text'])!=('centered','centered',1,1,a['text'])):
            raise ValueError(f'Theragāthā native section marker mismatch at {pos}')
        verse,pa,si=rows[i+1]
        if pa['type']!='gatha' or si['type']!='paragraph' or not all(r['text'].startswith(f'{n}. ') for r in (pa,si)):
            raise ValueError(f'Ordinal or verse lane mismatch for Thag 1.{n}')
        if n in mapped and mapped[n]!=verse:
            raise ValueError(f'Crosswalk does not point to first verse for Thag 1.{n}')
        extra=1 if n==1 else 0
        if extra:
            alt,lp,ls=rows[i+2]
            if (verse,alt,lp['text'],lp['type'],ls['type'])!=((0,10),(0,11),'','paragraph','paragraph') or not ls['text'].startswith('නොහොත් '):
                raise ValueError('Unexpected alternative Sinhala rendering for Thag 1.1')
            as_coord=lambda p:dict(page_idx=p[0],entry_idx=p[1])
            body=build_multirow_receipt(book,dict(pali=[as_coord(verse)],sinhala=[as_coord(verse),as_coord(alt)]))
            checked.add(alt)
        else:
            body=dict(pali=pa['text'],sinhala=si['text'],bjt_anchor=native_anchor(FILE,verse))
        attr,lp,ls=rows[i+2+extra]
        head,hp,hs=rows[i+3+extra]
        if not (lp['type']==ls['type']=='paragraph' and lp['text'].startswith('ඉත්ථං සුදං') and ls['text'].startswith('මෙසේ')
                and hp['type']==hs['type']=='heading' and hp.get('level')==hs.get('level')==1 and hp['text'].strip() and hs['text'].strip()):
            raise ValueError(f'Attribution/title mismatch for Thag 1.{n}')
        sid=f'thag1.{n}'
        chapter=chapters[-1]['id']
        suttas.append(dict(id=sid,english=f'Theragāthā 1.{n}',pali=hp['text'],sinhala=hs['text'],chapter_id=chapter,
                           heading_anchor=native_anchor(FILE,head),first_segment_ref=sid+'#s01',bjt_anchor=body['bjt_anchor'],
                           anchor_origin='upstream_verified_start' if n in mapped else 'native_bjt_numbered_verse',segment_count=2))
        segments.append(dict(id=sid+'#s01',sutta_id=sid,chapter_id=chapter,type='gatha',native_verse_number=n,
                             source_page=verse[0],source_entry=verse[1],printed_page=pages[verse[0]]['pageNum'],
                             anchor_origin='native_bjt_alternative_translation' if extra else 'native_bjt_paired_row',**body))
        segments.append(dict(id=sid+'#s02',sutta_id=sid,chapter_id=chapter,type='paragraph',
                             source_page=attr[0],source_entry=attr[1],printed_page=pages[attr[0]]['pageNum'],
                             anchor_origin='native_bjt_paired_attribution',bjt_anchor=native_anchor(FILE,attr),
                             pali=lp['text'],sinhala=ls['text']))
        checked.update((pos,verse,attr,head))
    if (len(chapters),len(suttas),len(segments))!=(12,120,240) or set(mapped)!=(set(range(1,121))-EXPECTED_MISSING):
        raise ValueError('Theragāthā first nipāta coverage differs')
    if any((a['type']=='paragraph' or (a['type']=='gatha' and re.match(r'\d+\. ',a['text']))) and pos not in checked
           for pos,a,_ in rows):
        raise ValueError('Unaccounted numbered verse or prose within the Theragāthā first nipāta')
    return dict(chapters=chapters,suttas=suttas,segments=segments,gatha_rows=120,prose_rows=120,range_receipts=1,
                documented_crosswalk_rows=len(mapped),native_fallbacks=[f'thag1.{n}' for n in sorted(EXPECTED_MISSING)])
