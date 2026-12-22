"""BJT Buddhavaṃsa opening: explicit native sections and bilingual verse alignment."""
import json
from source_ranges import build_multirow_receipt, native_anchor

FILE = 'kn-bv'
OPENING = (
    ((0,3),(8,5),81,'Ratanacaṅkamanakaṇḍa · The Jewelled Walk',
        'රතනචඞ්කමනකණ්ඩො','රතනචඞ්කමනකණ්ඩො නිට්ඨිතො.'),
    ((9,0),(25,6),187,'Sumedhakathā · The Story of Sumedha',
        'සුමෙධ කථා','සුමෙධකථා නිට්ඨිතා'),
)

def build_buddhavamsa_opening(raw, _crosswalk):
    book=json.loads(raw)
    pages=book['pages']
    if book.get('filename')!=FILE or len(pages)!=123:
        raise ValueError('Unexpected Buddhavaṃsa source')
    def lanes(p):
        a,b=(pages[p][lane]['entries'] for lane in ('pali','sinh'))
        if len(a)!=len(b):
            raise ValueError(f'Unexpected Buddhavaṃsa lane size: {p}')
        return a,b
    def pair(pos):
        return tuple(l[pos[1]] for l in lanes(pos[0]))
    next_heading=pair((26,0))
    if not all(r['type']=='heading' and r.get('level')==2 and
               r['text'].startswith('1. ') for r in next_heading):
        raise ValueError('Unexpected Dīpaṅkara boundary')
    chapters=[];suttas=[];segments=[];notes=0;ranges=0
    for k,(start,end,size,en,opening,closing) in enumerate(OPENING,1):
        heads,ends=pair(start),pair(end)
        if (not all(r['type']=='heading' and r.get('level')==2 and r['text'].strip() for r in heads)
                or not all(r['type']=='centered' and r.get('level')==1 and r['text'].strip() for r in ends)
                or heads[0]['text']!=opening or ends[0]['text']!=closing
                or end[1]!=len(lanes(end[0])[0])-1):
            raise ValueError('Unexpected Buddhavaṃsa opening section boundaries')
        sid=f'bv{k}'
        chapter=dict(id=f'bv-vagga-{k:02d}',number=k,pali=heads[0]['text'],
                     sinhala=heads[1]['text'],english=en)
        chapters.append(chapter)
        n=1;part=[]
        for p in range(start[0],end[0]+1):
            a,b=lanes(p)
            for i,(pl,si) in enumerate(zip(a,b)):
                pos=(p,i)
                if not start<pos<end:
                    continue
                x,y=pl['text'],si['text']
                if pos==(1,1):
                    if k!=1 or n!=7 or pl['type']!='paragraph' or x or si['type']!='paragraph' or not y.startswith('('):
                        raise ValueError('Unexpected Buddhavaṃsa one-language note')
                    notes+=1
                    continue
                if pos==(9,5):
                    if k!=2 or n!=6 or pl['type']!='gatha' or not x.startswith('5. ') or si['type']!='paragraph' or y:
                        raise ValueError('Unexpected Buddhavaṃsa range continuation')
                    continue
                if pos==(9,4):
                    if k!=2 or n!=4 or pl['type']!='gatha' or not x.startswith('4. ') or si['type']!='paragraph' or not y.startswith('4-5. '):
                        raise ValueError('Unexpected Buddhavaṃsa shared Sinhala alignment')
                    data=build_multirow_receipt(book,dict(pali=[dict(page_idx=9,entry_idx=j) for j in (4,5)],
                                                          sinhala=[dict(page_idx=9,entry_idx=4)]))
                    data.update(native_verse_end=5,anchor_origin='native_bjt_aligned_range')
                    step=2
                    ranges+=1
                else:
                    prefix=f'{n}. '
                    si_prefix='10 ' if pos==(1,5) else prefix
                    if (pl['type']!='gatha' or si['type']!='paragraph' or not x.startswith(prefix)
                            or not x[len(prefix):].strip() or not y.startswith(si_prefix) or not y[len(si_prefix):].strip()):
                        raise ValueError(f'Unexpected Buddhavaṃsa pair {pos}: verse {n}')
                    data=dict(pali=x,sinhala=y,bjt_anchor=native_anchor(FILE,pos),anchor_origin='native_bjt_paired_row')
                    step=1
                part.append(dict(id=f'{sid}#s{n:02d}',chapter_id=chapter['id'],sutta_id=sid,type='gatha',
                                 source_page=p,source_entry=i,printed_page=pages[p]['pageNum'],native_verse_number=n,**data))
                n+=step
        if n!=size+1 or len(part)!=size-(k==2):
            raise ValueError(f'Unexpected Buddhavaṃsa verse extent: {sid}')
        suttas.append(dict(id=sid,chapter_id=chapter['id'],pali=chapter['pali'],sinhala=chapter['sinhala'],english=en,
                           heading_anchor=native_anchor(FILE,start),first_segment_ref=part[0]['id'],
                           bjt_anchor=part[0]['bjt_anchor'],anchor_origin='bjt_heading_fallback',segment_count=len(part)))
        segments.extend(part)
    if (len(segments),notes,ranges)!=(267,1,1):
        raise ValueError('Unexpected Buddhavaṃsa opening coverage')
    return dict(chapters=chapters,suttas=suttas,segments=segments,gatha_rows=267,prose_rows=0,
                range_receipts=1,editorial_labels_excluded=1,recitation_markers_excluded=0)

