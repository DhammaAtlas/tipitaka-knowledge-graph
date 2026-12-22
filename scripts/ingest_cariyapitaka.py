"""Pinned Cariyāpiṭaka narratives. Source verse numbers are stable, not row indices."""
import json
import re
from source_ranges import build_multirow_receipt, native_anchor

FILE='kn-cp'
GROUPS=(
 ('Akittivagga','අකිත්තිවග්ගො','අකිත්ති වර්ගය',10),
 ('Hatthināgavagga','හත්ථිනාගවග්ගො','හස්තිනාග වර්ගය',10),
 ('Yudhañjayavagga','යුධඤ්ජයවග්ගො','යුධඤ්ජය වර්ගය',15),
)
NAMES=(
 ('Akitti','Saṅkha','Kurudhamma','Mahāsudassana','Mahāgovinda','Nimi','Candakumāra','Sivi','Vessantara','Sasapaṇḍita'),
 ('Mātuposaka','Bhūridatta','Campeyyanāga','Cūḷabodhi','Mahisarāja','Rurumigarāja','Mātaṅga','Dhammadevaputta','Alīnasatta','Saṅkhapāla'),
 ('Yudhañjaya','Somanassa','Ayoghara','Bhisa','Soṇapaṇḍita','Temiya','Kapirāja','Saccatāpasa','Vaṭṭapotaka','Maccharāja','Kaṇhadīpāyana','Sutasoma','Suvaṇṇasāma','Ekarāja','Mahālomahaṃsa'),
)
RANGES={21,25,128,185,262}
EXPECTED=set(range(1,363))-set(range(163,167))-set(range(268,271))-set(n+1 for n in RANGES)
NUMBER=re.compile(r'([1-9]\d*)(?:-([1-9]\d*))?\. (\S[\s\S]*)')

def build_cariyapitaka(raw,_crosswalk):
    book=json.loads(raw); pages=book['pages']
    if book.get('filename')!=FILE or len(pages)!=39:
        raise ValueError('Unexpected Cariyāpiṭaka edition')
    chapters=[dict(id=f'cp-vagga-{i:02d}',number=i,english=en,pali=pi,sinhala=si)
              for i,(en,pi,si,_) in enumerate(GROUPS,1)]
    chapters_by_page={0:1,14:2,24:3}
    suttas=[];segments=[]; seen=set(); covered=set(); active=None; close=0; ranges=set()
    if [(pages[p]['pageNum']) for p in chapters_by_page]!=[250,278,298]:
        raise ValueError('Unexpected Cariyāpiṭaka printed pagination')
    def finish():
        nonlocal active
        if not active or not active['segment_count']:
            raise ValueError('Missing Cariyāpiṭaka conduct passage')
        suttas.append(active)
        active=None
    for p,page in enumerate(pages):
        a,b=(page[l]['entries'] for l in ('pali','sinh'))
        if len(a)!=len(b):
            raise ValueError(f'Unexpected source lane length on page {p}')
        group=max(v for k,v in chapters_by_page.items() if p>=k)
        for i,(x,y) in enumerate(zip(a,b)):
            typ,level=x['type'],x.get('level')
            loc=f'{p}-{i}'
            if typ=='heading' and level==1:
                if active is not None:
                    raise ValueError('Missing narrative closing marker')
                m,n=NUMBER.fullmatch(x['text']),NUMBER.fullmatch(y['text'])
                no=1+sum(t['chapter_id']==chapters[group-1]['id'] for t in suttas)
                if (not m or not n or int(m[1])!=no or int(n[1])!=no or
                    y['type']!='heading' or y.get('level')!=1 or no>GROUPS[group-1][3]):
                    raise ValueError(f'Unexpected heading {loc}')
                active=dict(id=f'cp{group}.{no}',chapter_id=chapters[group-1]['id'],pali=m[3],
                            sinhala=n[3],english=f'Conduct of {NAMES[group-1][no-1]}',
                            heading_anchor=native_anchor(FILE,(p,i)),anchor_origin='bjt_heading_fallback',segment_count=0)
            elif typ=='centered' and level==1 and active is not None:
                if not x['text'].strip() or not y['text'].strip() or y['type']!='centered':
                    raise ValueError(f'Unexpected closing marker {loc}')
                finish();close+=1
            elif active is not None:
                m=NUMBER.fullmatch(x['text'])
                if not m or m[2] or typ!='gatha' or y['type']!='paragraph':
                    raise ValueError(f'Unexpected narrative row {loc}')
                n=int(m[1])
                if n in covered:
                    if n-1 not in RANGES or y['text']!='':
                        raise ValueError(f'Unexpected overlapping row {loc}')
                    continue
                sy=NUMBER.fullmatch(y['text'])
                if n not in EXPECTED or n in seen or not sy or int(sy[1])!=n:
                    raise ValueError(f'Unaligned narrative row {loc}')
                if n in RANGES:
                    if sy[2]!=str(n+1) or i+1>=len(a) or not a[i+1]['text'].startswith(f'{n+1}. ') or b[i+1]['text']!='':
                        raise ValueError(f'Incorrect Sinhala range {loc}')
                    coord=lambda j:dict(page_idx=p,entry_idx=j)
                    data=build_multirow_receipt(book,dict(pali=[coord(i),coord(i+1)],sinhala=[coord(i)]))
                    data.update(native_verse_end=n+1,anchor_origin='native_bjt_aligned_range')
                    covered.add(n+1);ranges.add(n)
                else:
                    if sy[2]:raise ValueError(f'Unexpected Sinhala range {loc}')
                    data=dict(pali=x['text'],sinhala=y['text'],bjt_anchor=native_anchor(FILE,(p,i)),
                              anchor_origin='native_bjt_paired_row')
                ref=f"{active['id']}#s{n:02d}"
                if not active['segment_count']:
                    active.update(first_segment_ref=ref,bjt_anchor=data['bjt_anchor'])
                active['segment_count']+=1
                segments.append(dict(id=ref,sutta_id=active['id'],chapter_id=active['chapter_id'],type='gatha',
                    source_page=p,source_entry=i,printed_page=page['pageNum'],native_verse_number=n,**data))
                seen.add(n);covered.add(n)
            elif typ=='gatha' and NUMBER.fullmatch(x['text']) and (p<37 or int(NUMBER.fullmatch(x['text'])[1])<363):
                raise ValueError(f'Unscoped numbered narrative row {loc}')
    if active or close!=35 or seen!=EXPECTED or ranges!=RANGES or covered!=EXPECTED|{v+1 for v in RANGES}:
        raise ValueError('Unexpected Cariyāpiṭaka narrative coverage')
    return dict(chapters=chapters,suttas=suttas,segments=segments,gatha_rows=len(segments),prose_rows=0,
                range_receipts=len(ranges),editorial_labels_excluded=0,recitation_markers_excluded=0)
