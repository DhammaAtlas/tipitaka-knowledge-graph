"""Reviewed nipātas in the second physical Theragāthā source."""
import csv
import json
import re
from source_ranges import build_multirow_receipt, native_anchor

FILE='kn-thag-11'
# chapter -> inclusive first page, exclusive last page, first verse, poems, English title
PLAN={11:(0,1,597,1,'Ekādasanipāta · Eleven-Verse Chapter'),
      12:(1,3,608,2,'Dvādasakanipāta · Twelve-Verse Chapter'),
      13:(3,5,632,1,'Terasanipāta · Thirteen-Verse Chapter'),
      14:(5,8,645,2,'Cuddasanipāta · Fourteen-Verse Chapter'),
      16:(8,11,673,2,'Soḷasanipāta · Sixteen-Verse Chapter'),
      20:(11,30,705,10,'Vīsatinipāta · Twenty-Verse Chapter'),
      30:(30,39,949,3,'Tiṃsanipāta · Thirty-Verse Chapter'),
      40:(39,43,1056,1,'Cattālīsanipāta · Forty-Verse Chapter'),
      50:(43,49,1096,1,'Paññāsanipāta · Fifty-Verse Chapter'),
      60:(49,55,1151,1,'Saṭṭhinipāta · Sixty-Verse Chapter'),
      70:(55,62,1220,1,'Mahānipāta · Great Chapter')}

