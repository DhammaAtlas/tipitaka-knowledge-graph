"""Native Khuddakapāṭha rows. No CST starts exist in the pinned crosswalk."""
import csv
import json
import re
from source_ranges import build_multirow_receipt, native_anchor

FILE = 'kn-khp'
STARTS = ((0,5),(0,16),(1,0),(1,3),(2,0),(3,3),(6,5),(7,6),(9,3))
CLOSES = ((0,15),(0,27),(1,2),(1,14),(3,2),(6,4),(7,5),(9,2),(10,5))
LABELS = {(2,3):(5,'[බුදුරජුහු වදාළහ:]'),(6,0):(6,'(සක්දෙව්රජ කී ය:)')}
TITLES = ('Going for Refuge', 'Ten Training Precepts', 'Thirty-Two Parts of the Body',
          'The Novice’s Questions', 'Discourse on Blessings', 'Discourse on the Treasures',
          'Outside the Walls', 'The Treasure Deposit', 'Discourse on Loving-Kindness')
COUNTS = (9,10,1,10,13,17,10,16,10)
VERSE_TOTALS = (0,0,0,0,12,17,12,16,10)

def build_khuddakapatha(raw, tsv):
    book=json.loads(raw)
    if book.get('filename')!=FILE or len(book['pages'])!=11:
        raise ValueError('Not the pinned Khuddakapāṭha file')
    if any(r['file']==FILE for r in csv.DictReader(tsv.decode('utf-8-sig').splitlines(),delimiter='\t')):
        raise ValueError('Khuddakapāṭha crosswalk changed; review exact starts')
    chapter = dict(id='khp-book', number=1, english='Khuddakapāṭha', group_kind='book')
    suttas, segments=[],[]
    current=None
    verse=prose=ranges=closes=0
    covered=set()
    for p,page in enumerate(book['pages']):
        a,b=(page[k]['entries'] for k in ('pali','sinh'))
        if len(a)!=len(b):
            raise ValueError(f'Khuddakapāṭha lane length mismatch on page {p}')
        for e,(l,r) in enumerate(zip(a,b)):
            pos=p,e
            pa,si,lt,rt=l['text'],r['text'],l['type'],r['type']
            if pos in covered: continue
            if pos in LABELS:
                n,label=LABELS[pos]
                if not current or current['id']!=f'khp{n}' or (lt,rt,pa,si)!=('paragraph','paragraph','',label):
                    raise ValueError(f'Unexpected speaker label at {pos}')
                continue
            if not pa.strip() or not si.strip():raise ValueError(f'Unaligned Khuddakapāṭha text at {pos}')
            if p==0 and e<5:
                kind,level=(('centered',3),('centered',5),('centered',3),('heading',4),('centered',1))[e]
                if lt!=kind or rt!=kind or l.get('level')!=level or r.get('level')!=level:raise ValueError('Book front matter changed')
                if e==3:chapter.update(pali=pa,sinhala=si)
                continue
            if pos==(10,6):
                if current or closes!=9 or lt!=rt or lt!='centered' or (l.get('level'),r.get('level'))!=(2,2):raise ValueError('Book colophon changed')
                continue
            if pos in STARTS:
                n=STARTS.index(pos)+1
                if current or n!=len(suttas)+1 or lt!=rt or lt!='heading' or (l.get('level'),r.get('level'))!=(1,1) or not all(x.startswith(f'{n}. ') for x in (pa,si)):
                    raise ValueError(f'Khuddakapāṭha heading mismatch at {pos}')
                current=dict(id=f'khp{n}',chapter_id=chapter['id'],english=TITLES[n-1],pali=re.sub(r'\{\d+\}','',pa.split('. ',1)[1]),sinhala=si.split('. ',1)[1],
                             heading_anchor=native_anchor(FILE,pos),anchor_origin='native_bjt_sutta_heading',segment_count=0)
                suttas.append(current)
                verse=0
                continue
            if pos in CLOSES:
                idx=CLOSES.index(pos)
                if not current or current['id']!=f'khp{idx+1}' or lt!=rt or lt!='centered' or (l.get('level'),r.get('level'))!=(1,1) or current['segment_count']!=COUNTS[idx] or verse!=VERSE_TOTALS[idx]:
                    raise ValueError(f'Khuddakapāṭha section count mismatch at {pos}')
                current=None
                closes+=1
                continue
            if not current or rt!='paragraph' or lt not in {'paragraph','gatha'}:
                raise ValueError(f'Unexpected Khuddakapāṭha row {pos}')
            row=dict(pali=pa,sinhala=si,bjt_anchor=native_anchor(FILE,pos),anchor_origin='native_bjt_paired_row')
            if pos==(6,8):
                if current['id']!='khp7' or verse!=2 or lt!='gatha' or not si.startswith('3-5. '):raise ValueError('Tirokuḍḍa printed range differs')
                coords=[]
                for j in range(3):
                    if a[e+j]['type']!='gatha' or not a[e+j]['text'].startswith(f'{3+j}. ') or b[e+j]['type']!='paragraph' or (j and b[e+j]['text']!=''):
                        raise ValueError('Tirokuḍḍa range rows disagree')
                    coords.append(dict(page_idx=p,entry_idx=e+j))
                    if j:covered.add((p,e+j))
                row.update(build_multirow_receipt(book,dict(pali=coords,sinhala=coords[:1])),anchor_origin='native_bjt_printed_range',native_verse_number=3,native_verse_end=5)
                verse=5
                ranges+=1
            elif lt=='gatha':
                verse+=1
                if not all(x.startswith(f'{verse}. ') for x in (pa,si)):raise ValueError(f'Khuddakapāṭha verse number differs at {pos}')
                row['native_verse_number']=verse
            else:
                prose+=1
            current['segment_count']+=1
            ref=f"{current['id']}#s{current['segment_count']:02d}"
            if current['segment_count']==1:current.update(first_segment_ref=ref,bjt_anchor=row['bjt_anchor'])
            segments.append(dict(id=ref,chapter_id=chapter['id'],sutta_id=current['id'],type=lt,source_page=p,source_entry=e,printed_page=page['pageNum'],**row))
    if current or (closes,len(segments),prose,ranges,len(covered))!=(9,96,31,1,2):
        raise ValueError('Khuddakapāṭha coverage changed')
    return dict(chapters=[chapter],suttas=suttas,segments=segments,gatha_rows=67,prose_rows=prose,range_receipts=ranges,
                editorial_labels_excluded=len(LABELS),documented_crosswalk_rows=[],native_heading_fallbacks=[x['id'] for x in suttas])
