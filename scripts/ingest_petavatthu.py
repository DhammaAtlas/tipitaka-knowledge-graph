"""Petavatthu Uragavagga: bind exact native chapter, poem and bilingual verse rows."""
import json
import re
from source_ranges import native_anchor, build_multirow_receipt

FILE = 'kn-pv'
TITLES = ('The Field Simile','The Pig-faced Ghost','The Foul-mouthed Ghost',
          'The Flour Doll','Outside the Walls','The Eater of Five Sons',
          'The Eater of Seven Sons','The Ox','The Master Weaver',
          'The Hairless Ghost','The Elephant','The Snake')
NOTES = {(0,10),(0,12),(1,1),(1,3),(3,1),(3,3),(3,7),(3,9),(3,16),
         (4,0),(4,13),(5,0),(5,3),(5,10),(5,13),(6,1),(6,3),(6,5),(6,12),
         (7,5),(7,8),(8,1),(8,9),(8,12),(9,1),(9,4),(9,7)}

def build_petavatthu_uraga(raw, _crosswalk):
    book=json.loads(raw)
    pages=book['pages']
    if book.get('filename')!=FILE or len(pages)!=80:
        raise ValueError('Unexpected Petavatthu source')
    def pair(p,i): return tuple(pages[p][lane]['entries'][i] for lane in ('pali','sinh'))
    for p,i,n in [(0,3,1),(10,0,2)]:
        if not all(x['type']=='heading' and x.get('level')==2 and x['text'].startswith(f'{n}. ') for x in pair(p,i)):
            raise ValueError('Unexpected Uragavagga boundary')
    for i,kind in enumerate(('centered','unindented','gatha'),11):
        a,s=pair(9,i)
        if a['type']!=kind or s['type']!=('paragraph' if i==13 else kind) or not all(x['text'].strip() for x in (a,s)):
            raise ValueError('Unexpected Uragavagga colophon')
    chp,chs=pair(0,3)
    chapter=dict(id='pv-vagga-01',number=1,pali=chp['text'],sinhala=chs['text'],english='Uragavagga · Chapter on the Snake')
    poems=[];segments=[];current=[];k=0;n=1;notes=set()
    for p,page in enumerate(pages[:10]):
        a,s=(page[l]['entries'] for l in ('pali','sinh'))
        if len(a)!=len(s) or (p==9 and len(a)!=14):
            raise ValueError('Unexpected Uragavagga lane size')
        for i,(left,right) in enumerate(zip(a,s)):
            pos=(p,i)
            if not (0,3)<pos<(9,11): continue
            pl,si=left['text'],right['text']
            if pos in NOTES:
                if k!=len(poems)+1 or left['type']!=('gatha' if pos==(5,0) else 'paragraph') or pl or right['type']!='paragraph' or not si.strip().startswith('('):
                    raise ValueError(f'Changed Sinhala editorial row {pos}')
                notes.add(pos)
                continue
            if left['type']=='centered':
                if current or k!=len(poems) or k>=len(TITLES): raise ValueError(f'Invalid Uragavagga poem at {pos}')
                k+=1
                if not all(t['type']=='centered' and t.get('level')==1 and t['text']==f'1. {k}.' for t in (left,right)):
                    raise ValueError(f'Invalid Uragavagga poem marker {pos}')
                continue
            sid=f'pv1.{k}'
            if k!=len(poems)+1: raise ValueError(f'Unscoped Uragavagga row {pos}')
            if left['type']=='heading':
                if not current or not all(t['type']=='heading' and t.get('level')==1 and t['text'].strip() for t in (left,right)):
                    raise ValueError(f'Invalid Uragavagga poem title {pos}')
                poems.append(dict(id=sid,chapter_id=chapter['id'],english=TITLES[k-1],pali=pl,sinhala=si,
                      heading_anchor=native_anchor(FILE,pos),first_segment_ref=current[0]['id'],bjt_anchor=current[0]['bjt_anchor'],
                      anchor_origin='bjt_heading_fallback',segment_count=len(current)))
                segments.extend(current);current=[]
                continue
            expected=f'{n}.'; translation=f'{n}' if pos==(5,11) else expected
            if (left['type']!='gatha' or right['type']!='paragraph' or
                 not pl.startswith(expected+' ') or not si.startswith(translation+' ') or
                 not pl.removeprefix(expected).strip() or not si.removeprefix(translation).strip() or
                 re.findall(r'^(\d+)\.\s*\S',pl,re.M)!=[str(n)]):
                raise ValueError(f'Unexpected paired Uragavagga verse {n} at {pos}')
            current.append(dict(id=f'{sid}#s{len(current)+1:02d}',chapter_id=chapter['id'],sutta_id=sid,
                type='gatha',pali=pl,sinhala=si,bjt_anchor=native_anchor(FILE,pos),anchor_origin='native_bjt_paired_row',
                source_page=p,source_entry=i,printed_page=page['pageNum'],native_verse_number=n))
            n+=1
    if current or notes!=NOTES or (n,len(poems),len(segments))!=(95,12,94):
        raise ValueError('Unexpected Uragavagga receipt extent')
    return dict(chapters=[chapter],suttas=poems,segments=segments,gatha_rows=94,prose_rows=0,
                range_receipts=0,editorial_labels_excluded=len(notes))