FIRST_THREE=((1,26,28,10,32,'Dīpaṅkara'),(2,29,32,8,41,'Koṇḍañña'),(3,33,36,12,44,'Maṅgala'))

FOUR_TO_SIX=((4,37,40,12,46,'Sumana'),(5,41,44,5,41,'Revata'),(6,45,48,8,41,'Sobhita'))

def build_buddhavamsa_first_three(raw, _crosswalk):
    return _build_biographies(raw,FIRST_THREE,37,4,'bv3.',(28,0),116)

def build_buddhavamsa_four_to_six(raw, _crosswalk):
    return _build_biographies(raw,FOUR_TO_SIX,49,7,'bv4.',None,128)

SEVEN_TO_NINE=((7, 49, 52, 8, 41, 'Anomadassī'), (8, 53, 55, 15, 41, 'Paduma'), (9, 56, 59, 12, 45, 'Nārada'))

def build_buddhavamsa_seven_to_nine(raw, _crosswalk):
    return _build_biographies(raw,SEVEN_TO_NINE,60,10,'bv7.',None,127)

TEN_TO_TWELVE=((10, 60, 63, 9, 43, 'Padumuttara'), (11, 64, 67, 8, 43, 'Sumedha'), (12, 68, 71, 13, 48, 'Sujāta'))

def build_buddhavamsa_ten_to_twelve(raw, _crosswalk):
    return _build_biographies(raw,TEN_TO_TWELVE,72,13,'bv10.',None,134)

THIRTEEN_TO_FIFTEEN=((13,72,74,14,39,'Piyadassī'),(14,75,77,14,38,'Atthadassī'),(15,78,80,12,37,'Dhammadassī'))

def build_buddhavamsa_thirteen_to_fifteen(raw, _crosswalk):
    return _build_biographies(raw,THIRTEEN_TO_FIFTEEN,81,16,'bv13.',None,114)

SIXTEEN_TO_EIGHTEEN=((16,81,83,11,36,'Siddhattha'),(17,84,87,5,40,'Tissa'),(18,88,90,13,37,'Phussa'))

def build_buddhavamsa_sixteen_to_eighteen(raw, _crosswalk):
    return _build_biographies(raw,SIXTEEN_TO_EIGHTEEN,91,19,'bv16.',(84,1,1),112)

