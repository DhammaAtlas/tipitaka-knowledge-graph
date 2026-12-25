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

def build_jataka_duka(raw,_crosswalk=None):
    """Dukanipāta: 100 trailing story headings; 207 numbered stanzas, one 1:N pair."""
    from source_ranges import build_multirow_receipt
    book=json.loads(raw);pages=book['pages']
    if book.get('filename')!=FILE or len(pages)!=102 or pages[30]['pali']['entries'][0]['text']!='2. දුකනිපාතො' or pages[61]['pali']['entries'][0]['text']!='3. තිකනිපාතො':
        raise ValueError('Unexpected BJT Dukanipāta boundaries')
    chapters=[];suttas=[];segments=[];pending=[];group=closed=0;next_number=151;story=0;ranges=0
    expected_extra={9:4,53:6,90:3}
    for p in range(30,61):
        page=pages[p];a,b=(page[l]['entries'] for l in ('pali','sinh'))
        if len(a)!=len(b):raise ValueError('Unpaired Dukanipāta lanes')
        for i,(x,y) in enumerate(zip(a,b)):
            typ,level=x['type'],x.get('level')
            m,n=NUMBER.fullmatch(x['text']),NUMBER.fullmatch(y['text'])
            if (p,i)==(48,11) and x['text']=='10 කන්දගළකජාතකං.':m=NUMBER.fullmatch('10. '+x['text'][3:])
            if typ=='heading' and level==2:
                if pending or not m or not n or int(m[1])!=group+1 or n[1]!=m[1] or y['type']!='heading' or closed!=group:
                    raise ValueError('Unexpected Dukanipāta vagga')
                group+=1;chapters.append(dict(id=f'jat2-vagga-{group:02d}',number=group,pali=title(m[2]),sinhala=title(n[2]),english=roman(title(m[2]))))
            elif typ=='gatha' and m:
                v=int(m[1])
                if (p,i)==(45,3):
                    if v!=250 or next_number!=251 or y['type']!='paragraph' or y['text']!='':raise ValueError('Unexpected Dukanipāta range continuation')
                    continue
                if not group or closed==group or v!=next_number or y['type']!='paragraph':raise ValueError(f'Unaligned Dukanipāta stanza {p}-{i}')
                fields=dict(source_page=p,source_entry=i,printed_page=page['pageNum'],native_verse_number=v)
                if (p,i)==(45,2):
                    if v!=249 or not y['text'].startswith('249-250. ') or a[i+1]['type']!='gatha' or not a[i+1]['text'].startswith('250. ') or b[i+1]['text']!='':raise ValueError('Unexpected Dukanipāta range')
                    coord=lambda j:dict(page_idx=p,entry_idx=j)
                    fields.update(build_multirow_receipt(book,dict(pali=[coord(i),coord(i+1)],sinhala=[coord(i)])),native_verse_end=250)
                    next_number+=2;ranges+=1
                else:
                    if not n or n[1]!=m[1]:raise ValueError(f'Wrong Dukanipāta translation {p}-{i}')
                    fields.update(pali=x['text'],sinhala=y['text'],bjt_anchor=native_anchor(FILE,(p,i)));next_number+=1
                pending.append(fields)
            elif typ=='heading' and level==1:
                story+=1
                if (not pending or not m or not n or m[1]!=n[1] or int(m[1])!=(story-1)%10+1 or y['type']!='heading' or group!=(story-1)//10+1
                    or sum(r.get('native_verse_end',r['native_verse_number'])-r['native_verse_number']+1 for r in pending)!=expected_extra.get(story,2)):
                    raise ValueError(f'Dukanipāta trailing heading mismatch {p}-{i}')
                ref=f'jat2.{story}';cid=chapters[-1]['id'];first=pending[0];rid=f"{ref}#s{first['native_verse_number']:02d}"
                suttas.append(dict(id=ref,chapter_id=cid,pali=title(m[2]),sinhala=title(n[2]),english=roman(title(m[2])),heading_anchor=native_anchor(FILE,(p,i)),anchor_origin='bjt_heading_fallback',segment_count=len(pending),first_segment_ref=rid,bjt_anchor=first['bjt_anchor']))
                for row in pending:
                    segments.append(dict(id=f"{ref}#s{row['native_verse_number']:02d}",sutta_id=ref,chapter_id=cid,type='gatha',anchor_origin='native_bjt_paired_row',**row))
                pending=[]
            elif typ=='centered' and level==1 and group and closed<group:
                if pending or story!=group*10 or y['type']!='centered':raise ValueError('Dukanipāta closing mismatch')
                closed+=1
    if pending or group!=10 or closed!=10 or story!=100 or next_number!=358 or len(segments)!=206 or ranges!=1:raise ValueError('Incomplete Dukanipāta scope')
    return dict(chapters=chapters,suttas=suttas,segments=segments,gatha_rows=207,prose_rows=0,range_receipts=1,editorial_labels_excluded=0,recitation_markers_excluded=0)


def build_jataka_tika(raw,_crosswalk=None):
    """Tikanipāta: 50 trailing headings, 150 exactly numbered 1:1 pairs."""
    book=json.loads(raw);pages=book['pages']
    if book.get('filename')!=FILE or len(pages)!=102 or pages[61]['pali']['entries'][0]['text']!='3. තිකනිපාතො' or pages[80]['pali']['entries'][0]['text']!='4. චතුක්කනිපාතො':
        raise ValueError('Unexpected BJT Tikanipāta boundaries')
    chapters=[];suttas=[];segments=[];pending=[];group=closed=story=0;next_number=358;summaries=0
    for p in range(61,80):
        page=pages[p];a,b=(page[l]['entries'] for l in ('pali','sinh'))
        if len(a)!=len(b):raise ValueError('Unpaired Tikanipāta lanes')
        for i,(x,y) in enumerate(zip(a,b)):
            typ,level=x['type'],x.get('level')
            m,n=NUMBER.fullmatch(x['text']),NUMBER.fullmatch(y['text'])
            if typ=='heading' and level==2:
                if pending or not m or not n or int(m[1])!=group+1 or n[1]!=m[1] or y['type']!='heading' or closed!=group:raise ValueError('Unexpected Tikanipāta vagga')
                group+=1
                chapters.append(dict(id=f'jat3-vagga-{group:02d}',number=group,pali=title(m[2]),sinhala=title(n[2]),english=roman(title(m[2]))))
            elif typ=='gatha' and m:
                if not group or closed==group or int(m[1])!=next_number or not n or n[1]!=m[1] or y['type']!='paragraph':raise ValueError(f'Unaligned Tikanipāta stanza {p}-{i}')
                pending.append(dict(pali=x['text'],sinhala=y['text'],bjt_anchor=native_anchor(FILE,(p,i)),source_page=p,source_entry=i,printed_page=page['pageNum'],native_verse_number=next_number))
                next_number+=1
            elif typ=='heading' and level==1:
                story+=1
                if len(pending)!=3 or not m or not n or m[1]!=n[1] or int(m[1])!=(story-1)%10+1 or y['type']!='heading' or group!=(story-1)//10+1:raise ValueError(f'Tikanipāta trailing heading mismatch {p}-{i}')
                ref=f'jat3.{story}';cid=chapters[-1]['id'];first=pending[0];rid=f"{ref}#s{first['native_verse_number']:02d}"
                suttas.append(dict(id=ref,chapter_id=cid,pali=title(m[2]),sinhala=title(n[2]),english=roman(title(m[2])),heading_anchor=native_anchor(FILE,(p,i)),anchor_origin='bjt_heading_fallback',segment_count=3,first_segment_ref=rid,bjt_anchor=first['bjt_anchor']))
                for row in pending:segments.append(dict(id=f"{ref}#s{row['native_verse_number']:02d}",sutta_id=ref,chapter_id=cid,type='gatha',anchor_origin='native_bjt_paired_row',**row))
                pending=[]
            elif typ=='centered' and level==1 and group and closed<group:
                if pending or story!=group*10 or y['type']!='centered':raise ValueError('Tikanipāta closing mismatch')
                closed+=1
            elif typ=='gatha':
                if pending or closed!=group or (p,i) not in {(64,9),(67,14),(71,10),(75,12),(79,8),(79,11)} or y['type']!='paragraph':raise ValueError('Unexpected unnumbered Tikanipāta row')
                summaries+=1
    if pending or group!=5 or closed!=5 or story!=50 or next_number!=508 or len(segments)!=150 or summaries!=6:raise ValueError('Incomplete Tikanipāta scope')
    return dict(chapters=chapters,suttas=suttas,segments=segments,gatha_rows=150,prose_rows=0,range_receipts=0,editorial_labels_excluded=0,recitation_markers_excluded=6)


def build_jataka_catukka(raw,_crosswalk=None):
    """Catukkanipāta: 50 trailing headings, 200 exactly numbered 1:1 pairs."""
    book=json.loads(raw);pages=book['pages']
    if book.get('filename')!=FILE or len(pages)!=102 or pages[80]['pali']['entries'][0]['text']!='4. චතුක්කනිපාතො':
        raise ValueError('Unexpected BJT Catukkanipāta boundaries')
    chapters=[];suttas=[];segments=[];pending=[];group=closed=story=0;next_number=508;summaries=0
    for p in range(80,102):
        page=pages[p];a,b=(page[l]['entries'] for l in ('pali','sinh'))
        if len(a)!=len(b):raise ValueError('Unpaired Catukkanipāta lanes')
        for i,(x,y) in enumerate(zip(a,b)):
            typ,level=x['type'],x.get('level')
            m,n=NUMBER.fullmatch(x['text']),NUMBER.fullmatch(y['text'])
            if (p,i)==(90,3) and x['text'].startswith('601 '):m=NUMBER.fullmatch('601. '+x['text'][4:])
            if typ=='heading' and level==2:
                if pending or not m or not n or int(m[1])!=group+1 or n[1]!=m[1] or y['type']!='heading' or closed!=group:raise ValueError('Unexpected Catukkanipāta vagga')
                group+=1
                chapters.append(dict(id=f'jat4-vagga-{group:02d}',number=group,pali=title(m[2]),sinhala=title(n[2]),english=roman(title(m[2]))))
            elif typ=='gatha' and m:
                if not group or closed==group or int(m[1])!=next_number or not n or n[1]!=m[1] or y['type']!='paragraph':raise ValueError(f'Unaligned Catukkanipāta stanza {p}-{i}')
                pending.append(dict(pali=x['text'],sinhala=y['text'],bjt_anchor=native_anchor(FILE,(p,i)),source_page=p,source_entry=i,printed_page=page['pageNum'],native_verse_number=next_number))
                next_number+=1
            elif typ=='heading' and level==1:
                story+=1
                if len(pending)!=4 or not m or not n or m[1]!=n[1] or int(m[1])!=(story-1)%10+1 or y['type']!='heading' or group!=(story-1)//10+1:raise ValueError(f'Catukkanipāta trailing heading mismatch {p}-{i}')
                ref=f'jat4.{story}';cid=chapters[-1]['id'];first=pending[0];rid=f"{ref}#s{first['native_verse_number']:02d}"
                suttas.append(dict(id=ref,chapter_id=cid,pali=title(m[2]),sinhala=title(n[2]),english=roman(title(m[2])),heading_anchor=native_anchor(FILE,(p,i)),anchor_origin='bjt_heading_fallback',segment_count=4,first_segment_ref=rid,bjt_anchor=first['bjt_anchor']))
                for row in pending:segments.append(dict(id=f"{ref}#s{row['native_verse_number']:02d}",sutta_id=ref,chapter_id=cid,type='gatha',anchor_origin='native_bjt_paired_row',**row))
                pending=[]
            elif typ=='centered' and level==1 and group and closed<group:
                if pending or story!=group*10 or y['type']!='centered':raise ValueError('Catukkanipāta closing mismatch')
                closed+=1
            elif typ=='gatha':
                if pending or closed!=group or (p,i) not in {(84,12),(88,14),(92,12),(96,12),(101,9),(101,12)} or y['type']!='paragraph':raise ValueError('Unexpected unnumbered Catukkanipāta row')
                summaries+=1
    if pending or group!=5 or closed!=5 or story!=50 or next_number!=708 or len(segments)!=200 or summaries!=6:raise ValueError('Incomplete Catukkanipāta scope')
    return dict(chapters=chapters,suttas=suttas,segments=segments,gatha_rows=200,prose_rows=0,range_receipts=0,editorial_labels_excluded=0,recitation_markers_excluded=6)


def build_jataka_panca(raw,_crosswalk=None):
    """Pañcakanipāta: 25 trailing headings, 140 exactly numbered 1:1 pairs."""
    book=json.loads(raw);pages=book['pages']
    if book.get('filename')!='kn-jat-5' or len(pages)!=91 or pages[0]['pali']['entries'][0]['text']!='5. පඤ්චකනිපාතො' or pages[14]['pali']['entries'][0]['text']!='6. ඡක්කනිපාතො':
        raise ValueError('Unexpected BJT Pañcakanipāta boundaries')
    chapters=[];suttas=[];segments=[];pending=[];group=closed=story=0;next_number=708;summaries=0
    for p in range(14):
        page=pages[p];a,b=(page[l]['entries'] for l in ('pali','sinh'))
        if len(a)!=len(b):raise ValueError('Unpaired Pañcakanipāta lanes')
        for i,(x,y) in enumerate(zip(a,b)):
            typ,level=x['type'],x.get('level')
            m,n=NUMBER.fullmatch(x['text']),NUMBER.fullmatch(y['text'])
            if typ=='heading' and level==2:
                if pending or not m or not n or int(m[1])!=group+1 or n[1]!=m[1] or y['type']!='heading' or closed!=group:raise ValueError('Unexpected Pañcakanipāta vagga')
                group+=1
                chapters.append(dict(id=f'jat5-vagga-{group:02d}',number=group,pali=title(m[2]),sinhala=title(n[2]),english=roman(title(m[2]))))
            elif typ=='gatha' and m:
                if not group or closed==group or int(m[1])!=next_number or not n or n[1]!=m[1] or y['type']!='paragraph':raise ValueError(f'Unaligned Pañcakanipāta stanza {p}-{i}')
                pending.append(dict(pali=x['text'],sinhala=y['text'],bjt_anchor=native_anchor('kn-jat-5',(p,i)),source_page=p,source_entry=i,printed_page=page['pageNum'],native_verse_number=next_number))
                next_number+=1
            elif typ=='heading' and level==1:
                story+=1
                if len(pending)!={2:8,4:10,8:6,21:6,22:7,24:7,25:6}.get(story,5) or not m or not n or m[1]!=n[1] or int(m[1])!=(story-1)%10+1 or y['type']!='heading' or group!=(story-1)//10+1:raise ValueError(f'Pañcakanipāta trailing heading mismatch {p}-{i}')
                ref=f'jat5.{story}';cid=chapters[-1]['id'];first=pending[0];rid=f"{ref}#s{first['native_verse_number']:02d}"
                suttas.append(dict(id=ref,chapter_id=cid,pali=title(m[2]),sinhala=title(n[2]),english=roman(title(m[2])),heading_anchor=native_anchor('kn-jat-5',(p,i)),anchor_origin='bjt_heading_fallback',segment_count=len(pending),first_segment_ref=rid,bjt_anchor=first['bjt_anchor']))
                for row in pending:segments.append(dict(id=f"{ref}#s{row['native_verse_number']:02d}",sutta_id=ref,chapter_id=cid,type='gatha',anchor_origin='native_bjt_paired_row',**row))
                pending=[]
            elif typ=='centered' and level==1 and group and closed<group:
                if pending or story!=min(group*10,25) or y['type']!='centered':raise ValueError('Pañcakanipāta closing mismatch')
                closed+=1
            elif typ=='gatha':
                if pending or closed!=group or (p,i) not in {(5,14),(13,12),(13,15)} or y['type']!='paragraph':raise ValueError('Unexpected unnumbered Pañcakanipāta row')
                summaries+=1
    if pending or group!=3 or closed!=3 or story!=25 or next_number!=848 or len(segments)!=140 or summaries!=3:raise ValueError('Incomplete Pañcakanipāta scope')
    return dict(chapters=chapters,suttas=suttas,segments=segments,gatha_rows=140,prose_rows=0,range_receipts=0,editorial_labels_excluded=0,recitation_markers_excluded=3)

