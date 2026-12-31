"""Validated collection manifests: source pins, selectors and explicit code adapters."""
from dataclasses import dataclass
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DIRECTORY = ROOT / 'packs'
ENTITY_TYPES = {'Concept', 'Person', 'Place', 'Event'}
ADAPTERS = {'nc-14': ('segments','segment'), 'nc-15': ('segments','segment'), 'nc-16': ('segments','segment'), 'nc-10': ('segments','segment'), 'nc-11': ('segments','segment'), 'nc-12': ('segments','segment'), 'nc-13': ('segments','segment'), 'nc-6': ('segments','segment'), 'nc-7': ('segments','segment'), 'nc-8': ('segments','segment'), 'nc-9': ('segments','segment'), 'nc-5': ('segments','segment'), 'nc-4': ('segments','segment'), 'nc-3': ('segments','segment'), 'nc-2': ('segments','segment'), 'nc-1': ('segments','segment'), 'nc': ('segments','segment'), 'mnd-16': ('segments','segment'), 'mnd-15': ('segments','segment'), 'mnd-14': ('segments','segment'), 'mnd-13': ('segments','segment'), 'mnd-12': ('segments','segment'), 'mnd-11': ('segments','segment'), 'mnd-10': ('segments','segment'), 'mnd-9': ('segments','segment'), 'mnd-8': ('segments','segment'), 'mnd-7': ('segments','segment'), 'mnd-6': ('segments','segment'), 'mnd-5': ('segments','segment'), 'mnd-4': ('segments','segment'), 'mnd-3': ('segments','segment'), 'mnd-2': ('segments','segment'), 'mnd': ('segments','segment'), 'jat-22-10': ('segments','segment'), 'jat-22-9': ('segments','segment'), 'jat-22-8': ('segments','segment'), 'jat-22-7': ('segments','segment'), 'jat-22-6': ('segments','segment'), 'jat-22-5': ('segments','segment'), 'jat-22-4': ('segments','segment'), 'jat-22-3': ('segments','segment'), 'jat-22-2': ('segments','segment'), 'jat-22': ('segments','segment'), 'jat-21-closing': ('segments','segment'), 'jat-21': ('segments','segment'), 'jat-20': ('segments','segment'), 'jat-19': ('segments','segment'), 'jat-18': ('segments','segment'), 'jat-17': ('segments','segment'), 'jat-16': ('segments','segment'), 'jat-15': ('segments','segment'), 'jat-14': ('segments','segment'), 'jat-13': ('segments','segment'), 'jat-12': ('segments','segment'), 'jat-11': ('segments','segment'), 'jat-10': ('segments','segment'), 'jat-9': ('segments','segment'), 'jat-8': ('segments','segment'), 'jat-7': ('segments','segment'), 'jat-6': ('segments','segment'), 'jat-5': ('segments','segment'), 'jat-4': ('segments','segment'), 'jat-3': ('segments','segment'), 'jat-2': ('segments','segment'), 'jat': ('segments','segment'), 'cp': ('segments','segment'), 'bv-closing': ('segments','segment'), 'bv-22-24': ('segments','segment'), 'bv-19-21': ('segments','segment'), 'bv-16-18': ('segments','segment'), 'bv-13-15': ('segments','segment'), 'bv-10-12': ('segments','segment'), 'bv-7-9': ('segments','segment'), 'bv-4-6': ('segments','segment'), 'bv-1-3': ('segments','segment'), 'bv': ('segments','segment'), 'pv-4': ('segments','segment'), 'pv-3': ('segments','segment'), 'pv-2': ('segments','segment'), 'pv': ('segments','segment'), 'vv-7': ('segments','segment'), 'vv-6': ('segments','segment'), 'vv-5': ('segments','segment'), 'vv-4': ('segments','segment'), 'vv-3': ('segments','segment'), 'vv-2': ('segments','segment'), 'vv': ('segments','segment'), 'dhp': ('verses','verse'), 'ud': ('segments','segment'), 'iti': ('segments','segment'), 'snp': ('segments','segment'), 'snp-2': ('segments','segment'), 'snp-3': ('segments','segment'), 'snp-4': ('segments','segment'), 'snp-5': ('segments','segment'), 'khp': ('segments','segment'), 'thag': ('segments','segment'), 'thag-2': ('segments','segment'), 'thag-3': ('segments','segment'), 'thag-4': ('segments','segment'), 'thag-5': ('segments','segment'), 'thag-6': ('segments','segment'), 'thag-7': ('segments','segment'), 'thag-8': ('segments','segment'), 'thag-9': ('segments','segment'), 'thag-10': ('segments','segment'), 'thag-11': ('segments','segment'), 'thag-12': ('segments','segment'), 'thag-13': ('segments','segment'), 'thag-14': ('segments','segment'), 'thag-16': ('segments','segment'), 'thag-20': ('segments','segment'), 'thag-30': ('segments','segment'), 'thag-40': ('segments','segment'), 'thag-50': ('segments','segment'), 'thag-60': ('segments','segment'), 'thag-70': ('segments','segment'), 'thig': ('segments','segment'), 'thig-3-4': ('segments','segment'), 'thig-5': ('segments','segment'), 'thig-6': ('segments','segment'), 'thig-7': ('segments','segment'), 'thig-8-11': ('segments','segment')}

