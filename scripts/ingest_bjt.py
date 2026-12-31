from ingest_culaniddesa_kappa import build_culaniddesa_kappa
from ingest_culaniddesa_jatukanni import build_culaniddesa_jatukanni
from ingest_culaniddesa_bhadravudha import build_culaniddesa_bhadravudha
from ingest_culaniddesa_posala import build_culaniddesa_posala
from ingest_culaniddesa_mogharaja import build_culaniddesa_mogharaja
from ingest_culaniddesa_pingiya import build_culaniddesa_pingiya
from ingest_culaniddesa_udaya import build_culaniddesa_udaya
from ingest_culaniddesa_todeyya import build_culaniddesa_todeyya
from ingest_culaniddesa_hemaka import build_culaniddesa_hemaka
from ingest_culaniddesa_nanda import build_culaniddesa_nanda
from ingest_culaniddesa_upasiva import build_culaniddesa_upasiva
"""Pilot ingestion; preserve verbatim source strings, including verse numbering."""
import hashlib
import json
import re
import csv
from pathlib import Path
from urllib.request import urlopen
from urllib.error import HTTPError
from time import sleep
from ingest_culaniddesa_dhotaka import build_culaniddesa_dhotaka
from ingest_culaniddesa_mettagu import build_culaniddesa_mettagu
from ingest_culaniddesa_punnaka import build_culaniddesa_punnaka
from ingest_culaniddesa_tissametteyya import build_culaniddesa_tissametteyya
from ingest_culaniddesa_ajita import build_culaniddesa_ajita
from ingest_culaniddesa import build_culaniddesa_opening
from ingest_mahaniddesa import build_mahaniddesa_kama
from ingest_mahaniddesa_guha import build_mahaniddesa_guha
from ingest_mahaniddesa_parama import build_mahaniddesa_parama
from ingest_mahaniddesa_sariputta import build_mahaniddesa_sariputta
from ingest_mahaniddesa_attadanda import build_mahaniddesa_attadanda
from ingest_mahaniddesa_tuvataka import build_mahaniddesa_tuvataka
from ingest_mahaniddesa_mahaviyuha import build_mahaniddesa_mahaviyuha
from ingest_mahaniddesa_culaviyuha import build_mahaniddesa_culaviyuha
from ingest_mahaniddesa_kalahavivada import build_mahaniddesa_kalahavivada
from ingest_mahaniddesa_purabheda import build_mahaniddesa_purabheda
from ingest_mahaniddesa_magandiya import build_mahaniddesa_magandiya
from ingest_mahaniddesa_pasura import build_mahaniddesa_pasura
from ingest_mahaniddesa_tissametteyya import build_mahaniddesa_tissametteyya
from ingest_mahaniddesa_jara import build_mahaniddesa_jara
from ingest_mahaniddesa_suddha import build_mahaniddesa_suddha
from ingest_mahaniddesa_duttha import build_mahaniddesa_duttha
from ingest_udana import build_udana
from ingest_itivuttaka import build_itivuttaka
from ingest_suttanipata import build_suttanipata
from ingest_culavagga import build_culavagga
from ingest_mahavagga import build_mahavagga
from ingest_atthakavagga import build_atthakavagga
from ingest_parayanavagga import build_parayanavagga
from ingest_khuddakapatha import build_khuddakapatha
from ingest_theragatha import build_theragatha_one
from ingest_theragatha_two import build_theragatha_two
from ingest_theragatha_three import build_theragatha_three
from ingest_theragatha_four import build_theragatha_four
from ingest_theragatha_five import build_theragatha_five
from ingest_theragatha_six import build_theragatha_six
from ingest_theragatha_seven import build_theragatha_seven
from ingest_theragatha_eight import build_theragatha_eight
from ingest_theragatha_nine import build_theragatha_nine
from ingest_theragatha_ten import build_theragatha_ten
from ingest_theragatha_middle import build_theragatha_middle
from ingest_therigatha import build_therigatha_opening, build_therigatha_three_four, build_therigatha_five, build_therigatha_six, build_therigatha_seven, build_therigatha_eight_eleven
from packs import PACKS, PIN, INPUTS, COLLECTIONS
from source_ranges import OPTIONAL_FIELDS, verify_source_ranges

