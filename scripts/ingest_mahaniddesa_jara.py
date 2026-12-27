"""Pinned sixth Mahāniddesa chapter; paired substantive rows, no reconstructed reprises."""
import json,re
from collections import Counter
from source_ranges import native_anchor
FILE='kn-mn-6'
HEADINGS={(0,3):1,(3,5):2,(4,4):3,(6,3):4,(6,10):5,(7,5):6,(8,4):7,(10,5):8,(12,2):9,(12,9):10}
ROOTS={(p,i+1) for p,i in HEADINGS}
REPEATS={(3,4),(4,3),(6,2),(6,9),(7,4),(8,3),(10,4),(12,1),(12,8),(14,4)}
TRANSITIONS={(p,i-1) for p,i in REPEATS}|{(3,9)}
RESTATEMENTS={(3,2),(5,1)}
CONCLUSIONS={(1,2),(1,5)}
QUOTED_PROSE={(1,7),(3,10),(14,0)}
COUNTS=(13,8,8,11,8,7,13,8,6,3,8,5,11,2,11)
SIZES=[27,6,10,4,5,4,7,7,4,6]
def build_mahaniddesa_jara(raw,_crosswalk):
    b=json.loads(raw);pages=b['pages']
    def fail(x):raise ValueError('Jarā alignment: '+x)
    if b.get('filename')!=FILE or len(pages)!=152 or [p['pageNum'] for p in pages[:15]]!=list(range(162,192,2)):fail('edition')
    pair=lambda p,i:tuple(pages[p][l]['entries'][i] for l in ('pali','sinh'))
    clean=lambda x:x.replace('\u200c','').replace('\u200d','').replace('‍','')
    for p,i,pa,si,t,level in [(0,1,'ජරාසුත්තනිද්දෙසො','ජරාසූත්‍රනිර්දේශය','heading',2),(14,5,'ජරාසුත්තනිද්දෙසො ඡට්ඨො.','සවැනි වූ ජරාසූත්‍රනිර්‍දෙශය යි.','centered',1),(14,7,'තිස්සමෙත්තෙය්යසුත්තනිද්දෙසො','තිස්‌සමෙත්‌තෙය්‍යසූත්‍රනිර්දේශය','heading',2)]:
        if any(x['type']!=t or x.get('level')!=level or clean(x['text'])!=clean(v) for x,v in zip(pair(p,i),(pa,si))):fail(f'boundary {p}:{i}')
    for p,i,number in [(0,0,'6.'),(14,6,'7.')]:
        if any(x['text']!=number or x['type']!='centered' for x in pair(p,i)):fail('chapter number')
    if any(x['type']!='unindented' or clean(x['text'])!=clean(v) for x,v in zip(pair(0,2),('අථ ජරාසුත්තනිද්දෙසො{1} වුච්චති:','ඉක්බිති ජරාසූත්‍රනිර්‍දෙශය කියනු ලැබේ:'))):fail('opening attribution')
    cid='mnd6-vagga-1';ch=[dict(id=cid,number=6,english='Jarāsuttaniddesa (Exposition of the Jarāsutta)',pali=pair(0,1)[0]['text'],sinhala=pair(0,1)[1]['text'])]
    suttas=[];segments=[];active=None;n=0
    for p,count in enumerate(COUNTS):
        a,y=(pages[p][l]['entries'] for l in ('pali','sinh'))
        if len(a)!=count or len(y)!=count:fail(f'row count {p}')
        for i,(x,z) in enumerate(zip(a,y)):
            c=p,i
            if (p==0 and i<3) or (p==14 and i>=5):continue
            if c in HEADINGS:
                sect=HEADINGS[c]
                if any(r['type']!='heading' or r.get('level')!=1 or r['text']!=f'6. {sect}.' for r in (x,z)):fail(f'section {c}')
                if active:active['segment_count']=n
                active=dict(id=f'mnd6.{sect}',chapter_id=cid,pali=f'ජරාසුත්තනිද්දෙසො {sect}',sinhala=f'ජරාසූත්‍රනිර්දේශය {sect}',english=f'Jarāsuttaniddesa · exposition section {sect}',heading_anchor=native_anchor(FILE,c),anchor_origin='bjt_heading_fallback')
                suttas.append(active);n=0;continue
            if c in REPEATS:
                if x['type']!='gatha' or z['type']!='paragraph' or not re.search(r'-\s*පෙ\s*-',z['text']):fail(f'reprise {c}')
                continue
            if c in TRANSITIONS:
                if x['type']!='unindented' or z['type']!='unindented' or x['text']!=('වුත්තං හෙතං භගවතා:' if c==(3,9) else 'තෙනාහ භගවා:') or not z['text'].strip():fail(f'attribution {c}')
                continue
            if c in RESTATEMENTS:
                if (x['type'],z['type'])!=('unindented','unindented') or (c==(5,1) and (x['text']!='මරණෙනපි තං පහීයති.' or z['text'].strip())) or (c==(3,2) and (x['text']!='අථ ඛො සො ජරසාව මීයති' or not z['text'].strip())):fail(f'restatement {c}')
                continue
            types=('unindented','unindented') if c in CONCLUSIONS else None
            if not active or not x['text'].strip() or not z['text'].strip() or ((x['type'],z['type'])!=types if types else (x['type'],z['type']) not in {('paragraph','paragraph'),('gatha','paragraph')}):fail(f'row {c}')
            if c in ROOTS and x['type']!='gatha':fail(f'root {c}')
            role='root_verse' if c in ROOTS else 'quoted_verse' if x['type']=='gatha' else 'quoted_prose' if c in QUOTED_PROSE else 'exposition'
            n+=1;ref=f"{active['id']}#s{n:02d}";anchor=native_anchor(FILE,c)
            if n==1:active.update(first_segment_ref=ref,bjt_anchor=anchor)
            segments.append(dict(id=ref,sutta_id=active['id'],chapter_id=cid,type=x['type'],passage_role=role,source_page=p,source_entry=i,printed_page=pages[p]['pageNum'],pali=x['text'],sinhala=z['text'],bjt_anchor=anchor,anchor_origin='native_bjt_paired_row'))
    active['segment_count']=n
    if [s['segment_count'] for s in suttas]!=SIZES or Counter(r['passage_role'] for r in segments)!=dict(root_verse=10,quoted_verse=21,quoted_prose=3,exposition=46):fail('coverage')
    return dict(chapters=ch,suttas=suttas,segments=segments,gatha_rows=31,prose_rows=49,range_receipts=0,editorial_labels_excluded=14+len(TRANSITIONS)+len(RESTATEMENTS),recitation_markers_excluded=10)