def build_jataka_chakka(raw,_crosswalk=None):
    """Chakkanipāta: 20 trailing headings, 140 exactly numbered 1:1 pairs."""
    book=json.loads(raw);pages=book['pages']
    if book.get('filename')!='kn-jat-5' or len(pages)!=91 or pages[14]['pali']['entries'][0]['text']!='6. ඡක්කනිපාතො' or pages[29]['pali']['entries'][0]['text']!='7. සත්තකනිපාතං':
        raise ValueError('Unexpected BJT Chakkanipāta boundaries')
    chapters=[];suttas=[];segments=[];pending=[];group=closed=story=0;next_number=848;summaries=0
    for p in range(14,29):
        page=pages[p];a,b=(page[l]['entries'] for l in ('pali','sinh'))
        if len(a)!=len(b):raise ValueError('Unpaired Chakkanipāta lanes')
        for i,(x,y) in enumerate(zip(a,b)):
            typ,level=x['type'],x.get('level')
            m,n=NUMBER.fullmatch(x['text']),NUMBER.fullmatch(y['text'])
            if typ=='heading' and level==2:
                if pending or not m or not n or int(m[1])!=group+1 or n[1]!=m[1] or y['type']!='heading' or closed!=group:raise ValueError('Unexpected Chakkanipāta vagga')
                group+=1
                chapters.append(dict(id=f'jat6-vagga-{group:02d}',number=group,pali=title(m[2]),sinhala=title(n[2]),english=roman(title(m[2]))))
            elif typ=='gatha' and m:
                if not group or closed==group or int(m[1])!=next_number or not n or n[1]!=m[1] or y['type']!='paragraph':raise ValueError(f'Unaligned Chakkanipāta stanza {p}-{i}')
                pending.append(dict(pali=x['text'],sinhala=y['text'],bjt_anchor=native_anchor('kn-jat-5',(p,i)),source_page=p,source_entry=i,printed_page=page['pageNum'],native_verse_number=next_number))
                next_number+=1
            elif typ=='heading' and level==1:
                story+=1
                if len(pending)!={1:7,5:8,7:18,8:7,14:8,16:7,17:7}.get(story,6) or not m or not n or m[1]!=n[1] or int(m[1])!=(story-1)%10+1 or y['type']!='heading' or group!=(story-1)//10+1:raise ValueError(f'Chakkanipāta trailing heading mismatch {p}-{i}')
                ref=f'jat6.{story}';cid=chapters[-1]['id'];first=pending[0];rid=f"{ref}#s{first['native_verse_number']:02d}"
                suttas.append(dict(id=ref,chapter_id=cid,pali=title(m[2]),sinhala=title(n[2]),english=roman(title(m[2])),heading_anchor=native_anchor('kn-jat-5',(p,i)),anchor_origin='bjt_heading_fallback',segment_count=len(pending),first_segment_ref=rid,bjt_anchor=first['bjt_anchor']))
                for row in pending:segments.append(dict(id=f"{ref}#s{row['native_verse_number']:02d}",sutta_id=ref,chapter_id=cid,type='gatha',anchor_origin='native_bjt_paired_row',**row))
                pending=[]
            elif typ=='centered' and level==1 and group and closed<group:
                if pending or story!=group*10 or y['type']!='centered':raise ValueError('Chakkanipāta closing mismatch')
                closed+=1
            elif typ=='gatha':
                if pending or closed!=group or (p,i) not in {(21,12),(28,9),(28,12)} or y['type']!='paragraph':raise ValueError('Unexpected unnumbered Chakkanipāta row')
                summaries+=1
    if pending or group!=2 or closed!=2 or story!=20 or next_number!=988 or len(segments)!=140 or summaries!=3:raise ValueError('Incomplete Chakkanipāta scope')
    return dict(chapters=chapters,suttas=suttas,segments=segments,gatha_rows=140,prose_rows=0,range_receipts=0,editorial_labels_excluded=0,recitation_markers_excluded=3)

def build_jataka_satta(raw,_crosswalk=None):
    """Sattanipāta: 21 trailing headings, 159 exactly numbered 1:1 pairs."""
    book=json.loads(raw);pages=book['pages']
    if book.get('filename')!='kn-jat-5' or len(pages)!=91 or pages[29]['pali']['entries'][0]['text']!='7. සත්තකනිපාතං' or pages[48]['pali']['entries'][0]['text']!='8. අට්ඨකනිපාතො':
        raise ValueError('Unexpected BJT Sattanipāta boundaries')
    chapters=[];suttas=[];segments=[];pending=[];group=closed=story=0;next_number=988;summaries=0
    for p in range(29,48):
        page=pages[p];a,b=(page[l]['entries'] for l in ('pali','sinh'))
        if len(a)!=len(b):raise ValueError('Unpaired Sattanipāta lanes')
        for i,(x,y) in enumerate(zip(a,b)):
            typ,level=x['type'],x.get('level')
            m,n=NUMBER.fullmatch(x['text']),NUMBER.fullmatch(y['text'])
            if typ=='heading' and level==2:
                if pending or not m or not n or int(m[1])!=group+1 or n[1]!=m[1] or y['type']!='heading' or closed!=group:raise ValueError('Unexpected Sattanipāta vagga')
                group+=1
                chapters.append(dict(id=f'jat7-vagga-{group:02d}',number=group,pali=title(m[2]),sinhala=title(n[2]),english=roman(title(m[2]))))
            elif typ=='gatha' and m:
                if not group or closed==group or int(m[1])!=next_number or not n or n[1]!=m[1] or y['type']!='paragraph':raise ValueError(f'Unaligned Sattanipāta stanza {p}-{i}')
                pending.append(dict(pali=x['text'],sinhala=y['text'],bjt_anchor=native_anchor('kn-jat-5',(p,i)),source_page=p,source_entry=i,printed_page=page['pageNum'],native_verse_number=next_number))
                next_number+=1
            elif typ=='heading' and level==1:
                story+=1
                if len(pending)!={5:10,10:8,13:8,15:9,20:12}.get(story,7) or not m or not n or m[1]!=n[1] or int(m[1])!=(story if story<=10 else story-10) or y['type']!='heading' or group!=(1 if story<=10 else 2):raise ValueError(f'Sattanipāta trailing heading mismatch {p}-{i}')
                ref=f'jat7.{story}';cid=chapters[-1]['id'];first=pending[0];rid=f"{ref}#s{first['native_verse_number']:02d}"
                suttas.append(dict(id=ref,chapter_id=cid,pali=title(m[2]),sinhala=title(n[2]),english=roman(title(m[2])),heading_anchor=native_anchor('kn-jat-5',(p,i)),anchor_origin='bjt_heading_fallback',segment_count=len(pending),first_segment_ref=rid,bjt_anchor=first['bjt_anchor']))
                for row in pending:segments.append(dict(id=f"{ref}#s{row['native_verse_number']:02d}",sutta_id=ref,chapter_id=cid,type='gatha',anchor_origin='native_bjt_paired_row',**row))
                pending=[]
            elif typ=='centered' and level==1 and group and closed<group:
                if pending or story!=(10 if group==1 else 21) or y['type']!='centered':raise ValueError('Sattanipāta closing mismatch')
                closed+=1
            elif typ=='gatha':
                if pending or closed!=group or (p,i) not in {(37,5),(47,5),(47,8)} or y['type']!='paragraph':raise ValueError('Unexpected unnumbered Sattanipāta row')
                summaries+=1
    if pending or group!=2 or closed!=2 or story!=21 or next_number!=1147 or len(segments)!=159 or summaries!=3:raise ValueError('Incomplete Sattanipāta scope')
    return dict(chapters=chapters,suttas=suttas,segments=segments,gatha_rows=159,prose_rows=0,range_receipts=0,editorial_labels_excluded=0,recitation_markers_excluded=3)

def build_jataka_attha(raw,_crosswalk=None):
    """Aṭṭhakanipāta: 95 native numbered pairs, ten trailing stories, one trailing vagga."""
    book=json.loads(raw);pages=book['pages']
    if book.get('filename')!='kn-jat-5' or len(pages)!=91 or pages[48]['pali']['entries'][0]['text']!='8. අට්ඨකනිපාතො' or pages[59]['pali']['entries'][0]['text']!='9. නවකනිපාතො':
        raise ValueError('Unexpected BJT Aṭṭhakanipāta boundaries')
    cid='jat8-vagga-01'
    chapters=[dict(id=cid,number=1,pali='කච්චානිවග්ගො',sinhala='කච්චානිවර්‍ගය',english='Kaccānivagga')]
    suttas=[];segments=[];pending=[];story=0;next_number=1147;closed=False;summaries=0
    for p in range(48,59):
        page=pages[p];a,b=(page[l]['entries'] for l in ('pali','sinh'))
        if len(a)!=len(b):raise ValueError('Unpaired Aṭṭhakanipāta lanes')
        for i,(x,y) in enumerate(zip(a,b)):
            typ,level=x['type'],x.get('level')
            m,n=NUMBER.fullmatch(x['text']),NUMBER.fullmatch(y['text'])
            if (p,i)==(48,0):continue
            if typ=='gatha' and m:
                if closed or int(m[1])!=next_number or not n or n[1]!=m[1] or y['type']!='paragraph':raise ValueError(f'Unaligned Aṭṭhakanipāta stanza {p}-{i}')
                pending.append(dict(pali=x['text'],sinhala=y['text'],bjt_anchor=native_anchor('kn-jat-5',(p,i)),source_page=p,source_entry=i,printed_page=page['pageNum'],native_verse_number=next_number))
                next_number+=1
            elif typ=='heading' and level==1:
                story+=1
                if closed or story>10 or len(pending)!=[9,8,9,9,9,15,9,8,11,8][story-1] or not m or not n or m[1]!=n[1] or int(m[1])!=story or y['type']!='heading':raise ValueError(f'Aṭṭhakanipāta trailing heading mismatch {p}-{i}')
                ref=f'jat8.{story}';first=pending[0];rid=f"{ref}#s{first['native_verse_number']:02d}"
                suttas.append(dict(id=ref,chapter_id=cid,pali=title(m[2]),sinhala=title(n[2]),english=roman(title(m[2])),heading_anchor=native_anchor('kn-jat-5',(p,i)),anchor_origin='bjt_heading_fallback',segment_count=len(pending),first_segment_ref=rid,bjt_anchor=first['bjt_anchor']))
                for row in pending:segments.append(dict(id=f"{ref}#s{row['native_verse_number']:02d}",sutta_id=ref,chapter_id=cid,type='gatha',anchor_origin='native_bjt_paired_row',**row))
                pending=[]
            elif (p,i)==(58,5):
                if pending or story!=10 or typ!='centered' or y['type']!='centered' or x['text']!='කච්චානිවග්ගො පඨමො.' or y['text']!='පළමුවන කච්චානිවර්‍ග යි.':raise ValueError('Aṭṭhakanipāta closing mismatch')
                closed=True
            elif (p,i)==(58,7):
                if not closed or typ!='gatha' or y['type']!='paragraph':raise ValueError('Unexpected Aṭṭhakanipāta summary')
                summaries+=1
            elif (p,i)==(58,6) and typ==y['type']=='unindented':pass
            elif (p,i)==(58,8) and typ==y['type']=='centered' and x['text']=='අට්ඨකනිපාතං නිට්ඨිතං.':pass
            else:raise ValueError(f'Unexpected Aṭṭhakanipāta row {p}-{i}')
    if pending or not closed or story!=10 or next_number!=1242 or len(segments)!=95 or summaries!=1:raise ValueError('Incomplete Aṭṭhakanipāta scope')
    return dict(chapters=chapters,suttas=suttas,segments=segments,gatha_rows=95,prose_rows=0,range_receipts=0,editorial_labels_excluded=0,recitation_markers_excluded=1)

def build_jataka_nava(raw,_crosswalk=None):
    """Navakanipāta: 113 native numbered pairs, twelve trailing stories, one trailing vagga."""
    book=json.loads(raw);pages=book['pages']
    if book.get('filename')!='kn-jat-5' or len(pages)!=91 or pages[59]['pali']['entries'][0]['text']!='9. නවකනිපාතො' or pages[71]['pali']['entries'][0]['text']!='10. දසකනිපාතො':
        raise ValueError('Unexpected BJT Navakanipāta boundaries')
    cid='jat9-vagga-01'
    chapters=[dict(id=cid,number=1,pali='ගිජ්ඣවග්ගො',sinhala='ගිජ්ඣ වර්‍ගය',english='Gijjhavagga')]
    suttas=[];segments=[];pending=[];story=0;next_number=1242;closed=False;summaries=0
    for p in range(59,71):
        page=pages[p];a,b=(page[l]['entries'] for l in ('pali','sinh'))
        if len(a)!=len(b):raise ValueError('Unpaired Navakanipāta lanes')
        for i,(x,y) in enumerate(zip(a,b)):
            typ,level=x['type'],x.get('level')
            m,n=NUMBER.fullmatch(x['text']),NUMBER.fullmatch(y['text'])
            if (p,i)==(59,0):continue
            if typ=='gatha' and m:
                if closed or int(m[1])!=next_number or not n or n[1]!=m[1] or y['type']!='paragraph':raise ValueError(f'Unaligned Navakanipāta stanza {p}-{i}')
                pending.append(dict(pali=x['text'],sinhala=y['text'],bjt_anchor=native_anchor('kn-jat-5',(p,i)),source_page=p,source_entry=i,printed_page=page['pageNum'],native_verse_number=next_number))
                next_number+=1
            elif typ=='heading' and level==1:
                story+=1
                if closed or story>12 or len(pending)!=[9,10,10,10,9,11,9,9,9,9,9,9][story-1] or not m or not n or m[1]!=n[1] or int(m[1])!=story or y['type']!='heading':raise ValueError(f'Navakanipāta trailing heading mismatch {p}-{i}')
                ref=f'jat9.{story}';first=pending[0];rid=f"{ref}#s{first['native_verse_number']:02d}"
                suttas.append(dict(id=ref,chapter_id=cid,pali=title(m[2]),sinhala=title(n[2]),english=roman(title(m[2])),heading_anchor=native_anchor('kn-jat-5',(p,i)),anchor_origin='bjt_heading_fallback',segment_count=len(pending),first_segment_ref=rid,bjt_anchor=first['bjt_anchor']))
                for row in pending:segments.append(dict(id=f"{ref}#s{row['native_verse_number']:02d}",sutta_id=ref,chapter_id=cid,type='gatha',anchor_origin='native_bjt_paired_row',**row))
                pending=[]
            elif (p,i)==(70,8):
                if pending or story!=12 or typ!='centered' or y['type']!='centered' or x['text']!='ගිජ්ඣවග්ගො පඨමො.' or y['text']!='පළමුවන ගිජ්ඣ වර්‍ග යි.':raise ValueError('Navakanipāta closing mismatch')
                closed=True
            elif (p,i)==(70,10):
                if not closed or typ!='gatha' or y['type']!='paragraph':raise ValueError('Unexpected Navakanipāta summary')
                summaries+=1
            elif (p,i)==(70,9) and typ==y['type']=='unindented':pass
            elif (p,i)==(70,11) and typ==y['type']=='centered' and x['text']=='නවකනිපාතං නිට්ඨිතං.':pass
            else:raise ValueError(f'Unexpected Navakanipāta row {p}-{i}')
    if pending or not closed or story!=12 or next_number!=1355 or len(segments)!=113 or summaries!=1:raise ValueError('Incomplete Navakanipāta scope')
    return dict(chapters=chapters,suttas=suttas,segments=segments,gatha_rows=113,prose_rows=0,range_receipts=0,editorial_labels_excluded=0,recitation_markers_excluded=1)

def build_jataka_dasa(raw,_crosswalk=None):
    """Dasakanipāta: 177 native numbered pairs, sixteen trailing stories, native nipāta heading."""
    book=json.loads(raw);pages=book['pages']
    if book.get('filename')!='kn-jat-5' or len(pages)!=91 or pages[71]['pali']['entries'][0]['text']!='10. දසකනිපාතො' or pages[71]['sinh']['entries'][0]['text']!='10. දසක නිපාතය':
        raise ValueError('Unexpected BJT Dasakanipāta boundaries')
    cid='jat10-vagga-01'
    chapters=[dict(id=cid,number=1,pali='දසකනිපාතො',sinhala='දසක නිපාතය',english='Dasakanipāta')]
    suttas=[];segments=[];pending=[];story=0;next_number=1355;closed=False;summaries=0
    for p in range(71,91):
        page=pages[p];a,b=(page[l]['entries'] for l in ('pali','sinh'))
        if len(a)!=len(b):raise ValueError('Unpaired Dasakanipāta lanes')
        for i,(x,y) in enumerate(zip(a,b)):
            typ,level=x['type'],x.get('level')
            m,n=NUMBER.fullmatch(x['text']),NUMBER.fullmatch(y['text'])
            if (p,i)==(71,0):continue
            if typ=='gatha' and m:
                if closed or int(m[1])!=next_number or not n or n[1]!=m[1] or y['type']!='paragraph':raise ValueError(f'Unaligned Dasakanipāta stanza {p}-{i}')
                pending.append(dict(pali=x['text'],sinhala=y['text'],bjt_anchor=native_anchor('kn-jat-5',(p,i)),source_page=p,source_entry=i,printed_page=page['pageNum'],native_verse_number=next_number))
                next_number+=1
            elif typ=='heading' and level==1:
                story+=1
                if closed or story>16 or len(pending)!=[9, 13, 14, 10, 13, 10, 10, 10, 12, 11, 10, 10, 10, 10, 10, 15][story-1] or not m or not n or m[1]!=n[1] or int(m[1])!=story or y['type']!='heading':raise ValueError(f'Dasakanipāta trailing heading mismatch {p}-{i}')
                ref=f'jat10.{story}';first=pending[0];rid=f"{ref}#s{first['native_verse_number']:02d}"
                suttas.append(dict(id=ref,chapter_id=cid,pali=title(m[2]),sinhala=title(n[2]),english=roman(title(m[2])),heading_anchor=native_anchor('kn-jat-5',(p,i)),anchor_origin='bjt_heading_fallback',segment_count=len(pending),first_segment_ref=rid,bjt_anchor=first['bjt_anchor']))
                for row in pending:segments.append(dict(id=f"{ref}#s{row['native_verse_number']:02d}",sutta_id=ref,chapter_id=cid,type='gatha',anchor_origin='native_bjt_paired_row',**row))
                pending=[]
            elif (p,i)==(90,11):
                if pending or story!=16 or typ!='centered' or y['type']!='centered' or x['text']!='දසකනිපාතං නිට්ඨිතං.' or y['text']!='දසක නිපදාතය නිමි.':raise ValueError('Dasakanipāta closing mismatch')
                closed=True
            elif (p,i)==(90,13):
                if not closed or typ!='gatha' or y['type']!='paragraph':raise ValueError('Unexpected Dasakanipāta summary')
                summaries+=1
            elif (p,i)==(90,12) and typ==y['type']=='unindented':pass
            else:raise ValueError(f'Unexpected Dasakanipāta row {p}-{i}')
    if pending or not closed or story!=16 or next_number!=1532 or len(segments)!=177 or summaries!=1:raise ValueError('Incomplete Dasakanipāta scope')
    return dict(chapters=chapters,suttas=suttas,segments=segments,gatha_rows=177,prose_rows=0,range_receipts=0,editorial_labels_excluded=0,recitation_markers_excluded=1)