def build_petavatthu_ubbari(raw, _crosswalk):
    """Reconstruct the second vagga with explicitly checked shared translations."""
    book=json.loads(raw)
    pages=book['pages']
    if book.get('filename')!=FILE or len(pages)!=80:
        raise ValueError('Unexpected Petavatthu source')
    def pair(p,i):
        return tuple(pages[p][l]['entries'][i] for l in ('pali','sinh'))
    for p,n in ((10,2),(37,3)):
        if not all(r['type']=='heading' and r.get('level')==2 and r['text'].startswith(f'{n}. ') for r in pair(p,0)):
            raise ValueError('Unexpected Ubbarīvagga boundary')
    for i,types in enumerate((('centered','centered'),('unindented','unindented'),('gatha','paragraph')),11):
        if not all(r['type']==t and r['text'].strip() for r,t in zip(pair(36,i),types)):
            raise ValueError('Unexpected Ubbarīvagga chapter tally')
    a,b=pair(10,0)
    ch=dict(id='pv-2-vagga-02',number=2,pali=a['text'],sinhala=b['text'],english='Ubbarīvagga · Chapter on Ubbarī')
    titles=('Saṃsāramocaka','Sāriputta’s Mother','Mattā','Nandā','Maṭṭakuṇḍalī','Kaṇha',
            'Dhanapāla','The Lesser Treasurer','Aṅkura','Uttara’s Mother','Sutta','Kaṇṇamuṇḍa','Ubbarī')
    ranges={117:119,174:175,176:177,231:232,234:235,300:301,317:318,324:325,340:341,355:358,359:360,375:376}
    rows=[]
    for p in range(10,37):
        pl,si=(pages[p][l]['entries'] for l in ('pali','sinh'))
        if len(pl)!=len(si) or p==36 and len(pl)!=14:
            raise ValueError('Unexpected Ubbarīvagga page')
        rows.extend(((p,i),x,y) for i,(x,y) in enumerate(zip(pl,si)) if (10,0)<(p,i)<(36,11))
    n=95; k=0; i=0; notes=0; rangecount=0; numbered_prose=0; recitations=0
    current=[]; poems=[]; segments=[]
    while i<len(rows):
        pos,pl,si=rows[i]; i+=1
        p,s=pl['text'],si['text']
        done=len(poems)
        if pos==(25,8):
            if done!=8 or current or (p,s)!=('භාණවාරං පඨමං.','පළමුවන බණවර නිමි.') or not all(x['type']=='centered' and x.get('level')==1 for x in (pl,si)):
                raise ValueError('Unexpected Ubbarīvagga recitation cue')
            recitations+=1; continue
        if pl['type']=='centered':
            if current or k!=done or k>=len(titles):
                raise ValueError(f'Unexpected marker at {pos}')
            k+=1
            if not all(x['type']=='centered' and x.get('level')==1 and x['text']==f'2. {k}.' for x in (pl,si)):
                raise ValueError(f'Wrong Ubbarīvagga poem at {pos}')
            continue
        sid=f'pv2.{k}'
        if k!=done+1: raise ValueError(f'No poem for Ubbarīvagga row {pos}')
        if not p:
            if pl['type'] not in ('paragraph','gatha') or si['type']!='paragraph' or not s.lstrip().startswith('('):
                raise ValueError(f'Non-editorial blank Pāli at {pos}')
            notes+=1; continue
        if pl['type']=='heading':
            if not current or not all(x['type']=='heading' and x.get('level')==1 and x['text'].strip() for x in (pl,si)):
                raise ValueError(f'Unexpected title at {pos}')
            poems.append(dict(id=sid,chapter_id=ch['id'],pali=p,sinhala=s,english=titles[k-1],
                 heading_anchor=native_anchor(FILE,pos),first_segment_ref=current[0]['id'],bjt_anchor=current[0]['bjt_anchor'],
                 anchor_origin='bjt_heading_fallback',segment_count=len(current)))
            segments.extend(current);current=[];continue
        kind='paragraph' if n in (158,168,178) else 'gatha'
        if pl['type']!=kind or si['type']!='paragraph' or not p.startswith(str(n)+(' ' if n==168 else '. ')):
            raise ValueError(f'Wrong Ubbarīvagga Pāli at {pos}, expected {n}')
        hi=ranges.get(n,n)
        expected=('-'.join(map(str,range(n,hi+1))) if n==355 else f'{n}-{hi}' if hi>n else str(n))+'.'
        tail=s.removeprefix(expected)
        if tail==s or not tail.strip() or (n not in (126,229,334) and not tail.startswith(' ')):
            raise ValueError(f'Wrong Ubbarīvagga translation at {pos}')
        data=dict(pali=p,sinhala=s,bjt_anchor=native_anchor(FILE,pos),anchor_origin='native_bjt_paired_row')
        if hi!=n:
            coords=[dict(page_idx=pos[0],entry_idx=pos[1])]
            for j in range(n+1,hi+1):
                other,x,y=rows[i];i+=1
                if x['type']!='gatha' or not x['text'].startswith(f'{j}. ') or y['type']!='paragraph' or y['text']!='':
                    raise ValueError(f'Wrong shared translation at {other}')
                coords.append(dict(page_idx=other[0],entry_idx=other[1]))
            data.update(build_multirow_receipt(book,dict(pali=coords,sinhala=coords[:1])),
                        native_verse_end=hi,anchor_origin='native_bjt_aligned_range')
            rangecount+=1
        numbered_prose+=int(kind=='paragraph')
        current.append(dict(id=f'{sid}#s{len(current)+1:02d}',chapter_id=ch['id'],sutta_id=sid,type=kind,
            source_page=pos[0],source_entry=pos[1],printed_page=pages[pos[0]]['pageNum'],native_verse_number=n,**data))
        n=hi+1
    if current or (n,len(poems),len(segments),notes,rangecount,numbered_prose,recitations)!=(392,13,282,80,12,3,1):
        raise ValueError(f'Unexpected Ubbarīvagga counts: {(n,len(poems),len(segments),notes,rangecount,numbered_prose,recitations)}')
    return dict(chapters=[ch],suttas=poems,segments=segments,gatha_rows=279,prose_rows=3,range_receipts=12,
                editorial_labels_excluded=80,recitation_markers_excluded=1)


