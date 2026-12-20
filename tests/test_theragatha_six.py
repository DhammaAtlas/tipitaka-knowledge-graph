import json
import sys
import unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from ingest_bjt import read_raw
from ingest_theragatha_six import build_theragatha_six

class ChakkanipataTest(unittest.TestCase):
    def test_coverage_and_boundary(self):
        s=build_theragatha_six(read_raw('kn-thag.json'),read_raw('anchors.tsv'))
        self.assertEqual([x['id'] for x in s['suttas']],[f'thag6.{i}' for i in range(1,15)])
        self.assertEqual([r['native_verse_number'] for r in s['segments'] if r['type']=='gatha'],list(range(375,459)))
        self.assertEqual(s['segments'][-1]['bjt_anchor'],'kn-thag/65-7')
        self.assertEqual(s['documented_crosswalk_starts'],14)
    def test_wrong_sinhala_number_is_rejected(self):
        b=json.loads(read_raw('kn-thag.json'));b['pages'][58]['sinh']['entries'][2]['text']='376. swapped'
        with self.assertRaisesRegex(ValueError,'Numbered Chakkanipāta verse mismatch'):
            build_theragatha_six(json.dumps(b).encode(),read_raw('anchors.tsv'))