def build_jataka_ekadasa(raw,_crosswalk=None):
    """Ekādasakanipāta: 118 native numbered pairs, nine trailing stories, native nipāta heading."""
    book=json.loads(raw);pages=book['pages']
    if book.get('filename')!='kn-jat-11' or len(pages)!=74 or pages[0]['pali']['entries'][0]['text']!='11. එකාදසකනිපාතො' or pages[0]['sinh']['entries'][0]['text']!='11. ඒකාදසක නිපාතය' or pages[12]['pali']['entries'][0]['text']!='12. ද්වාදසකනිපාතො':
        raise ValueError('Unexpected BJT Ekādasakanipāta boundaries')
    cid='jat11-vagga-01'
    chapters=[dict(id=cid,number=1,pali='එකාදසකනිපාතො',sinhala='ඒකාදසක නිපාතය',english='Ekādasakanipāta')]
    suttas=[];segments=[];pending=[];story=0;next_number=1532;closed=False;summaries=0
    for p in range(12):
        page=pages[p];a,b=(page[l]['entries'] for l in ('pali','sinh'))
        if len(a)!=len(b):raise ValueError('Unpaired Ekādasakanipāta lanes')
        for i,(x,y) in enumerate(zip(a,b)):
            typ,level=x['type'],x.get('level')
            m,n=NUMBER.fullmatch(x['text']),NUMBER.fullmatch(y['text'])
            # Only these two pinned native Sinhala number delimiters differ. Never alter the receipt.
            if (p,i)==(8,3) and y['text'].startswith('1612 '):n=NUMBER.fullmatch('1612. '+y['text'][5:])
            if (p,i)==(10,5) and y['text'].startswith('1637.') and not y['text'].startswith('1637. '):n=NUMBER.fullmatch('1637. '+y['text'][5:])
            if (p,i)==(0,0):continue
            if typ=='gatha' and m:
                if closed or int(m[1])!=next_number or not n or n[1]!=m[1] or y['type']!='paragraph':raise ValueError(f'Unaligned Ekādasakanipāta stanza {p}-{i}')
                pending.append(dict(pali=x['text'],sinhala=y['text'],bjt_anchor=native_anchor('kn-jat-11',(p,i)),source_page=p,source_entry=i,printed_page=page['pageNum'],native_verse_number=next_number))
                next_number+=1
            elif typ=='heading' and level==1:
                story+=1
                if closed or story>9 or len(pending)!=[12, 13, 11, 22, 12, 11, 13, 11, 13][story-1] or not m or not n or m[1]!=n[1] or int(m[1])!=story or y['type']!='heading':raise ValueError(f'Ekādasakanipāta trailing heading mismatch {p}-{i}')
                ref=f'jat11.{story}';first=pending[0];rid=f"{ref}#s{first['native_verse_number']:02d}"
                suttas.append(dict(id=ref,chapter_id=cid,pali=title(m[2]),sinhala=title(n[2]),english=roman(title(m[2])),heading_anchor=native_anchor('kn-jat-11',(p,i)),anchor_origin='bjt_heading_fallback',segment_count=len(pending),first_segment_ref=rid,bjt_anchor=first['bjt_anchor']))
                for row in pending:segments.append(dict(id=f"{ref}#s{row['native_verse_number']:02d}",sutta_id=ref,chapter_id=cid,type='gatha',anchor_origin='native_bjt_paired_row',**row))
                pending=[]
            elif (p,i)==(11,6):
                if pending or story!=9 or typ!='centered' or y['type']!='centered' or x['text']!='එකාදසකනිපාතං නිට්ඨිතං.' or y['text']!='එකොළොස් වැනි නිපාතය නිමි.':raise ValueError('Ekādasakanipāta closing mismatch')
                closed=True
            elif (p,i)==(11,8):
                if not closed or typ!='gatha' or y['type']!='paragraph':raise ValueError('Unexpected Ekādasakanipāta summary')
                summaries+=1
            elif (p,i)==(11,7) and typ==y['type']=='unindented':pass
            else:raise ValueError(f'Unexpected Ekādasakanipāta row {p}-{i}')
    if pending or not closed or story!=9 or next_number!=1650 or len(segments)!=118 or summaries!=1:raise ValueError('Incomplete Ekādasakanipāta scope')
    return dict(chapters=chapters,suttas=suttas,segments=segments,gatha_rows=118,prose_rows=0,range_receipts=0,editorial_labels_excluded=0,recitation_markers_excluded=1)

def build_jataka_dvadasa(raw,_crosswalk=None):
    """Dvādasakanipāta: 132 native numbered pairs, ten trailing stories, native nipāta heading."""
    book=json.loads(raw);pages=book['pages']
    if book.get('filename')!='kn-jat-11' or len(pages)!=74 or pages[12]['pali']['entries'][0]['text']!='12. ද්වාදසකනිපාතො' or pages[12]['sinh']['entries'][0]['text']!='12. ද්වාදසක නිපාතය' or pages[27]['pali']['entries'][0]['text']!='13. තෙරසකනිපාතො' or pages[27]['sinh']['entries'][0]['text']!='13. තේරසක නිපාතය':
        raise ValueError('Unexpected BJT Dvādasakanipāta boundaries')
    cid='jat12-vagga-01'
    chapters=[dict(id=cid,number=1,pali='ද්වාදසකනිපාතො',sinhala='ද්වාදසක නිපාතය',english='Dvādasakanipāta')]
    suttas=[];segments=[];pending=[];story=0;next_number=1650;closed=False;summaries=0
    for p in range(12,27):
        page=pages[p];a,b=(page[l]['entries'] for l in ('pali','sinh'))
        if len(a)!=len(b):raise ValueError('Unpaired Dvādasakanipāta lanes')
        for i,(x,y) in enumerate(zip(a,b)):
            typ,level=x['type'],x.get('level')
            m,n=NUMBER.fullmatch(x['text']),NUMBER.fullmatch(y['text'])
            # Only this pinned native Sinhala number delimiter differs. Never alter the receipt.
            if (p,i)==(17,12) and y['text'].startswith('1703.') and not y['text'].startswith('1703. '):n=NUMBER.fullmatch('1703. '+y['text'][5:])
            if (p,i)==(12,0):continue
            if typ=='gatha' and m:
                if closed or int(m[1])!=next_number or not n or n[1]!=m[1] or y['type']!='paragraph':raise ValueError(f'Unaligned Dvādasakanipāta stanza {p}-{i}')
                pending.append(dict(pali=x['text'],sinhala=y['text'],bjt_anchor=native_anchor('kn-jat-11',(p,i)),source_page=p,source_entry=i,printed_page=page['pageNum'],native_verse_number=next_number))
                next_number+=1
            elif typ=='heading' and level==1:
                story+=1
                if closed or story>10 or len(pending)!=[12, 12, 12, 12, 12, 12, 21, 12, 15, 12][story-1] or not m or not n or m[1]!=n[1] or int(m[1])!=story or y['type']!='heading':raise ValueError(f'Dvādasakanipāta trailing heading mismatch {p}-{i}')
                ref=f'jat12.{story}';first=pending[0];rid=f"{ref}#s{first['native_verse_number']:02d}"
                suttas.append(dict(id=ref,chapter_id=cid,pali=title(m[2]),sinhala=title(n[2]),english=roman(title(m[2])),heading_anchor=native_anchor('kn-jat-11',(p,i)),anchor_origin='bjt_heading_fallback',segment_count=len(pending),first_segment_ref=rid,bjt_anchor=first['bjt_anchor']))
                for row in pending:segments.append(dict(id=f"{ref}#s{row['native_verse_number']:02d}",sutta_id=ref,chapter_id=cid,type='gatha',anchor_origin='native_bjt_paired_row',**row))
                pending=[]
            elif (p,i)==(26,3):
                if pending or story!=10 or typ!='centered' or y['type']!='centered' or x['text']!='ද්වාදසකනිපාතො නිට්ඨිතො' or y['text']!='දොළොස්වැනි නිපාතය නිමි.':raise ValueError('Dvādasakanipāta closing mismatch')
                closed=True
            elif (p,i)==(26,5):
                if not closed or typ!='gatha' or y['type']!='paragraph':raise ValueError('Unexpected Dvādasakanipāta summary')
                summaries+=1
            elif (p,i)==(26,4) and typ==y['type']=='unindented':pass
            else:raise ValueError(f'Unexpected Dvādasakanipāta row {p}-{i}')
    if pending or not closed or story!=10 or next_number!=1782 or len(segments)!=132 or summaries!=1:raise ValueError('Incomplete Dvādasakanipāta scope')
    return dict(chapters=chapters,suttas=suttas,segments=segments,gatha_rows=132,prose_rows=0,range_receipts=0,editorial_labels_excluded=0,recitation_markers_excluded=1)

def build_jataka_terasa(raw,_crosswalk=None):
    """Terasakanipāta: 151 native numbered pairs, ten trailing stories, native nipāta heading."""
    book=json.loads(raw);pages=book['pages']
    if book.get('filename')!='kn-jat-11' or len(pages)!=74 or pages[27]['pali']['entries'][0]['text']!='13. තෙරසකනිපාතො' or pages[27]['sinh']['entries'][0]['text']!='13. තේරසක නිපාතය' or pages[44]['pali']['entries'][0]['text']!='14. පකිණ්ණකනිපාතො' or pages[44]['sinh']['entries'][0]['text']!='14. පකිණ්ණක නිපාතය':
        raise ValueError('Unexpected BJT Terasakanipāta boundaries')
    cid='jat13-vagga-01'
    chapters=[dict(id=cid,number=1,pali='තෙරසකනිපාතො',sinhala='තේරසක නිපාතය',english='Terasakanipāta')]
    suttas=[];segments=[];pending=[];story=0;next_number=1782;closed=False;summaries=0
    for p in range(27,44):
        page=pages[p];a,b=(page[l]['entries'] for l in ('pali','sinh'))
        if len(a)!=len(b):raise ValueError('Unpaired Terasakanipāta lanes')
        for i,(x,y) in enumerate(zip(a,b)):
            typ,level=x['type'],x.get('level')
            m,n=NUMBER.fullmatch(x['text']),NUMBER.fullmatch(y['text'])
            if (p,i)==(27,0):continue
            if typ=='gatha' and m:
                if closed or int(m[1])!=next_number or not n or n[1]!=m[1] or y['type']!='paragraph':raise ValueError(f'Unaligned Terasakanipāta stanza {p}-{i}')
                pending.append(dict(pali=x['text'],sinhala=y['text'],bjt_anchor=native_anchor('kn-jat-11',(p,i)),source_page=p,source_entry=i,printed_page=page['pageNum'],native_verse_number=next_number))
                next_number+=1
            elif typ=='heading' and level==1:
                story+=1
                if closed or story>10 or len(pending)!=[13, 13, 13, 14, 13, 16, 21, 13, 17, 18][story-1] or not m or not n or m[1]!=n[1] or int(m[1])!=story or y['type']!='heading':raise ValueError(f'Terasakanipāta trailing heading mismatch {p}-{i}')
                ref=f'jat13.{story}';first=pending[0];rid=f"{ref}#s{first['native_verse_number']:02d}"
                suttas.append(dict(id=ref,chapter_id=cid,pali=title(m[2]),sinhala=title(n[2]),english=roman(title(m[2])),heading_anchor=native_anchor('kn-jat-11',(p,i)),anchor_origin='bjt_heading_fallback',segment_count=len(pending),first_segment_ref=rid,bjt_anchor=first['bjt_anchor']))
                for row in pending:segments.append(dict(id=f"{ref}#s{row['native_verse_number']:02d}",sutta_id=ref,chapter_id=cid,type='gatha',anchor_origin='native_bjt_paired_row',**row))
                pending=[]
            elif (p,i)==(43,7):
                if pending or story!=10 or typ!='centered' or y['type']!='centered' or x['text']!='තෙරසකනිපාතං නිට්ඨිතං.' or y['text']!='තේරසක නිපාතය නිමියේ ය.':raise ValueError('Terasakanipāta closing mismatch')
                closed=True
            elif (p,i)==(43,9):
                if not closed or typ!='gatha' or y['type']!='paragraph':raise ValueError('Unexpected Terasakanipāta summary')
                summaries+=1
            elif (p,i)==(43,8) and typ==y['type']=='unindented':pass
            else:raise ValueError(f'Unexpected Terasakanipāta row {p}-{i}')
    if pending or not closed or story!=10 or next_number!=1933 or len(segments)!=151 or summaries!=1:raise ValueError('Incomplete Terasakanipāta scope')
    return dict(chapters=chapters,suttas=suttas,segments=segments,gatha_rows=151,prose_rows=0,range_receipts=0,editorial_labels_excluded=0,recitation_markers_excluded=1)

def build_jataka_pakinnaka(raw,_crosswalk=None):
    """Pakiṇṇakanipāta: 286 native stanzas, 285 receipts, thirteen trailing stories, native nipāta heading."""
    book=json.loads(raw);pages=book['pages']
    from source_ranges import build_multirow_receipt
    if book.get('filename')!='kn-jat-11' or len(pages)!=74 or pages[44]['pali']['entries'][0]['text']!='14. පකිණ්ණකනිපාතො' or pages[44]['sinh']['entries'][0]['text']!='14. පකිණ්ණක නිපාතය':
        raise ValueError('Unexpected BJT Pakiṇṇakanipāta boundaries')
    cid='jat14-vagga-01'
    chapters=[dict(id=cid,number=1,pali='පකිණ්ණකනිපාතො',sinhala='පකිණ්ණක නිපාතය',english='Pakiṇṇakanipāta')]
    suttas=[];segments=[];pending=[];story=0;next_number=1933;closed=False;summaries=0
    for p in range(44,74):
        page=pages[p];a,b=(page[l]['entries'] for l in ('pali','sinh'))
        if len(a)!=len(b):raise ValueError('Unpaired Pakiṇṇakanipāta lanes')
        for i,(x,y) in enumerate(zip(a,b)):
            typ,level=x['type'],x.get('level')
            m,n=NUMBER.fullmatch(x['text']),NUMBER.fullmatch(y['text'])
            if (p,i)==(44,0):continue
            if typ=='gatha' and m:
                v=int(m[1])
                if (p,i)==(68,1):
                    if v!=2156 or next_number!=2157 or y['type']!='paragraph' or y['text']!='':raise ValueError('Unexpected Pakiṇṇaka range continuation')
                    continue
                if closed or v!=next_number or y['type']!='paragraph':raise ValueError(f'Unaligned Pakiṇṇakanipāta stanza {p}-{i}')
                fields=dict(source_page=p,source_entry=i,printed_page=page['pageNum'],native_verse_number=v)
                if (p,i)==(68,0):
                    if v!=2155 or not y['text'].startswith('2155-2156. ') or a[i+1]['type']!='gatha' or not a[i+1]['text'].startswith('2156. ') or b[i+1]['text']!='':raise ValueError('Unexpected Pakiṇṇaka range')
                    coord=lambda j:dict(page_idx=p,entry_idx=j)
                    fields.update(build_multirow_receipt(book,dict(pali=[coord(i),coord(i+1)],sinhala=[coord(i)])),native_verse_end=2156)
                    next_number+=2
                else:
                    if (p,i)==(61,0) and y['text'].startswith('2082 '):n=NUMBER.fullmatch('2082. '+y['text'][5:])
                    if not n or n[1]!=m[1]:raise ValueError(f'Wrong Pakiṇṇaka translation {p}-{i}')
                    fields.update(pali=x['text'],sinhala=y['text'],bjt_anchor=native_anchor('kn-jat-11',(p,i)));next_number+=1
                pending.append(fields)
            elif typ=='heading' and level==1:
                story+=1
                if closed or story>13 or sum(r.get('native_verse_end',r['native_verse_number'])-r['native_verse_number']+1 for r in pending)!=[17,26,18,16,24,25,16,17,20,23,20,44,20][story-1] or not m or not n or m[1]!=n[1] or int(m[1])!=story or y['type']!='heading':raise ValueError(f'Pakiṇṇakanipāta trailing heading mismatch {p}-{i}')
                ref=f'jat14.{story}';first=pending[0];rid=f"{ref}#s{first['native_verse_number']:02d}"
                suttas.append(dict(id=ref,chapter_id=cid,pali=title(m[2]),sinhala=title(n[2]),english=roman(title(m[2])),heading_anchor=native_anchor('kn-jat-11',(p,i)),anchor_origin='bjt_heading_fallback',segment_count=len(pending),first_segment_ref=rid,bjt_anchor=first['bjt_anchor']))
                for row in pending:segments.append(dict(id=f"{ref}#s{row['native_verse_number']:02d}",sutta_id=ref,chapter_id=cid,type='gatha',anchor_origin='native_bjt_paired_row',**row))
                pending=[]
            elif (p,i)==(73,10):
                if pending or story!=13 or typ!='centered' or y['type']!='centered' or x['text']!='පකිණ්ණකනිපාතං නිට්ඨිතං' or y['text']!='පකිණ්ණක නිපාතය නිමි.':raise ValueError('Pakiṇṇakanipāta closing mismatch')
                closed=True
            elif (p,i)==(73,12):
                if not closed or typ!='gatha' or y['type']!='paragraph' or m or n:raise ValueError('Unexpected Pakiṇṇakanipāta summary')
                summaries+=1
            elif (p,i)==(73,11) and typ==y['type']=='unindented':pass
            else:raise ValueError(f'Unexpected Pakiṇṇakanipāta row {p}-{i}')
    if pending or not closed or story!=13 or next_number!=2219 or len(segments)!=285 or summaries!=1:raise ValueError('Incomplete Pakiṇṇakanipāta scope')
    return dict(chapters=chapters,suttas=suttas,segments=segments,gatha_rows=286,prose_rows=0,range_receipts=1,editorial_labels_excluded=0,recitation_markers_excluded=1)