def _build_biographies(raw, layout, next_page, next_chapter, prefix, shared, expected):
    book=json.loads(raw)
    pages=book['pages']
    if book.get('filename')!=FILE or len(pages)!=123:
        raise ValueError('Unexpected Buddhavaṃsa source')
    def lanes(p):
        a,b=(pages[p][lane]['entries'] for lane in ('pali','sinh'))
        if len(a)!=len(b):
            raise ValueError(f'Unequal Buddhavaṃsa lanes: {p}')
        return a,b
    def boundary(p,i,kind,level,prefix=None):
        rows=[l[i] for l in lanes(p)]
        if not all(r['type']==kind and r.get('level')==level and r['text'].strip() and
                   (prefix is None or r['text'].startswith(prefix)) for r in rows):
            raise ValueError(f'Unexpected Buddhavaṃsa boundary: {p}-{i}')
        return rows
    if shared and len(shared)==2:
        shared=(*shared,23)
    boundary(next_page,0,'heading',2,f'{next_chapter}. ')
    chapters=[];suttas=[];segments=[]
    for k,first,last,end,size,en in layout:
        pl,si=boundary(first,0,'heading',2,f'{k}. ')
        boundary(last,end,'centered',1)
        if len(lanes(last)[0])!=end+1:
            raise ValueError('Unexpected rows beyond closing marker')
        sid=f'{prefix}{k}'
        ch=dict(id=f'bv-vagga-{k+2:02d}',number=k+2,pali=pl['text'].split('. ',1)[1],
                sinhala=si['text'].split('. ',1)[1],english=f'{en} Buddhavaṃsa')
        chapters.append(ch)
        n=1;part=[]
        for p in range(first,last+1):
            a,b=lanes(p)
            i=int(p==first)
            while i<(end if p==last else len(a)):
                pos=(p,i);x,y=a[i],b[i];merged=shared is not None and pos==shared[:2]
                px=f'{n}. ';sy=f'{n}-{n+1}. ' if merged else px
                if x['type']!='gatha' or y['type']!='paragraph' or not x['text'].startswith(px) or not y['text'].startswith(sy) or not x['text'][len(px):].strip() or not y['text'][len(sy):].strip():
                    raise ValueError(f'Unexpected Buddhavaṃsa pair {pos}: verse {n}')
                if merged:
                    if n!=shared[2] or a[i+1]['type']!='gatha' or not a[i+1]['text'].startswith(f'{n+1}. ') or not a[i+1]['text'][len(f'{n+1}. '):].strip() or b[i+1]['type']!='paragraph' or b[i+1]['text']!='':
                        raise ValueError('Unexpected Buddhavaṃsa shared Sinhala alignment')
                    data=build_multirow_receipt(book,dict(pali=[dict(page_idx=p,entry_idx=j) for j in [i,i+1]],
                                                          sinhala=[dict(page_idx=p,entry_idx=i)]))
                    data.update(native_verse_end=n+1,anchor_origin='native_bjt_aligned_range')
                else:
                    data=dict(pali=x['text'],sinhala=y['text'],bjt_anchor=native_anchor(FILE,pos),anchor_origin='native_bjt_paired_row')
                part.append(dict(id=f'{sid}#s{n:02d}',chapter_id=ch['id'],sutta_id=sid,type='gatha',
                                 source_page=p,source_entry=i,printed_page=pages[p]['pageNum'],native_verse_number=n,**data))
                step=2 if merged else 1
                n+=step;i+=step
        if n!=size+1 or len(part)!=size-int(shared is not None and first<=shared[0]<=last):
            raise ValueError(f'Unexpected Buddhavaṃsa extent {sid}')
        suttas.append(dict(id=sid,chapter_id=ch['id'],pali=ch['pali'],sinhala=ch['sinhala'],english=ch['english'],
                           heading_anchor=native_anchor(FILE,(first,0)),first_segment_ref=part[0]['id'],
                           bjt_anchor=part[0]['bjt_anchor'],anchor_origin='bjt_heading_fallback',segment_count=len(part)))
        segments.extend(part)
    if len(segments)!=expected or sum('bjt_anchor_end' in r for r in segments)!=int(shared is not None):
        raise ValueError('Unexpected Buddhavaṃsa coverage')
    return dict(chapters=chapters,suttas=suttas,segments=segments,gatha_rows=expected,prose_rows=0,
                range_receipts=int(shared is not None),editorial_labels_excluded=0,recitation_markers_excluded=0)


NINETEEN_TO_TWENTY_ONE=((19,91,94,7,41,'Vipassī'),(20,95,98,6,40,'Sikhī'),(21,99,102,10,42,'Vessabhū'))

def build_buddhavamsa_nineteen_to_twenty_one(raw, _crosswalk):
    return _build_biographies(raw,NINETEEN_TO_TWENTY_ONE,103,22,'bv19.',None,123)