ROOT=Path(__file__).resolve().parents[1]
RAW=ROOT/'data/raw'
INDEX=ROOT/'data/processed/verses.json'
def dump(path, obj):
    path.parent.mkdir(parents=True,exist_ok=True)
    path.write_text(json.dumps(obj,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')

def fetch_pinned_source(url):
    # Only explicit upstream service-capacity/transient gateway responses may
    # retry. No alternate hosts, redirects beyond urllib's ordinary behavior,
    # authentication retries, or hash relaxation. Four attempts, bounded delay.
    delays=(2,8,20)
    for attempt in range(len(delays)+1):
        try:
            with urlopen(url,timeout=60) as response:
                return response.read()
        except HTTPError as exc:
            if exc.code not in (502,503,504) or attempt==len(delays):
                raise
            print(f'Pinned source transient HTTP {exc.code}; retry {attempt+1}/{len(delays)} after {delays[attempt]}s',flush=True)
            exc.close()
            sleep(delays[attempt])


def read_raw(name, fetch=False):
    path,digest=INPUTS[name]
    f=RAW/name
    if fetch and not f.exists():
        raw=fetch_pinned_source(f'https://raw.githubusercontent.com/pathnirvana/tipitaka.lk/{PIN}/{path}')
    else:
        raw=f.read_bytes()
    if hashlib.sha256(raw).hexdigest()!=digest:
        raise ValueError(f'Pinned SHA-256 mismatch: {name}')
    if fetch and not f.exists():
        RAW.mkdir(parents=True,exist_ok=True)
        f.write_bytes(raw)
    return raw

def build_index(raw, tsv):
    book=json.loads(raw)
    if book['filename']!='kn-dhp':
        raise ValueError('Not the Dhammapada source file')
    verses={}
    locations={}
    summaries=0
    chapters=[]
    for p,page in enumerate(book['pages']):
        pali=page['pali']['entries']
        sinh=page['sinh']['entries']
        if len(pali)!=len(sinh):
            raise ValueError(f'Language row count mismatch at page {p}')
        for e,(a,b) in enumerate(zip(pali,sinh)):
            heading=re.fullmatch(r'(\d+)\.\s*(.+වග්ගො\.?)',a['text'].strip()) if a['type']=='heading' else None
            if heading:
                num=int(heading[1])
                sn=re.fullmatch(r'(\d+)\.\s*(.+)',b['text'].strip())
                if num!=len(chapters)+1 or not sn or int(sn[1])!=num:
                    raise ValueError(f'Invalid chapter heading alignment at {p}:{e}')
                chapters.append(dict(id=f'dhp-vagga-{num:02d}',number=num,pali=heading[2].rstrip('.'),sinhala=sn[2].rstrip('.'),source_page=p,source_entry=e))
            if a['type']!='gatha':
                continue
            match=re.match(r'\s*\d+\s*\.\s*\((\d+)\)',a['text'])
            if not match:
                if page['pageNum']!=128:
                    raise ValueError(f'Unnumbered gatha outside the summary: {p}:{e}')
                summaries+=1
                continue
            n=int(match[1])
            k=f'dhp{n}'
            if k in verses:
                raise ValueError(f'Duplicate verse ID: {k}')
            sm=re.match(r'\s*(\d+)\s*\.\s*(?:\((\d+)\))?',b['text'])
            if not sm or (int(sm[2]) if sm[2] else int(sm[1]))!=n or (not sm[2] and n>20):
                raise ValueError(f'Sinhala numbering mismatch: {k}')
            if not chapters:
                raise ValueError('Verse without a source chapter')
            verses[k]=dict(chapter_id=chapters[-1]['id'],anchor_origin='upstream_range',id=k,pali=a['text'],sinhala=b['text'],source_page=p,source_entry=e,printed_page=page['pageNum'],bjt_anchor=f'kn-dhp/{p}-{e}',upstream_range=None)
            locations[p,e]=n
    if list(verses)!=[f'dhp{n}' for n in range(1,424)] or summaries!=10:
        raise ValueError('Unexpected canonical coverage or summary count')
    for row in csv.DictReader(tsv.decode('utf-8-sig').splitlines(),delimiter='\t'):
        if row['file']!='kn-dhp':
            continue
        m=re.fullmatch(r'Dhp (\d+)-(\d+)',row['unit'])
        if not m:
            raise ValueError(f'Unsupported anchor: {row}')
        lo,hi=map(int,m.groups())
        if not 1<=lo<=hi<=423 or locations[int(row['page']),int(row['entry'])]!=lo:
            raise ValueError(f'Invalid anchor: {row}')
        for n in range(lo,hi+1):
            verse=verses[f'dhp{n}']
            if verse['upstream_range'] is not None:
                raise ValueError(f'Overlapping range for verse {n}')
            verse['upstream_range']=row['unit']
    if len(chapters)!=26:
        raise ValueError('Expected exactly 26 source chapter headings')
    missing=[v for v in verses.values() if v['upstream_range'] is None]
    if [v['id'] for v in missing]!=[f'dhp{n}' for n in range(320,334)] or any(v['chapter_id']!='dhp-vagga-23' for v in missing):
        raise ValueError('Unexpected upstream gaps or fallback chapter')
    for verse in missing:
        verse['anchor_origin']='bjt_heading_fallback'
        verse['fallback_range']='Dhp 320-333'
    return dict(chapters=chapters,source_commit=PIN, unnumbered_summary_rows_excluded=summaries, verses=list(verses.values()))

from ingest_jataka import build_jataka_maha_vessantara,build_jataka_maha_ummagga,build_jataka_maha_vidhura,build_jataka_maha_mahanarada,build_jataka_maha_bhuridatta,build_jataka_maha_khandahala,build_jataka_maha_nimi,build_jataka_maha_sama,build_jataka_maha_mahajanaka,build_jataka_maha_temiya,build_jataka,build_jataka_duka,build_jataka_tika,build_jataka_catukka,build_jataka_panca,build_jataka_chakka,build_jataka_satta,build_jataka_attha,build_jataka_nava,build_jataka_dasa,build_jataka_ekadasa,build_jataka_dvadasa,build_jataka_terasa,build_jataka_pakinnaka,build_jataka_visati,build_jataka_timsati,build_jataka_cattalisa,build_jataka_pannasa,build_jataka_satthi,build_jataka_sattati,build_jataka_asiti_opening,build_jataka_asiti_closing
from ingest_cariyapitaka import build_cariyapitaka
from ingest_buddhavamsa import build_buddhavamsa_closing, build_buddhavamsa_twenty_two_to_twenty_four, build_buddhavamsa_nineteen_to_twenty_one, build_buddhavamsa_sixteen_to_eighteen, build_buddhavamsa_thirteen_to_fifteen, build_buddhavamsa_ten_to_twelve, build_buddhavamsa_seven_to_nine, build_buddhavamsa_opening, build_buddhavamsa_first_three, build_buddhavamsa_four_to_six
from ingest_petavatthu import build_petavatthu_uraga, build_petavatthu_ubbari, build_petavatthu_cula, build_petavatthu_maha
from ingest_vimanavatthu import build_vimanavatthu_opening, build_vimanavatthu_cittalata, build_vimanavatthu_paricchattaka, build_vimanavatthu_manjettaka, build_vimanavatthu_maharatha, build_vimanavatthu_payasi, build_vimanavatthu_sunikkhitta

def build_corpus(fetch=False):
    tsv=read_raw('anchors.tsv',fetch)
    parsers={'nc-14':build_culaniddesa_posala,'nc-15':build_culaniddesa_mogharaja,'nc-16':build_culaniddesa_pingiya,'nc-10':build_culaniddesa_kappa,'nc-11':build_culaniddesa_jatukanni,'nc-12':build_culaniddesa_bhadravudha,'nc-13':build_culaniddesa_udaya,'nc-6':build_culaniddesa_upasiva,'nc-7':build_culaniddesa_nanda,'nc-8':build_culaniddesa_hemaka,'nc-9':build_culaniddesa_todeyya,'nc-5':build_culaniddesa_dhotaka,'nc-4':build_culaniddesa_mettagu,'nc-3':build_culaniddesa_punnaka,'nc-2':build_culaniddesa_tissametteyya,'nc-1':build_culaniddesa_ajita,'nc':build_culaniddesa_opening,'mnd-16':build_mahaniddesa_sariputta,'mnd-15':build_mahaniddesa_attadanda,'mnd-14':build_mahaniddesa_tuvataka,'mnd-13':build_mahaniddesa_mahaviyuha,'mnd-12':build_mahaniddesa_culaviyuha,'mnd-11':build_mahaniddesa_kalahavivada,'mnd-10':build_mahaniddesa_purabheda,'mnd-9':build_mahaniddesa_magandiya,'mnd-8':build_mahaniddesa_pasura,'mnd-7':build_mahaniddesa_tissametteyya,'mnd-6':build_mahaniddesa_jara,'mnd-5':build_mahaniddesa_parama,'mnd-4':build_mahaniddesa_suddha,'mnd':build_mahaniddesa_kama,'mnd-2':build_mahaniddesa_guha,'mnd-3':build_mahaniddesa_duttha,'jat-22-10':build_jataka_maha_vessantara,'jat-22-9':build_jataka_maha_ummagga,'jat-22-8':build_jataka_maha_vidhura,'jat-22-7':build_jataka_maha_mahanarada,'jat-22-6':build_jataka_maha_bhuridatta,'jat-22-5':build_jataka_maha_khandahala,'jat-22-4':build_jataka_maha_nimi,'jat-22-3':build_jataka_maha_sama,'jat-22-2':build_jataka_maha_mahajanaka,'jat-22':build_jataka_maha_temiya,'jat-21-closing':build_jataka_asiti_closing,'jat-21':build_jataka_asiti_opening,'jat-20':build_jataka_sattati,'jat-19':build_jataka_satthi,'jat-18':build_jataka_pannasa,'jat-17':build_jataka_cattalisa,'jat-16':build_jataka_timsati,'jat-15':build_jataka_visati,'jat-14':build_jataka_pakinnaka,'jat-13':build_jataka_terasa,'jat-12':build_jataka_dvadasa,'jat-11':build_jataka_ekadasa,'jat-10':build_jataka_dasa,'jat-9':build_jataka_nava,'jat-8':build_jataka_attha,'jat-7':build_jataka_satta,'jat-6':build_jataka_chakka,'jat-5':build_jataka_panca,'jat-4':build_jataka_catukka,'jat-3':build_jataka_tika,'jat-2':build_jataka_duka,'jat':build_jataka,'cp':build_cariyapitaka,'bv-closing':build_buddhavamsa_closing,'bv-22-24':build_buddhavamsa_twenty_two_to_twenty_four,'bv-19-21':build_buddhavamsa_nineteen_to_twenty_one,'bv-16-18':build_buddhavamsa_sixteen_to_eighteen,'bv-13-15':build_buddhavamsa_thirteen_to_fifteen,'bv-10-12':build_buddhavamsa_ten_to_twelve,'bv-7-9':build_buddhavamsa_seven_to_nine,'bv-4-6':build_buddhavamsa_four_to_six,'bv-1-3':build_buddhavamsa_first_three,'bv':build_buddhavamsa_opening,'pv-4':build_petavatthu_maha,'pv-3':build_petavatthu_cula,'pv-2':build_petavatthu_ubbari,'pv':build_petavatthu_uraga,'vv-7':build_vimanavatthu_sunikkhitta,'vv-6':build_vimanavatthu_payasi,'vv-5':build_vimanavatthu_maharatha,'vv-4':build_vimanavatthu_manjettaka,'vv-3':build_vimanavatthu_paricchattaka,'vv-2':build_vimanavatthu_cittalata,'vv':build_vimanavatthu_opening,'dhp':build_index,'ud':build_udana,'iti':build_itivuttaka,'snp':build_suttanipata,'snp-2':build_culavagga,'snp-3':build_mahavagga,'snp-4':build_atthakavagga,'snp-5':build_parayanavagga,'khp':build_khuddakapatha,'thag':build_theragatha_one,'thag-2':build_theragatha_two,'thag-3':build_theragatha_three,'thag-4':build_theragatha_four,'thag-5':build_theragatha_five,'thag-6':build_theragatha_six,'thag-7':build_theragatha_seven,'thag-8':build_theragatha_eight,'thag-9':build_theragatha_nine,'thag-10':build_theragatha_ten, 'thag-11':lambda raw,tsv:build_theragatha_middle(raw,tsv,11), 'thag-12':lambda raw,tsv:build_theragatha_middle(raw,tsv,12), 'thag-13':lambda raw,tsv:build_theragatha_middle(raw,tsv,13), 'thag-14':lambda raw,tsv:build_theragatha_middle(raw,tsv,14), 'thag-16':lambda raw,tsv:build_theragatha_middle(raw,tsv,16), 'thag-20':lambda raw,tsv:build_theragatha_middle(raw,tsv,20), 'thag-30':lambda raw,tsv:build_theragatha_middle(raw,tsv,30), 'thag-40':lambda raw,tsv:build_theragatha_middle(raw,tsv,40), 'thag-50':lambda raw,tsv:build_theragatha_middle(raw,tsv,50), 'thag-60':lambda raw,tsv:build_theragatha_middle(raw,tsv,60), 'thag-70':lambda raw,tsv:build_theragatha_middle(raw,tsv,70), 'thig':build_therigatha_opening,'thig-3-4':build_therigatha_three_four,'thig-5':build_therigatha_five,'thig-6':build_therigatha_six,'thig-7':build_therigatha_seven,'thig-8-11':build_therigatha_eight_eleven}
    corpus={}
    for pack in PACKS:
        raw=read_raw(f'{pack.filename}.json',fetch)
        source=json.loads(raw)
        if len(source['pages'])!=pack.page_count or len(raw)>pack.max_source_bytes:
            raise ValueError(f'Pinned source page/byte coverage mismatch: {pack.id}')
        section=parsers[pack.adapter](raw,tsv)
        verify_source_ranges(source,section[pack.record_key])
        if pack.index_key is None:
            corpus.update(section)
        else:
            corpus[pack.index_key]=section
    return corpus

def receipt_index(index):
    result={}
    for pack in PACKS:
        for row in pack.rows(index):
            if row['id'] in result:
                raise ValueError(f'Duplicate receipt ID across packs: {row["id"]}')
            result[row['id']]=row
    return result

def record_metadata(index):
    return {row['id']:dict(collection=pack.id,kind=pack.record_kind,
            sutta_id=row.get('sutta_id',row['id']),bjt_anchor=row['bjt_anchor'],
            **{k:row[k] for k in sorted((OPTIONAL_FIELDS|{'native_verse_number','native_verse_end'}) & row.keys())})
            for pack in PACKS for row in pack.rows(index)}

if __name__=='__main__':
    import argparse
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--fetch',action='store_true',help='Download missing pinned source files')
    args=p.parse_args()
    obj=build_corpus(args.fetch)
    dump(INDEX,obj)
    print('14 local BJT heading fallbacks: Dhp 320–333 (Nāgavagga); no fabricated CST IDs')
    print('2 Udāna native heading fallbacks: Ud 6.5 and 6.6; no fabricated CST IDs')
    print(f"Indexed {len(obj['udana']['suttas'])} Udāna suttas with {len(obj['udana']['segments'])} exact paired segments")
    print(f"Indexed {len(obj['verses'])} canonical verses")
    print(f"Indexed {len(obj['itivuttaka']['suttas'])} Itivuttaka suttas with {len(obj['itivuttaka']['segments'])} exact paired segments")
    print('9 Itivuttaka native heading fallbacks; no fabricated CST IDs')

