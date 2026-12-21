"""Verify both Therīgāthā opening chapter boundaries and every alignment."""
import json
from pathlib import Path
import sys
import unittest
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'scripts'))
from ingest_bjt import read_raw
from ingest_therigatha import build_therigatha_opening

class TherigathaOpeningTests(unittest.TestCase):
    def test_native_numbering_boundaries_and_attributions(self):
        raw=read_raw('kn-thig.json')
        book=build_therigatha_opening(raw,b'')
        rows=book['segments']
        self.assertEqual((len(book['chapters']),len(book['suttas']),len(rows)),(2,28,66))
        self.assertEqual([r['native_verse_number'] for r in rows if r['type']=='gatha'],list(range(1,39)))
        self.assertEqual([rows[k]['bjt_anchor'] for k in [0,36,65]],['kn-thig/0-5','kn-thig/4-2','kn-thig/6-13'])
        self.assertEqual(book['documented_crosswalk_starts'],0)

    def test_misalignment_fails_closed(self):
        book=json.loads(read_raw('kn-thig.json'))
        a=book['pages'][6]['sinh']['entries']
        a[11]['text'],a[12]['text']=a[12]['text'],a[11]['text']
        with self.assertRaisesRegex(ValueError,'Unexpected paired'):
            build_therigatha_opening(json.dumps(book).encode(),b'')

    def test_full_lexicon_and_non_padded_claims(self):
        book=json.loads((ROOT/'graph/verification_report.json').read_text())['collections']['thig']
        self.assertEqual(book['mention_telemetry']['canonical_targets_scanned'],64)
        self.assertEqual(book['semantic']['distinct_directed_triples'],9)
