"""Pinned BJT Sutta Nipāta Uragavagga only; exact chapter/segment references."""
import csv
import json
import re

FILENAME='kn-snp'
NATIVE='native_bjt_sutta_heading'
TITLE_MARKER=re.compile(r'\s*(\d+)\.\s*(\d+)\.\s*')

def build_suttanipata(raw,tsv):
    book=json.loads(raw)
    if book['filename']!=FILENAME:
        raise ValueError('Not the pinned BJT Uragavagga source file')
    chapters=[]
    suttas=[]
    segments=[]
    heading_pending=None
    current=None
    verse=0
    prose=0
    closed=0
    summary_heading=False
    summaries=0
    for p,page in enumerate(book['pages']):
        pali,sinh=page['pali']['entries'],page['sinh']['entries']
        if len(pali)!=len(sinh):
            raise ValueError(f'Uragavagga bilingual row count differs: {p}')
        for e,(left,right) in enumerate(zip(pali,sinh)):
            pa,si=left['text'],right['text']
            if left['type']=='heading' and left.get('level')==3:
                if chapters or (p,e)!=(0,3) or not pa.startswith('1. ') or not si.startswith('1. '):
                    raise ValueError('Unexpected Uragavagga chapter heading')
                chapters.append(dict(id='snp-vagga-01',number=1,pali=pa[3:],sinhala=si[3:],english='Uragavagga (The Snake Chapter)'))
                continue
            marker=TITLE_MARKER.fullmatch(pa) if left['type']=='centered' and left.get('level')==1 else None
            if marker:
                if (current or heading_pending or not chapters or summary_heading
                    or tuple(map(int,marker.groups()))!=(1,len(suttas)+1)
                    or not TITLE_MARKER.fullmatch(si) or TITLE_MARKER.fullmatch(si).groups()!=marker.groups()):
                    raise ValueError(f'Unexpected Uragavagga sutta marker: {p}-{e}')
                heading_pending=int(marker[2])
                continue
            if left['type']=='heading' and left.get('level')==1:
                if not heading_pending or current or right['type']!='heading' or not pa.strip() or not si.strip():
                    raise ValueError(f'Invalid Uragavagga sutta title: {p}-{e}')
                current=dict(id=f'snp1.{heading_pending}',chapter_id=chapters[0]['id'],pali=pa,sinhala=si,
                             heading_anchor=f'{FILENAME}/{p}-{e}',first_segment_ref=None,anchor_origin=NATIVE,
                             segment_count=0)
                heading_pending=None
                suttas.append(current)
                continue
            if left['type']=='centered' and 'නිට්ඨිත' in pa:
                if not current or not current['segment_count'] or 'නිමි' not in si:
                    raise ValueError(f'Invalid Uragavagga close marker: {p}-{e}')
                closed+=1
                current=None
                continue
            if left['type']=='unindented':
                if current or heading_pending or summary_heading or not ('ද්දාන' in pa and 'උද්දාන' in si):
                    raise ValueError(f'Invalid Uragavagga summary header: {p}-{e}')
                summary_heading=True
                continue
            if left['type'] not in {'paragraph','gatha'}:
                continue
            if summary_heading:
                if current or left['type']!='gatha' or re.match(r'\s*\d',pa) or summaries:
                    raise ValueError('Unexpected text after Uragavagga ending')
                summaries+=1
                continue
            if not current or right['type']!='paragraph' or not pa.strip() or not si.strip():
                raise ValueError(f'Unpaired Uragavagga content: {p}-{e}')
            number=None
            if left['type']=='gatha':
                verse+=1
                pm=re.match(r'\s*(\d+)\.\s',pa)
                sm=re.match(r'\s*(\d+)\.\s',si)
                if (p,e)==(12,1):
                    sm=re.match(r'\s*(82)\s',si)
                if not pm or not sm or int(pm[1])!=verse or int(sm[1])!=verse:
                    raise ValueError(f'Uragavagga verse numbering differs: {p}-{e}')
                number=verse
            else:
                prose+=1
            current['segment_count']+=1
            ref=f"{current['id']}#s{current['segment_count']:02d}"
            anchor=f'{FILENAME}/{p}-{e}'
            if current['first_segment_ref'] is None:
                current['first_segment_ref']=ref
                current['bjt_anchor']=anchor
            row=dict(id=ref,chapter_id=chapters[0]['id'],sutta_id=current['id'],pali=pa,sinhala=si,
                     type=left['type'],source_page=p,source_entry=e,printed_page=page['pageNum'],bjt_anchor=anchor,
                     anchor_origin='native_bjt_paired_row')
            if number is not None:
                row['native_verse_number']=number
            segments.append(row)
    if (len(chapters),len(suttas),closed,verse,prose,summaries)!=(1,12,12,223,39,1) or current or heading_pending:
        raise ValueError('Incomplete or unexpected pinned Uragavagga coverage')
    crosswalk=[]
    rejected_crosswalk=[]
    # CST rows may cite headings or first content; only independently matched starts are granted.
    allowed={}
    for sutta in suttas:
        for k in ('heading_anchor','bjt_anchor'):
            allowed[sutta[k]]=sutta['id']
    for row in csv.DictReader(tsv.decode('utf-8-sig').splitlines(),delimiter='\t'):
        if row['file']!=FILENAME:
            continue
        anchor=f"{FILENAME}/{row['page']}-{row['entry']}"
        item=dict(upstream_unit=row['unit'],anchor=anchor)
        if anchor in allowed and row['unit']==allowed[anchor].replace('snp','Snp '):
            crosswalk.append(dict(sutta_id=allowed[anchor],**item))
        else:
            rejected_crosswalk.append(item)
    return dict(chapters=chapters,suttas=suttas,segments=segments,gatha_rows=verse,prose_rows=prose,
                summary_rows_excluded=summaries,documented_crosswalk_rows=crosswalk,rejected_crosswalk_rows=rejected_crosswalk)