def read_manifest(path):
    return json.loads(path.read_text(encoding='utf-8'))

def read_source(obj, expected_path):
    if (set(obj) != {'path','sha256'} or obj['path'] != expected_path
        or not re.fullmatch('[a-f0-9]{64}',obj['sha256'])):
        raise ValueError(f'Invalid pin for {expected_path}')
    return obj['path'],obj['sha256']

@dataclass(frozen=True)
class Pack:
    id: str
    order: int
    label: str
    filename: str
    source: tuple
    index_key: str | None
    record_key: str
    record_kind: str
    adapter: str
    title: dict
    color: str
    page_count: int
    source_reader: str
    max_source_bytes: int
    ref_prefix: str | None = None
    canonical_book: str | None = None
    defer_suttas: bool = False

    def section(self,index):
        return index if self.index_key is None else index[self.index_key]

    def rows(self,index):
        return self.section(index)[self.record_key]

def load_packs(directory=DIRECTORY):
    packs=[]
    for path in sorted(directory.glob('*.json')):
        if path.name in {'source.json','editorial_conditions.json','ontology_tiers.json','guided_journeys.json'}:
            continue
        item=read_manifest(path)
        thig_continuation = (path.stem in {'thig-3-4','thig-5','thig-6','thig-7','thig-8-11'} and item.get('filename')=='kn-thig' and item.get('canonical_book')=='thig'
                             and item.get('adapter')==path.stem and item.get('source_reader')==path.stem
                             and item.get('ref_prefix')=={'thig-3-4':'thig102.','thig-5':'thig103.','thig-6':'thig104.','thig-7':'thig105.','thig-8-11':'thig106.'}[path.stem] and item.get('page_count')==55)
        vv_continuation = (path.stem in {'vv-2','vv-3','vv-4','vv-5','vv-6','vv-7'} and item.get('filename')=='kn-vv' and item.get('canonical_book')=='vv'
                           and item.get('adapter')==item.get('source_reader')==path.stem
                           and item.get('ref_prefix')==f'vv{path.stem[-1]}.' and item.get('page_count')==109)
        pv_continuation = (path.stem in {'pv-2','pv-3','pv-4'} and item.get('filename')=='kn-pv' and item.get('canonical_book')=='pv'
                           and item.get('adapter')==item.get('source_reader')==path.stem
                           and item.get('ref_prefix')==f'pv{path.stem[-1]}.' and item.get('page_count')==80)
        bv_continuation = (path.stem in {'bv-1-3','bv-4-6','bv-7-9','bv-10-12','bv-13-15','bv-16-18','bv-19-21','bv-22-24','bv-closing'} and item.get('filename')=='kn-bv' and item.get('canonical_book')=='bv'
                           and item.get('adapter')==item.get('source_reader')==path.stem
                           and item.get('ref_prefix')=={'bv-1-3':'bv3.','bv-4-6':'bv4.','bv-7-9':'bv7.','bv-10-12':'bv10.','bv-13-15':'bv13.','bv-16-18':'bv16.','bv-19-21':'bv19.','bv-22-24':'bv22.','bv-closing':'bv25.'}[path.stem] and item.get('page_count')==123)
        jat_continuation = (path.stem in {'jat-2','jat-3','jat-4'} and item.get('filename')=='kn-jat' and item.get('canonical_book')=='jat' and item.get('adapter')==item.get('source_reader')==path.stem and item.get('ref_prefix')==f'jat{path.stem[-1]}.' and item.get('page_count')==102)
        jat_shared = (path.stem in {'jat-6','jat-7','jat-8','jat-9','jat-10'} and item.get('filename')=='kn-jat-5' and item.get('canonical_book')=='jat' and item.get('source_reader')==item.get('adapter')==path.stem and item.get('ref_prefix')==f'jat{path.stem[4:]}.' and item.get('page_count')==91)
        jat_later = (path.stem in {'jat-12','jat-13','jat-14'} and item.get('filename')=='kn-jat-11' and item.get('canonical_book')=='jat' and item.get('source_reader')==item.get('adapter')==path.stem and item.get('ref_prefix')==f'jat{path.stem[4:]}.' and item.get('page_count')==74)
        jat_v2 = (path.stem in {'jat-16','jat-17'} and item.get('filename')=='kn-jat-15' and item.get('canonical_book')=='jat' and item.get('source_reader')==item.get('adapter')==path.stem and item.get('ref_prefix')==f'jat{path.stem[4:]}.' and item.get('page_count')==108)
        jat_v3 = (path.stem in {'jat-18','jat-19','jat-20','jat-21'} and item.get('filename')=='kn-jat-18' and item.get('canonical_book')=='jat' and item.get('source_reader')==item.get('adapter')==path.stem and item.get('ref_prefix')==f'jat{path.stem[4:]}.' and item.get('page_count')==112)
        jat_maha_second = (path.stem in {'jat-22-2','jat-22-3','jat-22-4','jat-22-5'} and item.get('filename')=='kn-jat-22' and item.get('canonical_book')=='jat' and item.get('source_reader')==item.get('adapter')==path.stem and item.get('ref_prefix')=={'jat-22-2':'jat220.','jat-22-3':'jat221.','jat-22-4':'jat222.','jat-22-5':'jat223.'}.get(path.stem) and item.get('page_count')==73)
        jat_maha_third = (path.stem in {'jat-22-7','jat-22-8','jat-22-9'} and item.get('filename')=='kn-jat-22-6' and item.get('canonical_book')=='jat' and item.get('source_reader')==item.get('adapter')==path.stem and item.get('ref_prefix')=={'jat-22-7':'jat225.','jat-22-8':'jat226.','jat-22-9':'jat227.'}[path.stem] and item.get('page_count')==103)
        jat_closing = (path.stem=='jat-21-closing' and item.get('filename')=='kn-jat-18' and item.get('canonical_book')=='jat' and item.get('source_reader')==item.get('adapter')==path.stem and item.get('ref_prefix')=='jat210.' and item.get('page_count')==112)
        mnd_opening = (path.stem in {'mnd','mnd-2','mnd-3','mnd-4','mnd-5'} and item.get('filename')=='kn-mn' and item.get('canonical_book')=='mnd' and item.get('source_reader')==item.get('adapter')==path.stem and item.get('ref_prefix')=={'mnd':'mnd1.','mnd-2':'mnd2.','mnd-3':'mnd3.','mnd-4':'mnd4.','mnd-5':'mnd5.'}[path.stem] and item.get('page_count')==80)
        nc_ajita = (path.stem=='nc-1' and (item.get('filename'),item.get('canonical_book'),item.get('source_reader'),item.get('adapter'),item.get('ref_prefix'),item.get('page_count'))==('kn-nc','nc','nc-1','nc-1','nc2.',96))
        nc_batch=(path.stem in {'nc-6','nc-7','nc-8','nc-9','nc-10','nc-11','nc-12','nc-13','nc-16','nc-15','nc-14'} and (item.get('filename'),item.get('canonical_book'),item.get('source_reader'),item.get('adapter'),item.get('ref_prefix'),item.get('page_count'))==('kn-nc-5','nc',path.stem,path.stem,f'nc{int(path.stem[3:])+1}.',144))
        if (item.get('id') != path.stem or (item.get('filename') != f'kn-{path.stem}' and not nc_ajita and not nc_batch and not (path.stem=='nc-4' and (item.get('filename'),item.get('canonical_book'),item.get('source_reader'),item.get('adapter'),item.get('ref_prefix'),item.get('page_count'))==('kn-nc','nc','nc-4','nc-4','nc5.',96)) and not (path.stem=='nc-3' and (item.get('filename'),item.get('canonical_book'),item.get('source_reader'),item.get('adapter'),item.get('ref_prefix'),item.get('page_count'))==('kn-nc','nc','nc-3','nc-3','nc4.',96)) and not (path.stem=='nc-2' and (item.get('filename'),item.get('canonical_book'),item.get('source_reader'),item.get('adapter'),item.get('ref_prefix'),item.get('page_count'))==('kn-nc','nc','nc-2','nc-2','nc3.',96)) and not mnd_opening and not (path.stem in {'mnd-14','mnd-15','mnd-16'} and (item.get('filename'),item.get('canonical_book'),item.get('source_reader'),item.get('adapter'),item.get('ref_prefix'),item.get('page_count'))==('kn-mn-14','mnd',path.stem,path.stem,path.stem.replace('-','')+'.',133)) and not (path.stem in {'mnd-6','mnd-7','mnd-8','mnd-9','mnd-10','mnd-11','mnd-12','mnd-13'} and item.get('filename')=='kn-mn-6' and item.get('canonical_book')=='mnd' and item.get('source_reader')==item.get('adapter')==path.stem and item.get('ref_prefix')==path.stem.replace('-','')+'.' and item.get('page_count')==152) and not thig_continuation and not vv_continuation and not pv_continuation and not bv_continuation and not jat_continuation and not jat_shared and not jat_later and not jat_v2 and not jat_v3 and not jat_closing and not jat_maha_second and not jat_maha_third and not (item.get('canonical_book')=='thag' and ((item.get('filename')=='kn-thag' and re.fullmatch(r'thag-(?:[2-9]|10)',path.stem)) or (item.get('filename')=='kn-thag-11' and path.stem in {'thag-12','thag-13','thag-14','thag-16','thag-20','thag-30','thag-40','thag-50','thag-60','thag-70'}))))
            or not re.fullmatch('[a-z][a-z0-9-]*',path.stem) or not item.get('label')
            or not isinstance(item.get('order'),int) or item.get('order') < 0
            or ADAPTERS.get(item.get('adapter')) != (item.get('record_key'),item.get('record_kind'))
            or (item.get('index_key') is None) != (item.get('record_kind') == 'verse')):
            raise ValueError(f'Invalid collection manifest: {path.name}')
        if path.stem=='mnd-8' and (item.get('filename'),item.get('canonical_book'),item.get('source_reader'),item.get('adapter'),item.get('ref_prefix'),item.get('page_count')) != ('kn-mn-6','mnd','mnd-8','mnd-8','mnd8.',152):raise ValueError('Invalid pinned Pasūra source')
        if path.stem=='mnd-7' and (item.get('filename'),item.get('canonical_book'),item.get('source_reader'),item.get('adapter'),item.get('ref_prefix'),item.get('page_count')) != ('kn-mn-6','mnd','mnd-7','mnd-7','mnd7.',152):raise ValueError('Invalid pinned Tissametteyya source')
        if path.stem=='mnd-6' and (item.get('filename'),item.get('canonical_book'),item.get('source_reader'),item.get('adapter'),item.get('ref_prefix'),item.get('page_count')) != ('kn-mn-6','mnd','mnd-6','mnd-6','mnd6.',152):raise ValueError('Invalid pinned Jarā source')
        title=item.get('title',{})
        if (not isinstance(title,dict) or set(title)!={'si','pi','en'}
            or any(not isinstance(x,str) or not x.strip() for x in title.values())
            or title['en']!=item['label'] or not re.fullmatch(r'#[a-fA-F0-9]{6}',item.get('color',''))
            or type(item.get('page_count')) is not int or item['page_count']<1
            or type(item.get('max_source_bytes')) is not int or item['max_source_bytes']<1
            or type(item.get('defer_suttas',False)) is not bool
            or not re.fullmatch(r'[a-z][a-z0-9_-]*',item.get('source_reader',''))
            or ('ref_prefix' in item and not re.fullmatch(r'[a-z]{2,12}[1-9][0-9]*\.',item['ref_prefix']))
            or ('canonical_book' in item and not re.fullmatch(r'[a-z]{2,12}',item['canonical_book']))):
            raise ValueError(f'Invalid public source description: {path.name}')
        item['source']=read_source(item['source'],f'public/static/text/{item["filename"]}.json')
        packs.append(Pack(**item))
    if (len(packs) == 0 or len({p.order for p in packs}) != len(packs)
        or len({p.index_key for p in packs}) != len(packs) or sum(p.index_key is None for p in packs) != 1):
        raise ValueError('Duplicate or missing pack order/index root')
    return tuple(sorted(packs,key=lambda p:p.order))