def build_jataka_visati(raw,_crosswalk=None):
    """Vīsatinipāta: volume II opening, 14 opening headings, 385 numbered stanzas."""
    from source_ranges import build_multirow_receipt
    book=json.loads(raw);pages=book['pages'];file='kn-jat-15'
    if book.get('filename')!=file or len(pages)!=108 or pages[0]['pali']['entries'][4]['text']!='15. වීසතිනිපාතො' or pages[0]['sinh']['entries'][4]['text']!='15. වීසති නිපාතය' or pages[43]['pali']['entries'][0]['text']!='16. තිංසතිනිපාතො' or pages[43]['sinh']['entries'][0]['text']!='16. තිංසති නිපාතය':raise ValueError('Unexpected Vīsatinipāta boundaries')
    counts=[23,28,32,21,29,26,27,25,29,44,30,22,25,24]
    ends=[(3,1),(6,3),(9,3),(12,3),(15,2),(17,7),(20,3),(23,3),(26,6),(31,6),(34,4),(36,8),(39,8),(42,8)]
    cid='jat15-vagga-01';chapters=[dict(id=cid,number=1,pali='වීසතිනිපාතො',sinhala='වීසති නිපාතය',english='Vīsatinipāta')]
    suttas=[];segments=[];pending=[];heading=None;story=0;next_number=2328;closed=False;summaries=0
    for p in range(43):
        page=pages[p];a,b=(page[l]['entries'] for l in ('pali','sinh'))
        if len(a)!=len(b):raise ValueError('Unpaired Vīsatinipāta lanes')
        for i,(x,y) in enumerate(zip(a,b)):
            typ,level=x['type'],x.get('level');m,n=NUMBER.fullmatch(x['text']),NUMBER.fullmatch(y['text'])
            if p==0 and i<5:
                if i<4 and not typ==y['type']=='centered':raise ValueError('Unexpected volume opening')
                continue
            if typ=='heading' and level==1:
                story+=1
                if closed or pending or heading or story>14 or not m or not n or m[1]!=n[1] or int(m[1])!=story or y['type']!='heading':raise ValueError('Vīsatinipāta opening heading mismatch')
                heading=(p,i,title(m[2]),title(n[2]))
            elif typ=='gatha' and m:
                v=int(m[1])
                if (p,i)==(27,9):
                    if v!=2579 or next_number!=2580 or y['type']!='paragraph' or y['text']!='':raise ValueError('Unexpected range continuation')
                    continue
                if closed or not heading or v!=next_number or y['type']!='paragraph':raise ValueError(f'Unaligned Vīsatinipāta stanza {p}-{i}')
                fields=dict(source_page=p,source_entry=i,printed_page=page['pageNum'],native_verse_number=v)
                if (p,i)==(27,8):
                    if v!=2578 or not y['text'].startswith('2578-2579. ') or a[i+1]['type']!='gatha' or not a[i+1]['text'].startswith('2579. ') or b[i+1]['text']!='':raise ValueError('Unexpected Vīsatinipāta range')
                    coord=lambda j:dict(page_idx=p,entry_idx=j)
                    fields.update(build_multirow_receipt(book,dict(pali=[coord(i),coord(i+1)],sinhala=[coord(i)])),native_verse_end=2579);next_number+=2
                else:
                    if not n or n[1]!=m[1]:raise ValueError('Wrong Vīsatinipāta translation')
                    fields.update(pali=x['text'],sinhala=y['text'],bjt_anchor=native_anchor(file,(p,i)));next_number+=1
                pending.append(fields)
            elif (p,i) in ends:
                if not heading or story!=ends.index((p,i))+1 or typ!=y['type'] or typ!='centered' or level!=1 or sum(r.get('native_verse_end',r['native_verse_number'])-r['native_verse_number']+1 for r in pending)!=counts[story-1]:raise ValueError('Vīsatinipāta closure mismatch')
                hp,hi,pa,si=heading;ref=f'jat15.{story}';first=pending[0];rid=f"{ref}#s{first['native_verse_number']:02d}"
                suttas.append(dict(id=ref,chapter_id=cid,pali=pa,sinhala=si,english=roman(pa),heading_anchor=native_anchor(file,(hp,hi)),anchor_origin='bjt_heading_fallback',segment_count=len(pending),first_segment_ref=rid,bjt_anchor=first['bjt_anchor']))
                for row in pending:segments.append(dict(id=f"{ref}#s{row['native_verse_number']:02d}",sutta_id=ref,chapter_id=cid,type='gatha',anchor_origin='native_bjt_paired_row',**row))
                pending=[];heading=None
            elif (p,i)==(42,9):
                if heading or pending or story!=14 or typ!=y['type'] or typ!='centered' or x['text']!='වීසතිනිපාතො නිට්ඨිතො.' or y['text']!='විසිවැනි නිපාතය නිමියේ ය.':raise ValueError('Vīsatinipāta closing mismatch')
                closed=True
            elif (p,i)==(42,10) and typ==y['type']=='unindented' and closed:pass
            elif (p,i)==(42,11) and closed and typ=='gatha' and y['type']=='paragraph' and not m and not n:summaries+=1
            else:raise ValueError(f'Unexpected Vīsatinipāta row {p}-{i}')
    if heading or pending or not closed or story!=14 or next_number!=2713 or len(segments)!=384 or summaries!=1:raise ValueError('Incomplete Vīsatinipāta scope')
    return dict(chapters=chapters,suttas=suttas,segments=segments,gatha_rows=385,prose_rows=0,range_receipts=1,editorial_labels_excluded=4,recitation_markers_excluded=1)


def build_jataka_timsati(raw,_crosswalk=None):
    """Tiṃsatinipāta: volume II pages 43–81, ten opening headings, 368 numbered stanzas."""
    from source_ranges import build_multirow_receipt
    book=json.loads(raw);pages=book['pages'];file='kn-jat-15'
    if book.get('filename')!=file or len(pages)!=108 or pages[43]['pali']['entries'][0]['text']!='16. තිංසතිනිපාතො' or pages[43]['sinh']['entries'][0]['text']!='16. තිංසති නිපාතය' or pages[82]['pali']['entries'][0]['text']!='17. චත්තාළීසනිපාතො' or pages[82]['sinh']['entries'][0]['text']!='17. චත්තාළීස නිපාතය':raise ValueError('Unexpected Tiṃsatinipāta boundaries')
    counts=[32,31,33,41,40,45,34,39,35,38]
    ends=[(45,9),(49,6),(53,8),(58,6),(62,7),(66,7),(69,8),(73,9),(77,6),(81,7)]
    cid='jat16-vagga-01';chapters=[dict(id=cid,number=1,pali='තිංසතිනිපාතො',sinhala='තිංසති නිපාතය',english='Tiṃsatinipāta')]
    suttas=[];segments=[];pending=[];heading=None;story=0;next_number=2713;closed=False;summaries=0
    for p in range(43,82):
        page=pages[p];a,b=(page[l]['entries'] for l in ('pali','sinh'))
        if len(a)!=len(b):raise ValueError('Unpaired Tiṃsatinipāta lanes')
        for i,(x,y) in enumerate(zip(a,b)):
            typ,level=x['type'],x.get('level');m,n=NUMBER.fullmatch(x['text']),NUMBER.fullmatch(y['text'])
            if (p,i)==(43,0):continue
            if typ=='heading' and level==1:
                story+=1
                if closed or pending or heading or story>10 or not m or not n or m[1]!=n[1] or int(m[1])!=story or y['type']!='heading':raise ValueError('Tiṃsatinipāta opening heading mismatch')
                heading=(p,i,title(m[2]),title(n[2]))
            elif typ=='gatha' and m:
                v=int(m[1])
                if closed or not heading or v!=next_number or y['type']!='paragraph':raise ValueError(f'Unaligned Tiṃsatinipāta stanza {p}-{i}')
                fields=dict(source_page=p,source_entry=i,printed_page=page['pageNum'],native_verse_number=v)
                if not n or n[1]!=m[1]:raise ValueError("Wrong Tiṃsatinipāta translation")
                fields.update(pali=x["text"],sinhala=y["text"],bjt_anchor=native_anchor(file,(p,i)));next_number+=1
                pending.append(fields)
            elif (p,i) in ends:
                if not heading or story!=ends.index((p,i))+1 or typ!=y['type'] or typ!='centered' or level!=1 or sum(r.get('native_verse_end',r['native_verse_number'])-r['native_verse_number']+1 for r in pending)!=counts[story-1]:raise ValueError('Tiṃsatinipāta closure mismatch')
                hp,hi,pa,si=heading;ref=f'jat16.{story}';first=pending[0];rid=f"{ref}#s{first['native_verse_number']:02d}"
                suttas.append(dict(id=ref,chapter_id=cid,pali=pa,sinhala=si,english=roman(pa),heading_anchor=native_anchor(file,(hp,hi)),anchor_origin='bjt_heading_fallback',segment_count=len(pending),first_segment_ref=rid,bjt_anchor=first['bjt_anchor']))
                for row in pending:segments.append(dict(id=f"{ref}#s{row['native_verse_number']:02d}",sutta_id=ref,chapter_id=cid,type='gatha',anchor_origin='native_bjt_paired_row',**row))
                pending=[];heading=None
            elif (p,i)==(81,8):
                if heading or pending or story!=10 or typ!=y['type'] or typ!='centered' or x['text']!='තිංසති නිපාතො නිට්ඨිතො.' or y['text']!='තිංසති නිපාතය නිමි.':raise ValueError('Tiṃsatinipāta closing mismatch')
                closed=True
            elif (p,i)==(81,9) and typ==y['type']=='unindented' and closed:pass
            elif (p,i)==(81,10) and closed and typ=='gatha' and y['type']=='paragraph' and not m and not n:summaries+=1
            else:raise ValueError(f'Unexpected Tiṃsatinipāta row {p}-{i}')
    if heading or pending or not closed or story!=10 or next_number!=3081 or len(segments)!=368 or summaries!=1:raise ValueError('Incomplete Tiṃsatinipāta scope')
    return dict(chapters=chapters,suttas=suttas,segments=segments,gatha_rows=368,prose_rows=0,range_receipts=0,editorial_labels_excluded=0,recitation_markers_excluded=1)


def build_jataka_cattalisa(raw,_crosswalk=None):
    """Cattāḷīsanipāta: volume II pages 82–107, five opening headings, 245 numbered stanzas."""
    book=json.loads(raw);pages=book['pages'];file='kn-jat-15'
    if book.get('filename')!=file or len(pages)!=108 or pages[82]['pali']['entries'][0]['text']!='17. චත්තාළීසනිපාතො' or pages[82]['sinh']['entries'][0]['text']!='17. චත්තාළීස නිපාතය' or pages[107]['pali']['entries'][9]['text']!='චත්තාළීසනිපාතො නිට්ඨිතො.' or pages[107]['sinh']['entries'][9]['text']!='චත්තාළීස නිපාතය නිමියේ යි.':raise ValueError('Unexpected Cattāḷīsanipāta boundaries')
    counts=[49,45,48,52,51]
    ends=[(86,4),(91,9),(95,12),(102,1),(107,8)]
    closures=[('තෙසකුණජාතකං.', 'තෙසකුණ ජාතක යි.'), ('සරභඞ්ගජාතකං.', 'සරභඞ්ග ජාතකය'), ('අලම්බුසාජාතකං.', 'අලම්බුසා ජාතක යි.'), ('සඞ්ඛපාල ජාතකං.', 'සංඛපාල ජාතක යි.'), ('චුල්ලසුතසොමජාතකං.', 'චුල්ලසුතසෝම ජාතක යි.')]
    cid='jat17-vagga-01';chapters=[dict(id=cid,number=1,pali='චත්තාළීසනිපාතො',sinhala='චත්තාළීස නිපාතය',english='Cattāḷīsanipāta')]
    suttas=[];segments=[];pending=[];heading=None;story=0;next_number=3081;closed=False;summaries=0
    for p in range(82,108):
        page=pages[p];a,b=(page[l]['entries'] for l in ('pali','sinh'))
        if len(a)!=len(b):raise ValueError('Unpaired Cattāḷīsanipāta lanes')
        for i,(x,y) in enumerate(zip(a,b)):
            typ,level=x['type'],x.get('level');m,n=NUMBER.fullmatch(x['text']),NUMBER.fullmatch(y['text'])
            if (p,i)==(82,0):
                if x['type']!=y['type'] or x['type']!='heading' or x.get('level')!=3 or y.get('level')!=3:raise ValueError('Cattāḷīsanipāta heading type mismatch')
                continue
            if typ=='heading' and level==1:
                story+=1
                if closed or pending or heading or story>5 or not m or not n or m[1]!=n[1] or int(m[1])!=story or y['type']!='heading':raise ValueError('Cattāḷīsanipāta opening heading mismatch')
                heading=(p,i,title(m[2]),title(n[2]))
            elif typ=='gatha' and m:
                v=int(m[1])
                if closed or not heading or v!=next_number or y['type']!='paragraph':raise ValueError(f'Unaligned Cattāḷīsanipāta stanza {p}-{i}')
                fields=dict(source_page=p,source_entry=i,printed_page=page['pageNum'],native_verse_number=v)
                if not n or n[1]!=m[1]:raise ValueError("Wrong Cattāḷīsanipāta translation")
                fields.update(pali=x["text"],sinhala=y["text"],bjt_anchor=native_anchor(file,(p,i)));next_number+=1
                pending.append(fields)
            elif (p,i) in ends:
                if not heading or story!=ends.index((p,i))+1 or typ!=y['type'] or typ!='centered' or level!=1 or (x['text'],y['text'])!=closures[story-1] or sum(r.get('native_verse_end',r['native_verse_number'])-r['native_verse_number']+1 for r in pending)!=counts[story-1]:raise ValueError('Cattāḷīsanipāta closure mismatch')
                hp,hi,pa,si=heading;ref=f'jat17.{story}';first=pending[0];rid=f"{ref}#s{first['native_verse_number']:02d}"
                suttas.append(dict(id=ref,chapter_id=cid,pali=pa,sinhala=si,english=roman(pa),heading_anchor=native_anchor(file,(hp,hi)),anchor_origin='bjt_heading_fallback',segment_count=len(pending),first_segment_ref=rid,bjt_anchor=first['bjt_anchor']))
                for row in pending:segments.append(dict(id=f"{ref}#s{row['native_verse_number']:02d}",sutta_id=ref,chapter_id=cid,type='gatha',anchor_origin='native_bjt_paired_row',**row))
                pending=[];heading=None
            elif (p,i)==(107,9):
                if heading or pending or story!=5 or typ!=y['type'] or typ!='centered' or x['text']!='චත්තාළීසනිපාතො නිට්ඨිතො.' or y['text']!='චත්තාළීස නිපාතය නිමියේ යි.':raise ValueError('Cattāḷīsanipāta closing mismatch')
                closed=True
            elif (p,i)==(107,10) and typ==y['type']=='unindented' and closed:pass
            elif (p,i)==(107,11) and closed and typ=='gatha' and y['type']=='paragraph' and not m and not n:summaries+=1
            else:raise ValueError(f'Unexpected Cattāḷīsanipāta row {p}-{i}')
    if heading or pending or not closed or story!=5 or next_number!=3326 or len(segments)!=245 or summaries!=1:raise ValueError('Incomplete Cattāḷīsanipāta scope')
    return dict(chapters=chapters,suttas=suttas,segments=segments,gatha_rows=245,prose_rows=0,range_receipts=0,editorial_labels_excluded=0,recitation_markers_excluded=1)


