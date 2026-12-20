import json
import sys
import unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from ingest_bjt import read_raw
from ingest_theragatha_ten import build_theragatha_ten

class DasakanipataTest(unittest.TestCase):
    def test_coverage_and_boundary(self):
        s=build_theragatha_ten(read_raw('kn-thag.json'),read_raw('anchors.tsv'))
        self.assertEqual([x['id'] for x in s['suttas']],[f'thag10.{i}' for i in range(1,8)])
        self.assertEqual([r['native_verse_number'] for r in s['segments'] if r['type']=='gatha'],list(range(527,597)))
        self.assertEqual(s['suttas'][0]['english'],'Theragāthā 10.1')
        self.assertEqual(s['segments'][-1]['id'],'thag10.7#s11')
        self.assertEqual(s['segments'][-1]['bjt_anchor'],'kn-thag/80-7')
        self.assertEqual(s['documented_crosswalk_starts'],7)
    def test_wrong_sinhala_number_is_rejected(self):
        b=json.loads(read_raw('kn-thag.json'));b['pages'][75]['sinh']['entries'][2]['text']='528. swapped'
        with self.assertRaisesRegex(ValueError,'Numbered Dasakanipāta verse mismatch'):
            build_theragatha_ten(json.dumps(b).encode(),read_raw('anchors.tsv'))
