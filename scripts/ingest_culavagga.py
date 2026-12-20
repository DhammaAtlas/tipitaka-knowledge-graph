"""Read the pinned BJT Cūḷavagga, preserving complete Sinhala ranges."""
import csv
import json
import re
from source_ranges import build_multirow_receipt, native_anchor

FILENAME='kn-snp-2'
TITLE_MARKER=re.compile(r'\s*(\d+)\.\s*(\d+)\.\s*')
VERSE=re.compile(r'^(\d+)\.\s')
MERGED={(11,8):(301,302),(12,2):(306,307),(13,1):(316,317)}
ENGLISH_TITLES=('The Jewel Discourse','The Carrion Discourse','A Sense of Shame','The Highest Blessings',
                'Sūciloma','Kapila','The Brahmanical Tradition','Dhamma (The Boat)',
                'What Conduct?','Rise Up','Rāhula','Nigrodhakappa','Right Wandering','Dhammika')
SINHALA_SUBHEADINGS={(16,7):'centered',(25,0):'unindented'}

def build_culavagga(raw,tsv):
    book=json.loads(raw)
    if book['filename']!=FILENAME or len(book['pages'])!=27:
        raise ValueError('Not the pinned BJT Cūḷavagga file')
    chapters=[]
    suttas=[]
    segments=[]
    pending=current=None
    verse=223
    prose=closed=summary=ranges=0
    for p,page in enumerate(book['pages']):
        pali,sinh=page['pali']['entries'],page['sinh']['entries']
        if len(pali)!=len(sinh):
            raise ValueError(f'Cūḷavagga bilingual row counts differ on {p}')
        for e,(left,right) in enumerate(zip(pali,sinh)):
            pos=p,e
            pa,si=left['text'],right['text']
            left_type,right_type=left['type'],right['type']
            if pos in SINHALA_SUBHEADINGS:
                if pa or not si.strip() or not current or left_type!=right_type or left_type!=SINHALA_SUBHEADINGS[pos]:
                    raise ValueError(f'Cūḷavagga asymmetric divider disagrees at {pos}')
                continue
            if pos in {(26,6),(26,7),(26,8)}:
                expected={6:('centered','centered','දුතිය','දෙවැනි'),7:('unindented','unindented','උද්දාන','උද්දාන'),
                          8:('gatha','paragraph','රතනං','රතන')}[e]
                if current or pending or closed!=14 or (left_type,right_type)!=expected[:2] or expected[2] not in pa or expected[3] not in si:
                    raise ValueError(f'Cūḷavagga closing matter disagrees at {pos}')
                summary+=int(e==8)
                continue
            if left_type=='heading' and left.get('level')==3:
                if pos!=(0,0) or chapters or right_type!='heading' or right.get('level')!=3 or not pa.startswith('2. ') or not si.startswith('2. '):
                    raise ValueError('Cūḷavagga heading does not match')
                chapters.append(dict(id='snp-2-vagga-02',number=2,pali=pa[3:],sinhala=si[3:],english='Cūḷavagga (The Short Chapter)'))
                continue
            marker=TITLE_MARKER.fullmatch(pa) if left_type=='centered' and left.get('level')==1 else None
            if marker:
                other=TITLE_MARKER.fullmatch(si)
                if current or pending or not chapters or tuple(map(int,marker.groups()))!=(2,len(suttas)+1) or not other or marker.groups()!=other.groups() or right_type!='centered':
                    raise ValueError(f'Cūḷavagga sutta numbers disagree: {pos}')
                pending=int(marker[2])
                continue
            if left_type=='heading' and left.get('level')==1:
                if not pending or current or right_type!='heading' or right.get('level')!=1 or not pa.strip() or not si.strip():
                    raise ValueError(f'Cūḷavagga sutta heading disagrees: {pos}')
                current=dict(id=f'snp2.{pending}',chapter_id=chapters[0]['id'],pali=pa,sinhala=si,
                             english=ENGLISH_TITLES[pending-1],heading_anchor=native_anchor(FILENAME,pos),first_segment_ref=None,
                             anchor_origin='native_bjt_sutta_heading',segment_count=0)
                pending=None
                suttas.append(current)
                continue
            if left_type=='centered' and 'නිට්ඨිත' in pa:
                if not current or not current['segment_count'] or right_type!='centered' or 'නිමි' not in si:
                    raise ValueError(f'Cūḷavagga sutta close disagrees: {pos}')
                closed+=1
                current=None
                continue
            if not current or left_type not in {'gatha','paragraph'} or right_type!='paragraph' or not pa.strip():
                raise ValueError(f'Unexpected Cūḷavagga content: {pos}')
            if (p,e-1) in MERGED:
                pm=VERSE.match(pa)
                if current['id']!='snp2.7' or left_type!='gatha' or si or not pm or int(pm[1])!=MERGED[p,e-1][1] or int(pm[1])!=verse:
                    raise ValueError(f'Cūḷavagga merged range continuation disagrees: {pos}')
                continue
            num=None
            if left_type=='gatha':
                pm=VERSE.match(pa)
                verse+=1
                if not pm or int(pm[1])!=verse:
                    raise ValueError(f'Cūḷavagga Pāli verse sequence disagrees: {pos}')
                num=verse
            else:
                prose+=1
            if pos in MERGED:
                first,last=MERGED[pos]
                if current['id']!='snp2.7' or num!=first or not si.startswith(f'{first}-{last}. '):
                    raise ValueError(f'Cūḷavagga combined Sinhala translation disagrees: {pos}')
                coord=lambda n:dict(page_idx=p,entry_idx=n)
                fields=build_multirow_receipt(book,dict(pali=[coord(e),coord(e+1)],sinhala=[coord(e)]))
                fields.update(native_verse_number=first,native_verse_end=last,anchor_origin='native_bjt_paired_range')
                verse=last
                ranges+=1
            else:
                if not si.strip():
                    raise ValueError(f'Cūḷavagga missing Sinhala receipt: {pos}')
                if num is not None:
                    sm=(re.match(r'^(373)\.\(',si) if pos==(21,5) else VERSE.match(si))
                    if not sm or int(sm[1])!=num:
                        raise ValueError(f'Cūḷavagga Sinhala verse number disagrees: {pos}')
                fields=dict(pali=pa,sinhala=si,bjt_anchor=native_anchor(FILENAME,pos),anchor_origin='native_bjt_paired_row')
                if num is not None:
                    fields['native_verse_number']=num
            current['segment_count']+=1
            ref=f"{current['id']}#s{current['segment_count']:02d}"
            if current['first_segment_ref'] is None:
                current['first_segment_ref']=ref
                current['bjt_anchor']=fields['bjt_anchor']
            segments.append(dict(id=ref,chapter_id=chapters[0]['id'],sutta_id=current['id'],type=left_type,
                                 source_page=p,source_entry=e,printed_page=page['pageNum'],**fields))
    if (len(chapters),len(suttas),closed,verse,prose,summary,ranges,len(segments))!=(1,14,14,406,25,1,3,205) or current or pending:
        raise ValueError(f'Incomplete Cūḷavagga coverage: {closed=}, {verse=}, {prose=}, {ranges=}, {summary=}, {len(segments)=}')
    allowed={s[k]:s['id'] for s in suttas for k in ('heading_anchor','bjt_anchor')}
    accepted=[]; rejected=[]
    for row in csv.DictReader(tsv.decode('utf-8-sig').splitlines(),delimiter='\t'):
        if row['file']!=FILENAME:
            continue
        anchor=f"{FILENAME}/{row['page']}-{row['entry']}"
        item=dict(upstream_unit=row['unit'],anchor=anchor)
        if anchor in allowed and row['unit']==allowed[anchor].replace('snp','Snp '):
            accepted.append(dict(sutta_id=allowed[anchor],**item))
        else:
            rejected.append(item)
    return dict(chapters=chapters,suttas=suttas,segments=segments,gatha_rows=verse-223,prose_rows=prose,
                range_receipts=ranges,summary_rows_excluded=summary,documented_crosswalk_rows=accepted,rejected_crosswalk_rows=rejected)
