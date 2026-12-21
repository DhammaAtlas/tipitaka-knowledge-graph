"""Read complete Therīgāthā nipāta groups from the native BJT edition."""
import json
from source_ranges import native_anchor, build_multirow_receipt

FILE='kn-thig'
# start page,row; end page,row; starting verse; stanza count per poem; English heading
PLAN=[
    ((0,3),(4,0),1,1,18,'Ekakanipāta · One-Verse Chapter'),
    ((4,0),(7,0),19,2,10,'Dukanipāta · Two-Verse Chapter'),
]
THREE_FOUR=[
    ((7,0),(10,0),39,3,8,'Tikanipāta · Three-Verse Chapter'),
    ((10,0),(11,0),63,4,1,'Catukkanipāta · Four-Verse Chapter'),
]
def build_therigatha_opening(raw,_crosswalk):
    return _build(raw,PLAN,1,'thig','thig101.')

def build_therigatha_three_four(raw,_crosswalk):
    return _build(raw,THREE_FOUR,3,'thig-3-4','thig102.')

def build_therigatha_five(raw,_crosswalk):
    return _build(raw,[((11,0),(17,0),67,5,12,"Pañcakanipāta · Five-Verse Chapter")],5,"thig-5","thig103.")

def build_therigatha_six(raw,_crosswalk):
    return _build(raw,[((17,0),(21,0),127,6,8,"Chakkanipāta · Six-Verse Chapter")],6,"thig-6","thig104.")

def build_therigatha_seven(raw,_crosswalk):
    return _build(raw,[((21,0),(23,0),175,7,3,"Sattanipāta · Seven-Verse Chapter")],7,"thig-7","thig105.")

def build_therigatha_eight_eleven(raw,_crosswalk):
    plan=[
        ((23,0),(24,0),196,8,1,"Aṭṭhakanipāta · Eight-Verse Chapter"),
        ((24,0),(25,0),204,9,1,"Navakanipāta · Nine-Verse Chapter"),
        ((25,0),(26,0),213,11,1,"Ekādasakanipāta · Eleven-Verse Chapter"),
        ((26,0),(27,0),224,12,1,"Dvādasakanipāta · Twelve-Verse Chapter"),
        ((27,0),(29,0),236,16,1,"Soḷasanipāta · Sixteen-Verse Chapter"),
        ((29,0),(39,0),252,(19,20,21,25,28),5,"Vīsatinipāta · Twenty-Verse Chapter"),
        ((39,0),(42,0),365,34,1,"Tiṃsanipāta · Thirty-Verse Chapter"),
        ((42,0),(47,0),399,48,1,"Cattālīsanipāta · Forty-Verse Chapter"),
        ((47,0),(55,0),447,75,1,"Mahānipāta · Great Chapter"),
    ]
    return _build(raw,plan,8,"thig-8-11","thig106.",(8,9,11,12,16,20,30,40,None,None))

def _sizes(size,count):
    return (size,)*count if isinstance(size,int) else size

