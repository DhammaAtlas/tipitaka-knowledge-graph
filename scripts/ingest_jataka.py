"""BJT Jātaka Pāli: Ekakanipāta, complete 150 single-stanza records.
The numbered story heading follows its stanza; it is NOT the opening heading.
IDs reflect the pinned BJT numbering, not a crosswalk to a commentary edition.
"""
import json,re
from source_ranges import native_anchor
FILE='kn-jat'
NUMBER=re.compile(r'([1-9]\d*)\. (\S[\s\S]*)')
CONSONANTS=dict(zip('කඛගඝඞචඡජඣඤටඨඩඪණතථදධනපඵබභමයරලළවසහශෂෆ','k kh g gh ṅ c ch j jh ñ ṭ ṭh ḍ ḍh ṇ t th d dh n p ph b bh m y r l ḷ v s h ś ṣ f'.split()))
VOWELS=dict(zip('අආඉඊඋඌඑඒඔඕඇඈඓඖඍ','a ā i ī u ū e e o o æ ǣ ai au ṛ'.split()))
SIGNS=dict(zip('ාිීුූෙේොෝැෑෛෞෘ','ā i ī u ū e e o o æ ǣ ai au ṛ'.split())); SIGNS['්']=''
def roman(title):
    out=[];i=0
    while i<len(title):
        c=title[i];i+=1
        if c in CONSONANTS:
            out.append(CONSONANTS[c])
            if i<len(title) and title[i] in SIGNS:out.append(SIGNS[title[i]]);i+=1
            else:out.append('a')
        elif c in VOWELS:out.append(VOWELS[c])
        elif c=='ං':out.append('ṃ')
        elif c in ' .-':out.append(c)
        elif c not in '\u200c\u200d':raise ValueError('Unexpected Jātaka title character')
    r=''.join(out).strip()
    return r[0].upper()+r[1:]
def title(x):
    return re.sub(r'\{[^}]*\}','',x).strip().strip('.')
def build_jataka(raw,_crosswalk=None):
    book=json.loads(raw);pages=book['pages']
    if book.get('filename')!=FILE or len(pages)!=102 or pages[30]['pali']['entries'][0]['text']!='2. දුකනිපාතො':
        raise ValueError('Unexpected BJT Ekakanipāta boundaries')
    chapters=[];suttas=[];segments=[];pending=None;group=0;next_number=1;closed=0
    for p,page in enumerate(pages[:30]):
        a,b=(page[l]['entries'] for l in ('pali','sinh'))
        if len(a)!=len(b):raise ValueError('Unpaired Jātaka lanes')
        for i,(x,y) in enumerate(zip(a,b)):
            typ,level=x['type'],x.get('level')
            m,n=NUMBER.fullmatch(x['text']),NUMBER.fullmatch(y['text'])
            if typ=='heading' and level==2:
                if pending or not m or not n or int(m[1])!=group+1 or n[1]!=m[1] or y['type']!='heading' or closed!=group:
                    raise ValueError('Unexpected Jātaka vagga')
                group+=1
                chapters.append(dict(id=f'jat-vagga-{group:02d}',number=group,pali=title(m[2]),sinhala=title(n[2]),english=roman(title(m[2]))))
            elif typ=='gatha' and m:
                if not group or closed==group or pending or int(m[1])!=next_number or not n or n[1]!=m[1] or y['type']!='paragraph':
                    raise ValueError(f'Unaligned Jātaka stanza {p}-{i}')
                pending=dict(pali=x['text'],sinhala=y['text'],bjt_anchor=native_anchor(FILE,(p,i)),
                             source_page=p,source_entry=i,printed_page=page['pageNum'],native_verse_number=next_number)
            elif typ=='heading' and level==1:
                if not pending or not m or not n or m[1]!=n[1] or int(m[1])!=(next_number-1)%10+1 or y['type']!='heading' or group!=(next_number-1)//10+1:
                    raise ValueError(f'Jātaka trailing heading mismatch {p}-{i}')
                ref=f'jat1.{next_number}';rid=f'{ref}#s{next_number:02d}';cid=chapters[-1]['id']
                suttas.append(dict(id=ref,chapter_id=cid,pali=title(m[2]),sinhala=title(n[2]),english=roman(title(m[2])),heading_anchor=native_anchor(FILE,(p,i)),anchor_origin='bjt_heading_fallback',segment_count=1,first_segment_ref=rid,bjt_anchor=pending['bjt_anchor']))
                segments.append(dict(id=rid,sutta_id=ref,chapter_id=cid,type='gatha',anchor_origin='native_bjt_paired_row',**pending))
                pending=None;next_number+=1
            elif typ=='centered' and level==1 and group and closed<group:
                if pending or next_number!=group*10+1 or y['type']!='centered':raise ValueError('Jātaka closing mismatch')
                closed+=1
    if pending or group!=15 or closed!=15 or next_number!=151:raise ValueError('Incomplete Ekakanipāta scope')
    return dict(chapters=chapters,suttas=suttas,segments=segments,gatha_rows=150,prose_rows=0,range_receipts=0,editorial_labels_excluded=0,recitation_markers_excluded=0)
