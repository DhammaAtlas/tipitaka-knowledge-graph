"""Pinned seventh Mahāniddesa chapter, distinct paired native recitation rows."""
import json,re
from collections import Counter
from source_ranges import native_anchor
FILE='kn-mn-6'
HEADINGS={(14,9):1,(17,0):2,(19,0):3,(20,4):4,(22,3):5,(23,3):6,(24,4):7,(26,3):8,(27,4):9,(28,5):10}
ROOTS={(p,i+1) for p,i in HEADINGS}
REPEATS={(16,6),(18,5),(20,3),(22,2),(23,2),(24,3),(26,2),(27,3),(28,4),(29,2)}
TRANSITIONS={(p,i-1) for p,i in REPEATS if (p,i)!=(16,6)}
COUNTS=(11,4,7,5,6,5,7,3,6,7,7,3,6,7,9,9)
SIZES=[11,8,6,6,3,5,6,4,5,4]
def build_mahaniddesa_tissametteyya(raw,_crosswalk):
    b=json.loads(raw);pages=b['pages']
    def fail(x):raise ValueError('Tissametteyya alignment: '+x)
    if b.get('filename')!=FILE or len(pages)!=152 or [p['pageNum'] for p in pages[14:30]]!=list(range(190,222,2)):fail('edition')
    pair=lambda p,i:tuple(pages[p][l]['entries'][i] for l in ('pali','sinh'))
    clean=lambda x:x.replace('\u200c','').replace('\u200d','')
    for p,i,pa,si,t,level in [(14,7,'තිස්සමෙත්තෙය්යසුත්තනිද්දෙසො','තිස්‌සමෙත්‌තෙය්‍යසූත්‍රනිර්දේශය','heading',2),(29,3,'තිස්සමෙත්තෙය්යසුත්තනිද්දෙසො සත්තමො.','සත්වැනි තිස්සමෙත්තෙය්‍ය සූත්‍රනිර්දේශය යි.','centered',1),(29,5,'පසූරසුත්තනිද්දෙසො','පසූරසූත්‍රනිර්දේශය','heading',2)]:
        if any(x['type']!=t or x.get('level')!=level or clean(x['text'])!=clean(v) for x,v in zip(pair(p,i),(pa,si))):fail(f'boundary {p}:{i}')
    for p,i,number in [(14,6,'7.'),(29,4,'8.')]:
        if any(x['text']!=number or x['type']!='centered' for x in pair(p,i)):fail('chapter number')
    if any(x['type']!='unindented' or clean(x['text'])!=clean(v) for x,v in zip(pair(14,8),('අථ තිස්සමෙත්තෙය්යසුත්තනිද්දෙසො වුච්චති:{2}','ඉක්බිති තිස්සමෙත්තෙය්‍යසූත්‍රනිර්‍දෙශය කියනු ලැබේ.'))):fail('opening attribution')
    cid='mnd7-vagga-1';ch=[dict(id=cid,number=7,english='Tissametteyyasuttaniddesa (Exposition of the Tissametteyyasutta)',pali=pair(14,7)[0]['text'],sinhala=pair(14,7)[1]['text'])]
    suttas=[];segments=[];active=None;n=0
    for p,count in enumerate(COUNTS,14):
        a,y=(pages[p][l]['entries'] for l in ('pali','sinh'))
        if len(a)!=count or len(y)!=count:fail(f'row count {p}')
        for i,(x,z) in enumerate(zip(a,y)):
            c=p,i
            if (p==14 and i<9) or (p==29 and i>=3):continue
            if c in HEADINGS:
                sect=HEADINGS[c]
                if any(r['type']!='heading' or r.get('level')!=1 or r['text']!=f'7. {sect}.' for r in (x,z)):fail(f'section {c}')
                if active:active['segment_count']=n
                active=dict(id=f'mnd7.{sect}',chapter_id=cid,pali=f'තිස්සමෙත්තෙය්යසුත්තනිද්දෙසො {sect}',sinhala=f'තිස්සමෙත්තෙය්‍ය සූත්‍රනිර්දේශය {sect}',english=f'Tissametteyyasuttaniddesa · exposition section {sect}',heading_anchor=native_anchor(FILE,c),anchor_origin='bjt_heading_fallback')
                suttas.append(active);n=0;continue
            if c in REPEATS:
                if x['type']!='gatha' or z['type']!='paragraph' or not re.search(r'-\s*පෙ\s*-',z['text']):fail(f'reprise {c}')
                continue
            if c in TRANSITIONS:
                if x['type']!='unindented' or z['type']!='unindented' or x['text']!='තෙනාහ භගවා:' or not z['text'].strip():fail(f'attribution {c}')
                continue
            types=('gatha','paragraph') if c in ROOTS else ('paragraph','paragraph')
            if not active or (x['type'],z['type'])!=types or not x['text'].strip() or not z['text'].strip():fail(f'row {c}')
            role='root_verse' if c in ROOTS else 'exposition'
            n+=1;ref=f"{active['id']}#s{n:02d}";anchor=native_anchor(FILE,c)
            if n==1:active.update(first_segment_ref=ref,bjt_anchor=anchor)
            segments.append(dict(id=ref,sutta_id=active['id'],chapter_id=cid,type=x['type'],passage_role=role,source_page=p,source_entry=i,printed_page=pages[p]['pageNum'],pali=x['text'],sinhala=z['text'],bjt_anchor=anchor,anchor_origin='native_bjt_paired_row'))
    active['segment_count']=n
    if [s['segment_count'] for s in suttas]!=SIZES or Counter(r['passage_role'] for r in segments)!=dict(root_verse=10,exposition=48):fail('coverage')
    return dict(chapters=ch,suttas=suttas,segments=segments,gatha_rows=10,prose_rows=48,range_receipts=0,editorial_labels_excluded=14+len(TRANSITIONS),recitation_markers_excluded=10)
