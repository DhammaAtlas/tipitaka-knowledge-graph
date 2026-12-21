"""Read Vimānavatthu chapters from the pinned native BJT layout."""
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
    titles=('Servant’s Mansion','Lakhumā’s Mansion','Rice Gruel Giver’s Mansion','Caṇḍālī’s Mansion',
            'Bhadditthī’s Mansion','Soṇadinnā’s Mansion','Uposathā’s Mansion','Saddhā’s Mansion',
            'Sunandā’s Mansion','First Alms-giver’s Mansion','Second Alms-giver’s Mansion')
    return _build_vimanavatthu_continuation(raw, 2, 'Cittalatāvagga', 'Cittalatāvagga · Chapter on Cittalatā',
           titles, 17, 28, 5, 156, 282, (19,4),
           (('centered','centered'),('unindented','unindented'),('gatha','paragraph'),('centered','centered')),
           (115,11,1,1))


def build_vimanavatthu_paricchattaka(raw, _crosswalk):
    """Read Pāricchattakavagga without expanding the printed Guttila abbreviations."""
    titles=('Splendid Mansion','Sugar Cane Giver’s Mansion','Couch Mansion','Latā’s Mansion',
            'Guttila’s Mansion','Daddalla’s Mansion','Sesavatī’s Mansion','Mallikā’s Mansion',
            'Visālakkhī’s Mansion','Pāricchattaka Mansion')
    return _build_vimanavatthu_continuation(raw, 3, 'Pāricchattakavagga',
           'Pāricchattakavagga · Chapter on Pāricchattaka', titles, 29, 43, 15, 283, 689, (35,0),
           (('centered','centered'),('unindented','unindented'),('gatha','paragraph')), (144,3,0,0),
           frozenset({(338,341),(344,349),(350,373),(374,381),(382,389),(390,397),
                      (398,405),(406,413),(414,421),(422,609)}))


def build_vimanavatthu_manjettaka(raw, _crosswalk):
    titles=('Madder-red Mansion','Radiant Mansion','Elephant Mansion','Alomā’s Mansion',
            'Rice-gruel Giver’s Mansion','Monastery Mansion','Four Women’s Mansion',
            'Mango Mansion','Yellow Mansion','Sugar Cane Mansion','Vandanā’s Mansion','Rajjumālā’s Mansion')
    return _build_vimanavatthu_continuation(raw, 4, 'Mañjeṭṭhakavagga',
           'Mañjeṭṭhakavagga · Chapter on Madder Red', titles, 44, 59, 11, 690, 857, None,
           (('centered','centered'),('unindented','unindented'),('gatha','paragraph'),('centered','centered')),
           (168,0,0,0), recitation_position=(50,7))


def build_vimanavatthu_maharatha(raw, _crosswalk):
    titles=('Frog Deity’s Mansion','Revatī’s Mansion','The Brahmin Student Chatta’s Mansion',
            'Crab Broth Giver’s Mansion','Gatekeeper’s Mansion','First Duty Mansion','Second Duty Mansion',
            'First Needle Mansion','Second Needle Mansion','First Elephant Mansion','Second Elephant Mansion',
            'Third Elephant Mansion','Little Chariot Mansion','Great Chariot Mansion')
    return _build_vimanavatthu_continuation(raw, 5, 'Mahārathavagga',
           'Mahārathavagga · Chapter on the Great Chariot', titles, 60, 80, 5, 858, 1048, None,
           (('centered','centered'),('unindented','unindented'),('gatha','paragraph'),('centered','centered')),
           (190,1,0,0))


