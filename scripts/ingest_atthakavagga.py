"""Read the BJT Sutta Nipāta Aṭṭhakavagga by native paired rows; never infer an offset from CST."""
import csv
import json
import re
from source_ranges import native_anchor

FILENAME = 'kn-snp-4'
MARKER = re.compile(r'\s*(\d+)\.\s*(\d+)\.\s*')
NUMBER = re.compile(r'^(\d+)\.\s')
TITLES = ('Sensual Pleasures', 'The Octad on the Cave', 'The Octad on the Corrupt', 'The Octad on Purity', 'The Octad on the Ultimate', 'Old Age', 'Tissametteyya', 'Pasūra', 'Māgaṇḍiya', 'Before the Breakup', 'Quarrels and Disputes', 'The Shorter Discourse on Disputes', 'The Longer Discourse on Disputes', 'The Quick Way', 'Taking Up the Rod', 'Sāriputta')
# Sinhala editorial speaker labels without Pāli counterparts are not bilingual receipts.
LABELS = {(13, 7): ('paragraph', '(නිර්මිත බුද්ධ:)', 10), (15, 6): ('gatha', 'පෘච්ඡා:', 11), (15, 8): ('gatha', 'විසර්\u200dජන:', 11), (15, 10): ('gatha', 'පෘච්ඡා:', 11), (16, 0): ('paragraph', 'විසර්\u200dජන:', 11), (16, 2): ('paragraph', 'පෘච්ඡා:', 11), (16, 4): ('paragraph', 'විසර්\u200dජන:', 11), (16, 7): ('paragraph', 'පෘච්ඡා:', 11), (16, 9): ('paragraph', 'විසර්\u200dජන:', 11), (17, 0): ('paragraph', 'පෘච්ඡා:', 11), (17, 2): ('paragraph', 'විසර්\u200dජන:', 11), (17, 4): ('paragraph', 'පෘච්ඡා:', 11), (17, 6): ('paragraph', 'විසර්\u200dජන:', 11), (17, 8): ('paragraph', 'පෘච්ඡා:', 11), (17, 10): ('paragraph', 'විසර්\u200dජන:', 11)}
DIVIDERS = {(31, 8): ('centered', 'centered', 'අට්ඨකවග්ගො', 'සතර වැනි'),
            (31, 9): ('unindented', 'unindented', 'ද්දාන', 'උද්දාන'),
            (31, 10): ('gatha', 'paragraph', '', '')}