def build_theragatha_middle(raw,tsv,n):
    book=json.loads(raw); pages=book['pages']
    if book['filename']!=FILE or len(pages)!=62:
        raise ValueError('Unexpected second Theragāthā source')
    start,stop,first,count,title=PLAN[n]
    for p,k in ((start,n),) if n==70 else ((start,n),(stop,{14:16,16:20,20:30,30:40,40:50,50:60,60:70}.get(n,n+1))):
        for l in ('pali','sinh'):
            h=pages[p][l]['entries'][0]
            if h.get('type')!='heading' or h.get('level')!=3 or not h['text'].startswith(f'{k}. '):
                raise ValueError('Unexpected middle Theragāthā boundary')
    speaker={(20,7):'බුදුහු:-',(20,9):'සෙල බ්‍රාහ්මණ:-',(20,12):'බුදුහු:-',(21,5):'බුදුහු:-'} if n==20 else {}
    starts=[(11,2),(12,11),(14,5),(16,1),(18,1),(20,1),(22,1),(23,10),(25,9),(27,11)]
    lengths=[21,21,22,25,24,24,24,26,28,29]
    if n==30:
        starts=[(30,2),(32,7),(35,5)]
        lengths=[32,36,39]
    excluded=set()
    table=[]
    for p in range(start,stop):
        a,b=(pages[p][l]['entries'] for l in ('pali','sinh'))
        if len(a)!=len(b):raise ValueError('Unreviewed middle Theragāthā page alignment')
        for e,(x,y) in enumerate(zip(a,b)):
            coord=(p,e)
            if coord in speaker:
                if x['text'] or (x['type'],y['type'],y['text'])!=('paragraph','paragraph',speaker[coord]):
                    raise ValueError('Unreviewed Sela speaker cue')
                excluded.add(coord)
            else:
                table.append((coord,x,y))
    if excluded!=set(speaker):raise ValueError('Missing Sela speaker cue')
    chapter=dict(id=f'thag-{n}-vagga-01',number=1,pali=table[0][1]['text'],sinhala=table[0][2]['text'],english=title)
    cst={}
    native_primary={1:(8,2),2:(9,6)}
    for r in csv.DictReader(tsv.decode('utf-8-sig').splitlines(),delimiter='\t'):
        # CST numbering at these exact coordinates is 15.x, not BJT 16.x.
        # Do not attribute any CST identifiers to this native BJT chapter.
        if n not in (16,20,30,40,50,60,70) and r['file']==FILE and (m:=re.fullmatch(rf'Thag {n}\.([1-9]\d*)',r['unit'])):
            i=int(m[1])
            if i in cst:raise ValueError('Duplicate middle Theragāthā crosswalk')
            cst[i]=(int(r['page']),int(r['entry']))
    suttas,segments=[],[]
    checked=set()
    for i,(_,a,b) in enumerate(table):
        m=re.fullmatch(rf'{n}\. 1\. ([1-9]\d*)\.',a['text'])
        if not m: continue
        k=len(suttas)+1
        if int(m[1])!=k or any(x.get('type')!='centered' or x.get('level')!=1 or x['text']!=a['text'] for x in (a,b)):
            raise ValueError('Middle Theragāthā poem marker mismatch')
        size=lengths[k-1] if n in (20,30) else 55 if n==50 else 69 if n==60 else 72 if n==70 else n
        verse_start=first+(sum(lengths[:k-1]) if n in (20,30) else (k-1)*n)
        values=table[i+1:i+size+2]
        end=table[i+size+2]
        # Godatta has no Thag 14.2 entry in this pinned CST crosswalk.
        # Use the exact paired native marker and first source row, not a guessed CST ID.
        fallback=(n,k)==(14,2) or n in (16,20,30,40,50,60,70)
        native=starts[k-1] if n in (20,30) else (55,2) if n==70 else (49,2) if n==60 else (43,2) if n==50 else (39,2) if n==40 else native_primary.get(k) if n==16 else (6,4)
        if fallback and (k in cst or values[0][0]!=native):
            raise ValueError('Unreviewed native BJT anchor')
        if len(values)!=size+1 or (not fallback and values[0][0]!=cst.get(k)) or any(h.get('type')!='heading' or h.get('level')!=1 for h in end[1:]):
            raise ValueError('Middle Theragāthā heading or crosswalk mismatch')
        for j,(pos,p,s) in enumerate(values[:-1]):
            v=verse_start+j
            # Sunīta 627–629 are numbered in both lanes but shifted by a
            # translation marker and carry-over. Validate the contiguous range,
            # never treat its printed row numbers as one-to-one alignments.
            if p['type']!='gatha' or s['type']!='paragraph' or not p['text'].startswith(f'{v}. ') or not s['text'].startswith('661.මිනිස්සු ' if n==14 and v==661 else '1111 කවරදා' if n==50 and v==1111 and pos==(44,5) else f'{v}. '):
                raise ValueError(f'Middle Theragāthā numbered passage mismatch at {pos}')
        _,p,s=values[-1]
        if p['type']!=('gatha' if n==11 else 'paragraph') or s['type']!='paragraph' or not p['text'].startswith('ඉත්ථං සුදං') or not s['text'].strip():
            raise ValueError('Middle Theragāthā attribution mismatch')
        sid=f'thag{n}.{k}'
        indexes=[[j] for j in range(size+1)]
        if n==12 and k==2:
            if [x[0] for x in values[7:10]]!=[(2,8),(2,9),(2,10)] or '__check translation here__' not in values[7][2]['text']:
                raise ValueError('Reviewed Sunīta alignment marker differs')
            indexes=indexes[:7]+[[7,8,9]]+indexes[10:]
        if n==40:
            if [x[0] for x in values[16:18]]!=[(40,5),(40,6)] or not (
                'උම්මාපුප්ඵෙන' in values[17][1]['text'] and 'උමාකුසුම්' in values[16][2]['text']
                and 'යෝග' in values[17][2]['text']):
                raise ValueError('Unreviewed Mahākassapa transposition')
            # Two translations are printed in opposite order. Keep both lanes verbatim.
            indexes=indexes[:16]+[[16,17]]+indexes[18:]
        suttas.append(dict(id=sid,chapter_id=chapter['id'],english=f'Theragāthā {n}.{k}',pali=end[1]['text'],sinhala=end[2]['text'],
                           heading_anchor=native_anchor(FILE,end[0]),first_segment_ref=sid+'#s01',bjt_anchor=native_anchor(FILE,values[0][0]),
                           anchor_origin='bjt_heading_fallback' if fallback else 'upstream_verified_start',segment_count=len(indexes)))
        for j,indices in enumerate(indexes,1):
            coords=[values[x][0] for x in indices];checked.update(coords)
            pos,p,s=values[indices[0]]
            verse=indices[0]<size
            extra={'native_verse_number':verse_start+indices[0]} if verse else {}
            if len(coords)>1:
                loc=[{'page_idx':p,'entry_idx':e} for p,e in coords]
                receipt=build_multirow_receipt(book,{'pali':loc,'sinhala':loc})
                extra['native_verse_end']=verse_start+indices[-1]
            else:
                receipt=dict(bjt_anchor=native_anchor(FILE,pos),pali=p['text'],sinhala=s['text'])
            segments.append(dict(id=f'{sid}#s{j:02d}',sutta_id=sid,chapter_id=chapter['id'],type='gatha' if verse else 'paragraph',
                                 source_page=pos[0],source_entry=pos[1],printed_page=pages[pos[0]]['pageNum'],
                                 anchor_origin=('native_bjt_aligned_range' if len(coords)>1 else 'native_bjt_paired_row' if verse else 'native_bjt_paired_attribution'),
                                 **receipt,**extra))
    if n==20:
        tail=table[-3:]
        if [x[0] for x in tail]!=[(29,10),(29,11),(29,12)] or [x[1]['type'] for x in tail]!=['unindented','gatha','centered'] or not tail[1][1]['text'].startswith('අධිමුත්තො පාරාසරිය'):
            raise ValueError('Unreviewed Twenty-Verse chapter summary')
    if n==70:
        tail=table[-7:]
        if ([(pos,p['type'],s['type']) for pos,p,s in tail]!=[
                ((61,4),'unindented','unindented'),((61,5),'gatha','paragraph'),((61,6),'centered','centered'),
                ((61,7),'unindented','unindented'),((61,8),'gatha','paragraph'),((61,9),'gatha','paragraph'),((61,10),'centered','centered')]
                or 'එකසත්තතී' not in tail[1][1]['text'] or 'එක් සැත්තෑවකි' not in tail[1][2]['text']
                or not tail[-1][1]['text'].startswith('ථෙරගාථාපාළි නිට්ඨිතා')):
            raise ValueError('Unreviewed closing Theragāthā summaries')
    if n==60:
        tail=table[-3:]
        if ([(pos,p['type'],s['type']) for pos,p,s in tail]!=[
                ((54,8),'unindented','unindented'),((54,9),'gatha','paragraph'),((54,10),'centered','centered')]
                or 'අට්ඨසට්ඨි' not in tail[1][1]['text'] or 'අටසැටකි' not in tail[1][2]['text']):
            raise ValueError('Unreviewed Sixty-Verse chapter summary')
    if n==50:
        tail=table[-3:]
        if ([(pos,p['type'],s['type']) for pos,p,s in tail]!=[
                ((48,8),'unindented','unindented'),((48,9),'gatha','paragraph'),((48,10),'centered','centered')]
                or not tail[1][1]['text'].startswith('පඤ්ඤාසම්හි නිපාතම්හි එකො තාලපුටො')):
            raise ValueError('Unreviewed Fifty-Verse chapter summary')
    if n==40:
        tail=table[-3:]
        if ([(pos,p['type'],s['type']) for pos,p,s in tail]!=[
                ((42,4),'unindented','unindented'),((42,5),'gatha','paragraph'),((42,6),'centered','centered')]
                or not tail[1][1]['text'].startswith('චත්තාලීසනිපාතම්හි මහාකස්සපසව්හයො')):
            raise ValueError('Unreviewed Forty-Verse chapter summary')
    if n==30:
        tail=table[-3:]
        if ([(pos,p['type'],s['type']) for pos,p,s in tail]!=[
                ((38,4),'unindented','unindented'),((38,5),'gatha','paragraph'),((38,6),'centered','centered')]
                or not tail[1][1]['text'].startswith('ඵුස්සොපතිස්සො ආනන්දො')
                or not tail[2][2]['text'].startswith('තිංසතිනිපාතය නිමි')):
            raise ValueError('Unreviewed Thirty-Verse chapter summary')
    if n==16:
        tail=table[-3:]
        if [x[0] for x in tail]!=[(10,8),(10,9),(10,10)] or [x[1]['type'] for x in tail]!=['unindented','gatha','centered'] or not tail[1][1]['text'].startswith('කොණ්ඩඤ්ඤො ච උදායී ච'):
            raise ValueError('Unreviewed Sixteen-Verse chapter summary')
    if n==14:
        # Validate the chapter's unnumbered summary separately; never index it as a poem.
        tail=table[-3:]
        if [x[0] for x in tail]!=[(7,6),(7,7),(7,8)] or [x[1]['type'] for x in tail]!=['unindented','gatha','centered'] or not tail[1][1]['text'].startswith('රෙවතො චෙව ගොදත්තො'):
            raise ValueError('Unreviewed Fourteen-Verse chapter summary')
    verses=sum(lengths) if n in (20,30) else 55 if n==50 else 69 if n==60 else 72 if n==70 else n*count-(2 if n==12 else 0)
    expected=verses+count-int(n==40)
    if len(suttas)!=count or len(segments)!=expected or set(cst)!=(set() if n in (16,20,30,40,50,60,70) else {1} if n==14 else set(range(1,count+1))) or any(
        (p['type']=='paragraph' or p['type']=='gatha' and (re.match(r'\d+\. ',p['text']) or p['text'].startswith('ඉත්ථං සුදං')))
        and pos not in checked for pos,p,_ in table
    ):raise ValueError('Incomplete middle Theragāthā coverage')
    return dict(chapters=[chapter],suttas=suttas,segments=segments,gatha_rows=verses,
                prose_rows=count,range_receipts=int(n in (12,40)),documented_crosswalk_starts=len(cst))