def build_petavatthu_cula(raw, _crosswalk):
    """Reconstruct the third vagga with explicitly checked shared translations."""
    book=json.loads(raw)
    pages=book['pages']
    if book.get('filename')!=FILE or len(pages)!=80:
        raise ValueError('Unexpected Petavatthu source')
    def pair(p,i):
        return tuple(pages[p][l]['entries'][i] for l in ('pali','sinh'))
    for p,n in ((37,3),(49,4)):
        if not all(r['type']=='heading' and r.get('level')==2 and r['text'].startswith(f'{n}. ') for r in pair(p,0)):
            raise ValueError('Unexpected Cūḷavagga boundary')
    for i,types in enumerate((('centered','centered'),('unindented','unindented'),('gatha','paragraph')),15):
        if not all(r['type']==t and r['text'].strip() for r,t in zip(pair(48,i),types)):
            raise ValueError('Unexpected Cūḷavagga chapter tally')
    a,b=pair(37,0)
    ch=dict(id='pv-3-vagga-03',number=3,pali=a['text'],sinhala=b['text'],english='Cūḷavagga · Short Chapter')
    titles=('Abhijjamāna','Sānuvāsin','The Chariot Maker','Chaff','The Prince',
            'Seriṇī','The Deer Hunter','The Second Deer Hunter','The Corrupt Judge','The Reviler of Relics')
    ranges={424:425,428:429,464:465,477:478}
    rows=[]
    for p in range(37,49):
        pl,si=(pages[p][l]['entries'] for l in ('pali','sinh'))
        if len(pl)!=len(si) or p==48 and len(pl)!=18:
            raise ValueError('Unexpected Cūḷavagga page')
        rows.extend(((p,i),x,y) for i,(x,y) in enumerate(zip(pl,si)) if (37,0)<(p,i)<(48,15))
    n=392; k=0; i=0; notes=0; rangecount=0; numbered_prose=0; recitations=0
    current=[]; poems=[]; segments=[]
    while i<len(rows):
        pos,pl,si=rows[i]; i+=1
        p,s=pl['text'],si['text']
        done=len(poems)
        if pos==(42,4):
            if done!=3 or current or (p,s)!=('භාණවාරං දුතියං.','දෙවන බණවර යි.') or not all(x['type']=='centered' and x.get('level')==1 for x in (pl,si)):
                raise ValueError('Unexpected Cūḷavagga recitation cue')
            recitations+=1; continue
        if pl['type']=='centered':
            if current or k!=done or k>=len(titles):
                raise ValueError(f'Unexpected marker at {pos}')
            k+=1
            if not all(x['type']=='centered' and x.get('level')==1 and x['text']==f'3. {k}.' for x in (pl,si)):
                raise ValueError(f'Wrong Cūḷavagga poem at {pos}')
            continue
        sid=f'pv3.{k}'
        if k!=done+1: raise ValueError(f'No poem for Cūḷavagga row {pos}')
        if not p:
            if pos not in {(37,2),(40,13)} or pl['type'] not in ('paragraph','gatha') or si['type']!='paragraph' or not s.lstrip().startswith('('):
                raise ValueError(f'Non-editorial blank Pāli at {pos}')
            notes+=1; continue
        if pl['type']=='heading':
            if not current or not all(x['type']=='heading' and x.get('level')==1 and x['text'].strip() for x in (pl,si)):
                raise ValueError(f'Unexpected title at {pos}')
            poems.append(dict(id=sid,chapter_id=ch['id'],pali=p,sinhala=s,english=titles[k-1],
                 heading_anchor=native_anchor(FILE,pos),first_segment_ref=current[0]['id'],bjt_anchor=current[0]['bjt_anchor'],
                 anchor_origin='bjt_heading_fallback',segment_count=len(current)))
            segments.extend(current);current=[];continue
        kind='gatha'
        if pl['type']!=kind or si['type']!='paragraph' or not p.startswith(f'{n}. '):
            raise ValueError(f'Wrong Cūḷavagga Pāli at {pos}, expected {n}')
        hi=ranges.get(n,n)
        expected=(f'{n}-{hi}' if hi>n else str(n))+'.'
        tail=s.removeprefix(expected)
        if tail==s or not tail.strip() or not tail.startswith(' '):
            raise ValueError(f'Wrong Cūḷavagga translation at {pos}')
        data=dict(pali=p,sinhala=s,bjt_anchor=native_anchor(FILE,pos),anchor_origin='native_bjt_paired_row')
        if hi!=n:
            coords=[dict(page_idx=pos[0],entry_idx=pos[1])]
            for j in range(n+1,hi+1):
                other,x,y=rows[i];i+=1
                if x['type']!='gatha' or not x['text'].startswith(f'{j}. ') or y['type']!='paragraph' or y['text']!='':
                    raise ValueError(f'Wrong shared translation at {other}')
                coords.append(dict(page_idx=other[0],entry_idx=other[1]))
            data.update(build_multirow_receipt(book,dict(pali=coords,sinhala=coords[:1])),
                        native_verse_end=hi,anchor_origin='native_bjt_aligned_range')
            rangecount+=1
        numbered_prose+=int(kind=='paragraph')
        current.append(dict(id=f'{sid}#s{len(current)+1:02d}',chapter_id=ch['id'],sutta_id=sid,type=kind,
            source_page=pos[0],source_entry=pos[1],printed_page=pages[pos[0]]['pageNum'],native_verse_number=n,**data))
        n=hi+1
    if current or (n,len(poems),len(segments),notes,rangecount,numbered_prose,recitations)!=(526,10,130,2,4,0,1):
        raise ValueError(f'Unexpected Cūḷavagga counts: {(n,len(poems),len(segments),notes,rangecount,numbered_prose,recitations)}')
    return dict(chapters=[ch],suttas=poems,segments=segments,gatha_rows=130,prose_rows=0,range_receipts=4,
                editorial_labels_excluded=2,recitation_markers_excluded=1)