def build_atthakavagga(raw, tsv):
    book = json.loads(raw)
    if book['filename'] != FILENAME or len(book['pages']) != 32:
        raise ValueError('Not the pinned BJT Sutta Nipāta Aṭṭhakavagga file')
    chapters, suttas, segments = [], [], []
    current = pending = None
    verse = 769
    prose = closed = summaries = 0
    for p, page in enumerate(book['pages']):
        pali, sinhala = page['pali']['entries'], page['sinh']['entries']
        if len(pali) != len(sinhala):
            raise ValueError(f'Aṭṭhakavagga bilingual row counts differ on page {p}')
        for e, (left, right) in enumerate(zip(pali, sinhala)):
            pos = p, e
            pa, si = left['text'], right['text']
            lt, rt = left['type'], right['type']
            if pos in LABELS:
                kind, label, unit = LABELS[pos]
                if pa or si != label or lt != kind or rt != 'paragraph' or not current or current['id'] != f'snp4.{unit}':
                    raise ValueError(f'Aṭṭhakavagga speaker label differs at {pos}')
                continue
            if not pa.strip() or not si.strip():
                raise ValueError(f'Aṭṭhakavagga has an unpaired source row at {pos}')
            if pos in DIVIDERS:
                exp_a, exp_b, text_a, text_b = DIVIDERS[pos]
                if (lt, rt) != (exp_a, exp_b) or text_a not in pa or text_b not in si:
                    raise ValueError(f'Aṭṭhakavagga divider mismatch at {pos}')
                if current or pending or closed != 16:
                    raise ValueError(f'Aṭṭhakavagga divider outside its proven scope at {pos}')
                if lt == 'gatha':
                    if NUMBER.match(pa) or NUMBER.match(si):
                        raise ValueError(f'Numbered text must not be excluded at {pos}')
                    summaries += 1
                continue
            if lt == 'heading' and left.get('level') == 3:
                if pos != (0, 0) or chapters or rt != lt or right.get('level') != 3 or not pa.startswith('4. ') or not si.startswith('4. '):
                    raise ValueError('Aṭṭhakavagga chapter heading does not match')
                chapters.append(dict(id='snp-4-vagga-04', number=4, pali=pa[3:], sinhala=si[3:], english='Aṭṭhakavagga (The Chapter of Octads)'))
                continue
            marker = MARKER.fullmatch(pa) if lt == 'centered' and left.get('level') == 1 else None
            if marker:
                peer = MARKER.fullmatch(si)
                if current or pending or not chapters or rt != 'centered' or right.get('level') != 1 or not peer or marker.groups() != peer.groups() or tuple(map(int, marker.groups())) != (4, len(suttas)+1):
                    raise ValueError(f'Aṭṭhakavagga sutta markers disagree at {pos}')
                pending = int(marker[2])
                continue
            if lt == 'heading' and left.get('level') == 1:
                if not pending or current or rt != lt or right.get('level') != 1:
                    raise ValueError(f'Aṭṭhakavagga heading disagrees at {pos}')
                current = dict(id=f'snp4.{pending}', chapter_id=chapters[0]['id'], pali=pa, sinhala=si,
                               english=TITLES[pending-1], heading_anchor=native_anchor(FILENAME, pos),
                               anchor_origin='native_bjt_sutta_heading', first_segment_ref=None, segment_count=0)
                suttas.append(current)
                pending = None
                continue
            if lt == 'centered' and 'නිට්ඨිත' in pa:
                if not current or not current['segment_count'] or rt != lt or 'නිමි' not in si:
                    raise ValueError(f'Aṭṭhakavagga sutta close disagrees at {pos}')
                closed += 1
                current = None
                continue
            if not current or lt not in {'gatha', 'paragraph'} or rt != 'paragraph':
                raise ValueError(f'Unknown Aṭṭhakavagga source structure at {pos}')
            row = dict(pali=pa, sinhala=si, bjt_anchor=native_anchor(FILENAME, pos),
                       anchor_origin='native_bjt_paired_row')
            if lt == 'gatha':
                verse += 1
                a = NUMBER.match(pa)
                b = NUMBER.match(si)
                if not a or not b or int(a[1]) != verse or int(b[1]) != verse:
                    raise ValueError(f'Aṭṭhakavagga numbered bilingual receipt disagreement at {pos}')
                row['native_verse_number'] = verse
            else:
                if NUMBER.match(pa) or NUMBER.match(si):
                    raise ValueError(f'Unexpected numbered prose at {pos}')
                prose += 1
            current['segment_count'] += 1
            ref = f"{current['id']}#s{current['segment_count']:02d}"
            if current['first_segment_ref'] is None:
                current['first_segment_ref'] = ref
                current['bjt_anchor'] = row['bjt_anchor']
            segments.append(dict(id=ref, chapter_id=chapters[0]['id'], sutta_id=current['id'], type=lt,
                                 source_page=p, source_entry=e, printed_page=page['pageNum'], **row))
    if current or pending or (len(chapters), len(suttas), closed, verse, prose, summaries, len(segments)) != (1, 16, 16, 979, 0, 1, 210):
        raise ValueError('Aṭṭhakavagga coverage changed')
    allowed = {s[k]: s['id'] for s in suttas for k in ('heading_anchor', 'bjt_anchor')}
    accepted, rejected = [], []
    for row in csv.DictReader(tsv.decode('utf-8-sig').splitlines(), delimiter='\t'):
        if row['file'] != FILENAME:
            continue
        anchor = f"{FILENAME}/{row['page']}-{row['entry']}"
        item = dict(upstream_unit=row['unit'], anchor=anchor)
        if anchor in allowed and row['unit'] == allowed[anchor].replace('snp', 'Snp '):
            accepted.append(dict(sutta_id=allowed[anchor], **item))
        else:
            rejected.append(item)
    return dict(chapters=chapters, suttas=suttas, segments=segments, gatha_rows=verse-769,
                prose_rows=prose, range_receipts=0, summary_rows_excluded=summaries, editorial_labels_excluded=len(LABELS),
                documented_crosswalk_rows=accepted, rejected_crosswalk_rows=rejected)