def build_jataka_pannasa(raw,_crosswalk=None):
    """Paññāsanipāta: volume III pages 0–20, three opening headings, 182 numbered stanzas."""
    book=json.loads(raw);pages=book['pages'];file='kn-jat-18'
    if book.get('filename')!=file or len(pages)!=112 or pages[0]['pali']['entries'][0]['text']!='18. පඤ්ඤාසනිපාතො' or pages[0]['sinh']['entries'][0]['text']!='18. පඤ්ඤාස නිපාතය' or pages[20]['pali']['entries'][7]['text']!='පඤ්ඤාසනිපාතො නිට්ඨිතො.' or pages[20]['sinh']['entries'][7]['text']!='පඤ්ඤාස නිපාතය නිමි.':raise ValueError('Unexpected Paññāsanipāta boundaries')
    counts=[56,67,59]
    ends=[(6,5),(14,3),(20,6)]
    closures=[('නලිනිකාජාතකං.', 'නලිනිකා ජාතක යි.'), ('උම්මාදන්තී ජාතකං.', 'උම්මාදන්තී ජාතක යි.'), ('මහාබොධිජාතකං', 'මහාබෝධි ජාතක යි.')]
    openings=[('1. නලිනිකාජාතකං.','1. නලිනිකා ජාතකය'),('2. උම්මාදන්තීජාතකං','2. උම්මාදන්තී ජාතකය'),('3. මහාබොධිජාතකං.','3. මහාබෝධි ජාතකය')]
    if pages[21]['pali']['entries'][0]['text']!='19. සට්ඨිනිපාතො' or pages[21]['sinh']['entries'][0]['text']!='19. සට්ඨි නිපාතය' or any(pages[21][lang]['entries'][0].get('type')!='heading' or pages[21][lang]['entries'][0].get('level')!=3 for lang in ('pali','sinh')):raise ValueError('Unexpected following Saṭṭhinipāta boundary')
    cid='jat18-vagga-01';chapters=[dict(id=cid,number=1,pali='පඤ්ඤාසනිපාතො',sinhala='පඤ්ඤාස නිපාතය',english='Paññāsanipāta')]
    suttas=[];segments=[];pending=[];heading=None;story=0;next_number=3326;closed=False;summaries=0
    for p in range(0,21):
        page=pages[p];a,b=(page[l]['entries'] for l in ('pali','sinh'))
        if len(a)!=len(b):raise ValueError('Unpaired Paññāsanipāta lanes')
        for i,(x,y) in enumerate(zip(a,b)):
            typ,level=x['type'],x.get('level');m,n=NUMBER.fullmatch(x['text']),NUMBER.fullmatch(y['text'])
            if (p,i)==(0,0):
                if x['type']!=y['type'] or x['type']!='heading' or x.get('level')!=3 or y.get('level')!=3:raise ValueError('Paññāsanipāta heading type mismatch')
                continue
            if typ=='heading' and level==1:
                story+=1
                if closed or pending or heading or story>3 or not m or not n or m[1]!=n[1] or int(m[1])!=story or y['type']!='heading' or y.get('level')!=1 or (x['text'],y['text'])!=openings[story-1]:raise ValueError('Paññāsanipāta opening heading mismatch')
                heading=(p,i,title(m[2]),title(n[2]))
            elif typ=='gatha' and m:
                v=int(m[1])
                if closed or not heading or v!=next_number or level!=1 or y['type']!='paragraph':raise ValueError(f'Unaligned Paññāsanipāta stanza {p}-{i}')
                fields=dict(source_page=p,source_entry=i,printed_page=page['pageNum'],native_verse_number=v)
                if not n or n[1]!=m[1]:raise ValueError("Wrong Paññāsanipāta translation")
                fields.update(pali=x["text"],sinhala=y["text"],bjt_anchor=native_anchor(file,(p,i)));next_number+=1
                pending.append(fields)
            elif (p,i) in ends:
                if not heading or story!=ends.index((p,i))+1 or typ!=y['type'] or typ!='centered' or level!=1 or y.get('level')!=1 or (x['text'],y['text'])!=closures[story-1] or sum(r.get('native_verse_end',r['native_verse_number'])-r['native_verse_number']+1 for r in pending)!=counts[story-1]:raise ValueError('Paññāsanipāta closure mismatch')
                hp,hi,pa,si=heading;ref=f'jat18.{story}';first=pending[0];rid=f"{ref}#s{first['native_verse_number']:02d}"
                suttas.append(dict(id=ref,chapter_id=cid,pali=pa,sinhala=si,english=roman(pa),heading_anchor=native_anchor(file,(hp,hi)),anchor_origin='bjt_heading_fallback',segment_count=len(pending),first_segment_ref=rid,bjt_anchor=first['bjt_anchor']))
                for row in pending:segments.append(dict(id=f"{ref}#s{row['native_verse_number']:02d}",sutta_id=ref,chapter_id=cid,type='gatha',anchor_origin='native_bjt_paired_row',**row))
                pending=[];heading=None
            elif (p,i)==(20,7):
                if heading or pending or story!=3 or typ!=y['type'] or typ!='centered' or level!=2 or y.get('level')!=2 or x['text']!='පඤ්ඤාසනිපාතො නිට්ඨිතො.' or y['text']!='පඤ්ඤාස නිපාතය නිමි.':raise ValueError('Paññāsanipāta closing mismatch')
                closed=True
            elif (p,i)==(20,8) and typ==y['type']=='unindented' and closed:pass
            elif (p,i)==(20,9) and closed and typ=='gatha' and y['type']=='paragraph' and not m and not n:summaries+=1
            else:raise ValueError(f'Unexpected Paññāsanipāta row {p}-{i}')
    if heading or pending or not closed or story!=3 or next_number!=3508 or len(segments)!=182 or summaries!=1:raise ValueError('Incomplete Paññāsanipāta scope')
    return dict(chapters=chapters,suttas=suttas,segments=segments,gatha_rows=182,prose_rows=0,range_receipts=0,editorial_labels_excluded=0,recitation_markers_excluded=1)


def build_jataka_satthi(raw,_crosswalk=None):
    """Saṭṭhinipāta: volume III pages 21–33, two opening headings, 133 numbered stanzas."""
    book=json.loads(raw);pages=book['pages'];file='kn-jat-18'
    if book.get('filename')!=file or len(pages)!=112 or pages[21]['pali']['entries'][0]['text']!='19. සට්ඨිනිපාතො' or pages[21]['sinh']['entries'][0]['text']!='19. සට්ඨි නිපාතය' or pages[33]['pali']['entries'][8]['text']!='සට්ඨිනිපාතං නිට්ඨිතං.' or pages[33]['sinh']['entries'][8]['text']!='සැට වැනි නිපාතය නිමි.':raise ValueError('Unexpected Saṭṭhinipāta boundaries')
    counts=[67,66]
    ends=[(27,3),(33,7)]
    closures=[('සොණකජාතකං.', 'සෝණක ජාතක යි.'), ('සඞ්කිච්ච ජාතකං.', 'සංකිච්ච ජාතක යි.')]
    openings=[('1. සොණකජාතකං','1. සෝණක ජාතකය'),('2. සඞ්කිච්චජාතකං','2. සඞ්කිච්ච ජාතකය')]
    if pages[34]['pali']['entries'][0]['text']!='20. සත්තතිනිපාතො' or pages[34]['sinh']['entries'][0]['text']!='20. සත්තති නිපාතය' or any(pages[34][lang]['entries'][0].get('type')!='heading' or pages[34][lang]['entries'][0].get('level')!=3 for lang in ('pali','sinh')):raise ValueError('Unexpected following Sattatinipāta boundary')
    cid='jat19-vagga-01';chapters=[dict(id=cid,number=1,pali='සට්ඨිනිපාතො',sinhala='සට්ඨි නිපාතය',english='Saṭṭhinipāta')]
    suttas=[];segments=[];pending=[];heading=None;story=0;next_number=3508;closed=False;summaries=0
    for p in range(21,34):
        page=pages[p];a,b=(page[l]['entries'] for l in ('pali','sinh'))
        if len(a)!=len(b):raise ValueError('Unpaired Saṭṭhinipāta lanes')
        for i,(x,y) in enumerate(zip(a,b)):
            typ,level=x['type'],x.get('level');m,n=NUMBER.fullmatch(x['text']),NUMBER.fullmatch(y['text'])
            if (p,i)==(21,0):
                if x['type']!=y['type'] or x['type']!='heading' or x.get('level')!=3 or y.get('level')!=3:raise ValueError('Saṭṭhinipāta heading type mismatch')
                continue
            if typ=='heading' and level==1:
                story+=1
                if closed or pending or heading or story>2 or not m or not n or m[1]!=n[1] or int(m[1])!=story or y['type']!='heading' or y.get('level')!=1 or (x['text'],y['text'])!=openings[story-1]:raise ValueError('Saṭṭhinipāta opening heading mismatch')
                heading=(p,i,title(m[2]),title(n[2]))
            elif typ=='gatha' and m:
                v=int(m[1])
                if closed or not heading or v!=next_number or level!=1 or y['type']!='paragraph':raise ValueError(f'Unaligned Saṭṭhinipāta stanza {p}-{i}')
                fields=dict(source_page=p,source_entry=i,printed_page=page['pageNum'],native_verse_number=v)
                if not n or n[1]!=m[1]:raise ValueError("Wrong Saṭṭhinipāta translation")
                fields.update(pali=x["text"],sinhala=y["text"],bjt_anchor=native_anchor(file,(p,i)));next_number+=1
                pending.append(fields)
            elif (p,i) in ends:
                if not heading or story!=ends.index((p,i))+1 or typ!=y['type'] or typ!='centered' or level!=1 or y.get('level')!=1 or (x['text'],y['text'])!=closures[story-1] or sum(r.get('native_verse_end',r['native_verse_number'])-r['native_verse_number']+1 for r in pending)!=counts[story-1]:raise ValueError('Saṭṭhinipāta closure mismatch')
                hp,hi,pa,si=heading;ref=f'jat19.{story}';first=pending[0];rid=f"{ref}#s{first['native_verse_number']:02d}"
                suttas.append(dict(id=ref,chapter_id=cid,pali=pa,sinhala=si,english=roman(pa),heading_anchor=native_anchor(file,(hp,hi)),anchor_origin='bjt_heading_fallback',segment_count=len(pending),first_segment_ref=rid,bjt_anchor=first['bjt_anchor']))
                for row in pending:segments.append(dict(id=f"{ref}#s{row['native_verse_number']:02d}",sutta_id=ref,chapter_id=cid,type='gatha',anchor_origin='native_bjt_paired_row',**row))
                pending=[];heading=None
            elif (p,i)==(33,8):
                if heading or pending or story!=2 or typ!=y['type'] or typ!='centered' or level!=2 or y.get('level')!=2 or x['text']!='සට්ඨිනිපාතං නිට්ඨිතං.' or y['text']!='සැට වැනි නිපාතය නිමි.':raise ValueError('Saṭṭhinipāta closing mismatch')
                closed=True
            elif (p,i)==(33,9) and typ==y['type']=='unindented' and closed:pass
            elif (p,i)==(33,10) and closed and typ=='gatha' and y['type']=='paragraph' and not m and not n:summaries+=1
            else:raise ValueError(f'Unexpected Saṭṭhinipāta row {p}-{i}')
    if heading or pending or not closed or story!=2 or next_number!=3641 or len(segments)!=133 or summaries!=1:raise ValueError('Incomplete Saṭṭhinipāta scope')
    return dict(chapters=chapters,suttas=suttas,segments=segments,gatha_rows=133,prose_rows=0,range_receipts=0,editorial_labels_excluded=0,recitation_markers_excluded=1)

def build_jataka_sattati(raw,_crosswalk=None):
    """Sattatinipāta: volume III pages 34–51, two opening headings, 184 numbered stanzas."""
    book=json.loads(raw);pages=book['pages'];file='kn-jat-18'
    if book.get('filename')!=file or len(pages)!=112 or pages[34]['pali']['entries'][0]['text']!='20. සත්තතිනිපාතො' or pages[34]['sinh']['entries'][0]['text']!='20. සත්තති නිපාතය' or pages[51]['pali']['entries'][8]['text']!='සත්තතිනිපාතො නිට්ඨිතො.' or pages[51]['sinh']['entries'][8]['text']!='සත්තති නිපාතය නිමියේ ය.':raise ValueError('Unexpected Sattatinipāta boundaries')
    counts=[92,92]
    ends=[(42,9),(51,7)]
    closures=[('කුසජාතකං.', 'කුස ජාතක යි.'), ('සොණනන්දජාතකං.', 'සෝණනන්‍ද ජාතක යි.')]
    openings=[('1. කුසජාතකං.','1. කුස ජාතකය'),('2. සොණනන්දජාතකං.','2. සෝණනන්‍ද ජාතකය')]
    if pages[52]['pali']['entries'][0]['text']!='21. අසීතිනිපාතො' or pages[52]['sinh']['entries'][0]['text']!='21. අසීති නිපාතය' or any(pages[52][lang]['entries'][0].get('type')!='heading' or pages[52][lang]['entries'][0].get('level')!=3 for lang in ('pali','sinh')):raise ValueError('Unexpected following Asītinipāta boundary')
    cid='jat20-vagga-01';chapters=[dict(id=cid,number=1,pali='සත්තතිනිපාතො',sinhala='සත්තති නිපාතය',english='Sattatinipāta')]
    suttas=[];segments=[];pending=[];heading=None;story=0;next_number=3641;closed=False;summaries=0
    for p in range(34,52):
        page=pages[p];a,b=(page[l]['entries'] for l in ('pali','sinh'))
        if len(a)!=len(b):raise ValueError('Unpaired Sattatinipāta lanes')
        for i,(x,y) in enumerate(zip(a,b)):
            typ,level=x['type'],x.get('level');m,n=NUMBER.fullmatch(x['text']),NUMBER.fullmatch(y['text'])
            if (p,i)==(34,0):
                if x['type']!=y['type'] or x['type']!='heading' or x.get('level')!=3 or y.get('level')!=3:raise ValueError('Sattatinipāta heading type mismatch')
                continue
            if typ=='heading' and level==1:
                story+=1
                if closed or pending or heading or story>2 or not m or not n or m[1]!=n[1] or int(m[1])!=story or y['type']!='heading' or y.get('level')!=1 or (x['text'],y['text'])!=openings[story-1]:raise ValueError('Sattatinipāta opening heading mismatch')
                heading=(p,i,title(m[2]),title(n[2]))
            elif typ=='gatha' and m:
                v=int(m[1])
                if closed or not heading or v!=next_number or level!=1 or y['type']!='paragraph':raise ValueError(f'Unaligned Sattatinipāta stanza {p}-{i}')
                fields=dict(source_page=p,source_entry=i,printed_page=page['pageNum'],native_verse_number=v)
                if not n or n[1]!=m[1]:raise ValueError("Wrong Sattatinipāta translation")
                fields.update(pali=x["text"],sinhala=y["text"],bjt_anchor=native_anchor(file,(p,i)));next_number+=1
                pending.append(fields)
            elif (p,i) in ends:
                if not heading or story!=ends.index((p,i))+1 or typ!=y['type'] or typ!='centered' or level!=1 or y.get('level')!=1 or (x['text'],y['text'])!=closures[story-1] or sum(r.get('native_verse_end',r['native_verse_number'])-r['native_verse_number']+1 for r in pending)!=counts[story-1]:raise ValueError('Sattatinipāta closure mismatch')
                hp,hi,pa,si=heading;ref=f'jat20.{story}';first=pending[0];rid=f"{ref}#s{first['native_verse_number']:02d}"
                suttas.append(dict(id=ref,chapter_id=cid,pali=pa,sinhala=si,english=roman(pa),heading_anchor=native_anchor(file,(hp,hi)),anchor_origin='bjt_heading_fallback',segment_count=len(pending),first_segment_ref=rid,bjt_anchor=first['bjt_anchor']))
                for row in pending:segments.append(dict(id=f"{ref}#s{row['native_verse_number']:02d}",sutta_id=ref,chapter_id=cid,type='gatha',anchor_origin='native_bjt_paired_row',**row))
                pending=[];heading=None
            elif (p,i)==(51,8):
                if heading or pending or story!=2 or typ!=y['type'] or typ!='centered' or level!=2 or y.get('level')!=2 or x['text']!='සත්තතිනිපාතො නිට්ඨිතො.' or y['text']!='සත්තති නිපාතය නිමියේ ය.':raise ValueError('Sattatinipāta closing mismatch')
                closed=True
            elif (p,i)==(51,9) and typ==y['type']=='unindented' and closed:pass
            elif (p,i)==(51,10) and closed and typ=='gatha' and y['type']=='paragraph' and not m and not n:summaries+=1
            else:raise ValueError(f'Unexpected Sattatinipāta row {p}-{i}')
    if heading or pending or not closed or story!=2 or next_number!=3825 or len(segments)!=184 or summaries!=1:raise ValueError('Incomplete Sattatinipāta scope')
    return dict(chapters=chapters,suttas=suttas,segments=segments,gatha_rows=184,prose_rows=0,range_receipts=0,editorial_labels_excluded=0,recitation_markers_excluded=1)


def build_jataka_asiti_opening(raw,_crosswalk=None):
    """Asītinipāta stories 1–3 only; Kuṇāla's prose/verse alignment is not covered."""
    book=json.loads(raw);pages=book['pages'];file='kn-jat-18'
    def pair(p,i):return tuple(pages[p][l]['entries'][i] for l in ('pali','sinh'))
    def exact(p,i,typ,level,texts):
        return all(x.get('type')==typ and x.get('level')==level and x['text']==t for x,t in zip(pair(p,i),texts))
    if book.get('filename')!=file or len(pages)!=112 or not exact(52,0,'heading',3,('21. අසීතිනිපාතො','21. අසීති නිපාතය')) or not exact(80,6,'heading',1,('4. කුණාලජාතකං.','4. කුණාල ජාතකය')):
        raise ValueError('Unexpected Asītinipāta opening subleaf boundaries')
    openings=[('1. චුල්ලහංසජාතකං.','1. චුල්ලහංස ජාතකය'),('2. මහාහංසජාතකං.','2. මහාහංස ජාතකය'),('3. සුධාභොජනජාතකං.','3. සුධාභෝජන ජාතකය')]
    closures=[('චුල්ලහංසජාතකං.','චූලහංස ජාතක යි.'),('මහාහංසජාතක යි.','මහාහංස ජාතක යි.'),('සුධාභොජනජාතකං.','සුධාභෝජන ජාතක යි.')]
    starts=[(52,1),(59,3),(68,10)];ends=[(59,2),(68,9),(80,5)];counts=[88,103,98]
    cid='jat21-vagga-01';chapters=[dict(id=cid,number=1,pali='අසීතිනිපාතො',sinhala='අසීති නිපාතය',english='Asītinipāta')]
    segments=[];suttas=[];pending=[];heading=None;story=0;next_number=3825
    for p in range(52,81):
        page=pages[p];a,b=(page[l]['entries'] for l in ('pali','sinh'))
        if len(a)!=len(b):raise ValueError('Unpaired Asītinipāta lane')
        for i,(x,y) in enumerate(zip(a,b)):
            pos=p,i
            if pos==(52,0):continue
            if pos>=(80,6):break
            m,n=NUMBER.fullmatch(x['text']),NUMBER.fullmatch(y['text'])
            if pos in starts:
                story+=1
                if heading or pending or story!=starts.index(pos)+1 or not exact(p,i,'heading',1,openings[story-1]) or not m or not n:raise ValueError('Asītinipāta story heading mismatch')
                heading=(p,i,title(m[2]),title(n[2]))
            elif pos in ends:
                if not heading or story!=ends.index(pos)+1 or not exact(p,i,'centered',1,closures[story-1]) or len(pending)!=counts[story-1]:raise ValueError('Asītinipāta story closure mismatch')
                hp,hi,pa,si=heading;ref=f'jat21.{story}';first=pending[0]
                suttas.append(dict(id=ref,chapter_id=cid,pali=pa,sinhala=si,english=roman(pa),heading_anchor=native_anchor(file,(hp,hi)),anchor_origin='bjt_heading_fallback',segment_count=len(pending),first_segment_ref=f"{ref}#s{first['native_verse_number']}",bjt_anchor=first['bjt_anchor']))
                for row in pending:segments.append(dict(id=f"{ref}#s{row['native_verse_number']}",sutta_id=ref,chapter_id=cid,type='gatha',anchor_origin='native_bjt_paired_row',**row))
                pending=[];heading=None
            else:
                # The pinned Sinhala 3941 lacks its period; parse only the native number,
                # never modify the receipt's original Pāli or Sinhala string.
                n=n or (re.fullmatch(r'(3941) (\S[\s\S]*)',y['text']) if pos==(61,8) else None)
                if not heading or x['type']!='gatha' or x.get('level')!=1 or y['type']!='paragraph' or not m or not n or m[1]!=n[1] or int(m[1])!=next_number:
                    raise ValueError(f'Unaligned Asītinipāta stanza {p}-{i}')
                pending.append(dict(source_page=p,source_entry=i,printed_page=page['pageNum'],native_verse_number=next_number,pali=x['text'],sinhala=y['text'],bjt_anchor=native_anchor(file,pos)));next_number+=1
    if heading or pending or story!=3 or next_number!=4114 or len(segments)!=289:raise ValueError('Incomplete Asītinipāta stories 1–3')
    return dict(chapters=chapters,suttas=suttas,segments=segments,gatha_rows=289,prose_rows=0,range_receipts=0,editorial_labels_excluded=0,recitation_markers_excluded=0)


