"""Exact native row witness helper for reviewed Upasīva and Nanda expositions."""
import json
from hashlib import sha256
from collections import Counter
from source_ranges import native_anchor, build_multirow_receipt
FILE = 'kn-nc-5'
def build_native(raw, cfg):
    book=json.loads(raw); pages=book['pages']
    def fail(x): raise ValueError(cfg['name']+' exposition alignment: '+str(x))
    if book.get('filename')!=FILE or len(pages)!=144: fail('edition')
    witness=[]
    start=cfg['start']; end=start+len(cfg['counts'])-1
    for p,count in enumerate(cfg['counts'],start):
        if pages[p]['pageNum']!=194+2*p: fail('printed page')
        for lane in ('pali','sinh'):
            rows=pages[p][lane]['entries']
            if len(rows)!=count: fail('row count')
            witness.extend([p,i,lane,r['type'],r.get('level'),r['text']] for i,r in enumerate(rows))
    for lane in ('pali','sinh'):
        r=pages[end+1][lane]['entries'][0]; witness.append([end+1,0,lane,r['type'],r.get('level'),r['text']])
    if sha256(json.dumps(witness,ensure_ascii=False,separators=(',',':')).encode()).hexdigest()!=cfg['witness']: fail('exact boundary and row witness')
    pref=cfg['prefix']; name=cfg['name']
    c=dict(id=pref+'-vagga-1',number=1,pali=pages[start]['pali']['entries'][0]['text'],sinhala=pages[start]['sinh']['entries'][0]['text'],english=name+'suttaniddesa (Exposition of '+name+')')
    suttas=[];segments=[];active=None
    for p,count in enumerate(cfg['counts'],start):
        a,y=(pages[p][l]['entries'] for l in ('pali','sinh'))
        for i,(x,z) in enumerate(zip(a,y)):
            pos=(p,i)
            if pos in {(start,0),(end,cfg['counts'][-1]-1)}|cfg['markers']|cfg['repeats']|cfg.get('range_skip',set()):continue
            if pos in cfg['headings']:
                n=cfg['headings'][pos]; expected=cfg.get('heading_texts',{}).get(pos,(f"{cfg['chapter']}. {n}.",)*2)
                if (x['text'],z['text'])!=expected or any(r['type']!='heading' or r.get('level')!=1 for r in (x,z)):fail(pos)
                local_id=str(len(suttas)+1)
                active=dict(id=f'{pref}.{local_id}',chapter_id=c['id'],pali=f"{cfg['pi']} {n}",sinhala=f"{cfg['si']} {n}",english=f'{name}suttaniddesa · exposition section {n}',native_section_label=n,heading_anchor=native_anchor(FILE,pos),anchor_origin='native_bjt_section_start',segment_count=0)
                suttas.append(active);continue
            if not active:fail(pos)
            k=active['segment_count'];role='root_verse' if k==0 else 'quoted_verse' if pos in cfg['cited'] else 'quoted_prose' if pos in cfg.get('quoted_prose',set()) else 'exposition'
            if pos in cfg.get('ranges',{}):
                pair=build_multirow_receipt(book,cfg['ranges'][pos]);pair['anchor_origin']='native_bjt_aligned_range'
            else:
                expected=('unindented','unindented') if pos in cfg.get('continuations',set()) else ('paragraph','paragraph') if role in ('exposition','quoted_prose') else ('gatha','paragraph')
                if (x['type'],z['type'])!=expected or not x['text'].strip() or not z['text'].strip():fail(pos)
                pair=dict(pali=x['text'],sinhala=z['text'],bjt_anchor=native_anchor(FILE,pos),anchor_origin='native_bjt_paired_row')
            active['segment_count']+=1;ref=f"{active['id']}#s{k+1:02d}"
            if not k:active.update(first_segment_ref=ref,bjt_anchor=pair['bjt_anchor'])
            segments.append(dict(id=ref,sutta_id=active['id'],chapter_id=c['id'],type=x['type'],passage_role=role,source_page=p,source_entry=i,printed_page=pages[p]['pageNum'],**pair))
    roles=Counter(r['passage_role'] for r in segments)
    if [s['segment_count'] for s in suttas]!=cfg['sizes'] or roles!=cfg['roles']:fail('coverage')
    return dict(chapters=[c],suttas=suttas,segments=segments,gatha_rows=roles['root_verse']+roles['quoted_verse'],prose_rows=roles['exposition']+roles['quoted_prose'],range_receipts=len(cfg.get('ranges',{})),editorial_labels_excluded=2+len(cfg['headings'])+len(cfg['markers']),recitation_markers_excluded=len(cfg['repeats']))