def build_petavatthu_maha(raw, _crosswalk):
    """The native fourth chapter has sixteen poems and 298 one-to-one verse pairs."""
    book=json.loads(raw)
    pages=book['pages']
    if book.get('filename')!=FILE or len(pages)!=80:
        raise ValueError('Unexpected Petavatthu source')
    def pair(page, entry):
        return tuple(pages[page][lane]['entries'][entry] for lane in ('pali','sinh'))
    a,b=pair(49,0)
    if not all(t['type']=='heading' and t.get('level')==2 and t['text'].startswith('4. ') for t in (a,b)):
        raise ValueError('Unexpected Mahāvagga opening')
    ch=dict(id='pv-4-vagga-04',number=4,pali=a['text'],sinhala=b['text'],english='Mahāvagga · Great Chapter')
    for i,kinds in enumerate((('centered','centered'),('unindented','unindented'),('gatha','paragraph'),('centered','centered')),14):
        if not all(t['type']==k and t['text'].strip() for t,k in zip(pair(79,i),kinds)):
            raise ValueError('Unexpected Petavatthu closing matter')
    titles=('Ambasakkhara','Serissaka','Nandaka','Revatī','Sugar Cane','The Prince',
            'The King’s Son','The Dung Eater','The Dung-Eating Ghost','A Group of Ghosts',
            'The Ghost of Pāṭaliputta','The Lotus Pool','The Mango Tree','Gathering Wealth',
            'The Treasurer’s Son','The Sixty Thousand Hammers')
    poems=[];segments=[];current=[];n=526;k=0;recitations=0
    for p in range(49,80):
        pl,si=(pages[p][lane]['entries'] for lane in ('pali','sinh'))
        if len(pl)!=len(si) or p==79 and len(pl)!=18:
            raise ValueError('Unexpected Mahāvagga lane size')
        for i,(a,b) in enumerate(zip(pl,si)):
            if not (49,0)<(p,i)<(79,14):
                continue
            x,y=a['text'],b['text']
            if (p,i)==(65,9):
                if len(poems)!=2 or current or (x,y)!=('භාණවාරං තතියං.','') or not all(t['type']=='centered' and t.get('level')==1 for t in (a,b)):
                    raise ValueError('Unexpected Mahāvagga recitation cue')
                recitations+=1
                continue
            if a['type']=='centered':
                if current or k!=len(poems) or k>=len(titles): raise ValueError('Unexpected Mahāvagga poem marker')
                k+=1
                if not all(t['type']=='centered' and t.get('level')==1 and t['text']==f'4. {k}.' for t in (a,b)):
                    raise ValueError('Invalid Mahāvagga poem marker')
                continue
            if k!=len(poems)+1: raise ValueError('Unscoped Mahāvagga row')
            sid=f'pv4.{k}'
            if a['type']=='heading':
                if not current or not all(t['type']=='heading' and t.get('level')==1 and t['text'].strip() for t in (a,b)):
                    raise ValueError('Unexpected Mahāvagga poem title')
                poems.append(dict(id=sid,chapter_id=ch['id'],pali=x,sinhala=y,english=titles[k-1],
                    heading_anchor=native_anchor(FILE,(p,i)),first_segment_ref=current[0]['id'],bjt_anchor=current[0]['bjt_anchor'],
                    anchor_origin='bjt_heading_fallback',segment_count=len(current)))
                segments.extend(current);current=[]
                continue
            prefix=f'{n}. '
            if a['type']!='gatha' or b['type']!='paragraph' or not all(t.startswith(prefix) and t[len(prefix):].strip() for t in (x,y)):
                raise ValueError(f'Invalid exact Mahāvagga pair {n} at {(p,i)}')
            current.append(dict(id=f'{sid}#s{len(current)+1:02d}',chapter_id=ch['id'],sutta_id=sid,
                type='gatha',pali=x,sinhala=y,bjt_anchor=native_anchor(FILE,(p,i)),anchor_origin='native_bjt_paired_row',
                source_page=p,source_entry=i,printed_page=pages[p]['pageNum'],native_verse_number=n))
            n+=1
    if current or (n,len(poems),len(segments),recitations)!=(824,16,298,1):
        raise ValueError('Unexpected Mahāvagga receipt extent')
    return dict(chapters=[ch],suttas=poems,segments=segments,gatha_rows=298,prose_rows=0,range_receipts=0,
                editorial_labels_excluded=0,recitation_markers_excluded=1)
