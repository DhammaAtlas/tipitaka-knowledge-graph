"""Udāna source extraction, preserving exact matched BJT rows."""
import csv
import json
import re

MARKER=re.compile(r'\s*(\d+)\.\s*(\d+)\.\s*')
FALLBACK={'ud6.5':(67,2),'ud6.6':(68,12)}
CHAPTERS=('Bodhi','Mucalinda','Nanda','Meghiya','Soṇa','Blind from Birth','Minor','Pāṭaligāma')
SUTTA_ORDER=[f'ud{c}.{s}' for c in range(1,9) for s in range(1,11)]

def build_udana(raw,tsv):
    book=json.loads(raw)
    if book.get('filename')!='kn-ud' or len(book.get('pages',[]))!=94:
        raise ValueError('Unexpected pinned Udāna structure')
    anchors={}
    for row in csv.DictReader(tsv.decode('utf-8-sig').splitlines(),delimiter='\t'):
        if row['file']!='kn-ud':
            continue
        match=re.fullmatch(r'Ud (\d+\.\d+)',row['unit'])
        if not match or 'ud'+match[1] in anchors:
            raise ValueError('Invalid or duplicate Udāna upstream anchor')
        anchors['ud'+match[1]]=(int(row['page']),int(row['entry']))
    if len(anchors)!=78:
        raise ValueError('Expected 78 original Udāna sutta starts')
    chapters=[]; suttas=[]; segments=[]
    active=None; pending_title=None; n=0; summaries=0; in_summary=False; placeholders=[]
    for p,page in enumerate(book['pages']):
        pali=page['pali']['entries']; sinh=page['sinh']['entries']
        if len(pali)!=len(sinh):
            raise ValueError(f'Unpaired Udāna page: {p}')
        for e,(a,b) in enumerate(zip(pali,sinh)):
            typ=a['type']; level=a.get('level'); pa=a['text']; si=b['text']
            if typ=='heading' and level==2:
                if pending_title or len(chapters)>=len(CHAPTERS) or b['type']!='heading' or b.get('level')!=2:
                    raise ValueError(f'Unexpected Udāna chapter heading {p}-{e}')
                c=len(chapters)+1
                chapters.append(dict(id=f'ud-vagga-{c:02}',number=c,pali=pa,sinhala=si,english=CHAPTERS[c-1]))
                active=None; in_summary=False
                continue
            match=MARKER.fullmatch(pa) if typ=='centered' and level==1 else None
            if match:
                chap,number=map(int,match.groups())
                sid=f'ud{chap}.{number}'
                if pending_title or chap!=len(chapters) or b['type']!='centered' or pa!=si or sid!=SUTTA_ORDER[len(suttas)]:
                    raise ValueError(f'Unaligned or out-of-order Udāna marker {p}-{e}')
                pending_title=sid; active=None; in_summary=False
                continue
            if pending_title:
                if not (typ==b['type']=='heading' and level==b.get('level')==1):
                    raise ValueError(f'Missing paired Udāna sutta title {p}-{e}')
                active=pending_title; pending_title=None; n=0
                suttas.append(dict(id=active,chapter_id=chapters[-1]['id'],pali=pa,sinhala=si))
                continue
            if typ=='unindented':
                active=None; in_summary=True
                continue
            if typ not in {'paragraph','gatha'}:
                continue
            if not active:
                if in_summary and typ=='gatha':
                    summaries+=1
                    continue
                raise ValueError(f'Unassigned Udāna text at {p}-{e}')
            if (p,e) in {(34,1),(65,6)} and not pa.strip() and si.strip():
                placeholders.append([p,e])
                continue
            if b['type']!='paragraph' or not pa.strip() or not si.strip():
                raise ValueError(f'Missing paired Udāna segment {p}-{e}')
            n+=1
            anchor_origin='bjt_paired_row'
            if n==1:
                expected=anchors.get(active)
                if expected is not None and expected==(p,e):
                    anchor_origin='upstream_sutta_start'
                elif expected is None and FALLBACK.get(active)==(p,e):
                    anchor_origin='bjt_heading_fallback'
                else:
                    raise ValueError(f'Udāna sutta start anchor mismatch: {active}')
                suttas[-1]['first_segment_ref']=f'{active}#s01'
            segments.append(dict(id=f'{active}#s{n:02}',pali=pa,sinhala=si,
                                 sutta_id=active,chapter_id=chapters[-1]['id'],
                                 type=typ,source_page=p,source_entry=e,
                                 printed_page=page['pageNum'],
                                 bjt_anchor=f'kn-ud/{p}-{e}',anchor_origin=anchor_origin))
    if len(chapters)!=8 or len(suttas)!=80 or len(segments)!=618 or summaries!=11 or len(placeholders)!=2:
        raise ValueError(f'Unexpected Udāna counts: {len(chapters)} chapters, {len(suttas)} suttas, {len(segments)} segments, {summaries} summaries')
    if set(anchors)|set(FALLBACK)!=set(SUTTA_ORDER) or any('first_segment_ref' not in s for s in suttas):
        raise ValueError('Incomplete Udāna anchor coverage')
    return dict(chapters=chapters,suttas=suttas,segments=segments,unnumbered_summary_rows_excluded=summaries,sinhala_only_placeholders_excluded=placeholders)