def _build(raw,plan,first_nipata,shard,prefix,boundaries=None):
    book=json.loads(raw); pages=book['pages']
    if book['filename']!=FILE or len(pages)!=55:
        raise ValueError('Unexpected Therīgāthā source')
    chapters,suttas,segments=[],[],[]
    chapters_in_source=boundaries or range(first_nipata,first_nipata+len(plan)+1)
    for n,following_n,(start,end,first,size,count,title) in zip(chapters_in_source[:-1],chapters_in_source[1:],plan,strict=True):
        pairs=[]
        for page in range(start[0],end[0]):
            a,b=(pages[page][lane]['entries'] for lane in ('pali','sinh'))
            if len(a)!=len(b):raise ValueError('Unaligned Therīgāthā source lanes')
            pairs.extend(((page,i),x,y) for i,(x,y) in enumerate(zip(a,b)) if (page,i)>=start)
        great=n is None
        if great:
            if end!=(55,0) or len(pairs)!=82 or pairs[-3][0]!=(54,3):
                raise ValueError('Unexpected Therīgāthā book end')
            for col,ending,book_end in ((1,'මහානිපාතො නිට්ඨිතො.','ථෙරීගාථා සමත්තා.'),(2,'මහානිපාතය නිමි.','ථේරීගාථා සමාප්ත යි.')):
                section,tally,closing=(r[col] for r in pairs[-3:])
                if section['text']!=ending or closing['text']!=book_end or tally['type']!=('gatha' if col==1 else 'paragraph') or not tally['text'].strip() or (closing['type'],closing['level'])!=('centered',2):
                    raise ValueError('Unexpected Therīgāthā book end')
            pairs=pairs[:-2]
        group=len(chapters)+1
        for lane in (() if great else ('pali','sinh')):
            following=pages[end[0]][lane]['entries'][end[1]]
            expected = ('මහානිපාතො.' if lane=='pali' else 'මහා නිපාතය') if following_n is None else f'{following_n}. '
            valid_heading=following['text']==expected if following_n is None else following['text'].startswith(expected)
            if following['type']!='heading' or following['level']!=2 or not valid_heading:
                raise ValueError('Unexpected Therīgāthā end boundary')
        _,p,s=pairs[0]
        valid=(p['text']=='මහානිපාතො.' and s['text']=='මහා නිපාතය') if great else all(x['text'].startswith(f'{n}. ') for x in (p,s))
        if not valid or any(x['type']!='heading' or x['level']!=2 for x in (p,s)):
            raise ValueError('Unexpected Therīgāthā chapter heading')
        chapter=dict(id=f'{shard}-vagga-{group:02d}',number=group,pali=p['text'],sinhala=s['text'],english=title)
        chapters.append(chapter)
        sizes=_sizes(size,count)
        if len(sizes)!=count or len(pairs)!=2+sum(s+3 for s in sizes) or any(x['type']!='centered' or x['level']!=2 for x in pairs[-1][1:]):
            raise ValueError('Unexpected Therīgāthā chapter extent')
        for k,size in enumerate(sizes,1):
            preceding=sum(sizes[:k-1])
            i=1+preceding+(k-1)*3
            if any(x['type']!='centered' or x['level']!=1 or x['text']!=(f'{k}.' if great else f'{n}. {k}.') for x in pairs[i][1:]):
                raise ValueError('Unexpected Therīgāthā poem marker')
            vals=pairs[i+1:i+size+2]; head=pairs[i+size+2]
            if any(x['type']!='heading' or x['level']!=1 or not x['text'].strip() for x in head[1:]):
                raise ValueError('Unexpected Therīgāthā attribution heading')
            sid=f'{prefix}{len(suttas)+1}'
            merged=shard=="thig-6" and n==6 and k==8
            pa_together=shard=="thig-8-11" and n==16 and k==1
            capa_range=shard=="thig-8-11" and n==20 and k==3
            suttas.append(dict(id=sid,chapter_id=chapter['id'],english='Therīgāthā Mahānipāta: Sumedhā (BJT)' if great else f'Therīgāthā {n}.{k} (BJT)',
              pali=head[1]['text'],sinhala=head[2]['text'],heading_anchor=native_anchor(FILE,head[0]),
              first_segment_ref=sid+'#s01',bjt_anchor=native_anchor(FILE,vals[0][0]),
              anchor_origin='bjt_heading_fallback',segment_count=size+1-int(merged or pa_together or capa_range)))
            for j,(pos,p,s) in enumerate(vals):
                v=first+preceding+j
                if capa_range and j in (18,19):
                    if j==19:
                        continue
                    stop,p2,s2=vals[j+1]
                    if (pos!=(34,0) or stop!=(34,1) or v!=309
                        or p['type']!='gatha' or p2['type']!='gatha'
                        or not p['text'].startswith('309. ') or not p2['text'].startswith('310. ')
                        or s['type']!='paragraph' or not s['text'].startswith('309-310. ')
                        or s2['type']!='paragraph' or s2['text']!=''):
                        raise ValueError('Unexpected Therīgāthā 309–310 alignment')
                    start_coord=dict(page_idx=34,entry_idx=0)
                    data=build_multirow_receipt(book,dict(pali=[start_coord,dict(page_idx=34,entry_idx=1)],sinhala=[start_coord]))
                    segments.append(dict(id=f'{sid}#s19',sutta_id=sid,chapter_id=chapter['id'],type='gatha',
                        source_page=34,source_entry=0,printed_page=pages[34]['pageNum'],anchor_origin='native_bjt_aligned_range',
                        native_verse_number=309,native_verse_number_end=310,**data))
                    continue
                if pa_together and j in (11,12):
                    if j==12:
                        continue
                    stop,p2,s2=vals[j+1]
                    if (pos!=(28,1) or stop!=(28,2) or v!=247
                        or any(x['type']!='gatha' or not x['text'].startswith(f'{number}. ') for x,number in ((p,247),(p2,248)))
                        or any(x['type']!='paragraph' or not x['text'].startswith(f'{number}. ') for x,number in ((s,247),(s2,248)))):
                        raise ValueError('Unexpected Therīgāthā 247–248 alignment')
                    coords=[dict(page_idx=28,entry_idx=1),dict(page_idx=28,entry_idx=2)]
                    data=build_multirow_receipt(book,dict(pali=coords,sinhala=coords))
                    segments.append(dict(id=f'{sid}#s12',sutta_id=sid,chapter_id=chapter['id'],type='gatha',
                        source_page=28,source_entry=1,printed_page=pages[28]['pageNum'],anchor_origin='native_bjt_aligned_range',
                        native_verse_number=247,native_verse_number_end=248,**data))
                    continue
                if merged and j in (1,2):
                    if j==2:
                        continue
                    stop,p2,s2=vals[j+1]
                    if (pos!=(20,11) or stop!=(20,12) or v!=170
                        or p['type']!='gatha' or p2['type']!='gatha'
                        or not p['text'].startswith('170. ') or not p2['text'].startswith('171. ')
                        or s['type']!='paragraph' or not s['text'].startswith('170-171. ')
                        or s2['type']!='paragraph' or s2['text']!=''):
                        raise ValueError('Unexpected Therīgāthā 170–171 alignment')
                    start_coord=dict(page_idx=20,entry_idx=11)
                    data=build_multirow_receipt(book,dict(pali=[start_coord,dict(page_idx=20,entry_idx=12)],sinhala=[start_coord]))
                    segments.append(dict(id=f'{sid}#s02',sutta_id=sid,chapter_id=chapter['id'],type='gatha',
                        source_page=20,source_entry=11,printed_page=pages[20]['pageNum'],anchor_origin='native_bjt_aligned_range',
                        native_verse_number=170,native_verse_number_end=171,**data))
                    continue
                if s['type']!='paragraph'  or (j<size and (p['type']!='gatha' or any(not x['text'].startswith(f'{v}. ') for x in (p,s)))) or (j==size and (p['type']!='paragraph' or not p['text'].startswith('ඉත්ථං සුදං') or not s['text'].strip())):
                    raise ValueError(f'Unexpected paired Therīgāthā passage at {pos}')
                segments.append(dict(id=f'{sid}#s{j+1-int((merged and j>2) or (pa_together and j>12) or (capa_range and j>19)):02d}',sutta_id=sid,chapter_id=chapter['id'],type=p['type'],
                  source_page=pos[0],source_entry=pos[1],printed_page=pages[pos[0]]['pageNum'],bjt_anchor=native_anchor(FILE,pos),
                  anchor_origin='native_bjt_paired_row' if j<size else 'native_bjt_paired_attribution',pali=p['text'],sinhala=s['text'],
                  **({'native_verse_number':v} if j<size else {})))
    return dict(chapters=chapters,suttas=suttas,segments=segments,gatha_rows=sum(sum(_sizes(size,count)) for _,_,_,size,count,_ in plan),prose_rows=len(suttas),range_receipts=sum("source_entries" in row for row in segments),documented_crosswalk_starts=0)