def _build_vimanavatthu_continuation(raw, chapter_number, name, english, titles, first_page, last_page,
                                      stop, first_verse, last_verse, prose_position, colophon, counts,
                                      abbreviations=frozenset(), recitation_position=None, terminal=False):
    book=json.loads(raw)
    pages=book['pages']
    if book.get('filename')!=FILE or len(pages)!=109:
        raise ValueError('Unexpected Vimānavatthu source')
    def pair(page,entry):
        return tuple(pages[page][lane]['entries'][entry] for lane in ('pali','sinh'))
    boundaries=((first_page,chapter_number),) if terminal else ((first_page,chapter_number),(last_page+1,chapter_number+1))
    if any(r['type']!='heading' or r.get('level')!=2 or not r['text'].startswith(f'{n}. ')
           for page,n in boundaries for r in pair(page,0)):
        raise ValueError(f'Unexpected {name} boundary')
    if terminal:
        last=stop+len(colophon)-1
        paired=pair(last_page,last)
        if last_page!=len(pages)-1 or any(r['type']!='centered' or r.get('level')!=2 or r['text'].strip()!=expected
               for r,expected in zip(paired,('විමානවත්ථු නිට්ඨිතං','විමාන වස්තු නිමියේ යි.'))):
            raise ValueError(f'Unexpected {name} end of book')
    if any(r['type']!=kind or not r['text'].strip()
           for i,kinds in enumerate(colophon,stop) for kind,r in zip(kinds,pair(last_page,i))):
        raise ValueError(f'Unexpected {name} colophon')
    chapter=dict(id=f'vv-{chapter_number}-vagga-{chapter_number:02}',number=chapter_number,
                 pali=pair(first_page,0)[0]['text'],sinhala=pair(first_page,0)[1]['text'],english=english)
    rows=[]
    for page in range(first_page,last_page+1):
        left,right=(pages[page][lane]['entries'] for lane in ('pali','sinh'))
        if len(left)!=len(right) or (page==last_page and len(left)!=stop+len(colophon)):
            raise ValueError(f'Unexpected {name} lane extent')
        rows.extend(((page,i),p,s) for i,(p,s) in enumerate(zip(left,right))
                    if (first_page,0)<(page,i)<(last_page,stop))
    verse=first_verse; poems=[]; segments=[]; current=[]; poem=0; i=0; ranges=0; internal=0; prose=0; abbreviated=0; excluded_notes=0; recitations=0
    while i<len(rows):
        pos,p,s=rows[i]; i+=1
        if pos==recitation_position:
            if (poem,len(poems),len(current))!=(6,6,0) or not all(
                    x['type']=='centered' and x.get('level')==1 and x['text'].strip() and
                    not x['text'].lstrip()[:1].isdigit() for x in (p,s)):
                raise ValueError(f'Unexpected {name} recitation marker: {pos}')
            recitations+=1
            continue
        if p['type']=='centered':
            poem+=1
            if current or poem!=len(poems)+1 or not all(x['type']=='centered' and x.get('level')==1 and
                    x['text']==f'{chapter_number}. {poem}.' for x in (p,s)):
                raise ValueError(f'Unexpected {name} poem marker: {pos}')
            continue
        if poem!=len(poems)+1 or not 1<=poem<=len(titles) or not p['text'].strip() or not s['text'].strip():
            raise ValueError(f'Unexpected {name} row: {pos}')
        sid=f'vv{chapter_number}.{poem}'
        if p['type']=='heading':
            if not current or not all(x['type']=='heading' and x.get('level')==1 for x in (p,s)):
                raise ValueError(f'Unexpected {name} poem title: {pos}')
            poems.append(dict(id=sid,chapter_id=chapter['id'],english=titles[poem-1],pali=p['text'],sinhala=s['text'],
                heading_anchor=native_anchor(FILE,pos),first_segment_ref=current[0]['id'],bjt_anchor=current[0]['bjt_anchor'],
                anchor_origin='bjt_heading_fallback',segment_count=len(current)))
            segments.extend(current);current=[]
            continue
        data=dict(pali=p['text'],sinhala=s['text'],bjt_anchor=native_anchor(FILE,pos),anchor_origin='native_bjt_paired_row')
        if s['type']!='paragraph':
            raise ValueError(f'Unexpected {name} translation type: {pos}')
        if p['type']=='paragraph' and pos==prose_position:
            if chapter_number==3:
                if not all(x['text'].startswith('(') and x['text'].endswith(')') for x in (p,s)):
                    raise ValueError(f'Unexpected {name} editorial expansion note: {pos}')
                excluded_notes+=1
                continue
            prose+=1
        elif p['type']=='gatha':
            m=re.match(r'^(\d+)(?:-(\d+))?'+(r'\.?' if chapter_number==3 else r'\.')+r'\s+\S',s['text'])
            if not m or int(m[1])!=verse:
                raise ValueError(f'Unexpected {name} Sinhala verse numbering: {pos}')
            end=int(str(verse)[:-len(m[2])]+m[2]) if m[2] else verse
            if not verse<=end<=last_verse:
                raise ValueError(f'Unexpected {name} range: {pos}')
            nums=list(map(int,re.findall(r'^(\d+)\.\s*\S',p['text'],re.M)))
            if (verse,end) in abbreviations:
                if not p['text'].startswith(f'{verse}-{end}. ') or '-පෙ-' not in p['text'] or nums:
                    raise ValueError(f'Unexpected {name} abbreviated range: {pos}')
                data['anchor_origin']='native_bjt_abbreviated_range'
                abbreviated+=1
            elif end>verse+2:
                raise ValueError(f'Unexpected {name} non-abbreviated range: {pos}')
            elif nums==list(range(verse,end+1)):
                internal+=int(end>verse)
            elif nums==[verse] and end>verse:
                locs=[dict(page_idx=pos[0],entry_idx=pos[1])]
                for n in range(verse+1,end+1):
                    if i>=len(rows): raise ValueError(f'Truncated {name} range')
                    coord,other,blank=rows[i]; i+=1
                    if other['type']!='gatha' or not re.match(rf'^{n}\.\s*\S',other['text']) or blank['type']!='paragraph' or blank['text']!='':
                        raise ValueError(f'Unexpected {name} continuation: {coord}')
                    locs.append(dict(page_idx=coord[0],entry_idx=coord[1]))
                data.update(build_multirow_receipt(book,dict(pali=locs,sinhala=locs[:1])),anchor_origin='native_bjt_aligned_range')
                ranges+=1
            else:
                raise ValueError(f'Unexpected {name} Pāli verse numbering: {pos}')
            data['native_verse_number']=verse
            if end>verse: data['native_verse_end']=end
            verse=end+1
        else:
            raise ValueError(f'Unexpected {name} text type: {pos}')
        current.append(dict(id=f'{sid}#s{len(current)+1:02d}',chapter_id=chapter['id'],sutta_id=sid,type=p['type'],
            source_page=pos[0],source_entry=pos[1],printed_page=pages[pos[0]]['pageNum'],**data))
    if current or (verse,len(poems),len(segments),ranges,internal,prose,abbreviated)!=(last_verse+1,len(titles),*counts,len(abbreviations)):
        raise ValueError(f'Unexpected {name} coverage: {(verse,len(poems),len(segments),ranges,internal,prose,abbreviated)}')
    result=dict(chapters=[chapter],suttas=poems,segments=segments,gatha_rows=len(segments)-prose,prose_rows=prose,
                range_receipts=ranges,paired_number_ranges=internal)
    if abbreviations:
        if excluded_notes!=1:
            raise ValueError(f'Unexpected {name} editorial-note count: {excluded_notes}')
        result['editorial_expansion_notes_excluded']=excluded_notes
        result['abbreviated_range_receipts']=abbreviated
        result['abbreviated_numbered_verse_slots']=sum(hi-lo+1 for lo,hi in abbreviations)
    if recitation_position is not None:
        if recitations!=1:
            raise ValueError(f'Unexpected {name} recitation-marker count: {recitations}')
        result['recitation_markers_excluded']=recitations
    return result


