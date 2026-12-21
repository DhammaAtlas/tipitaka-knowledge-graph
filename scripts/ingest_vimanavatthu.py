"""Read only the first Pīṭhavagga from the pinned native BJT layout."""
import json
import re
from source_ranges import build_multirow_receipt, native_anchor

FILE = 'kn-vv'
HEADING = (0,3)
CLOSES = ((0,12),(1,6),(2,4),(3,2),(4,3),(5,3),(6,3),(7,5),(8,5),(9,3),
          (10,2),(10,11),(11,9),(12,6),(13,9),(15,2),(16,1))
TITLES = ('First Seat Mansion','Second Seat Mansion','Third Seat Mansion','Fourth Seat Mansion',
          'Elephant Mansion','First Boat Mansion','Second Boat Mansion','Third Boat Mansion',
          'Lamp Mansion','Sesame Offering Mansion','First Faithful Wife Mansion','Second Faithful Wife Mansion',
          'First Daughter-in-law Mansion','Second Daughter-in-law Mansion','Uttarā’s Mansion','Sirimā’s Mansion',
          'Kesakārī’s Mansion')

def build_vimanavatthu_opening(raw, _crosswalk):
    book=json.loads(raw)
    pages=book['pages']
    if book.get('filename')!=FILE or len(pages)!=109:
        raise ValueError('Unexpected Vimānavatthu source')
    next_p,next_s=(pages[17][lane]['entries'][0] for lane in ('pali','sinh'))
    if any(x['type']!='heading' or x.get('level')!=2 or not x['text'].startswith('2. ') for x in (next_p,next_s)):
        raise ValueError('Unexpected Pīṭhavagga end boundary')
    rows=[]
    for page in range(17):
        left,right=(pages[page][lane]['entries'] for lane in ('pali','sinh'))
        if len(left)!=len(right): raise ValueError('Unexpected Vimānavatthu lane lengths')
        rows.extend(((page,i),p,s) for i,(p,s) in enumerate(zip(left,right)) if (page,i)>=HEADING)
    if rows[-3][0]!=(16,2) or rows[-2][0]!=(16,3) or rows[-1][0]!=(16,4):
        raise ValueError('Unexpected Pīṭhavagga colophon')
    for x,y,z in zip(rows[-3][1:],rows[-2][1:],rows[-1][1:]):
        if (x['type'],x.get('level'),y['type'])!=('centered',2,'unindented') or not z['text'].strip():
            raise ValueError('Unexpected Pīṭhavagga colophon')
    _,heading_p,heading_s=rows[0]
    if any(x['type']!='heading' or x.get('level')!=2 or not x['text'].startswith('1. ') for x in (heading_p,heading_s)):
        raise ValueError('Unexpected Pīṭhavagga heading')
    chapter=dict(id='vv-vagga-01',number=1,pali=heading_p['text'],sinhala=heading_s['text'],english='Pīṭhavagga · Chapter on Seats')
    suttas=[]; segments=[]; verse=1; current=[]; poem=0; skip=False
    for pos,p,s in rows[1:-3]:
        if skip:
            if pos!=(13,2): raise ValueError('Unexpected second Pāli row in 129–130')
            skip=False
            continue
        if pos in CLOSES:
            if poem!=CLOSES.index(pos)+1 or not current or any(x['type']!='heading' or x.get('level')!=1 or not x['text'].strip() for x in (p,s)):
                raise ValueError(f'Unexpected poem title at {pos}')
            suttas.append(dict(id=f'vv1.{poem}',chapter_id=chapter['id'],english=TITLES[poem-1],pali=p['text'],sinhala=s['text'],
                  heading_anchor=native_anchor(FILE,pos),first_segment_ref=current[0]['id'],bjt_anchor=current[0]['bjt_anchor'],
                  anchor_origin='bjt_heading_fallback',segment_count=len(current)))
            segments.extend(current);current=[]
            continue
        if all(x['type']=='centered' and x.get('level')==1 and x['text']==f'1. {poem+1}.' for x in (p,s)):
            if current or poem!=len(suttas): raise ValueError(f'Unexpected poem marker at {pos}')
            poem+=1
            continue
        if poem!=len(suttas)+1 or s['type']!='paragraph' or not p['text'].strip() or not s['text'].strip():
            raise ValueError(f'Unpaired Vimānavatthu row at {pos}')
        data=dict(pali=p['text'],sinhala=s['text'],bjt_anchor=native_anchor(FILE,pos),anchor_origin='native_bjt_paired_row')
        if pos==(3,4):
            if verse!=31 or p['type']!='gatha' or not p['text'].startswith('31. ') or not re.search(r'^32\. ',p['text'],re.M) or not s['text'].startswith('31-32. '):
                raise ValueError('Unexpected native 31–32 paired row')
            data.update(native_verse_number=31,native_verse_end=32);verse+=2
        elif pos==(13,1):
            other=pages[13]['pali']['entries'][2]; blank=pages[13]['sinh']['entries'][2]
            if verse!=129 or p['type']!='gatha' or not p['text'].startswith('129. ') or not s['text'].startswith('129-130. ') or other['type']!='gatha' or not other['text'].startswith('130. ') or blank['type']!='paragraph' or blank['text']!='':
                raise ValueError('Unexpected native 129–130 alignment')
            first=dict(page_idx=13,entry_idx=1);second=dict(page_idx=13,entry_idx=2)
            data.update(build_multirow_receipt(book,dict(pali=[first,second],sinhala=[first])),native_verse_number=129,native_verse_end=130,anchor_origin='native_bjt_aligned_range')
            skip=True;verse+=2
        elif p['type']=='gatha':
            if not all(x['text'].startswith(f'{verse}.') and x['text'].split('.',1)[1].strip() for x in (p,s)):
                raise ValueError(f'Unexpected Vimānavatthu verse numbering at {pos}')
            data['native_verse_number']=verse;verse+=1
        elif pos!=(13,8) or p['type']!='paragraph':
            raise ValueError(f'Unexpected Vimānavatthu paragraph at {pos}')
        current.append(dict(id=f'vv1.{poem}#s{len(current)+1:02d}',chapter_id=chapter['id'],sutta_id=f'vv1.{poem}',
             type=p['type'],source_page=pos[0],source_entry=pos[1],printed_page=pages[pos[0]]['pageNum'],**data))
    if current or skip or (verse,len(suttas),len(segments))!=(156,17,154):
        raise ValueError('Unexpected Pīṭhavagga extent')
    return dict(chapters=[chapter],suttas=suttas,segments=segments,gatha_rows=153,prose_rows=1,range_receipts=1,paired_number_ranges=1)


