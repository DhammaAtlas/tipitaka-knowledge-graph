"""BJT Buddhavaṃsa opening: explicit native sections and bilingual verse alignment."""
import json
from source_ranges import build_multirow_receipt, native_anchor

FILE = 'kn-bv'
OPENING = (
    ((0,3),(8,5),81,'Ratanacaṅkamanakaṇḍa · The Jewelled Walk',
        'රතනචඞ්කමනකණ්ඩො','රතනචඞ්කමනකණ්ඩො නිට්ඨිතො.'),
    ((9,0),(25,6),187,'Sumedhakathā · The Story of Sumedha',
        'සුමෙධ කථා','සුමෙධකථා නිට්ඨිතා'),
)

def build_buddhavamsa_opening(raw, _crosswalk):
    book=json.loads(raw)
    pages=book['pages']
    if book.get('filename')!=FILE or len(pages)!=123:
        raise ValueError('Unexpected Buddhavaṃsa source')
    def lanes(p):
        a,b=(pages[p][lane]['entries'] for lane in ('pali','sinh'))
        if len(a)!=len(b):
            raise ValueError(f'Unexpected Buddhavaṃsa lane size: {p}')
        return a,b
    def pair(pos):
        return tuple(l[pos[1]] for l in lanes(pos[0]))
    next_heading=pair((26,0))
    if not all(r['type']=='heading' and r.get('level')==2 and
               r['text'].startswith('1. ') for r in next_heading):
        raise ValueError('Unexpected Dīpaṅkara boundary')
    chapters=[];suttas=[];segments=[];notes=0;ranges=0
    for k,(start,end,size,en,opening,closing) in enumerate(OPENING,1):
        heads,ends=pair(start),pair(end)
        if (not all(r['type']=='heading' and r.get('level')==2 and r['text'].strip() for r in heads)
                or not all(r['type']=='centered' and r.get('level')==1 and r['text'].strip() for r in ends)
                or heads[0]['text']!=opening or ends[0]['text']!=closing
                or end[1]!=len(lanes(end[0])[0])-1):
            raise ValueError('Unexpected Buddhavaṃsa opening section boundaries')
        sid=f'bv{k}'
        chapter=dict(id=f'bv-vagga-{k:02d}',number=k,pali=heads[0]['text'],
                     sinhala=heads[1]['text'],english=en)
        chapters.append(chapter)
        n=1;part=[]
        for p in range(start[0],end[0]+1):
            a,b=lanes(p)
            for i,(pl,si) in enumerate(zip(a,b)):
                pos=(p,i)
                if not start<pos<end:
                    continue
                x,y=pl['text'],si['text']
                if pos==(1,1):
                    if k!=1 or n!=7 or pl['type']!='paragraph' or x or si['type']!='paragraph' or not y.startswith('('):
                        raise ValueError('Unexpected Buddhavaṃsa one-language note')
                    notes+=1
                    continue
                if pos==(9,5):
                    if k!=2 or n!=6 or pl['type']!='gatha' or not x.startswith('5. ') or si['type']!='paragraph' or y:
                        raise ValueError('Unexpected Buddhavaṃsa range continuation')
                    continue
                if pos==(9,4):
                    if k!=2 or n!=4 or pl['type']!='gatha' or not x.startswith('4. ') or si['type']!='paragraph' or not y.startswith('4-5. '):
                        raise ValueError('Unexpected Buddhavaṃsa shared Sinhala alignment')
                    data=build_multirow_receipt(book,dict(pali=[dict(page_idx=9,entry_idx=j) for j in (4,5)],
                                                          sinhala=[dict(page_idx=9,entry_idx=4)]))
                    data.update(native_verse_end=5,anchor_origin='native_bjt_aligned_range')
                    step=2
                    ranges+=1
                else:
                    prefix=f'{n}. '
                    si_prefix='10 ' if pos==(1,5) else prefix
                    if (pl['type']!='gatha' or si['type']!='paragraph' or not x.startswith(prefix)
                            or not x[len(prefix):].strip() or not y.startswith(si_prefix) or not y[len(si_prefix):].strip()):
                        raise ValueError(f'Unexpected Buddhavaṃsa pair {pos}: verse {n}')
                    data=dict(pali=x,sinhala=y,bjt_anchor=native_anchor(FILE,pos),anchor_origin='native_bjt_paired_row')
                    step=1
                part.append(dict(id=f'{sid}#s{n:02d}',chapter_id=chapter['id'],sutta_id=sid,type='gatha',
                                 source_page=p,source_entry=i,printed_page=pages[p]['pageNum'],native_verse_number=n,**data))
                n+=step
        if n!=size+1 or len(part)!=size-(k==2):
            raise ValueError(f'Unexpected Buddhavaṃsa verse extent: {sid}')
        suttas.append(dict(id=sid,chapter_id=chapter['id'],pali=chapter['pali'],sinhala=chapter['sinhala'],english=en,
                           heading_anchor=native_anchor(FILE,start),first_segment_ref=part[0]['id'],
                           bjt_anchor=part[0]['bjt_anchor'],anchor_origin='bjt_heading_fallback',segment_count=len(part)))
        segments.extend(part)
    if (len(segments),notes,ranges)!=(267,1,1):
        raise ValueError('Unexpected Buddhavaṃsa opening coverage')
    return dict(chapters=chapters,suttas=suttas,segments=segments,gatha_rows=267,prose_rows=0,
                range_receipts=1,editorial_labels_excluded=1,recitation_markers_excluded=0)
