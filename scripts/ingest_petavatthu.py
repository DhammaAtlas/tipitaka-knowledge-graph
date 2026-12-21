"""Petavatthu Uragavagga: bind exact native chapter, poem and bilingual verse rows."""
import json
import re
from source_ranges import native_anchor

FILE = 'kn-pv'
TITLES = ('The Field Simile','The Pig-faced Ghost','The Foul-mouthed Ghost',
          'The Flour Doll','Outside the Walls','The Eater of Five Sons',
          'The Eater of Seven Sons','The Ox','The Master Weaver',
          'The Hairless Ghost','The Elephant','The Snake')
NOTES = {(0,10),(0,12),(1,1),(1,3),(3,1),(3,3),(3,7),(3,9),(3,16),
         (4,0),(4,13),(5,0),(5,3),(5,10),(5,13),(6,1),(6,3),(6,5),(6,12),
         (7,5),(7,8),(8,1),(8,9),(8,12),(9,1),(9,4),(9,7)}

def build_petavatthu_uraga(raw, _crosswalk):
    book=json.loads(raw)
    pages=book['pages']
    if book.get('filename')!=FILE or len(pages)!=80:
        raise ValueError('Unexpected Petavatthu source')
    def pair(p,i): return tuple(pages[p][lane]['entries'][i] for lane in ('pali','sinh'))
    for p,i,n in [(0,3,1),(10,0,2)]:
        if not all(x['type']=='heading' and x.get('level')==2 and x['text'].startswith(f'{n}. ') for x in pair(p,i)):
            raise ValueError('Unexpected Uragavagga boundary')
    for i,kind in enumerate(('centered','unindented','gatha'),11):
        a,s=pair(9,i)
        if a['type']!=kind or s['type']!=('paragraph' if i==13 else kind) or not all(x['text'].strip() for x in (a,s)):
            raise ValueError('Unexpected Uragavagga colophon')
    chp,chs=pair(0,3)
    chapter=dict(id='pv-vagga-01',number=1,pali=chp['text'],sinhala=chs['text'],english='Uragavagga · Chapter on the Snake')
    poems=[];segments=[];current=[];k=0;n=1;notes=set()
    for p,page in enumerate(pages[:10]):
        a,s=(page[l]['entries'] for l in ('pali','sinh'))
        if len(a)!=len(s) or (p==9 and len(a)!=14):
            raise ValueError('Unexpected Uragavagga lane size')
        for i,(left,right) in enumerate(zip(a,s)):
            pos=(p,i)
            if not (0,3)<pos<(9,11): continue
            pl,si=left['text'],right['text']
            if pos in NOTES:
                if k!=len(poems)+1 or left['type']!=('gatha' if pos==(5,0) else 'paragraph') or pl or right['type']!='paragraph' or not si.strip().startswith('('):
                    raise ValueError(f'Changed Sinhala editorial row {pos}')
                notes.add(pos)
                continue
            if left['type']=='centered':
                if current or k!=len(poems) or k>=len(TITLES): raise ValueError(f'Invalid Uragavagga poem at {pos}')
                k+=1
                if not all(t['type']=='centered' and t.get('level')==1 and t['text']==f'1. {k}.' for t in (left,right)):
                    raise ValueError(f'Invalid Uragavagga poem marker {pos}')
                continue
            sid=f'pv1.{k}'
            if k!=len(poems)+1: raise ValueError(f'Unscoped Uragavagga row {pos}')
            if left['type']=='heading':
                if not current or not all(t['type']=='heading' and t.get('level')==1 and t['text'].strip() for t in (left,right)):
                    raise ValueError(f'Invalid Uragavagga poem title {pos}')
                poems.append(dict(id=sid,chapter_id=chapter['id'],english=TITLES[k-1],pali=pl,sinhala=si,
                      heading_anchor=native_anchor(FILE,pos),first_segment_ref=current[0]['id'],bjt_anchor=current[0]['bjt_anchor'],
                      anchor_origin='bjt_heading_fallback',segment_count=len(current)))
                segments.extend(current);current=[]
                continue
            expected=f'{n}.'; translation=f'{n}' if pos==(5,11) else expected
            if (left['type']!='gatha' or right['type']!='paragraph' or
                 not pl.startswith(expected+' ') or not si.startswith(translation+' ') or
                 not pl.removeprefix(expected).strip() or not si.removeprefix(translation).strip() or
                 re.findall(r'^(\d+)\.\s*\S',pl,re.M)!=[str(n)]):
                raise ValueError(f'Unexpected paired Uragavagga verse {n} at {pos}')
            current.append(dict(id=f'{sid}#s{len(current)+1:02d}',chapter_id=chapter['id'],sutta_id=sid,
                type='gatha',pali=pl,sinhala=si,bjt_anchor=native_anchor(FILE,pos),anchor_origin='native_bjt_paired_row',
                source_page=p,source_entry=i,printed_page=page['pageNum'],native_verse_number=n))
            n+=1
    if current or notes!=NOTES or (n,len(poems),len(segments))!=(95,12,94):
        raise ValueError('Unexpected Uragavagga receipt extent')
    return dict(chapters=[chapter],suttas=poems,segments=segments,gatha_rows=94,prose_rows=0,
                range_receipts=0,editorial_labels_excluded=len(notes))
