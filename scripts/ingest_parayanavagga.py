"""Pinned BJT Pārāyanavagga: 19 text units and explicitly printed 3:1 and 2:1 ranges."""
import csv
import json
import re
from source_ranges import build_multirow_receipt, native_anchor

FILE = 'kn-snp-5'
TITLES = ('Introductory Verses', 'Ajita', 'Tissametteyya', 'Puṇṇaka', 'Mettagū',
          'Dhotaka', 'Upasīva', 'Nanda', 'Hemaka', 'Todeyya', 'Kappa',
          'Jatukaṇṇī', 'Bhadrāvudha', 'Udaya', 'Posāla', 'Mogharāja', 'Piṅgiya',
          'Pārāyana Conclusion', 'Verses in Praise of the Way Across')
STARTS = ((0,1),(5,1),(6,1),(6,7),(7,6),(9,6),(11,1),(12,4),(14,1),(14,8),
          (15,4),(16,1),(16,9),(17,5),(18,5),(19,1),(19,8),(20,3),(21,4))
CLOSERS = ((4,10),(5,10),(6,5),(7,4),(9,4),(10,6),(12,2),(13,5),(14,6),
           (15,2),(15,9),(16,7),(17,3),(18,3),(18,10),(19,6),(20,2),(23,4),(23,5))
RANGES = {(2,8):(1010,1012),(22,0):(1141,1142),(22,2):(1143,1144),(22,4):(1145,1146)}

