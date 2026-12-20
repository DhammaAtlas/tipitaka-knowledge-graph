"""Itivuttaka source parser; the local marker triples are not global IDs."""
import csv
import json
import re

MARKER=re.compile(r'\s*(\d+)\.\s*(\d+)\.\s*(\d+)\.\s*')
COUNTS=((10,10,7),(10,12),(10,10,10,10,10),(13,))
ORDER=[(n,v,k) for n,chapters in enumerate(COUNTS,1)
       for v,count in enumerate(chapters,1) for k in range(1,count+1)]
MISSING={1,2,3,4,6,9,30,35,36}
PALI_ONLY={(12,14),(12,16),(13,13),(14,9),(15,14),(16,6),(16,15)}
SUMMARY_POS={(4,11),(10,4),(15,4),(20,10),(29,10),(34,18),(39,14),(48,11),(59,13),(69,8),(83,9)}
SYNOPSIS=(83,10)

def build_itivuttaka(raw,tsv):
    book=json.loads(raw)
    if book.get('filename')!='kn-iti' or len(book.get('pages',[]))!=84:
        raise ValueError('Unexpected Itivuttaka source structure')
    offsets={}
    for row in csv.DictReader(tsv.decode('utf-8-sig').splitlines(),delimiter='\t'):
        if row['file']!='kn-iti':
            continue
        m=re.fullmatch(r'Iti (\d+)',row['unit'])
        if not m or int(m[1]) in offsets:
            raise ValueError('Invalid or duplicate CST Itivuttaka crosswalk')
        offsets[int(m[1])]=(int(row['page']),int(row['entry']))
    if set(offsets)!=set(range(1,113))-MISSING:
        raise ValueError('Unexpected CST Itivuttaka crosswalk coverage')
    chapters=[]; sections=[]; suttas=[]; segments=[]; crosswalk={}
    excluded=[]; summaries=[]; synopsis=[]
    active=None; pending=None; current_n=0; current_v=0; q=0
    for p,page in enumerate(book['pages']):
        pali=page['pali']['entries']; sinh=page['sinh']['entries']
        if len(pali)!=len(sinh):
            raise ValueError(f'Unpaired Itivuttaka page: {p}')
        for e,(a,b) in enumerate(zip(pali,sinh)):
            typ=a['type']; level=a.get('level'); pa=a['text']; si=b['text']
            if typ=='heading' and level in (2,3):
                if pending or b['type']!='heading' or b.get('level')!=level:
                    raise ValueError(f'Unpaired Itivuttaka heading {p}-{e}')
                active=None
                if level==3:
                    current_n+=1; current_v=0
                    sections.append(dict(id=f'iti-nipata-{current_n}',number=current_n,pali=pa,sinhala=si))
                    # The fourth nipāta has no separate printed vagga heading.
                    # Its markers all use vagga number 1; anchor the group to the
                    # actual paired nipāta heading, not an invented title.
                    if current_n==4:
                        current_v=1
                        chapters.append(dict(id='iti-vagga-4-1',pali=pa,sinhala=si,nipata=4,number=1,heading_level=3))
                else:
                    current_v+=1
                    chapters.append(dict(id=f'iti-vagga-{current_n}-{current_v}',pali=pa,sinhala=si,
                                         nipata=current_n,number=current_v,heading_level=2))
                continue
            m=MARKER.fullmatch(pa) if typ=='centered' and level==1 else None
            if m:
                num=len(suttas)+1; local=tuple(map(int,m.groups()))
                if (num>112 or pending or local!=ORDER[num-1] or local[:2]!=(current_n,current_v)
                    or b['type']!='centered' or b.get('level')!=1 or pa!=si):
                    raise ValueError(f'Unaligned or out-of-order Itivuttaka marker {p}-{e}')
                pending=(num,local);active=None
                continue
            if pending:
                if not (typ==b['type']=='heading' and level==b.get('level')==1):
                    raise ValueError(f'Missing paired Itivuttaka sutta title {p}-{e}')
                num,local=pending; active=f'iti{num}'; pending=None; q=0
                suttas.append(dict(id=active,chapter_id=chapters[-1]['id'],pali=pa,sinhala=si,
                                   native_marker=list(local)))
                continue
            if typ=='unindented':
                active=None
                continue
            if typ not in {'paragraph','gatha'}:
                continue
            if not active:
                if (p,e) in SUMMARY_POS and typ=='gatha':
                    summaries.append([p,e]);continue
                if (p,e)==SYNOPSIS and typ=='paragraph':
                    synopsis.append([p,e]);continue
                raise ValueError(f'Unassigned Itivuttaka body row {p}-{e}')
            if b['type']!='paragraph':
                raise ValueError(f'Unexpected Itivuttaka Sinhala row type {p}-{e}')
            if (p,e) in PALI_ONLY and pa.strip() and not si.strip():
                excluded.append([p,e]);continue
            if not pa.strip() or not si.strip():
                raise ValueError(f'Missing paired Itivuttaka body {p}-{e}')
            q+=1; num=len(suttas); r=f'{active}#s{q:02}'
            origin='bjt_paired_row'
            if q==1:
                suttas[-1]['first_segment_ref']=r
                origin='bjt_heading_fallback' if num in MISSING else 'bjt_sutta_intro'
            if offsets.get(num)==(p,e):
                if q not in (1,2):
                    raise ValueError(f'Unexpected CST anchor rank for {active}')
                crosswalk[num]=q;origin='upstream_cst_anchor'
                suttas[-1]['upstream_cst_ref']=r
            segments.append(dict(id=r,pali=pa,sinhala=si,sutta_id=active,chapter_id=chapters[-1]['id'],
                type=typ,source_page=p,source_entry=e,printed_page=page['pageNum'],
                bjt_anchor=f'kn-iti/{p}-{e}',anchor_origin=origin))
    if (len(sections)!=4 or len(chapters)!=11 or len(suttas)!=112 or len(segments)!=815
        or set(crosswalk)!=set(offsets) or set(map(tuple,excluded))!=PALI_ONLY
        or set(map(tuple,summaries))!=SUMMARY_POS or len(synopsis)!=1
        or any('first_segment_ref' not in s for s in suttas)):
        raise ValueError('Itivuttaka counts/coverage do not match the pinned source')
    return dict(chapters=chapters,nipatas=sections,suttas=suttas,segments=segments,
                pali_only_excluded=excluded,summary_rows_excluded=summaries,book_synopsis_excluded=synopsis,
                cst_crosswalk_first_pair=sum(q==1 for q in crosswalk.values()),
                cst_crosswalk_second_pair=sum(q==2 for q in crosswalk.values()),
                native_heading_fallbacks=[f'iti{n}' for n in sorted(MISSING)])