PACKS=load_packs()
SOURCE=read_manifest(DIRECTORY/'source.json')
PIN=SOURCE['pin']
if not re.fullmatch('[a-f0-9]{40}',PIN):
    raise ValueError('Invalid upstream source pin')
INPUTS={}
for p in PACKS:
    if INPUTS.setdefault(f'{p.filename}.json',p.source)!=p.source:
        raise ValueError(f'Conflicting source pins for {p.filename}')
INPUTS['anchors.tsv']=read_source(SOURCE['anchors'],'dev/cst-map/anchors.tsv')
COLLECTIONS={p.id:dict(label=p.label,filename=p.filename, **({'ref_prefix':p.ref_prefix} if p.ref_prefix else {}),
                       **({'canonical_book':p.canonical_book} if p.canonical_book else {})) for p in PACKS}
if (len({p.ref_prefix for p in PACKS if p.ref_prefix})!=sum(p.ref_prefix is not None for p in PACKS)
    or any(p.canonical_book not in COLLECTIONS for p in PACKS if p.canonical_book)):
    raise ValueError('Duplicate receipt route or missing canonical book')

def conditions_config():
    seen={}
    for obj in read_manifest(DIRECTORY/'editorial_conditions.json'):
        ref=tuple(obj[k] for k in ('ref','source_id','target_id','relation_type'))
        values=obj['conditions']
        if (ref in seen or not isinstance(values,list) or not values
            or any(not isinstance(x,str) or not x.strip() for x in values)):
            raise ValueError(f'Invalid editorial condition: {ref}')
        seen[ref]=values
    return seen

EDITORIAL_CONDITIONS=conditions_config()

def load_canonical_promotions():
    registry=read_manifest(DIRECTORY/'ontology_tiers.json')
    promotions=registry.get('canonical_promotions')
    if (set(registry)!={'canonical_promotions'} or not isinstance(promotions,dict)
        or any(not re.fullmatch('[a-z][a-z0-9_]*',key) or not isinstance(pali,str)
               or not re.search(r'[඀-෿]',pali) for key,pali in promotions.items())):
        raise ValueError('Invalid curated canonical ontology registry')
    return promotions

CANONICAL_PROMOTIONS=load_canonical_promotions()
