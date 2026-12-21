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

class TherigathaThreeFourTests(unittest.TestCase):
    def test_contents_and_disjoint_native_coordinates(self):
        from ingest_therigatha import build_therigatha_three_four
        raw=read_raw('kn-thig.json')
        book=build_therigatha_three_four(raw,b'')
        rows=book['segments']
        self.assertEqual((len(book['chapters']),len(book['suttas']),len(rows)),(2,9,37))
        self.assertEqual([r['native_verse_number'] for r in rows if r['type']=='gatha'],list(range(39,67)))
        self.assertEqual([rows[0]['bjt_anchor'],rows[-1]['bjt_anchor']],['kn-thig/7-2','kn-thig/10-6'])
        self.assertEqual({r['bjt_anchor'] for r in rows}&{r['bjt_anchor'] for r in build_therigatha_opening(raw,b'')['segments']},set())
        self.assertEqual(book['range_receipts'],0)

    def test_mismatched_translation_and_end_boundary_are_rejected(self):
        from ingest_therigatha import build_therigatha_three_four
        book=json.loads(read_raw('kn-thig.json'))
        right=book['pages'][10]['sinh']['entries']
        right[4]['text']=right[5]['text']
        with self.assertRaisesRegex(ValueError,'Unexpected paired'):
            build_therigatha_three_four(json.dumps(book).encode(),b'')
        book['pages'][11]['pali']['entries'][0]['text']='6. unexpected'
        with self.assertRaisesRegex(ValueError,'Unexpected Therīgāthā end boundary'):
            build_therigatha_three_four(json.dumps(book).encode(),b'')

    def test_report_uses_full_canonical_inventory_and_distinct_links(self):
        book=json.loads((ROOT/'graph/verification_report.json').read_text())['collections']['thig-3-4']
        self.assertEqual(book['mention_telemetry']['canonical_targets_scanned'],64)
        self.assertEqual(book['semantic']['distinct_directed_triples'],8)

class TherigathaFiveTests(unittest.TestCase):
    def test_chapter_pairing_and_exact_boundaries(self):
        from ingest_therigatha import build_therigatha_five
        book=build_therigatha_five(read_raw('kn-thig.json'),b'')
        rows=book['segments']
        self.assertEqual((len(book['chapters']),len(book['suttas']),len(rows)),(1,12,72))
        self.assertEqual([r['native_verse_number'] for r in rows if r['type']=='gatha'],list(range(67,127)))
        self.assertEqual((rows[0]['bjt_anchor'],rows[-1]['bjt_anchor']),('kn-thig/11-2','kn-thig/16-14'))
        altered=json.loads(read_raw('kn-thig.json'))
        altered['pages'][16]['sinh']['entries'][13]['text']='125. wrong row'
        with self.assertRaisesRegex(ValueError,'Unexpected paired'):
            build_therigatha_five(json.dumps(altered).encode(),b'')