def build_jataka_asiti_closing(raw,_crosswalk=None):
    """Asītinipāta 4–5; numbered stanzas and paired, unnumbered prose fragments."""
    book=json.loads(raw);pages=book['pages'];file='kn-jat-18'
    def pair(p,i):return tuple(pages[p][lang]['entries'][i] for lang in ('pali','sinh'))
    def exact(p,i,typ,level,texts):
        return all(x.get('type')==typ and x.get('level')==level and x['text']==t for x,t in zip(pair(p,i),texts))
    starts={(80,6):(4,'4. කුණාලජාතකං.','4. කුණාල ජාතකය'),(97,0):(5,'5. මහාසුතසොමජාතකං','5. මහාසුතසෝම ජාතකය')}
    ends={(96,8):(4,'කුණාලජාතකං.','කුණාල ජාතක යි.'),(111,2):(5,'මහාසුතසොමජාතකං.','මහාසුතසෝම ජාතක යි.')}
    if book.get('filename')!=file or len(pages)!=112 or not exact(52,0,'heading',3,('21. අසීතිනිපාතො','21. අසීති නිපාතය')) or not exact(111,3,'centered',2,('අසීතිනිපාතො නිට්ඨිතො.','අසීති නිපාතය නිමියේ යි.')):
        raise ValueError('Unexpected Asītinipāta closing boundaries')
    cid='jat210-vagga-01';chapters=[dict(id=cid,number=1,pali='අසීතිනිපාතො',sinhala='අසීති නිපාතය',english='Asītinipāta')]
    prose={(80,7),(81,0),(82,0),(82,1),(83,0),(83,1),(84,0),(84,1),(84,3),(85,0),(85,4),(86,3),(86,5),(86,7),(87,1),(87,4),(88,0),(88,1),(91,5),(93,1),(94,3)}
    segments=[];suttas=[];active=None;heading=None;pending=[];next_number=4114;prose_count=0
    for p in range(80,112):
        page=pages[p];a,b=(page[lang]['entries'] for lang in ('pali','sinh'))
        if len(a)!=len(b):raise ValueError('Unpaired Asītinipāta closing lane')
        for i,(x,y) in enumerate(zip(a,b)):
            pos=p,i
            if pos<(80,6) or pos>(111,2):continue
            if pos in starts:
                story,pa,si=starts[pos]
                if active or pending or not exact(p,i,'heading',1,(pa,si)):raise ValueError('Asītinipāta closing heading mismatch')
                active=story;heading=(p,i,title(NUMBER.fullmatch(pa)[2]),title(NUMBER.fullmatch(si)[2]));continue
            if pos in ends:
                story,pa,si=ends[pos]
                if active!=story or len(pending)!={4:103,5:124}[story] or not exact(p,i,'centered',1,(pa,si)):raise ValueError('Asītinipāta story closure mismatch')
                hp,hi,pa,si=heading;ref=f'jat210.{story}'
                suttas.append(dict(id=ref,chapter_id=cid,pali=pa,sinhala=si,english=roman(pa),heading_anchor=native_anchor(file,(hp,hi)),anchor_origin='bjt_heading_fallback',segment_count=len(pending),first_segment_ref=pending[0]['id'],bjt_anchor=pending[0]['bjt_anchor']))
                segments.extend(pending);pending=[];active=None;continue
            if not active or y['type']!='paragraph' or not x['text'].strip() or not y['text'].strip():raise ValueError(f'Unaligned closing row {p}-{i}')
            fields=dict(source_page=p,source_entry=i,printed_page=page['pageNum'],pali=x['text'],sinhala=y['text'],bjt_anchor=native_anchor(file,pos))
            if pos in prose:
                if x['type']!='paragraph' or NUMBER.fullmatch(x['text']) or NUMBER.fullmatch(y['text']):raise ValueError('Unexpected unnumbered prose fragment')
                number=10000+p*100+i;kind='paragraph';prose_count+=1
            else:
                m,n=NUMBER.fullmatch(x['text']),NUMBER.fullmatch(y['text'])
                if x['type']!='gatha' or x.get('level')!=1 or not m or not n or m[1]!=n[1] or int(m[1])!=next_number:raise ValueError(f'Unaligned closing stanza {p}-{i}')
                number=next_number;fields['native_verse_number']=number;next_number+=1;kind='gatha'
            ref=f'jat210.{active}'
            pending.append(dict(id=f'{ref}#s{number}',sutta_id=ref,chapter_id=cid,type=kind,anchor_origin='native_bjt_paired_row',**fields))
    if active or pending or len(suttas)!=2 or next_number!=4320 or prose_count!=21 or len(segments)!=227:raise ValueError('Incomplete Asītinipāta closing scope')
    if not exact(111,4,'unindented',None,('**තස්සුද්දානං: **','**එහි උද්දානය:**')) or pair(111,5)[0]['type']!='gatha' or pair(111,5)[1]['type']!='paragraph':raise ValueError('Unexpected final recapitulation')
    return dict(chapters=chapters,suttas=suttas,segments=segments,gatha_rows=206,prose_rows=21,range_receipts=0,editorial_labels_excluded=1,recitation_markers_excluded=1)


def build_jataka_maha_temiya(raw,_crosswalk=None):
    """Mahānipāta story 1 only: 122 exact paired native numbered stanzas."""
    book=json.loads(raw);pages=book['pages'];file='kn-jat-22'
    def exact(p,i,typ,level,texts):
        return all(x.get('type')==typ and x.get('level')==level and x.get('text')==t for x,t in zip((pages[p][lang]['entries'][i] for lang in ('pali','sinh')),texts))
    if book.get('filename')!=file or len(pages)!=73 or not exact(0,5,'heading',3,('මහානිපාතො','මහා නිපාතය')) or not exact(0,6,'heading',2,('1. මූගපක්ඛජාතකං','1. මූගපක්ඛ ජාතකය')) or not exact(10,11,'centered',1,('මූගපක්ඛජාතකං පඨමං.','පළමුවන මූගපක්ඛ ජාතක යි.')) or not exact(11,0,'heading',2,('2. මහාජනකජාතකං','2. මහාජනක ජාතකය')):
        raise ValueError('Unexpected Mahānipāta Mūgapakkha story boundaries')
    cid='jat22-vagga-01';ref='jat22.1';segments=[];number=4320
    chapters=[dict(id=cid,number=1,pali='මහානිපාතො',sinhala='මහා නිපාතය',english='Mahānipāta')]
    for p in range(11):
        page=pages[p];a,b=(page[lang]['entries'] for lang in ('pali','sinh'))
        if len(a)!=len(b):raise ValueError('Unpaired Mahānipāta lane')
        for i,(x,y) in enumerate(zip(a,b)):
            if (p,i)<(0,7) or (p,i)>(10,10):continue
            m,n=NUMBER.fullmatch(x['text']),NUMBER.fullmatch(y['text'])
            if x['type']!='gatha' or x.get('level')!=1 or y['type']!='paragraph' or not m or not n or m[1]!=n[1] or int(m[1])!=number:
                raise ValueError(f'Unaligned Mahānipāta Mūgapakkha stanza {p}-{i}')
            segments.append(dict(id=f'{ref}#s{number}',sutta_id=ref,chapter_id=cid,type='gatha',anchor_origin='native_bjt_paired_row',source_page=p,source_entry=i,printed_page=page['pageNum'],native_verse_number=number,pali=x['text'],sinhala=y['text'],bjt_anchor=native_anchor(file,(p,i))))
            number+=1
    if len(segments)!=122 or number!=4442:raise ValueError('Incomplete Mahānipāta Mūgapakkha scope')
    suttas=[dict(id=ref,chapter_id=cid,pali='මූගපක්ඛජාතකං',sinhala='මූගපක්ඛ ජාතකය',english='Mūgapakkhajātakaṃ',heading_anchor=native_anchor(file,(0,6)),anchor_origin='bjt_heading_fallback',segment_count=122,first_segment_ref=segments[0]['id'],bjt_anchor=segments[0]['bjt_anchor'])]
    return dict(chapters=chapters,suttas=suttas,segments=segments,gatha_rows=122,prose_rows=0,range_receipts=0,editorial_labels_excluded=0,recitation_markers_excluded=0)


def build_jataka_maha_mahajanaka(raw,_crosswalk=None):
    """Mahānipāta story 2 only: 176 numbered Pāli stanzas, 151 paired receipts."""
    from source_ranges import build_multirow_receipt
    book=json.loads(raw);pages=book['pages'];file='kn-jat-22'
    def exact(p,i,typ,level,texts):
        return all(x.get('type')==typ and x.get('level')==level and x.get('text')==t for x,t in zip((pages[p][lang]['entries'][i] for lang in ('pali','sinh')),texts))
    if book.get('filename')!=file or len(pages)!=73 or not exact(0,5,'heading',3,('මහානිපාතො','මහා නිපාතය')) or not exact(11,0,'heading',2,('2. මහාජනකජාතකං','2. මහාජනක ජාතකය')) or not exact(26,8,'centered',1,('මහාජනකජාතකං දුතියං.','දෙවන මහාජනක ජාතක යි.')) or not exact(27,0,'heading',2,('3. සාමජාතකං','3. සාම ජාතකය')):
        raise ValueError('Unexpected Mahānipāta Mahājanaka boundaries')
    ranges={(15,4):4490,(15,6):4492,(15,8):4494,(15,10):4496,(15,12):4498,(16,0):4500,(16,2):4502,(16,4):4504,(16,6):4506,(16,8):4508,(16,10):4510,(18,0):4523,(18,2):4525,(18,4):4527,(18,6):4529,(18,8):4531,(18,10):4533,(18,12):4535,(19,0):4537,(19,2):4539,(19,4):4541,(19,6):4543,(24,0):4590,(25,8):4608,(26,6):4616}
    continuations={(p,i+1):v+1 for (p,i),v in ranges.items()}
    cid='jat220-vagga-01';ref='jat220.2';segments=[];number=4442;range_count=0
    chapters=[dict(id=cid,number=1,pali='මහානිපාතො',sinhala='මහා නිපාතය',english='Mahānipāta')]
    for p in range(11,27):
        page=pages[p];a,b=(page[lang]['entries'] for lang in ('pali','sinh'))
        if len(a)!=len(b):raise ValueError('Unpaired Mahājanaka lane')
        for i,(x,y) in enumerate(zip(a,b)):
            pos=p,i
            if pos<(11,1) or pos>(26,7):continue
            m=NUMBER.fullmatch(x['text'])
            if x['type']!='gatha' or x.get('level')!=1 or y['type']!='paragraph' or not m:raise ValueError(f'Unaligned Mahājanaka row {p}-{i}')
            v=int(m[1])
            if pos in continuations:
                if v!=continuations[pos] or number!=v+1 or y['text']!='':raise ValueError('Unaligned Mahājanaka continuation')
                continue
            if v!=number:raise ValueError('Nonconsecutive Mahājanaka stanza')
            fields=dict(source_page=p,source_entry=i,printed_page=page['pageNum'],native_verse_number=number)
            if pos in ranges:
                if ranges[pos]!=v or not y['text'].startswith(f'{v}-{v+1}. ') or a[i+1]['type']!='gatha' or a[i+1].get('level')!=1 or not a[i+1]['text'].startswith(f'{v+1}. ') or b[i+1]['type']!='paragraph' or b[i+1]['text']!='':raise ValueError('Unaligned Mahājanaka range')
                coord=lambda j:dict(page_idx=p,entry_idx=j)
                fields.update(build_multirow_receipt(book,dict(pali=[coord(i),coord(i+1)],sinhala=[coord(i)])),native_verse_end=v+1)
                number+=2;range_count+=1
            else:
                n=NUMBER.fullmatch(y['text']) or (re.fullmatch(r'(4449)\.(\S[\s\S]*)',y['text']) if pos==(11,8) else None)
                if not n or int(n[1])!=v:raise ValueError(f'Unaligned Mahājanaka translation {p}-{i}')
                fields.update(pali=x['text'],sinhala=y['text'],bjt_anchor=native_anchor(file,pos));number+=1
            segments.append(dict(id=f'{ref}#s{v}',sutta_id=ref,chapter_id=cid,type='gatha',anchor_origin='native_bjt_paired_row',**fields))
    if len(segments)!=151 or number!=4618 or range_count!=25:raise ValueError('Incomplete Mahājanaka scope')
    suttas=[dict(id=ref,chapter_id=cid,pali='මහාජනකජාතකං',sinhala='මහාජනක ජාතකය',english='Mahājanakajātakaṃ',heading_anchor=native_anchor(file,(11,0)),anchor_origin='bjt_heading_fallback',segment_count=151,first_segment_ref=segments[0]['id'],bjt_anchor=segments[0]['bjt_anchor'])]
    return dict(chapters=chapters,suttas=suttas,segments=segments,gatha_rows=176,prose_rows=0,range_receipts=25,editorial_labels_excluded=0,recitation_markers_excluded=0)


def build_jataka_maha_sama(raw,_crosswalk=None):
    """Mahānipāta story 3: Sāma, exactly 125 native numbered stanzas."""
    book=json.loads(raw);pages=book['pages'];file='kn-jat-22'
    def pair(p,i):
        return tuple(pages[p][lang]['entries'][i] for lang in ('pali','sinh'))
    def exact(p,i,typ,level,texts):
        return all(e.get('type')==typ and e.get('level')==level and e['text']==t
                   for e,t in zip(pair(p,i),texts))
    if (book.get('filename')!=file or len(pages)!=73
        or not exact(0,5,'heading',3,('මහානිපාතො','මහා නිපාතය'))
        or not exact(26,8,'centered',1,('මහාජනකජාතකං දුතියං.','දෙවන මහාජනක ජාතක යි.'))
        or not exact(27,0,'heading',2,('3. සාමජාතකං','3. සාම ජාතකය'))
        or not exact(38,6,'centered',1,('සාමජාතකං තතියං.','තෙවන සාම ජාතක යි.'))
        or not exact(38,7,'heading',2,('4. නිමිජාතකං','4. නිමි ජාතකය'))):
        raise ValueError('Unexpected Mahānipāta Sāma boundaries')
    cid='jat221-vagga-01';ref='jat221.3';segments=[];number=4618
    chapters=[dict(id=cid,number=1,pali='මහානිපාතො',sinhala='මහා නිපාතය',english='Mahānipāta')]
    for p in range(27,39):
        page=pages[p];a,b=(page[lang]['entries'] for lang in ('pali','sinh'))
        if len(a)!=len(b):raise ValueError('Unpaired Sāma lane')
        for i,(x,y) in enumerate(zip(a,b)):
            pos=p,i
            if not (27,0)<pos<(38,6):continue
            m=NUMBER.fullmatch(x['text'])
            n=NUMBER.fullmatch(y['text']) or (re.fullmatch(r'(4632) (\S[\s\S]*)',y['text']) if pos==(28,5) else None)
            if (x['type']!='gatha' or x.get('level')!=1 or y['type']!='paragraph'
                or not m or not n or int(m[1])!=number or int(n[1])!=number):
                raise ValueError(f'Unaligned Sāma stanza {p}-{i}: {number}')
            segments.append(dict(id=f'{ref}#s{number}',sutta_id=ref,chapter_id=cid,type='gatha',
                anchor_origin='native_bjt_paired_row',source_page=p,source_entry=i,
                printed_page=page['pageNum'],native_verse_number=number,pali=x['text'],sinhala=y['text'],
                bjt_anchor=native_anchor(file,pos)))
            number+=1
    if len(segments)!=125 or number!=4743:raise ValueError('Incomplete Sāma scope')
    suttas=[dict(id=ref,chapter_id=cid,pali='සාමජාතකං',sinhala='සාම ජාතකය',english='Sāmajātakaṃ',
        heading_anchor=native_anchor(file,(27,0)),anchor_origin='bjt_heading_fallback',segment_count=125,
        first_segment_ref=segments[0]['id'],bjt_anchor=segments[0]['bjt_anchor'])]
    return dict(chapters=chapters,suttas=suttas,segments=segments,gatha_rows=125,prose_rows=0,
                range_receipts=0,editorial_labels_excluded=0,recitation_markers_excluded=0)


