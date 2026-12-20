import json
import sys
import unittest
from pathlib import Path

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from ingest_bjt import read_raw
from ingest_theragatha import build_theragatha_one
from source_ranges import verify_source_ranges

class TheragathaTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.source=read_raw('kn-thag.json')
        cls.crosswalk=read_raw('anchors.tsv')

    def test_first_nipata_order_boundaries_and_fallbacks(self):
        book=build_theragatha_one(self.source,self.crosswalk)
        self.assertEqual(len(book['chapters']),12)
        self.assertEqual([x['id'] for x in book['suttas']],[f'thag1.{n}' for n in range(1,121)])
        self.assertEqual([x['native_verse_number'] for x in book['segments'] if x['type']=='gatha'],list(range(1,121)))
        self.assertEqual([x['bjt_anchor'] for x in book['segments'][-2:]],['kn-thag/24-13','kn-thag/24-14'])
        self.assertEqual(book['native_fallbacks'],['thag1.51','thag1.114'])
        self.assertEqual(book['documented_crosswalk_rows'],118)

    def test_alternative_sinhala_is_one_one_to_two_receipt(self):
        data=build_theragatha_one(self.source,self.crosswalk)
        r=data['segments'][0]
        self.assertEqual((r['id'],r['bjt_anchor'],r['bjt_anchor_end']),('thag1.1#s01','kn-thag/0-10','kn-thag/0-11'))
        self.assertEqual([x['entry_idx'] for x in r['source_entries']['pali']],[10])
        self.assertEqual([x['entry_idx'] for x in r['source_entries']['sinhala']],[10,11])
        verify_source_ranges(json.loads(self.source),data['segments'])

    def test_swapped_source_marks_are_rejected(self):
        book=json.loads(self.source)
        book['pages'][1]['sinh']['entries'][0]['text']='1. 1. 4.'
        with self.assertRaisesRegex(ValueError,'section marker mismatch'):
            build_theragatha_one(json.dumps(book).encode(),self.crosswalk)
