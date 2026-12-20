import json
import sys
import unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from ingest_bjt import read_raw
from ingest_theragatha_three import build_theragatha_three

class TikanipataTest(unittest.TestCase):
    def test_coverage_and_boundary(self):
        s=build_theragatha_three(read_raw('kn-thag.json'),read_raw('anchors.tsv'))
        self.assertEqual([x['id'] for x in s['suttas']],[f'thag3.{i}' for i in range(1,17)])
        self.assertEqual([r['native_verse_number'] for r in s['segments'] if r['type']=='gatha'],list(range(219,267)))
        self.assertEqual(s['segments'][-1]['bjt_anchor'],'kn-thag/45-4')
        self.assertEqual(s['documented_crosswalk_starts'],16)
    def test_wrong_sinhala_number_is_rejected(self):
        b=json.loads(read_raw('kn-thag.json'));b['pages'][40]['sinh']['entries'][2]['text']='220. swapped'
        with self.assertRaisesRegex(ValueError,'Numbered Tikanipāta verse mismatch'):
            build_theragatha_three(json.dumps(b).encode(),read_raw('anchors.tsv'))