def build_parayanavagga(raw, tsv):
    book = json.loads(raw)
    if book.get('filename') != FILE or len(book['pages']) != 24:
        raise ValueError('Not the pinned Pārāyanavagga file')
    chapter = dict(id='snp-5-vagga-05', number=5, pali='පාරායනවග්ගො',
                   sinhala='පාරායන වර්ගය', english='Pārāyanavagga (The Way Across)')
    sections, segments = [], []
    current = None
    verse, prose, ranges = 979, 0, 0
    skipped = set()
    for p, page in enumerate(book['pages']):
        left, right = [page[k]['entries'] for k in ('pali','sinh')]
        if len(left) != len(right):
            raise ValueError(f'Pārāyanavagga language row mismatch on {p}')
        for e, (l,r) in enumerate(zip(left,right)):
            pos = (p,e)
            pa, si, lt, rt = l['text'], r['text'], l['type'], r['type']
            if pos in skipped:
                continue
            if not pa.strip() or not si.strip():
                raise ValueError(f'Unaligned Pārāyanavagga row {pos}')
            if pos == (0,0):
                if lt != rt or lt != 'heading' or l['level'] != 3 or r['level'] != 3 or not pa.startswith('5. ') or not si.startswith('5. '):
                    raise ValueError('Unexpected Pārāyanavagga heading')
                chapter.update(pali=pa[3:],sinhala=si[3:])
                continue
            if pos in CLOSERS:
                if lt != 'centered' or rt != lt or (pos != (23,5) and (not current or not current['segment_count'] or 'නිමි' not in si)):
                    raise ValueError(f'Unexpected closing row {pos}')
                current = None
                continue
            marker = re.fullmatch(r'5\.\s*(\d+)\.',pa) if lt == 'centered' else None
            if marker:
                if current or rt != lt or si != pa or int(marker[1]) != len(sections) or (p,e+1)!=STARTS[len(sections)]:
                    raise ValueError(f'Unexpected Pārāyanavagga sutta marker {pos}')
                continue
            if pos in STARTS:
                n = STARTS.index(pos)+1
                # The prose conclusion is a separate unit, not a heading or the last verse of Piṅgiya.
                if n != len(sections)+1 or (n == 19 and (not current or current['id']!='snp5.18')) or (n != 19 and current is not None):
                    raise ValueError(f'Improper Pārāyanavagga unit transition {pos}')
                if lt != rt or lt != ('paragraph' if n==18 else 'heading'):
                    raise ValueError(f'Unexpected Pārāyanavagga unit heading {pos}')
                title_pa,title_si = ('පාරායනනිගමනං','පාරායන නිගමනය') if n==18 else (re.sub(r'\{\d+\}','',pa),si)
                current = dict(id=f'snp5.{n}', chapter_id=chapter['id'], pali=title_pa, sinhala=title_si,
                               english=TITLES[n-1], first_segment_ref=None, segment_count=0,
                               heading_anchor=native_anchor(FILE,pos), anchor_origin='native_bjt_section_start' if n==18 else 'native_bjt_sutta_heading')
                sections.append(current)
                if n!=18:
                    continue
            if not current or rt!='paragraph' or lt not in {'gatha','paragraph'} or (lt=='paragraph' and pos != (20,3)):
                raise ValueError(f'Unexpected Pārāyanavagga text row {pos}')
            row = dict(pali=pa,sinhala=si,bjt_anchor=native_anchor(FILE,pos),anchor_origin='native_bjt_paired_row')
            if lt=='paragraph':
                prose+=1
            elif pos in RANGES:
                lo,hi=RANGES[pos]
                m=re.match(r'^(\d+)-(\d+)\.?\s',si)
                if lo!=verse+1 or not m or (int(m[1]),int(m[2]))!=(lo,hi):
                    raise ValueError(f'Printed Sinhala range differs at {pos}')
                coords=[]
                for i,num in enumerate(range(lo,hi+1)):
                    a,b=left[e+i],right[e+i]
                    if a['type']!='gatha' or not a['text'].startswith(f'{num}. ') or b['type']!='paragraph' or (i and b['text']!=''):
                        raise ValueError(f'Range rows disagree at {pos}')
                    coords.append(dict(page_idx=p,entry_idx=e+i))
                    if i: skipped.add((p,e+i))
                row.update(build_multirow_receipt(book,dict(pali=coords,sinhala=coords[:1])),anchor_origin='native_bjt_printed_range',
                           native_verse_number=lo,native_verse_end=hi)
                verse=hi
                ranges+=1
            else:
                verse+=1
                si_pattern = rf'^{verse}\s' if pos in {(0,2),(4,6)} else rf'^{verse}\.\s'
                if not pa.startswith(f'{verse}. ') or not re.match(si_pattern,si):
                    raise ValueError(f'Numbered Pārāyanavagga pair differs at {pos}')
                row['native_verse_number']=verse
            current['segment_count']+=1
            ref=f"{current['id']}#s{current['segment_count']:02d}"
            if current['first_segment_ref'] is None:
                current.update(first_segment_ref=ref,bjt_anchor=row['bjt_anchor'])
            segments.append(dict(id=ref,chapter_id=chapter['id'],sutta_id=current['id'],type=lt,
                                 source_page=p,source_entry=e,printed_page=page['pageNum'],**row))
    if current or (len(sections),len(segments),verse,prose,ranges,len(skipped))!=(19,171,1154,1,4,5):
        raise ValueError('Pārāyanavagga coverage changed')
    allowed={s['bjt_anchor']:s['id'] for s in sections}
    accepted,rejected=[],[]
    for r in csv.DictReader(tsv.decode('utf-8-sig').splitlines(),delimiter='\t'):
        if r['file']!=FILE: continue
        anchor=f"{FILE}/{r['page']}-{r['entry']}"
        x=dict(upstream_unit=r['unit'],anchor=anchor)
        if anchor in allowed and r['unit']==allowed[anchor].replace('snp','Snp '):
            accepted.append(dict(sutta_id=allowed[anchor],**x))
        else: rejected.append(x)
    return dict(chapters=[chapter],suttas=sections,segments=segments,gatha_rows=175,prose_rows=prose,
                range_receipts=ranges,documented_crosswalk_rows=accepted,rejected_crosswalk_rows=rejected)