def build_vimanavatthu_payasi(raw, _crosswalk):
    titles=('First Householder’s Mansion','Second Householder’s Mansion','Fruit-giver’s Mansion',
            'First Lodging-giver’s Mansion','Second Lodging-giver’s Mansion','Alms-giver’s Mansion',
            'Barley Guard’s Mansion','First Earrings Mansion','Second Earrings Mansion','Uttara’s Mansion')
    return _build_vimanavatthu_continuation(raw, 6, 'Pāyāsivagga',
           'Pāyāsivagga · Chapter on Pāyāsi', titles, 81, 88, 8, 1049, 1114, None,
           (('centered','centered'),('unindented','unindented'),('gatha','paragraph')),
           (66,0,0,0))


def build_vimanavatthu_sunikkhitta(raw, _crosswalk):
    titles=('Cittalatā Mansion','Nandana Mansion','Jewelled Pillar Mansion','Golden Mansion',
            'Mango Mansion','Cowherd’s Mansion','Kanthaka’s Mansion','Many-coloured Mansion',
            'Maṭṭakuṇḍalī’s Mansion','Serissaka Mansion','Well-placed Garland Mansion')
    return _build_vimanavatthu_continuation(raw, 7, 'Sunikkhittavagga',
           'Sunikkhittavagga · Chapter on the Well-placed Offering', titles, 89, 108, 5, 1115, 1291, None,
           (('centered','centered'),('unindented','unindented'),('gatha','paragraph'),('centered','centered'),('centered','centered')),
           (173,4,0,0), terminal=True)