def build_jataka_maha_nimi(raw,_crosswalk=None):
    """Mahānipāta story 4 only: 171 numbered Pāli stanzas, 165 paired receipts."""
    from source_ranges import build_multirow_receipt
    book=json.loads(raw);pages=book['pages'];file='kn-jat-22'
    def exact(p,i,typ,level,texts):
        return all(x.get('type')==typ and x.get('level')==level and x.get('text')==t for x,t in zip((pages[p][lang]['entries'][i] for lang in ('pali','sinh')),texts))
    if (book.get('filename')!=file or len(pages)!=73
        or not exact(0,5,'heading',3,('මහානිපාතො','මහා නිපාතය'))
        or not exact(38,6,'centered',1,('සාමජාතකං තතියං.','තෙවන සාම ජාතක යි.'))
        or not exact(38,7,'heading',2,('4. නිමිජාතකං','4. නිමි ජාතකය'))
        or not exact(56,7,'centered',1,('නිමිජාතකං චතුත්ථං.','සතරවන නිමි ජාතකය නිමි.'))
        or not exact(57,0,'heading',2,('5. ඛණ්ඩහාලජාතකං.','5. ඛණ්ඩහාල ජාතකය'))):
        raise ValueError('Unexpected Mahānipāta Nimi boundaries')
    ranges={(40,0):4757,(51,1):4850,(51,9):4858,(52,5):4867,(53,3):4876,(53,10):4883}
    markers={(48,7):('නිරයකණ්ඩං නිට්ඨිතං.','නිරය කාණ්ඩය.'),(54,4):('විමානකණ්ඩං නිට්ඨිතං.','විමාන කාණ්ඩය.')}
    marker_count=0
    continuations={(p,i+1):v+1 for (p,i),v in ranges.items()}
    cid='jat222-vagga-01';ref='jat222.4';segments=[];number=4743;range_count=0
    chapters=[dict(id=cid,number=1,pali='මහානිපාතො',sinhala='මහා නිපාතය',english='Mahānipāta')]
    for p in range(38,57):
        page=pages[p];a,b=(page[lang]['entries'] for lang in ('pali','sinh'))
        if len(a)!=len(b):raise ValueError('Unpaired Nimi lane')
        for i,(x,y) in enumerate(zip(a,b)):
            pos=p,i
            if pos<(38,8) or pos>(56,6):continue
            if pos in markers:
                if not exact(p,i,'heading',1,markers[pos]):raise ValueError('Unexpected Nimi section marker')
                marker_count+=1
                continue
            m=NUMBER.fullmatch(x['text'])
            if x['type']!='gatha' or x.get('level')!=1 or y['type']!='paragraph' or not m:raise ValueError(f'Unaligned Nimi row {p}-{i}')
            v=int(m[1])
            if pos in continuations:
                if v!=continuations[pos] or number!=v+1 or y['text']!='':raise ValueError('Unaligned Nimi continuation')
                continue
            if v!=number:raise ValueError('Nonconsecutive Nimi stanza')
            fields=dict(source_page=p,source_entry=i,printed_page=page['pageNum'],native_verse_number=number)
            if pos in ranges:
                if ranges[pos]!=v or not y['text'].startswith(f'{v}-{v+1}. ') or a[i+1]['type']!='gatha' or a[i+1].get('level')!=1 or not a[i+1]['text'].startswith(f'{v+1}. ') or b[i+1]['type']!='paragraph' or b[i+1]['text']!='':raise ValueError('Unaligned Nimi range')
                coord=lambda j:dict(page_idx=p,entry_idx=j)
                fields.update(build_multirow_receipt(book,dict(pali=[coord(i),coord(i+1)],sinhala=[coord(i)])),native_verse_end=v+1)
                number+=2;range_count+=1
            else:
                n=NUMBER.fullmatch(y['text'])
                if not n or int(n[1])!=v:raise ValueError(f'Unaligned Nimi translation {p}-{i}')
                fields.update(pali=x['text'],sinhala=y['text'],bjt_anchor=native_anchor(file,pos));number+=1
            segments.append(dict(id=f'{ref}#s{v}',sutta_id=ref,chapter_id=cid,type='gatha',anchor_origin='native_bjt_paired_row',**fields))
    if len(segments)!=165 or number!=4914 or range_count!=6 or marker_count!=2:raise ValueError('Incomplete Nimi scope')
    suttas=[dict(id=ref,chapter_id=cid,pali='නිමිජාතකං',sinhala='නිමි ජාතකය',english='Nimijātakaṃ',heading_anchor=native_anchor(file,(38,7)),anchor_origin='bjt_heading_fallback',segment_count=165,first_segment_ref=segments[0]['id'],bjt_anchor=segments[0]['bjt_anchor'])]
    return dict(chapters=chapters,suttas=suttas,segments=segments,gatha_rows=171,prose_rows=0,range_receipts=6,editorial_labels_excluded=2,recitation_markers_excluded=0)


def build_jataka_maha_khandahala(raw,_crosswalk=None):
    """Mahānipāta story 5: 170 native paired stanzas, no reconstructed ranges."""
    book=json.loads(raw);pages=book['pages'];file='kn-jat-22'
    def exact(p,i,typ,level,texts):
        return all(x.get('type')==typ and x.get('level')==level and x.get('text')==t for x,t in zip((pages[p][lang]['entries'][i] for lang in ('pali','sinh')),texts))
    if (book.get('filename')!=file or len(pages)!=73
        or not exact(0,5,'heading',3,('මහානිපාතො','මහා නිපාතය'))
        or not exact(56,7,'centered',1,('නිමිජාතකං චතුත්ථං.','සතරවන නිමි ජාතකය නිමි.'))
        or not exact(57,0,'heading',2,('5. ඛණ්ඩහාලජාතකං.','5. ඛණ්ඩහාල ජාතකය'))
        or not exact(72,10,'centered',1,('ඛණ්ඩහාලජාතකං පඤ්චමං.','පස්වැනි ඛණ්ඩහාල ජාතක යි.'))):
        raise ValueError('Unexpected Mahānipāta Khaṇḍahāla boundaries')
    cid='jat223-vagga-01';ref='jat223.5';segments=[];number=4914
    chapters=[dict(id=cid,number=1,pali='මහානිපාතො',sinhala='මහා නිපාතය',english='Mahānipāta')]
    for p in range(57,73):
        page=pages[p];a,b=(page[lang]['entries'] for lang in ('pali','sinh'))
        if len(a)!=len(b):raise ValueError('Unpaired Khaṇḍahāla lane')
        for i,(x,y) in enumerate(zip(a,b)):
            pos=p,i
            if not (57,0)<pos<(72,10):continue
            m,n=NUMBER.fullmatch(x['text']),NUMBER.fullmatch(y['text'])
            if x['type']!='gatha' or x.get('level')!=1 or y['type']!='paragraph' or not m or not n or int(m[1])!=number or int(n[1])!=number:
                raise ValueError(f'Unaligned Khaṇḍahāla stanza {p}-{i}')
            segments.append(dict(id=f'{ref}#s{number}',sutta_id=ref,chapter_id=cid,type='gatha',anchor_origin='native_bjt_paired_row',source_page=p,source_entry=i,printed_page=page['pageNum'],native_verse_number=number,pali=x['text'],sinhala=y['text'],bjt_anchor=native_anchor(file,pos)))
            number+=1
    if len(segments)!=170 or number!=5084:raise ValueError('Incomplete Khaṇḍahāla scope')
    suttas=[dict(id=ref,chapter_id=cid,pali='ඛණ්ඩහාලජාතකං',sinhala='ඛණ්ඩහාල ජාතකය',english='Khaṇḍahālajātakaṃ',heading_anchor=native_anchor(file,(57,0)),anchor_origin='bjt_heading_fallback',segment_count=170,first_segment_ref=segments[0]['id'],bjt_anchor=segments[0]['bjt_anchor'])]
    return dict(chapters=chapters,suttas=suttas,segments=segments,gatha_rows=170,prose_rows=0,range_receipts=0,editorial_labels_excluded=0,recitation_markers_excluded=0)


def build_jataka_maha_bhuridatta(raw,_crosswalk=None):
    """Mahānipāta story 6: 199 native paired stanzas, no reconstructed ranges."""
    book=json.loads(raw);pages=book['pages'];file='kn-jat-22-6'
    def exact(p,i,typ,level,texts):
        return all(x.get('type')==typ and x.get('level')==level and x.get('text')==t for x,t in zip((pages[p][lang]['entries'][i] for lang in ('pali','sinh')),texts))
    if (book.get('filename')!=file or len(pages)!=103
        or not exact(0,0,'heading',2,('6. භූරිදත්තජාතකං','6. භූරිදත්ත ජාතකය'))
        or not exact(20,6,'centered',1,('භූරිදත්තජාතකං ඡට්ඨමං.','භූරිදත්ත ජාතකය නිමි.'))
        or not exact(20,7,'heading',2,('7. මහානාරදකස්සපජාතකං','7. මහානාරදකස්සප ජාතකය'))):
        raise ValueError('Unexpected Mahānipāta Bhūridatta boundaries')
    markers={
        (1,2):('නගරඛණ්ඩො.','නගර කාණ්ඩය යි.'),
        (3,5):('වනප්පවෙසකණ්ඩො.','වන ප්‍රවේශ කාණ්ඩය යි.'),
        (5,9):('කීළනඛණ්ඩො.','ක්‍රීඩා කාණ්ඩය යි.'),
        (9,10):('නගරප්පවෙසනකණ්ඩං නිට්ඨිතං.','නගර ප්‍රවේශ කාණ්ඩය යි.'),
        (11,2):('සුභගඛණ්ඩො.','සුහග කාණ්ඩය යි.'),
        (19,2):('යඤ්ඤභෙදවාදකණ්ඩො.','යඤ්ඤහෙදවාද කාණ්ඩය යි')
    }
    editorial={(11,4):'(වැලිදු හේ කියයි)',(13,1):'(ඒ අසා භූරිදත්ත මෙසේ කියයි:)'}
    # Source labels have no paired Pāli text and are not claim receipts.
    label_count=marker_count=0
    cid='jat224-vagga-01';ref='jat224.6';segments=[];number=5084
    chapters=[dict(id=cid,number=1,pali='මහානිපාතො',sinhala='මහා නිපාතය',english='Mahānipāta')]
    for p in range(0,21):
        page=pages[p];a,b=(page[lang]['entries'] for lang in ('pali','sinh'))
        if len(a)!=len(b):raise ValueError('Unpaired Bhūridatta lane')
        for i,(x,y) in enumerate(zip(a,b)):
            pos=p,i
            if not (0,0)<pos<(20,6):continue
            if pos in markers:
                if not exact(p,i,'heading',1,markers[pos]):raise ValueError('Unexpected Bhūridatta section marker')
                marker_count+=1;continue
            if pos in editorial:
                if not exact(p,i,'paragraph',None,('',editorial[pos])) or x.get('noAudio') is not True:raise ValueError('Unexpected Bhūridatta editorial label')
                label_count+=1;continue
            m,n=NUMBER.fullmatch(x['text']),NUMBER.fullmatch(y['text'])
            if x['type']!='gatha' or x.get('level')!=1 or y['type']!='paragraph' or not m or not n or int(m[1])!=number or int(n[1])!=number:
                raise ValueError(f'Unaligned Bhūridatta stanza {p}-{i}')
            segments.append(dict(id=f'{ref}#s{number}',sutta_id=ref,chapter_id=cid,type='gatha',anchor_origin='native_bjt_paired_row',source_page=p,source_entry=i,printed_page=page['pageNum'],native_verse_number=number,pali=x['text'],sinhala=y['text'],bjt_anchor=native_anchor(file,pos)))
            number+=1
    if len(segments)!=199 or number!=5283 or marker_count!=6 or label_count!=2:raise ValueError('Incomplete Bhūridatta scope')
    suttas=[dict(id=ref,chapter_id=cid,pali='භූරිදත්තජාතකං',sinhala='භූරිදත්ත ජාතකය',english='Bhūridattajātakaṃ',heading_anchor=native_anchor(file,(0,0)),anchor_origin='bjt_heading_fallback',segment_count=199,first_segment_ref=segments[0]['id'],bjt_anchor=segments[0]['bjt_anchor'])]
    return dict(chapters=chapters,suttas=suttas,segments=segments,gatha_rows=199,prose_rows=0,range_receipts=0,editorial_labels_excluded=8,recitation_markers_excluded=0)


def build_jataka_maha_mahanarada(raw,_crosswalk=None):
    """Mahānipāta story 7 only: 193 numbered Pāli stanzas, 191 exact paired receipts."""
    from source_ranges import build_multirow_receipt
    book=json.loads(raw);pages=book['pages'];file='kn-jat-22-6'
    def exact(p,i,typ,level,texts):
        return all(x.get('type')==typ and x.get('level')==level and x.get('text')==t for x,t in zip((pages[p][lang]['entries'][i] for lang in ('pali','sinh')),texts))
    if (book.get('filename')!=file or len(pages)!=103
        or not exact(20,6,'centered',1,('භූරිදත්තජාතකං ඡට්ඨමං.','භූරිදත්ත ජාතකය නිමි.'))
        or not exact(20,7,'heading',2,('7. මහානාරදකස්සපජාතකං','7. මහානාරදකස්සප ජාතකය'))
        or not exact(38,8,'centered',1,('මහානාරදකස්සපජාතකං සත්තමං.','සත්වැනි මහා නාරද කාශ්\u200dයප ජාතක යි'))
        or not exact(39,0,'heading',2,('8. විධුරජාතකං','8. විධුර ජාතකය'))):
        raise ValueError('Unexpected Mahānipāta Mahānāradakassapa boundaries')
    ranges={(20,10):5285,(35,7):5448}
    continuations={(p,i+1):v+1 for (p,i),v in ranges.items()}
    cid='jat225-vagga-01';ref='jat225.7';segments=[];number=5283;range_count=0
    chapters=[dict(id=cid,number=1,pali='මහානිපාතො',sinhala='මහා නිපාතය',english='Mahānipāta')]
    for p in range(20,39):
        page=pages[p];a,b=(page[lang]['entries'] for lang in ('pali','sinh'))
        if len(a)!=len(b):raise ValueError('Unpaired Mahānāradakassapa lane')
        for i,(x,y) in enumerate(zip(a,b)):
            pos=p,i
            if pos<(20,8) or pos>(38,7):continue
            m=NUMBER.fullmatch(x['text'])
            if x['type']!='gatha' or x.get('level')!=1 or y['type']!='paragraph' or not m:raise ValueError(f'Unaligned Mahānāradakassapa row {p}-{i}')
            v=int(m[1])
            if pos in continuations:
                if v!=continuations[pos] or number!=v+1 or y['text']!='':raise ValueError('Unaligned Mahānāradakassapa continuation')
                continue
            if v!=number:raise ValueError('Nonconsecutive Mahānāradakassapa stanza')
            fields=dict(source_page=p,source_entry=i,printed_page=page['pageNum'],native_verse_number=number)
            if pos in ranges:
                if ranges[pos]!=v or not y['text'].startswith(f'{v}-{v+1}. ') or a[i+1]['type']!='gatha' or a[i+1].get('level')!=1 or not a[i+1]['text'].startswith(f'{v+1}. ') or b[i+1]['type']!='paragraph' or b[i+1]['text']!='':raise ValueError('Unaligned Mahānāradakassapa range')
                coord=lambda j:dict(page_idx=p,entry_idx=j)
                fields.update(build_multirow_receipt(book,dict(pali=[coord(i),coord(i+1)],sinhala=[coord(i)])),native_verse_end=v+1)
                number+=2;range_count+=1
            else:
                n=NUMBER.fullmatch(y['text'])
                if not n or int(n[1])!=v:raise ValueError(f'Unaligned Mahānāradakassapa translation {p}-{i}')
                fields.update(pali=x['text'],sinhala=y['text'],bjt_anchor=native_anchor(file,pos));number+=1
            segments.append(dict(id=f'{ref}#s{v}',sutta_id=ref,chapter_id=cid,type='gatha',anchor_origin='native_bjt_paired_row',**fields))
    if len(segments)!=191 or number!=5476 or range_count!=2:raise ValueError('Incomplete Mahānāradakassapa scope')
    suttas=[dict(id=ref,chapter_id=cid,pali='මහානාරදකස්සපජාතකං',sinhala='මහානාරදකස්සප ජාතකය',english='Mahānāradakassapajātakaṃ',heading_anchor=native_anchor(file,(20,7)),anchor_origin='bjt_heading_fallback',segment_count=191,first_segment_ref=segments[0]['id'],bjt_anchor=segments[0]['bjt_anchor'])]
    return dict(chapters=chapters,suttas=suttas,segments=segments,gatha_rows=193,prose_rows=0,range_receipts=2,editorial_labels_excluded=0,recitation_markers_excluded=0)



