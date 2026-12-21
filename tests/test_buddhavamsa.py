"""Pinned BJT opening coverage and fail-closed bilingual alignment."""
import json
from pathlib import Path
import sys
import unittest
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))

from ingest_buddhavamsa import build_buddhavamsa_opening
from source_ranges import verify_source_ranges


class BuddhavamsaTests(unittest.TestCase):
    def setUp(self):
        path=Path(__file__).resolve().parents[1]/'data/raw/kn-bv.json'
        if not path.is_file():
            self.skipTest('Pinned Buddhavaṃsa source not fetched')
        self.raw=path.read_bytes()

    def test_native_receipts_and_merged_verse(self):
        out=build_buddhavamsa_opening(self.raw,None)
        rows={r['id']:r for r in out['segments']}
        self.assertEqual(len(rows),267)
        self.assertEqual([r['segment_count'] for r in out['suttas']],[81,186])
        self.assertEqual(rows['bv1#s01']['bjt_anchor'],'kn-bv/0-4')
        self.assertEqual(rows['bv1#s81']['bjt_anchor'],'kn-bv/8-4')
        self.assertEqual(rows['bv2#s187']['bjt_anchor'],'kn-bv/25-5')
        self.assertTrue(rows['bv1#s10']['sinhala'].startswith('10 '))
        self.assertTrue(all(r['bjt_anchor']!='kn-bv/1-1' for r in rows.values()))
        self.assertNotIn('bv2#s05',rows)
        merged=rows['bv2#s04']
        self.assertEqual((merged['bjt_anchor'],merged['bjt_anchor_end']),('kn-bv/9-4','kn-bv/9-5'))
        self.assertEqual((merged['native_verse_number'],merged['native_verse_end']),(4,5))
        self.assertEqual([len(merged['source_entries'][k]) for k in ('pali','sinhala')],[2,1])
        verify_source_ranges(json.loads(self.raw),out['segments'])

    def test_rejects_shifted_number_or_unexpected_pali_prose(self):
        for p,l,i,value in ((9,'sinh',4,'4. Missing second stanza'),(2,'sinh',0,'15. Wrong number'),(1,'pali',1,'Unexpected prose')):
            book=json.loads(self.raw)
            book['pages'][p][l]['entries'][i]['text']=value
            with self.assertRaises(ValueError):
                build_buddhavamsa_opening(json.dumps(book),None)