def build_vimanavatthu_cittalata(raw, _crosswalk):
    """Read Cittalatāvagga, preserving abbreviated native Sinhala range numbers."""
    book=json.loads(raw)
    pages=book['pages']
    if book.get('filename')!=FILE or len(pages)!=109:
        raise ValueError('Unexpected Vimānavatthu source')
    def pair(page,entry):
        return tuple(pages[page][lane]['entries'][entry] for lane in ('pali','sinh'))
    if any(r['type']!='heading' or r.get('level')!=2 or not r['text'].startswith(f'{n}. ')
           for page,n in ((17,2),(29,3)) for r in pair(page,0)):
        raise ValueError('Unexpected Cittalatāvagga boundary')
    if any((r['type']!=kind and (i,r['type'])!=(7,'paragraph')) or not r['text'].strip()
           for i,kind in enumerate(('centered','unindented','gatha','centered'),5) for r in pair(28,i)):
        raise ValueError('Unexpected Cittalatāvagga colophon')
    chapter=dict(id='vv-2-vagga-02',number=2,pali=pair(17,0)[0]['text'],sinhala=pair(17,0)[1]['text'],
                 english='Cittalatāvagga · Chapter on Cittalatā')
    titles=('Servant’s Mansion','Lakhumā’s Mansion','Rice Gruel Giver’s Mansion','Caṇḍālī’s Mansion',
            'Bhadditthī’s Mansion','Soṇadinnā’s Mansion','Uposathā’s Mansion','Saddhā’s Mansion',
            'Sunandā’s Mansion','First Alms-giver’s Mansion','Second Alms-giver’s Mansion')
    rows=[]
    for page in range(17,29):
        left,right=(pages[page][lane]['entries'] for lane in ('pali','sinh'))
        if len(left)!=len(right) or (page==28 and len(left)!=9):
            raise ValueError('Unexpected Cittalatāvagga lane extent')
        rows.extend(((page,i),p,s) for i,(p,s) in enumerate(zip(left,right))
                    if (17,0)<(page,i)<(28,5))
    verse=156; poems=[]; segments=[]; current=[]; poem=0; i=0; ranges=0; internal=0; prose=0
    while i<len(rows):
        pos,p,s=rows[i]; i+=1
        if p['type']=='centered':
            poem+=1
            if current or poem!=len(poems)+1 or not all(x['type']=='centered' and x.get('level')==1 and
                    x['text']==f'2. {poem}.' for x in (p,s)):
                raise ValueError(f'Unexpected Cittalatāvagga poem marker: {pos}')
            continue
        if poem!=len(poems)+1 or not 1<=poem<=len(titles) or not p['text'].strip() or not s['text'].strip():
            raise ValueError(f'Unexpected Cittalatāvagga row: {pos}')
        sid=f'vv2.{poem}'
        if p['type']=='heading':
            if not current or not all(x['type']=='heading' and x.get('level')==1 for x in (p,s)):
                raise ValueError(f'Unexpected Cittalatāvagga poem title: {pos}')
            poems.append(dict(id=sid,chapter_id=chapter['id'],english=titles[poem-1],pali=p['text'],sinhala=s['text'],
                heading_anchor=native_anchor(FILE,pos),first_segment_ref=current[0]['id'],bjt_anchor=current[0]['bjt_anchor'],
                anchor_origin='bjt_heading_fallback',segment_count=len(current)))
            segments.extend(current);current=[]
            continue
        data=dict(pali=p['text'],sinhala=s['text'],bjt_anchor=native_anchor(FILE,pos),anchor_origin='native_bjt_paired_row')
        if s['type']!='paragraph':
            raise ValueError(f'Unexpected Cittalatāvagga translation type: {pos}')
        if p['type']=='paragraph' and pos==(19,4):
            prose+=1
        elif p['type']=='gatha':
            m=re.match(r'^(\d+)(?:-(\d+))?\.\s+\S',s['text'])
            if not m or int(m[1])!=verse:
                raise ValueError(f'Unexpected Cittalatāvagga Sinhala verse numbering: {pos}')
            end=int(str(verse)[:-len(m[2])]+m[2]) if m[2] else verse
            if not verse<=end<=min(verse+2,282):
                raise ValueError(f'Unexpected Cittalatāvagga range: {pos}')
            nums=list(map(int,re.findall(r'^(\d+)\.\s*\S',p['text'],re.M)))
            if nums==list(range(verse,end+1)):
                internal+=int(end>verse)
            elif nums==[verse] and end>verse:
                locs=[dict(page_idx=pos[0],entry_idx=pos[1])]
                for n in range(verse+1,end+1):
                    if i>=len(rows): raise ValueError('Truncated Cittalatāvagga range')
                    coord,other,blank=rows[i]; i+=1
                    if other['type']!='gatha' or not re.match(rf'^{n}\.\s*\S',other['text']) or blank['type']!='paragraph' or blank['text']!='':
                        raise ValueError(f'Unexpected Cittalatāvagga continuation: {coord}')
                    locs.append(dict(page_idx=coord[0],entry_idx=coord[1]))
                data.update(build_multirow_receipt(book,dict(pali=locs,sinhala=locs[:1])),anchor_origin='native_bjt_aligned_range')
                ranges+=1
            else:
                raise ValueError(f'Unexpected Cittalatāvagga Pāli verse numbering: {pos}')
            data['native_verse_number']=verse
            if end>verse: data['native_verse_end']=end
            verse=end+1
        else:
            raise ValueError(f'Unexpected Cittalatāvagga text type: {pos}')
        current.append(dict(id=f'{sid}#s{len(current)+1:02d}',chapter_id=chapter['id'],sutta_id=sid,type=p['type'],
            source_page=pos[0],source_entry=pos[1],printed_page=pages[pos[0]]['pageNum'],**data))
    if current or (verse,len(poems),len(segments),ranges,internal,prose)!=(283,11,115,11,1,1):
        raise ValueError(f'Unexpected Cittalatāvagga coverage: {(verse,len(poems),len(segments),ranges,internal,prose)}')
    return dict(chapters=[chapter],suttas=poems,segments=segments,gatha_rows=len(segments)-prose,prose_rows=prose,
                range_receipts=ranges,paired_number_ranges=internal)