TWENTY_TWO_TO_TWENTY_FOUR=((22,103,106,5,39,'Kakusandha'),(23,107,110,6,41,'Koṇāgamana'),(24,111,115,5,51,'Kassapa'))

def build_buddhavamsa_twenty_two_to_twenty_four(raw, _crosswalk):
    return _build_biographies(raw,TWENTY_TWO_TO_TWENTY_FOUR,116,25,'bv22.',None,131)


CLOSING=(
 (25,116,118,3,24,'Gotama Buddhavaṃsa','25. ගොතම බුද්ධවංසො','ගොතම බුද්ධවංසො පඤ්චවීසතිමො.'),
 (26,119,120,7,18,'Buddhapakiṇṇaka · Miscellany','බුද්ධපකිණ්ණක කණ්ඩො','බුද්ධපකිණ්ණකකණ්ඩො නිට්ඨිතො.'),
 (27,121,122,4,13,'Dhātubhājanīya · Relic Distribution','ධාතුභාජනීය කථා','ධාතුභාජනීයකථා නිට්ඨිතා.'),
)

def build_buddhavamsa_closing(raw, _crosswalk):
    book=json.loads(raw)
    pages=book['pages']
    if book.get('filename')!=FILE or len(pages)!=123:
        raise ValueError('Unexpected Buddhavaṃsa closing source')
    def lanes(p):
        a,b=(pages[p][lane]['entries'] for lane in ('pali','sinh'))
        if len(a)!=len(b):raise ValueError('Unequal Buddhavaṃsa closing lanes')
        return a,b
    def boundary(p,i,kind,level,exact):
        x,y=(l[i] for l in lanes(p))
        if any(r['type']!=kind or r.get('level')!=level or not r['text'].strip() for r in (x,y)) or x['text']!=exact:
            raise ValueError('Invalid Buddhavaṃsa closing boundary')
        return x['text'].removeprefix('25. '),y['text'].removeprefix('25. ')
    boundary(122,5,'centered',2,'බුද්ධවංසො නිට්ඨිතො.')
    chapters=[];suttas=[];segments=[]
    for k,first,last,end,count,en,h,c in CLOSING:
        ptxt,stxt=boundary(first,0,'heading',2,h)
        boundary(last,end,'centered',1,c)
        if len(lanes(last)[0])!=end+1+(k==27):
            raise ValueError('Unexpected rows after Buddhavaṃsa closing')
        sid=f'bv25.{k}'
        # Historical ordinals already used by the twenty-four biography records stop at 26.
        ch=dict(id=f'bv-vagga-{k+2:02d}',number=k+2,pali=ptxt,sinhala=stxt,english=en)
        chapters.append(ch);part=[]
        for p in range(first,last+1):
            a,b=lanes(p)
            for i in range(int(p==first),end if p==last else len(a)):
                x,y=a[i],b[i];n=len(part)+1;prefix=f'{n}. '
                if x['type']!='gatha' or y['type']!='paragraph' or any(not r['text'].startswith(prefix)
                      or not r['text'][len(prefix):].strip() for r in (x,y)):
                    raise ValueError(f'Unexpected Buddhavaṃsa closing verse {p}-{i}')
                part.append(dict(id=f'{sid}#s{n:02d}',chapter_id=ch['id'],sutta_id=sid,type='gatha',
                    source_page=p,source_entry=i,printed_page=pages[p]['pageNum'],native_verse_number=n,
                    pali=x['text'],sinhala=y['text'],bjt_anchor=native_anchor(FILE,(p,i)),anchor_origin='native_bjt_paired_row'))
        if len(part)!=count:raise ValueError('Unexpected Buddhavaṃsa closing extent')
        suttas.append(dict(id=sid,chapter_id=ch['id'],pali=ptxt,sinhala=stxt,english=en,
            heading_anchor=native_anchor(FILE,(first,0)),first_segment_ref=part[0]['id'],
            bjt_anchor=part[0]['bjt_anchor'],anchor_origin='bjt_heading_fallback',segment_count=len(part)))
        segments.extend(part)
    return dict(chapters=chapters,suttas=suttas,segments=segments,gatha_rows=55,prose_rows=0,
                range_receipts=0,editorial_labels_excluded=0,recitation_markers_excluded=0)
