"""Reconstruct explicitly aligned, asymmetric bilingual source rows."""
from copy import deepcopy
import json
from hashlib import sha256

LANGS={'pali':'pali','sinhala':'sinh'}
SOURCE_TYPES={'paragraph','gatha'}
MAX_SOURCE_ENTRIES=64
OPTIONAL_FIELDS={'source_entries','bjt_anchor_end'}

def range_endpoints(source_entries):
    if not isinstance(source_entries,dict) or source_entries.keys()!=LANGS.keys():
        raise ValueError('An aligned receipt requires a locator list for each language')
    parsed={}
    for lang in LANGS:
        items=source_entries[lang]
        coords=[]
        if not isinstance(items,list) or not 1<=len(items)<=MAX_SOURCE_ENTRIES:
            raise ValueError(f'Invalid {lang} source range length')
        for item in items:
            if (not isinstance(item,dict) or set(item)!={'page_idx','entry_idx'}
                or any(type(x) is not int or x<0 for x in item.values())):
                raise ValueError(f'Invalid {lang} source locator')
            coords.append((item['page_idx'],item['entry_idx']))
        if coords!=sorted(set(coords)):
            raise ValueError(f'{lang} source coordinates must be strictly increasing')
        parsed[lang]=coords
    return min(p[0] for p in parsed.values()),max(p[-1] for p in parsed.values()),parsed

def native_anchor(filename,coords):
    return f'{filename}/{coords[0]}-{coords[1]}'

def build_multirow_receipt(book, source_entries):
    """Called by a curated layout adapter; never infer alignment from proximity."""
    begin,end,parsed=range_endpoints(source_entries)
    if all(len(p)==1 for p in parsed.values()):
        if begin==end:
            raise ValueError('Keep aligned single-row records in the legacy shape')
        # One row in each language, at differing native coordinates, is valid.
    out={}
    curated_fingerprint=None
    for lang,coords in parsed.items():
        rows=[]
        for page,entry in coords:
            try:
                row=book['pages'][page][LANGS[lang]]['entries'][entry]
                text=row['text']
            except (KeyError,IndexError,TypeError) as exc:
                raise ValueError(f'Unknown {lang} source row: {page}-{entry}') from exc
            curated_continuation = (book.get('filename') == 'kn-nc-5' and row.get('type') == 'unindented' and (source_entries == {'pali':[{'page_idx':86,'entry_idx':5},{'page_idx':87,'entry_idx':0}], 'sinhala':[{'page_idx':86,'entry_idx':5},{'page_idx':87,'entry_idx':0}]} and (page,entry)==(87,0) or source_entries == {'pali':[{'page_idx':99,'entry_idx':0},{'page_idx':99,'entry_idx':1}], 'sinhala':[{'page_idx':99,'entry_idx':0}]} and (page,entry)==(99,0)))
            if curated_continuation:
                curated_fingerprint = ('f7cad2adf7b47869e534696ae78c3f9092aa2d972fe50a03660d3cae0759c41a' if (page,entry)==(87,0) else '4780fe3b216e3dca15ea31cde4cf457737d255bb6b317e0cf2bc84bb33490faf')
            if (row.get('type') not in SOURCE_TYPES and not curated_continuation) or not isinstance(text,str) or not text.strip():
                raise ValueError(f'{lang} source row is not a nonempty text row: {page}-{entry}')
            rows.append(text)
        out[lang]='\n'.join(rows)
    if curated_fingerprint and sha256(json.dumps([out['pali'],out['sinhala']],ensure_ascii=False,separators=(',',':')).encode()).hexdigest()!=curated_fingerprint:
        raise ValueError('Curated native continuation fingerprint mismatch')
    return dict(**out,source_entries=deepcopy(source_entries),bjt_anchor=native_anchor(book['filename'],begin),
                bjt_anchor_end=native_anchor(book['filename'],end))

def verify_source_ranges(book, rows):
    """Require optional range metadata to round-trip the original pinned text."""
    claimed={lang:set() for lang in LANGS}
    for row in rows:
        if not OPTIONAL_FIELDS & row.keys():
            continue
        if not OPTIONAL_FIELDS<=row.keys():
            raise ValueError(f'Range metadata incomplete: {row["id"]}')
        rebuilt=build_multirow_receipt(book,row['source_entries'])
        if any(row.get(k)!=v for k,v in rebuilt.items()):
            raise ValueError(f'Range does not match the pinned source rows: {row["id"]}')
        _,_,coords=range_endpoints(row['source_entries'])
        for lang,entries in coords.items():
            if claimed[lang].intersection(entries):
                raise ValueError(f'Overlapping {lang} source ranges: {row["id"]}')
            claimed[lang].update(entries)

def source_anchors(record):
    """The language links point to each language's first exact entry."""
    anchor=record['bjt_anchor']
    if 'source_entries' not in record:
        return dict(pali=anchor,sinhala=anchor)
    filename=anchor.split('/',1)[0]
    _,_,parsed=range_endpoints(record['source_entries'])
    return {lang:native_anchor(filename,coords[0]) for lang,coords in parsed.items()}