def build_jataka_maha_vidhura(raw,_crosswalk=None):
    """Mahānipāta story 8 only: 323 numbered Pāli stanzas, 321 exact paired receipts; nine paired headings excluded."""
    from source_ranges import build_multirow_receipt
    book=json.loads(raw);pages=book['pages'];file='kn-jat-22-6'
    def exact(p,i,typ,level,texts):
        return all(x.get('type')==typ and x.get('level')==level and x.get('text')==t for x,t in zip((pages[p][lang]['entries'][i] for lang in ('pali','sinh')),texts))
    if (book.get('filename')!=file or len(pages)!=103
        or not exact(38,8,'centered',1,('මහානාරදකස්සපජාතකං සත්තමං.','සත්වැනි මහා නාරද කාශ්\u200dයප ජාතක යි'))
        or not exact(39,0,'heading',2,('8. විධුරජාතකං','8. විධුර ජාතකය'))
        or not exact(72,8,'centered',1,('විධුරපණ්ඩිතජාතකං අට්ඨමං.','අටවන විධුරපණ්ඩිත ජාතක යි.'))
        or not exact(73,0,'heading',2,('9. උම්මග්ගජාතකං','9. උම්මග්ග ජාතකය'))):
        raise ValueError('Unexpected Mahānipāta Vidhura boundaries')
    ranges={(43,5):5516,(46,8):5543}
    headings={(46, 1): ('දොහළකණ්ඩො.', 'දෝහළ කාණ්ඩ යි.'), (49, 6): ('මණිකණ්ඩො.', 'මණිකාණ්ඩ යි.'), (51, 3): ('අක්ඛකණ්ඩො.', 'ද්\u200dයුතකාණ්ඩ යි.'), (51, 13): ('ඝරාවාසපඤ්හො.', 'ගෘහවාස ප්\u200dරශ්න යි.'), (53, 4): ('පෙක්ඛනකණ්ඩො.', 'පෙක්ඛන කාණ්ඩ යි.'), (57, 8): ('රාජවසතිකණ්ඩං.', 'රාජවසතිකාණ්ඩ යි.'), (60, 6): ('අන්තරපෙය්යාලො.', 'අන්තරපෙය්\u200dයාලය.'), (63, 4): ('සාධුනරධම්මකණ්ඩං.', 'සාධුනරධම්ම කාණ්ඩ යි.'), (64, 8): ('කාළාගිරිකණ්ඩං.', 'කාළාගිරි කාණ්ඩය යි.')}
    continuations={(p,i+1):v+1 for (p,i),v in ranges.items()}
    cid='jat226-vagga-01';ref='jat226.8';segments=[];number=5476;range_count=0;heading_count=0
    chapters=[dict(id=cid,number=1,pali='මහානිපාතො',sinhala='මහා නිපාතය',english='Mahānipāta')]
    for p in range(39,73):
        page=pages[p];a,b=(page[lang]['entries'] for lang in ('pali','sinh'))
        if len(a)!=len(b):raise ValueError('Unpaired Vidhura lane')
        for i,(x,y) in enumerate(zip(a,b)):
            pos=p,i
            if pos<(39,1) or pos>(72,7):continue
            if pos in headings:
                if not exact(p,i,'heading',1,headings[pos]):raise ValueError('Unaligned Vidhura heading')
                heading_count+=1
                continue
            m=NUMBER.fullmatch(x['text'])
            if x['type']!='gatha' or x.get('level')!=1 or y['type']!='paragraph' or not m:raise ValueError(f'Unaligned Vidhura row {p}-{i}')
            v=int(m[1])
            if pos in continuations:
                if v!=continuations[pos] or number!=v+1 or y['text']!='':raise ValueError('Unaligned Vidhura continuation')
                continue
            if v!=number:raise ValueError('Nonconsecutive Vidhura stanza')
            fields=dict(source_page=p,source_entry=i,printed_page=page['pageNum'],native_verse_number=number)
            if pos in ranges:
                if ranges[pos]!=v or not y['text'].startswith(f'{v}-{v+1}. ') or a[i+1]['type']!='gatha' or a[i+1].get('level')!=1 or not a[i+1]['text'].startswith(f'{v+1}. ') or b[i+1]['type']!='paragraph' or b[i+1]['text']!='':raise ValueError('Unaligned Vidhura range')
                coord=lambda j:dict(page_idx=p,entry_idx=j)
                fields.update(build_multirow_receipt(book,dict(pali=[coord(i),coord(i+1)],sinhala=[coord(i)])),native_verse_end=v+1)
                number+=2;range_count+=1
            else:
                n=NUMBER.fullmatch(y['text'])
                if not n or int(n[1])!=v:raise ValueError(f'Unaligned Vidhura translation {p}-{i}')
                fields.update(pali=x['text'],sinhala=y['text'],bjt_anchor=native_anchor(file,pos));number+=1
            segments.append(dict(id=f'{ref}#s{v}',sutta_id=ref,chapter_id=cid,type='gatha',anchor_origin='native_bjt_paired_row',**fields))
    if len(segments)!=321 or number!=5799 or range_count!=2 or heading_count!=9:raise ValueError('Incomplete Vidhura scope')
    suttas=[dict(id=ref,chapter_id=cid,pali='විධුරජාතකං',sinhala='විධුර ජාතකය',english='Vidhurajātakaṃ',heading_anchor=native_anchor(file,(39,0)),anchor_origin='bjt_heading_fallback',segment_count=321,first_segment_ref=segments[0]['id'],bjt_anchor=segments[0]['bjt_anchor'])]
    return dict(chapters=chapters,suttas=suttas,segments=segments,gatha_rows=323,prose_rows=0,range_receipts=2,editorial_labels_excluded=9,recitation_markers_excluded=0)


def build_jataka_maha_ummagga(raw,_crosswalk=None):
    """Mahānipāta story 9 only: 313 numbered stanzas, 310 exact bilingual receipts."""
    from source_ranges import build_multirow_receipt
    book=json.loads(raw);pages=book['pages'];file='kn-jat-22-6'
    def exact(p,i,typ,level,texts):
        return all(x.get('type')==typ and x.get('level')==level and x.get('text')==t for x,t in zip((pages[p][lang]['entries'][i] for lang in ('pali','sinh')),texts))
    if (book.get('filename')!=file or len(pages)!=103
        or not exact(72,8,'centered',1,('විධුරපණ්ඩිතජාතකං අට්ඨමං.','අටවන විධුරපණ්ඩිත ජාතක යි.'))
        or not exact(73,0,'heading',2,('9. උම්මග්ගජාතකං','9. උම්මග්ග ජාතකය'))
        or not exact(102,11,'centered',1,('මහාඋම්මග්ගජාතකං නවමං.','නවවැනි මහාඋම්මග්ග ජාතක යි.'))):
        raise ValueError('Unexpected Mahānipāta Ummagga boundaries')
    ranges={(76,4):5826,(100,2):6082,(101,0):6091}
    markers={(73, 2): ('heading', 'සත්තදාරකපඤ්හා.', 'සත්දරු පැනය.'), (73, 4): ('heading', 'ගද්රභපඤ්හො.', 'ගද්\u200dරභ පැනය.'), (73, 5): ('centered', 'එකූනවීසතිපඤ්හා නිට්ඨිතා.', 'එකුන්විසි පැන නිමි.'), (73, 8): ('heading', 'කකණ්ටක පඤ්හො.', 'කකණ්ටක පැනය.'), (73, 11): ('heading', 'සිරිකාලකණ්ණි පඤ්හො.', 'සිරිකාලකණ්ණි පැනය.'), (75, 2): ('heading', '(ද්වාදසනිපාතෙ) මෙණ්ඩකපඤ්හං.', '(ද්වාදශ නිපාතයෙහි) මෙණ්ඩක ප්\u200dරශ්නය යි.'), (78, 3): ('heading', 'වීසතිනිපාතෙ සිරිමන්ද පඤ්හො.', 'විංශති නිපාතයෙහි සිරිමන්\u200dද ප්\u200dරශ්නය යි.'), (78, 5): ('heading', 'ඡන්නපථපඤ්හො', 'ඡන්නපථ ප්\u200dරශ්නය යි.'), (79, 2): ('heading', 'ඛජ්ජොපණක පඤ්හො.', 'ඛජ්ජොපණක ප්\u200dරශ්නය යි.'), (80, 4): ('heading', 'භූරිපඤ්හො.', 'භූරි ප්\u200dරශ්නය යි.'), (80, 9): ('heading', 'දෙවතාපුච්ඡිත පඤ්හා.', 'දේවතා පුච්ඡිත ප්\u200dරශ්නයෝ යි.'), (83, 5): ('heading', 'වීසතිනිපාතෙ පඤ්චපණ්ඩිතපඤ්හො.', 'පඤ්චපණ්ඩිත ප්\u200dරශ්නය යි.'), (99, 6): ('heading', 'මහාඋම්මග්ගකණ්ඩං.', 'මහාඋම්මග්ග කාණ්ඩය යි.'), (102, 8): ('heading', 'දකරක්ඛසපඤ්හො.', 'උදකරාක්\u200dෂස ප්\u200dරශ්නය යි.')}
    continuations={(p,i+1):v+1 for (p,i),v in ranges.items()}
    cid='jat227-vagga-01';ref='jat227.9';segments=[];number=5799;range_count=0;marker_count=0
    chapters=[dict(id=cid,number=1,pali='මහානිපාතො',sinhala='මහා නිපාතය',english='Mahānipāta')]
    for p in range(73,103):
        page=pages[p];a,b=(page[lang]['entries'] for lang in ('pali','sinh'))
        if len(a)!=len(b):raise ValueError('Unpaired Ummagga lane')
        for i,(x,y) in enumerate(zip(a,b)):
            pos=p,i
            if not (73,0)<pos<(102,11):continue
            if pos in markers:
                typ,px,sy=markers[pos]
                if not exact(p,i,typ,1,(px,sy)):raise ValueError('Unaligned Ummagga marker')
                marker_count+=1;continue
            m=NUMBER.fullmatch(x['text'])
            if x['type']!='gatha' or x.get('level')!=1 or y['type']!='paragraph' or not m:raise ValueError(f'Unaligned Ummagga row {p}-{i}')
            v=int(m[1])
            if pos in continuations:
                if v!=continuations[pos] or number!=v+1 or y['text']!='':raise ValueError('Unaligned Ummagga continuation')
                continue
            if v!=number:raise ValueError('Nonconsecutive Ummagga stanza')
            fields=dict(source_page=p,source_entry=i,printed_page=page['pageNum'],native_verse_number=number)
            if pos in ranges:
                if ranges[pos]!=v or not y['text'].startswith(f'{v}-{v+1}. ') or a[i+1]['type']!='gatha' or a[i+1].get('level')!=1 or not a[i+1]['text'].startswith(f'{v+1}. ') or b[i+1]['type']!='paragraph' or b[i+1]['text']!='':raise ValueError('Unaligned Ummagga range')
                coord=lambda j:dict(page_idx=p,entry_idx=j)
                fields.update(build_multirow_receipt(book,dict(pali=[coord(i),coord(i+1)],sinhala=[coord(i)])),native_verse_end=v+1)
                number+=2;range_count+=1
            else:
                # The pinned 5848 Sinhala line has no space after its period. Preserve it verbatim.
                n=NUMBER.fullmatch(y['text']) if pos!=(79,6) else re.fullmatch(r'(5848)\.(\S[\s\S]*)',y['text'])
                if not n or int(n[1])!=v:raise ValueError(f'Unaligned Ummagga translation {p}-{i}')
                fields.update(pali=x['text'],sinhala=y['text'],bjt_anchor=native_anchor(file,pos));number+=1
            segments.append(dict(id=f'{ref}#s{v}',sutta_id=ref,chapter_id=cid,type='gatha',anchor_origin='native_bjt_paired_row',**fields))
    if len(segments)!=310 or number!=6112 or range_count!=3 or marker_count!=14:raise ValueError('Incomplete Ummagga scope')
    suttas=[dict(id=ref,chapter_id=cid,pali='උම්මග්ගජාතකං',sinhala='උම්මග්ග ජාතකය',english='Ummaggajātakaṃ',heading_anchor=native_anchor(file,(73,0)),anchor_origin='bjt_heading_fallback',segment_count=310,first_segment_ref=segments[0]['id'],bjt_anchor=segments[0]['bjt_anchor'])]
    return dict(chapters=chapters,suttas=suttas,segments=segments,gatha_rows=313,prose_rows=0,range_receipts=3,editorial_labels_excluded=14,recitation_markers_excluded=0)


def build_jataka_maha_vessantara(raw,_crosswalk=None):
    """Mahānipāta story 10: 793 present numbered stanzas, 781 exact bilingual receipts. Native numbering omits 6792 in both lanes."""
    from source_ranges import build_multirow_receipt
    book=json.loads(raw);pages=book['pages'];file='kn-jat-22-10'
    def exact(p,i,typ,level,texts):
        return all(x.get('type')==typ and x.get('level')==level and x.get('text')==t for x,t in zip((pages[p][lang]['entries'][i] for lang in ('pali','sinh')),texts))
    if (book.get('filename')!=file or len(pages)!=67
        or not exact(0,0,'heading',2,('10. මහාවෙස්සන්තරජාතකං','10. මහාවෙස්සන්තර ජාතකය'))
        or not exact(66,7,'centered',1,('මහාවෙස්සන්තරජාතකං.','මහාවෙස්සන්තර ජාතක යි.'))
        or not exact(66,8,'centered',2,('මහානිපාතවණ්ණනා නිට්ඨිතා.','මහානිපාත වර්‍ණනා නිමි.'))
        or not exact(66,9,'centered',3,('ජාතකපාළි සමත්තා.','ජාතක පෙළ සමාප්ත යි.'))):
        raise ValueError('Unexpected Mahānipāta Vessantara boundaries')
    ranges={(12, 5): (6261, '6261-62. '), (12, 7): (6263, '6263-6264. '), (12, 9): (6265, '6265-6266. '), (12, 11): (6267, '6267-6268. '), (15, 4): (6299, '6299-6300. '), (18, 9): (6338, '6338-6339. '), (21, 5): (6369, '6369-6370. '), (22, 1): (6376, '6376-6377. '), (55, 1): (6770, '6770-6771. '), (58, 7): (6813, '6813-6814. '), (58, 9): (6815, '6815-6816. '), (60, 7): (6835, '6835-6836. ')};markers={(1, 3): ('heading', 'දසවරගාථා.', 'දසවර ගාථා යි.'), (7, 13): ('heading', 'හිමවන්තවණ්ණනා.', 'හිමවත් වැනුම යි.'), (18, 4): ('heading', 'දානකණ්ඩං නිට්ඨිතං.', 'දාන කාණ්ඩය යි.'), (22, 4): ('centered', 'වනප්පවෙසනඛණ්ඩං නිට්ඨිතං.', 'වනප්\u200dරවේශ කාණ්ඩය නිමි.'), (27, 8): ('heading', 'ජූජකපබ්බං නිට්ඨිතං.', 'ජූජක පර්\u200dවය යි.'), (30, 5): ('heading', 'චූළවනවණ්ණනා නිට්ඨිතා.', 'සුළුවන වැනුම යි.'), (36, 12): ('heading', 'මහාවනවණ්ණනා නිට්ඨිතා.', 'මහවන වැනුම යි.'), (44, 7): ('heading', 'කුමාරපබ්බං.', 'කුමාර පර්\u200dවය යි.'), (51, 5): ('heading', 'මද්දිපබ්බං නිට්ඨිතං.', 'මද්\u200dරී පර්\u200dවය යි.'), (54, 9): ('heading', 'සක්කපබ්බං නිට්ඨිතං.', 'ශක්\u200dර පර්\u200dවය යි.'), (60, 4): ('heading', 'මහාරාජපබ්බං නිට්ඨිතං.', 'මහාරාජ පර්\u200dවය යි.'), (62, 13): ('heading', 'ඡක්ඛත්තියපබ්බං.', 'ෂට්ක්\u200dෂත්\u200dරිය කාණ්ඩය යි.'), (66, 6): ('centered', 'නගරඛණ්ඩො', 'නගර කාණ්ඩ යි.')};spacing={(8, 1): 6211, (16, 6): 6312, (24, 9): 6407, (32, 3): 6494, (39, 10): 6585}
    continuations={(p,i+1):v+1 for (p,i),(v,_) in ranges.items()}
    cid='jat228-vagga-01';ref='jat228.10';segments=[];number=6112;range_count=0;marker_count=0;gap_count=0
    chapters=[dict(id=cid,number=1,pali='මහානිපාතො',sinhala='මහා නිපාතය',english='Mahānipāta')]
    for p,page in enumerate(pages):
        a,b=(page[lang]['entries'] for lang in ('pali','sinh'))
        if len(a)!=len(b):raise ValueError('Unpaired Vessantara lane')
        for i,(x,y) in enumerate(zip(a,b)):
            pos=p,i
            if not (0,0)<pos<(66,7):continue
            if pos in markers:
                typ,px,sy=markers[pos]
                if not exact(p,i,typ,1,(px,sy)):raise ValueError('Unaligned Vessantara marker')
                marker_count+=1;continue
            m=NUMBER.fullmatch(x['text'])
            if x['type']!='gatha' or x.get('level')!=1 or y['type']!='paragraph' or not m:raise ValueError(f'Unaligned Vessantara row {p}-{i}')
            v=int(m[1])
            if pos in continuations:
                if v!=continuations[pos] or number!=v+1 or y['text']!='':raise ValueError('Unaligned Vessantara continuation')
                continue
            if pos==(57,0):
                if number!=6792 or v!=6793:raise ValueError('Unexpected native gap')
                number+=1;gap_count+=1
            if v!=number:raise ValueError('Nonconsecutive Vessantara stanza')
            fields=dict(source_page=p,source_entry=i,printed_page=page['pageNum'],native_verse_number=number)
            if pos in ranges:
                expected,prefix=ranges[pos]
                if expected!=v or not y['text'].startswith(prefix) or a[i+1]['type']!='gatha' or a[i+1].get('level')!=1 or not a[i+1]['text'].startswith(f'{v+1}. ') or b[i+1]['type']!='paragraph' or b[i+1]['text']!='':raise ValueError('Unaligned Vessantara range')
                coord=lambda j:dict(page_idx=p,entry_idx=j)
                fields.update(build_multirow_receipt(book,dict(pali=[coord(i),coord(i+1)],sinhala=[coord(i)])),native_verse_end=v+1)
                number+=2;range_count+=1
            else:
                n=re.fullmatch(r'([1-9]\d*)\.(\S[\s\S]*)',y['text']) if pos in spacing else NUMBER.fullmatch(y['text'])
                if not n or int(n[1])!=v or (pos in spacing and spacing[pos]!=v):raise ValueError(f'Unaligned Vessantara translation {p}-{i}')
                fields.update(pali=x['text'],sinhala=y['text'],bjt_anchor=native_anchor(file,pos));number+=1
            segments.append(dict(id=f'{ref}#s{v}',sutta_id=ref,chapter_id=cid,type='gatha',anchor_origin='native_bjt_paired_row',**fields))
    if len(segments)!=781 or number!=6906 or range_count!=12 or marker_count!=13 or gap_count!=1:raise ValueError('Incomplete Vessantara scope')
    suttas=[dict(id=ref,chapter_id=cid,pali='මහාවෙස්සන්තරජාතකං',sinhala='මහාවෙස්සන්තර ජාතකය',english='Mahāvessantarajātakaṃ',heading_anchor=native_anchor(file,(0,0)),anchor_origin='bjt_heading_fallback',segment_count=781,first_segment_ref=segments[0]['id'],bjt_anchor=segments[0]['bjt_anchor'])]
    return dict(chapters=chapters,suttas=suttas,segments=segments,gatha_rows=793,prose_rows=0,range_receipts=12,editorial_labels_excluded=13,recitation_markers_excluded=0)
