import copy
import json
import unittest
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"scripts"))
from ingest_atthakavagga import build_atthakavagga
from ingest_bjt import read_raw

class AtthakavaggaTests(unittest.TestCase):
    def setUp(self):
        self.raw = read_raw('kn-snp-4.json')
        self.tsv = read_raw('anchors.tsv')

    def test_bilingual_native_coverage(self):
        section = build_atthakavagga(self.raw, self.tsv)
        rows = section['segments']
        self.assertEqual([r['native_verse_number'] for r in rows], list(range(770, 980)))
        self.assertEqual(len(section['suttas']), 16)
        self.assertEqual(len(section['documented_crosswalk_rows']), 16)
        self.assertEqual(section['editorial_labels_excluded'], 15)
        self.assertEqual(section['range_receipts'], 0)
        self.assertEqual(rows[-1]['bjt_anchor'], 'kn-snp-4/31-6')
        self.assertEqual(next(r for r in rows if r['id']=='snp4.11#s09')['bjt_anchor'], 'kn-snp-4/16-10')

    def test_fail_closed_on_unexpected_language_row(self):
        raw = json.loads(self.raw)
        wrong = copy.deepcopy(raw)
        wrong['pages'][16]['sinh']['entries'][0]['text'] = 'unreviewed'
        with self.assertRaisesRegex(ValueError, 'speaker label'):
            build_atthakavagga(json.dumps(wrong).encode(), self.tsv)
        wrong = copy.deepcopy(raw)
        wrong['pages'][0]['sinh']['entries'][3]['text'] = wrong['pages'][0]['sinh']['entries'][4]['text']
        with self.assertRaisesRegex(ValueError, 'numbered bilingual'):
            build_atthakavagga(json.dumps(wrong).encode(), self.tsv)
